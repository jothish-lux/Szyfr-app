import React, { useState } from "react";

export default function SetPinScreen({ onSetPin }) {
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [stage, setStage] = useState("enter"); // "enter" | "confirm"
  const [error, setError] = useState("");

  function handleFirstEntry() {
    if (pin.length < 4 || pin.length > 6) {
      setError("PIN must be 4-6 digits");
      return;
    }
    setError("");
    setStage("confirm");
  }

  async function handleConfirm() {
    if (confirmPin !== pin) {
      setError("PINs don't match");
      setConfirmPin("");
      return;
    }
    setError("");
    const ok = await onSetPin(pin);
    if (!ok) {
      setError("something went wrong, try again");
      setStage("enter");
      setPin("");
      setConfirmPin("");
    }
  }

  function goBack() {
    setStage("enter");
    setConfirmPin("");
    setError("");
  }

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-gradient-to-b from-violet-50 to-pink-50">
      <div className="text-5xl mb-6">🔐</div>
      <p className="text-gray-500 mb-4">
        {stage === "enter" ? "Create a PIN to lock your app" : "Confirm your PIN"}
      </p>
      {stage === "enter" ? (
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && handleFirstEntry()}
          className={`text-center text-2xl tracking-widest w-40 p-3 rounded-2xl border-2 outline-none
            ${error ? "border-red-300" : "border-violet-200"}`}
          autoFocus
        />
      ) : (
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={confirmPin}
          onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && handleConfirm()}
          className={`text-center text-2xl tracking-widest w-40 p-3 rounded-2xl border-2 outline-none
            ${error ? "border-red-300" : "border-violet-200"}`}
          autoFocus
        />
      )}
      {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
      <button
        onClick={stage === "enter" ? handleFirstEntry : handleConfirm}
        className="mt-5 px-6 py-2 rounded-full bg-violet-400 text-white font-medium hover:bg-violet-500 transition"
      >
        {stage === "enter" ? "Next" : "Set PIN"}
      </button>
      {stage === "confirm" && (
        <button onClick={goBack} className="mt-3 text-sm text-violet-500 underline">
          back
        </button>
      )}
    </div>
  );
}
