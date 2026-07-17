import { useState } from "react";
import { io } from "socket.io-client";
import LockScreen from "./LockScreen.jsx";
import ChatWindow from "./ChatWindow.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [socket, setSocket] = useState(null);
  const [chatId, setChatId] = useState(null);

  async function login(username, password) {
    const r = await fetch(`${API}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await r.json();
    if (data.token) {
      localStorage.setItem("token", data.token);
      setToken(data.token);
      setUser(data.user);
      setSocket(io(API, { auth: { token: data.token } }));
    }
  }

  async function verifyPin(pin) {
    const r = await fetch(`${API}/api/verify-pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ pin }),
    });
    const data = await r.json();
    return data.ok;
  }

  if (!token) return <LoginScreen onLogin={login} />;
  if (!unlocked) return <LockScreen onUnlock={() => setUnlocked(true)} verifyPin={verifyPin} />;
  if (chatId && socket)
    return <ChatWindow socket={socket} chatId={chatId} myId={user?.id} initialMessages={[]} />;

  return <div className="p-6">pick a contact by username to start chat...</div>;
}

function LoginScreen({ onLogin }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  return (
    <div className="h-screen flex flex-col items-center justify-center gap-3 bg-violet-50">
      <input placeholder="username" value={u} onChange={(e) => setU(e.target.value)}
        className="p-3 rounded-xl border w-64" />
      <input placeholder="password" type="password" value={p} onChange={(e) => setP(e.target.value)}
        className="p-3 rounded-xl border w-64" />
      <button onClick={() => onLogin(u, p)} className="px-6 py-2 rounded-full bg-violet-400 text-white">
        Log in
      </button>
    </div>
  );
}
