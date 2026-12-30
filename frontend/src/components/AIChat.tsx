'use client';

import { useEffect, useRef, useState } from 'react';
import { getStaticCassettes, runStaticReplayChat } from '@/lib/staticEngine';
import type { AlertCitation, ChatApiResponse, ToolCallTrace } from '@/types/terrapulse';

interface AIChatProps {
  onSelectAlert: (alertId: number) => void;
  isStaticMode?: boolean;
  bundledAlertCount?: number;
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

export default function AIChat({
  onSelectAlert,
  isStaticMode = false,
  bundledAlertCount = 0,
}: AIChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      sender: 'ai',
      text: isStaticMode
        ? `Pick one of the ${RECORDED_PROMPTS.length} recorded benchmark queries below to replay saved results against the ${bundledAlertCount} bundled INPE polygons.`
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
    <section
      className="tp-pane tp-pane-chat"
      aria-label="TerraPulse AI agent"
      data-empty={messages.length <= 1}
    >
      <div className="tp-pane-head tp-chat-head">
        <div>
          <h2>TerraPulse AI agent</h2>
          {isStaticMode ? (
            <p className="tp-chat-sub tp-chat-sub-replay" data-testid="replay-only-notice">
              Recorded replay only — never a live AI response
            </p>
          ) : (
            <p className="tp-chat-sub tp-chat-sub-live">Grounded PostGIS tools · Cited alert IDs</p>
          )}
        </div>
      </div>

      <div ref={messagesContainerRef} className="tp-messages" data-testid="chat-messages">
        {messages.map((msg, idx) => (
          <div
            key={msg.id}
            ref={idx === messages.length - 1 ? lastMessageRef : undefined}
            className={`tp-msg ${msg.sender === 'user' ? 'tp-msg-user' : 'tp-msg-ai'}`}
          >
            {msg.sender === 'ai' && msg.isReplay && msg.traceId && (
              <span className="tp-replay-tag">Recorded replay</span>
            )}

            <div className="tp-msg-text">{msg.text}</div>

            {msg.citations && msg.citations.length > 0 && (
              <div className="tp-citations">
                {msg.citations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="tp-citation tp-mono"
                    onClick={() => onSelectAlert(c.id)}
                    title={`Focus alert #${c.id} on map`}
                  >
                    #{c.id} {c.state} · {c.source} · {c.area_km2.toFixed(2)}km²
                  </button>
                ))}
              </div>
            )}

            {msg.traceId && (
              <details className="tp-trace">
                <summary className="tp-mono">
                  Trace {msg.isReplay ? msg.traceId : msg.traceId.slice(0, 8)} ·{' '}
                  {msg.toolCalls?.length ?? 0} tool call(s)
                </summary>
                <div className="tp-trace-body tp-mono">
                  <div>provider: {msg.provider}</div>
                  {msg.toolCalls?.map((tc, tcIdx) => (
                    <div key={tcIdx}>
                      {tc.name}({JSON.stringify(tc.arguments)}) → {tc.result_count} ({tc.status})
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        ))}

        {loading && (
          <div className="tp-msg tp-msg-ai tp-msg-pending" role="status">
            <i className="tp-spinner" aria-hidden="true" />
            Querying PostGIS tools…
          </div>
        )}
      </div>

      <div className="tp-prompts" role="group" aria-label="Suggested questions">
        {samplePrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="tp-chip"
            onClick={() => sendMessage(prompt)}
            disabled={loading}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form
        className="tp-chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
      >
        <input
          type="text"
          aria-label={isStaticMode ? 'Run a recorded benchmark query' : 'Ask TerraPulse AI'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isStaticMode ? 'Pick a question above (or type to test)…' : 'Ask about DETER/PRODES alerts…'
          }
        />
        <button type="submit" className="tp-send" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </section>
  );
}
