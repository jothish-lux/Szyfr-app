import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { pool } from "./db.js";

dotenv.config();
const JWT_SECRET = process.env.JWT_SECRET || "change-me";

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// ---------- auth middleware ----------
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "no token" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "invalid token" });
  }
}

// ---------- signup / login ----------
app.post("/api/signup", async (req, res) => {
  const { username, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  try {
    const result = await pool.query(
      "INSERT INTO users (username, password_hash) VALUES ($1,$2) RETURNING id, username",
      [username, hash]
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
    res.json({ token, user: { ...user, hasPin: false } });
  } catch (e) {
    console.error("SIGNUP ERROR:", e);
    res.status(400).json({ error: "username taken" });
  }
});

app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;
  const result = await pool.query("SELECT * FROM users WHERE username=$1", [username]);
  const user = result.rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash)))
    return res.status(401).json({ error: "bad credentials" });
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
  res.json({ token, user: { id: user.id, username: user.username, hasPin: !!user.app_pin_hash } });
});

// ---------- app-lock PIN ----------
app.post("/api/set-pin", auth, async (req, res) => {
  const { pin } = req.body;
  const hash = await bcrypt.hash(pin, 10);
  await pool.query("UPDATE users SET app_pin_hash=$1 WHERE id=$2", [hash, req.user.id]);
  res.json({ ok: true });
});

app.post("/api/verify-pin", auth, async (req, res) => {
  const { pin } = req.body;
  const result = await pool.query("SELECT app_pin_hash FROM users WHERE id=$1", [req.user.id]);
  const ok = await bcrypt.compare(pin, result.rows[0].app_pin_hash || "");
  res.json({ ok });
});

// ---------- find contact by username ----------
app.get("/api/users/search", auth, async (req, res) => {
  const { q } = req.query;
  const result = await pool.query(
    "SELECT id, username FROM users WHERE username ILIKE $1 AND id != $2 LIMIT 10",
    [`%${q}%`, req.user.id]
  );
  res.json(result.rows);
});

// ---------- get or create chat with a user ----------
app.post("/api/chats/open", auth, async (req, res) => {
  const { otherUserId } = req.body;
  const [a, b] = [req.user.id, otherUserId].sort();
  const existing = await pool.query(
    "SELECT * FROM chats WHERE user_a=$1 AND user_b=$2",
    [a, b]
  );
  if (existing.rows[0]) return res.json(existing.rows[0]);
  const created = await pool.query(
    "INSERT INTO chats (user_a, user_b) VALUES ($1,$2) RETURNING *",
    [a, b]
  );
  res.json(created.rows[0]);
});

// ---------- fetch messages visible to me ----------
app.get("/api/chats/:chatId/messages", auth, async (req, res) => {
  const chat = await pool.query("SELECT * FROM chats WHERE id=$1", [req.params.chatId]);
  const c = chat.rows[0];
  if (!c) return res.status(404).json({ error: "no chat" });
  const isA = c.user_a === req.user.id;
  const col = isA ? "visible_to_a" : "visible_to_b";
  const result = await pool.query(
    `SELECT * FROM messages WHERE chat_id=$1 AND ${col}=true ORDER BY created_at ASC`,
    [req.params.chatId]
  );
  res.json(result.rows);
});

// ---------- socket real-time ----------
io.use((socket, next) => {
  try {
    socket.user = jwt.verify(socket.handshake.auth.token, JWT_SECRET);
    next();
  } catch {
    next(new Error("auth failed"));
  }
});

io.on("connection", (socket) => {
  socket.join(socket.user.id); // personal room

  socket.on("join_chat", (chatId) => socket.join(chatId));

  socket.on("send_message", async ({ chatId, content, mediaUrl, mediaType }) => {
  const mediaHidden = mediaUrl != null;

  const result = await pool.query(
    `INSERT INTO messages
      (chat_id, sender_id, content, media_url, media_type, media_hidden)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING *`,
    [
      chatId,
      socket.user.id,
      content ?? null,
      mediaUrl ?? null,
      mediaType ?? null,
      mediaHidden,
    ]
  );

  io.to(chatId).emit("new_message", result.rows[0]);
});

  socket.on("reveal_media", async ({ messageId }) => {
    await pool.query("UPDATE messages SET media_hidden=false WHERE id=$1", [messageId]);
    io.emit("media_revealed", { messageId });
  });

  // ---------- core "private" feature: leaving chat wipes it FOR ME ONLY ----------
  socket.on("leave_chat", async ({ chatId }) => {
    const chat = await pool.query("SELECT * FROM chats WHERE id=$1", [chatId]);
    const c = chat.rows[0];
    if (!c) return;
    const isA = c.user_a === socket.user.id;
    const col = isA ? "visible_to_a" : "visible_to_b";
    await pool.query(`UPDATE messages SET ${col}=false WHERE chat_id=$1`, [chatId]);
    // cleanup: fully delete rows nobody can see anymore
    await pool.query(
      "DELETE FROM messages WHERE chat_id=$1 AND visible_to_a=false AND visible_to_b=false",
      [chatId]
    );
  });

  socket.on("disconnect", () => {});
});

server.listen(process.env.PORT || 4000, () =>
  console.log("privchat backend running")
);
