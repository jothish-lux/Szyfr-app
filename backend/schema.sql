-- PrivChat schema (PostgreSQL)

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  app_pin_hash TEXT,           -- optional 4-6 digit app-lock PIN, hashed
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a UUID NOT NULL REFERENCES users(id),
  user_b UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_a, user_b)
);

CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id),
  content TEXT,                          -- text body (null if media)
  media_url TEXT,                        -- S3/Supabase storage url
  media_type TEXT,                       -- image | video | audio | null
  media_hidden BOOLEAN DEFAULT true,      -- blur by default, tap to reveal
  visible_to_a BOOLEAN DEFAULT true,      -- flips false when user_a leaves chat
  visible_to_b BOOLEAN DEFAULT true,      -- flips false when user_b leaves chat
  created_at TIMESTAMPTZ DEFAULT now()
);

-- cleanup job: delete rows where visible_to_a = false AND visible_to_b = false
CREATE INDEX idx_messages_chat ON messages(chat_id);
CREATE INDEX idx_messages_cleanup ON messages(visible_to_a, visible_to_b);
