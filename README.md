# PrivChat — starter scaffold

Ephemeral private chat. Core twist: when a user closes/refreshes their tab,
the chat disappears for THEM only. Other person keeps their copy until they
also leave. Real delete happens only once both sides left (cleanup query
already wired in `leave_chat` socket handler).

## Setup

### Backend
```
cd backend
npm install
cp .env.example .env   # fill DATABASE_URL, JWT_SECRET
psql $DATABASE_URL -f schema.sql
npm run dev
```

### Frontend
```
cd frontend
npm install
npx tailwindcss init -p
npm run dev
```
Set `VITE_API_URL` in frontend `.env` to backend URL.

## What's built
- Signup/login (username + password, no email/phone)
- App-lock PIN (`/api/set-pin`, `/api/verify-pin`)
- Username search for contacts
- Real-time messaging (Socket.io)
- Per-user message visibility flags → the "0 on close" feature
- Media hidden-by-default with tap-to-reveal

## What's left to build (good next steps in Claude Code)
- Media upload endpoint (S3/Supabase storage, get signed URL, then socket
  `send_message` with `mediaUrl`/`mediaType`)
- Contact list / chat list screen (currently App.jsx jumps straight to a
  hardcoded `chatId`, wire up `/api/users/search` + `/api/chats/open`)
- Signup screen (backend route exists, no frontend form yet)
- WebAuthn/biometric option instead of PIN
- Push notifications
- Rate limiting on auth routes
- Proper env-based CORS origin (currently `*`, tighten for prod)
