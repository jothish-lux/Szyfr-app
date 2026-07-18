import React, { useState, useEffect, useRef } from "react";

export default function ContactList({ token, apiUrl, onOpenChat }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const debounceRef = useRef(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setResults([]);
      return;
    }
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function search(q) {
    setLoading(true);
    setError("");
    try {
      const r = await fetch(`${apiUrl}/api/users/search?q=${encodeURIComponent(q)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await r.json();
      setResults(Array.isArray(data) ? data : []);
    } catch (e) {
      setError("search failed, try again");
    }
    setLoading(false);
  }

  async function openChat(otherUser) {
    setError("");
    try {
      const r = await fetch(`${apiUrl}/api/chats/open`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ otherUserId: otherUser.id }),
      });
      const chat = await r.json();
      if (chat.id) {
        onOpenChat(chat.id, otherUser);
      } else {
        setError("couldn't open chat, try again");
      }
    } catch (e) {
      setError("couldn't open chat, try again");
    }
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-b from-violet-50 to-pink-50">
      <div className="p-4 bg-white/70 backdrop-blur">
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="search username..."
          className="w-full p-3 rounded-full border border-violet-200 outline-none"
        />
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {loading && <p className="text-gray-400 text-sm text-center">searching...</p>}
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        {!loading && query.trim() && results.length === 0 && !error && (
          <p className="text-gray-400 text-sm text-center">no users found</p>
        )}
        {!query.trim() && (
          <p className="text-gray-400 text-sm text-center mt-8">
            search a username to start a chat
          </p>
        )}
        {results.map((u) => (
          <button
            key={u.id}
            onClick={() => openChat(u)}
            className="w-full text-left p-3 rounded-2xl bg-white shadow-sm hover:bg-violet-50 transition flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-full bg-violet-300 text-white flex items-center justify-center font-medium">
              {u.username[0]?.toUpperCase()}
            </div>
            <span className="font-medium text-gray-700">{u.username}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
