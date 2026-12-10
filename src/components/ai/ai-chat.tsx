"use client";

import * as React from "react";
import { Sparkles, Send, Loader2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { AI_ENABLED } from "@/lib/ai-flag";

type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
};

export function AiChat({ examples, compact = false }: { examples: string[]; compact?: boolean }) {
  if (!AI_ENABLED) return <AiComingSoon compact={compact} />;
  return <AiChatLive examples={examples} compact={compact} />;
}

function AiComingSoon({ compact }: { compact: boolean }) {
  return (
    <div className={cn("h-full flex flex-col items-center justify-center text-center", compact ? "p-6" : "p-10")}>
      <div className="h-14 w-14 rounded-2xl bg-secondary/10 text-secondary flex items-center justify-center mb-4">
        <Sparkles className="h-7 w-7" />
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary/10 text-secondary px-3 py-1 text-xs font-semibold mb-3">
        <Clock className="h-3.5 w-3.5" /> Coming soon
      </span>
      <h2 className="text-lg font-semibold text-foreground">ClassLane AI is on its way</h2>
      <p className="mt-2 max-w-sm text-sm text-muted">
        Soon you&apos;ll be able to ask ClassLane AI about lessons, marks, mistakes, and payments. We&apos;ll let you know
        as soon as it&apos;s ready.
      </p>
    </div>
  );
}

function AiChatLive({ examples, compact }: { examples: string[]; compact: boolean }) {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    fetch("/api/ai/chat")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.messages)) {
          setMessages(
            data.messages.map((m: { id: number; role: "USER" | "ASSISTANT"; content: string }) => ({
              id: String(m.id),
              role: m.role,
              content: m.content,
            }))
          );
        }
      })
      .finally(() => setLoaded(true));
  }, []);

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, role: "USER", content: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { id: `local-${Date.now()}-a`, role: "ASSISTANT", content: data.reply ?? "Something went wrong." },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `local-${Date.now()}-a`, role: "ASSISTANT", content: "Network error. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className={cn("flex-1 overflow-y-auto space-y-3 p-4", compact && "p-3")}>
        {loaded && messages.length === 0 && (
          <div className="text-center py-8">
            <div className="mx-auto h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center mb-3">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground">Ask ClassLane AI</p>
            <p className="text-xs text-muted mt-1 mb-4">Try one of these:</p>
            <div className="flex flex-col gap-2 items-stretch max-w-xs mx-auto">
              {examples.map((ex) => (
                <button
                  key={ex}
                  onClick={() => send(ex)}
                  className="text-left text-sm px-3 py-2 rounded-lg border border-border bg-surface hover:bg-background transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.role === "USER" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap",
                m.role === "USER"
                  ? "bg-primary text-primary-foreground rounded-br-sm"
                  : "bg-background text-foreground rounded-bl-sm border border-border"
              )}
            >
              {m.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm px-3.5 py-2 text-sm bg-background border border-border text-muted flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking...
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="border-t border-border p-3 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask ClassLane AI..."
          className="flex-1 h-10 rounded-lg border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="h-10 w-10 shrink-0 rounded-lg bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50"
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
