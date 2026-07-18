import React, { useState } from "react";

export default function LockScreen({ onUnlock, verifyPin }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  async function submit() {
    const ok = await verifyPin(pin);
    if (ok) onUnlock();
    else {
      setError(true);
      setPin("");
    }
  }

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-gradient-to-b from-violet-50 to-pink-50">
      <div className="text-5xl mb-6">🔒</div>
      <p className="text-gray-500 mb-4">Enter PIN to unlock</p>
      <input
        type="password"
        inputMode="numeric"
        maxLength={6}
        value={pin}
        onChange={(e) => setPin(e.target.value)}
        className={`text-center text-2xl tracking-widest w-40 p-3 rounded-2xl border-2 outline-none
          ${error ? "border-red-300" : "border-violet-200"}`}
        autoFocus
      />
      <button
        onClick={submit}
        className="mt-5 px-6 py-2 rounded-full bg-violet-400 text-white font-medium hover:bg-violet-500 transition"
      >
        Unlock
      </button>
      {error && <p className="text-red-400 text-sm mt-2">Wrong PIN, try again</p>}
    </div>
  );
}
