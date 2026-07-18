import React, { useEffect, useRef, useState } from "react";

export default function ChatWindow({ socket, chatId, myId, partnerName, onBack, initialMessages }) {
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    socket.emit("join_chat", chatId);
    const onNew = (msg) => msg.chat_id === chatId && setMessages((m) => [...m, msg]);
    const onRevealed = ({ messageId }) =>
      setMessages((m) => m.map((x) => (x.id === messageId ? { ...x, media_hidden: false } : x)));
    socket.on("new_message", onNew);
    socket.on("media_revealed", onRevealed);

    // *** this is the "chat = 0 for me on close" feature ***
    const leave = () => socket.emit("leave_chat", { chatId });
    window.addEventListener("beforeunload", leave);

    return () => {
      socket.off("new_message", onNew);
      socket.off("media_revealed", onRevealed);
      window.removeEventListener("beforeunload", leave);
      leave(); // also fires on component unmount / route change
    };
  }, [chatId]);

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

  function send() {
    if (!text.trim()) return;
    socket.emit("send_message", { chatId, content: text });
    setText("");
  }

  function reveal(messageId) {
    socket.emit("reveal_media", { messageId });
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-b from-pink-50 to-violet-50">
      <div className="flex items-center gap-3 p-3 bg-white/70 backdrop-blur border-b border-violet-100">
        {onBack && (
          <button
            onClick={onBack}
            className="text-violet-500 text-xl leading-none px-1"
            aria-label="back"
          >
            ←
          </button>
        )}
        <div className="w-8 h-8 rounded-full bg-violet-300 text-white flex items-center justify-center text-sm font-medium">
          {partnerName?.[0]?.toUpperCase() || "?"}
        </div>
        <span className="font-medium text-gray-700">{partnerName || "chat"}</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[70%] p-3 rounded-2xl shadow-sm ${
              m.sender_id === myId
                ? "ml-auto bg-violet-300 text-white rounded-br-sm"
                : "bg-white rounded-bl-sm"
            }`}
          >
            {m.content && <p>{m.content}</p>}
            {m.media_url && m.media_hidden && (
              <button
                onClick={() => reveal(m.id)}
                className="text-xs italic underline opacity-80"
              >
                hidden {m.media_type} — tap to reveal
              </button>
            )}
            {m.media_url && !m.media_hidden && m.media_type === "image" && (
              <img src={m.media_url} className="rounded-xl mt-1 max-w-full" />
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <div className="flex gap-2 p-3 bg-white/70 backdrop-blur">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Message..."
          className="flex-1 rounded-full px-4 py-2 border border-violet-200 outline-none"
        />
        <button
          onClick={send}
          className="px-5 py-2 rounded-full bg-violet-400 text-white font-medium"
        >
          Send
        </button>
      </div>
    </div>
  );
}
