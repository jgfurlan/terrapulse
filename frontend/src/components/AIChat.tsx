'use client';

import { useEffect, useRef, useState } from 'react';
import { Bot, History, Loader2, Send, ShieldCheck, User } from 'lucide-react';
import { getStaticCassettes, runStaticReplayChat } from '@/lib/staticEngine';
import type { AlertCitation, ChatApiResponse, ToolCallTrace } from '@/types/terrapulse';

interface AIChatProps {
  onSelectAlert: (alertId: number) => void;
  isStaticMode?: boolean;
}

interface Message {
  id: number;
  sender: 'user' | 'ai';
  text: string;
  citations?: AlertCitation[];
  traceId?: string;
  provider?: string;
  toolCalls?: ToolCallTrace[];
  isReplay?: boolean;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const LIVE_SAMPLE_PROMPTS = [
  'List recent DETER deforestation alerts in PA',
  'Summarize total INPE alert area by state and source',
];

const RECORDED_PROMPTS = getStaticCassettes().map((c) => c.question);

export default function AIChat({ onSelectAlert, isStaticMode = false }: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      sender: 'ai',
      text: isStaticMode
        ? 'Pick a recorded benchmark question below to replay saved results against the bundled INPE alerts.'
        : 'I am TerraPulse AI. I query real INPE DETER/PRODES PostGIS data using safe allowlisted tools and cite every alert ID used.',
      isReplay: isStaticMode,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length <= 1) return;
    const container = messagesContainerRef.current;
    const latest = lastMessageRef.current;
    if (!container || !latest) return;
    // Scroll only the chat container so the start of the newest message stays visible without moving the page.
    container.scrollTop = Math.max(0, latest.offsetTop - 8);
  }, [messages.length]);

  const samplePrompts = isStaticMode ? RECORDED_PROMPTS : LIVE_SAMPLE_PROMPTS;

  const sendMessage = async (overrideText?: string) => {
    const query = (overrideText ?? input).trim();
    if (!query || loading) return;

    const userMessage: Message = { id: Date.now(), sender: 'user', text: query };
    setMessages((prev) => [...prev, userMessage]);
    if (!overrideText) setInput('');

    if (isStaticMode) {
      const data = runStaticReplayChat(query);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: data.reply,
          citations: data.citations,
          traceId: data.trace_id,
          provider: `${data.provider}/${data.model}`,
          toolCalls: data.tool_calls,
          isReplay: true,
        },
      ]);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.detail || `HTTP ${response.status}`);
      }

      const data: ChatApiResponse = await response.json();
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: data.reply,
          citations: data.citations,
          traceId: data.trace_id,
          provider: `${data.provider}/${data.model}`,
          toolCalls: data.tool_calls,
        },
      ]);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Connection failed';
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: `Error reaching TerraPulse AI: ${detail}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-2xl overflow-hidden shadow-2xl">
      <div className="p-4 border-b border-slate-700/50 flex items-center gap-3 bg-gradient-to-r from-emerald-900/40 to-slate-900/40">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center border ${
            isStaticMode
              ? 'bg-amber-500/15 border-amber-500/30'
              : 'bg-emerald-500/20 border-emerald-500/30'
          }`}
        >
          {isStaticMode ? (
            <History className="w-5 h-5 text-amber-400" />
          ) : (
            <Bot className="w-5 h-5 text-emerald-400" />
          )}
        </div>
        <div className="min-w-0">
          <h2 className="font-semibold text-slate-100 text-sm">TerraPulse AI Agent</h2>
          {isStaticMode ? (
            <p
              data-testid="replay-only-notice"
              className="text-[11px] text-amber-300 leading-snug"
            >
              Recorded replay only — never a live AI response
            </p>
          ) : (
            <p className="text-[11px] text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              Grounded PostGIS Tools · Cited IDs
            </p>
          )}
        </div>
      </div>

      <div
        ref={messagesContainerRef}
        className="relative flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar"
      >
        {messages.map((msg, idx) => (
          <div
            key={msg.id}
            ref={idx === messages.length - 1 ? lastMessageRef : undefined}
            className={`flex gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border ${
                msg.sender === 'user'
                  ? 'bg-indigo-500/20 border-indigo-500/30 text-indigo-400'
                  : msg.isReplay
                    ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                    : 'bg-emerald-500/20 border-emerald-500/30 text-emerald-400'
              }`}
            >
              {msg.sender === 'user' ? (
                <User className="w-3.5 h-3.5" />
              ) : msg.isReplay ? (
                <History className="w-3.5 h-3.5" />
              ) : (
                <Bot className="w-3.5 h-3.5" />
              )}
            </div>

            <div
              className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed space-y-2 ${
                msg.sender === 'user'
                  ? 'bg-indigo-600/20 text-indigo-100 border border-indigo-500/20 rounded-tr-sm'
                  : 'bg-slate-800/70 text-slate-200 border border-slate-700/50 rounded-tl-sm'
              }`}
            >
              {msg.sender === 'ai' && msg.isReplay && msg.traceId && (
                <span className="inline-block px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-medium text-amber-300">
                  Recorded replay
                </span>
              )}

              <div className="whitespace-pre-line">{msg.text}</div>

              {msg.citations && msg.citations.length > 0 && (
                <div className="pt-1.5 border-t border-slate-700/60 flex flex-wrap gap-1.5">
                  {msg.citations.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectAlert(c.id)}
                      className="px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] transition-colors"
                      title={`Focus alert #${c.id} on map`}
                    >
                      #{c.id} {c.state} · {c.source} · {c.area_km2.toFixed(2)}km²
                    </button>
                  ))}
                </div>
              )}

              {msg.traceId && (
                <details className="text-[10px] text-slate-400 pt-1">
                  <summary className="cursor-pointer hover:text-slate-300">
                    Trace {msg.isReplay ? msg.traceId : msg.traceId.slice(0, 8)} ·{' '}
                    {msg.toolCalls?.length ?? 0} tool call(s)
                  </summary>
                  <div className="mt-1 font-mono bg-slate-950/70 rounded p-1.5 space-y-1">
                    <div>provider: {msg.provider}</div>
                    {msg.toolCalls?.map((tc, idx) => (
                      <div key={idx}>
                        {tc.name}({JSON.stringify(tc.arguments)}) → {tc.result_count} ({tc.status})
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex gap-2.5 flex-row">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="p-3 rounded-2xl bg-slate-800/60 text-slate-200 border border-slate-700/50 rounded-tl-sm flex items-center gap-2 text-xs">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              <span className="text-slate-400">Querying PostGIS tools...</span>
            </div>
          </div>
        )}
      </div>

      <div className="px-3 pb-2 flex flex-wrap gap-1.5 max-h-36 lg:max-h-none overflow-y-auto custom-scrollbar">
        {samplePrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => sendMessage(prompt)}
            disabled={loading}
            className="text-left text-[10px] leading-snug whitespace-normal px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700/60 text-slate-300 transition-colors max-w-full"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="p-3 border-t border-slate-700/50 bg-slate-900/40">
        <div className="flex gap-2">
          <input
            type="text"
            aria-label={isStaticMode ? 'Run a recorded benchmark query' : 'Ask TerraPulse AI'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder={
              isStaticMode
                ? 'Pick a question above'
                : 'Ask about DETER/PRODES alerts...'
            }
            className="flex-1 bg-slate-800/50 border border-slate-700/50 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all placeholder:text-slate-500"
          />
          <button
            type="button"
            aria-label="Send chat message"
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white p-2 rounded-xl transition-colors flex items-center justify-center w-9 h-9"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
