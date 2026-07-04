import { useState, useRef, useEffect } from "react";
import { askAssistant, SUGGESTED_QUESTIONS } from "../../services/logic/assistantService";

export default function AssistantPanel({ data }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages, thinking]);

  async function ask(question) {
    if (!question.trim() || thinking) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setThinking(true);
    const answer = await askAssistant(question, data);
    setMessages((m) => [...m, { role: "assistant", text: answer }]);
    setThinking(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2 z-50"
      >
        <span className="text-base">✦</span> Explain this card
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-5 w-96 bg-white rounded-xl border border-gray-200 shadow-2xl flex flex-col z-50" style={{ height: "480px" }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div>
          <p className="text-sm font-bold text-gray-800">✦ Card Assistant</p>
          <p className="text-xs text-gray-400">Read-only · explains, never decides</p>
        </div>
        <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 font-bold px-2">✕</button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div>
            <p className="text-xs text-gray-400 mb-2">
              Ask me about the scores, anomalies, EMI forecast or roadmap for{" "}
              <span className="font-semibold text-gray-600">{data.business.name}</span>.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="text-xs border border-blue-200 text-blue-700 hover:bg-blue-50 rounded-full px-3 py-1.5"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={`max-w-[85%] rounded-lg px-3.5 py-2.5 text-sm whitespace-pre-line ${
                m.role === "user" ? "bg-blue-700 text-white" : "bg-gray-100 text-gray-800"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg px-3.5 py-2.5 text-sm text-gray-400">Reading the card…</div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); ask(input); }}
        className="border-t border-gray-100 px-3 py-2.5 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about this card…"
          className="flex-1 text-sm border border-gray-200 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={thinking}
          className="bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold px-4 rounded-md"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
