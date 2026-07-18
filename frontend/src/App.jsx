import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import LockScreen from "./LockScreen.jsx";
import SetPinScreen from "./SetPinScreen.jsx";
import ChatWindow from "./ChatWindow.jsx";
import SignupScreen from "./SignupScreen.jsx";
import ContactList from "./ContactList.jsx";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [user, setUser] = useState(null);
  const [unlocked, setUnlocked] = useState(false);
  const [socket, setSocket] = useState(null);
  const [chatId, setChatId] = useState(null);
  const [chatPartner, setChatPartner] = useState(null);
  const [authMode, setAuthMode] = useState("login"); // "login" | "signup"

  function connectSocket(tok) {
    setSocket(io(API, { auth: { token: tok } }));
  }

  useEffect(() => {
  if (!token) return;

  const s = io(API, {
    auth: { token },
  });

  setSocket(s);

  return () => {
    s.disconnect();
  };
}, [token]);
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
    } else {
      return data.error || "login failed";
    }
  }

  async function signup(username, password) {
    const r = await fetch(`${API}/api/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await r.json();
    if (data.token) {
      localStorage.setItem("token", data.token);
setToken(data.token);
setUser(data.user);
    } else {
      return data.error || "signup failed";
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

  async function setPin(pin) {
    const r = await fetch(`${API}/api/set-pin`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ pin }),
    });
    const data = await r.json();
    if (data.ok) {
      setUser((u) => ({ ...u, hasPin: true }));
      setUnlocked(true);
      return true;
    }
    return false;
  }

  function openChat(id, partner) {
    setChatId(id);
    setChatPartner(partner);
  }

  function backToContacts() {
    setChatId(null);
    setChatPartner(null);
  }

  if (!token) {
    return authMode === "login" ? (
      <LoginScreen onLogin={login} onSwitchToSignup={() => setAuthMode("signup")} />
    ) : (
      <SignupScreen onSignup={signup} onSwitchToLogin={() => setAuthMode("login")} />
    );
  }

  if (user && !user.hasPin) return <SetPinScreen onSetPin={setPin} />;
  if (!unlocked) return <LockScreen onUnlock={() => setUnlocked(true)} verifyPin={verifyPin} />;

  if (chatId && socket)
    return (
      <ChatWindow
        socket={socket}
        chatId={chatId}
        myId={user?.id}
        partnerName={chatPartner?.username}
        onBack={backToContacts}
        initialMessages={[]}
      />
    );

  return <ContactList token={token} apiUrl={API} onOpenChat={openChat} />;
}

function LoginScreen({ onLogin, onSwitchToSignup }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    const err = await onLogin(u, p);
    if (err) setError(err);
  }

  return (
    <div className="h-screen flex flex-col items-center justify-center gap-3 bg-violet-50">
      <input placeholder="username" value={u} onChange={(e) => setU(e.target.value)}
        className="p-3 rounded-xl border w-64" />
      <input placeholder="password" type="password" value={p} onChange={(e) => setP(e.target.value)}
        className="p-3 rounded-xl border w-64" onKeyDown={(e) => e.key === "Enter" && submit()} />
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <button onClick={submit} className="px-6 py-2 rounded-full bg-violet-400 text-white">
        Log in
      </button>
      <button onClick={onSwitchToSignup} className="text-sm text-violet-500 underline">
        no account? sign up
      </button>
    </div>
  );
}
