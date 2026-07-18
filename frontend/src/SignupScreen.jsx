import React, { useState } from "react";

export default function SignupScreen({ onSignup, onSwitchToLogin }) {
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [p2, setP2] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    setError("");
    if (u.trim().length < 3) return setError("username too short");
    if (p.length < 6) return setError("password too short (min 6)");
    if (p !== p2) return setError("passwords don't match");
    const err = await onSignup(u, p);
    if (err) setError(err);
  }

  return (
    <div className="h-screen flex flex-col items-center justify-center gap-3 bg-violet-50">
      <input
        placeholder="username"
        value={u}
        onChange={(e) => setU(e.target.value)}
        className="p-3 rounded-xl border w-64"
      />
      <input
        placeholder="password"
        type="password"
        value={p}
        onChange={(e) => setP(e.target.value)}
        className="p-3 rounded-xl border w-64"
      />
      <input
        placeholder="confirm password"
        type="password"
        value={p2}
        onChange={(e) => setP2(e.target.value)}
        className="p-3 rounded-xl border w-64"
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <button onClick={submit} className="px-6 py-2 rounded-full bg-violet-400 text-white">
        Sign up
      </button>
      <button onClick={onSwitchToLogin} className="text-sm text-violet-500 underline">
        already have account? log in
      </button>
    </div>
  );
}
