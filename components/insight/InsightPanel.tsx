"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { KIND_LABEL } from "@/lib/knowledge";
import { getSettings } from "@/hooks/useSettings";
import ReflectLoader from "@/components/insight/ReflectLoader";
import type { BookChunk, BookInsight, InsightResponse, KnowledgeKind } from "@/types";

interface Props {
  entryId: string;
  /** Optional — when omitted, the server loads the entry from the DB */
  entryText?: string;
  mood?: string;
  contexts?: string[];
  /**
   * true  → fetch right away (stored feedback, or generate it — Reflect flow).
   * false → show a "Reflect with AI" button first (old entries without feedback).
   */
  loadOnMount?: boolean;
  /** Shows the closing CTA when provided */
  onWriteNewPerspective?: () => void;
}

// Dedupe concurrent requests (e.g. React StrictMode double effects in dev)
const inflight = new Map<string, Promise<InsightResponse>>();

async function fetchInsight(body: Record<string, unknown>, key: string): Promise<InsightResponse> {
  const existing = inflight.get(key);
  if (existing) return existing;

  const p = fetch("/api/insight", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
    .then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      return data as InsightResponse;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, p);
  return p;
}

// Accent per knowledge kind: highlight marker + speech bubble tint
const KIND_TINT: Record<KnowledgeKind, { mark: string; bubble: string; text: string }> = {
  pattern:   { mark: "#F6D9CB", bubble: "bg-peach-card", text: "text-orange-900/80" },
  technique: { mark: "#D5E7CC", bubble: "bg-green-card", text: "text-green-900/80" },
  principle: { mark: "#D3E1F0", bubble: "bg-blue-card",  text: "text-blue-900/80" },
};

type Phase = "idle" | "loading" | "ready" | "error";

export default function InsightPanel({
  entryId,
  entryText,
  mood,
  contexts,
  loadOnMount = true,
  onWriteNewPerspective,
}: Props) {
  const [phase, setPhase] = useState<Phase>(loadOnMount ? "loading" : "idle");
  const [data, setData] = useState<InsightResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Response has arrived; the loader fills to 100% and then hands over to the result
  const [arrived, setArrived] = useState(false);

  const load = useCallback(
    async (regenerate = false) => {
      setPhase("loading");
      setArrived(false);
      setError(null);
      try {
        const result = await fetchInsight(
          { entryId, entryText, mood, contexts, regenerate, tone: getSettings().feedbackTone },
          `${entryId}:${regenerate}`
        );
        setData(result);
        setArrived(true);
      } catch (err) {
        setError((err as Error).message);
        setPhase("error");
      }
    },
    // payload is fixed for the lifetime of this panel
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [entryId]
  );

  useEffect(() => {
    if (loadOnMount) load();
  }, [load, loadOnMount]);

  const showResult = useCallback(() => setPhase("ready"), []);

  const insight = data?.insights[0];

  return (
    <section aria-labelledby={`insight-${entryId}`} className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 id={`insight-${entryId}`} className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
          AI Insight
        </h3>
        {phase === "ready" && (
          <button
            type="button"
            onClick={() => load(true)}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600"
          >
            <IconRefresh className="w-3.5 h-3.5" />
            Regenerate
          </button>
        )}
      </div>

      {phase === "idle" && (
        <div className="bg-white rounded-2xl px-4 py-5 shadow-sm text-center">
          <p className="text-sm text-gray-600 mb-4">Find a perspective from the CBT library for this entry.</p>
          <button
            type="button"
            onClick={() => load()}
            className="px-5 py-2.5 rounded-full text-sm font-medium bg-green-deep text-white active:scale-[0.98] transition-transform"
          >
            Reflect with AI
          </button>
        </div>
      )}

      {phase === "loading" && <ReflectLoader done={arrived} onFinished={showResult} />}

      {phase === "error" && (
        <div className="bg-white rounded-2xl px-4 py-5 text-center shadow-sm" role="alert">
          <p className="text-sm text-gray-600 mb-3">{error}</p>
          <button onClick={() => load()} className="px-5 py-2 rounded-full text-sm font-medium bg-green-deep text-white">
            Try again
          </button>
        </div>
      )}

      {phase === "ready" && data && (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.07 } } }}
          className="space-y-4"
        >
          {data.safetyNote && (
            <Reveal>
              <div className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3.5" role="alert">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-rose-500 mb-1">
                  You don&apos;t have to go through this alone
                </p>
                <p className="text-sm text-gray-800 leading-relaxed">{data.safetyNote}</p>
              </div>
            </Reveal>
          )}

          {/* One-line summary */}
          <Reveal>
            <p className="font-serif italic text-[16px] leading-snug text-gray-700 border-l-2 border-green-deep/40 pl-3">
              {data.entrySummary}
            </p>
          </Reveal>

          {insight ? (
            <>
              <Reveal>
                <PrescriptionCard insight={insight} />
              </Reveal>
              {insight.reflectionQuestion && (
                <Reveal>
                  <ReflectionPrompt
                    entryId={entryId}
                    question={insight.reflectionQuestion}
                    initialAnswer={data.reflectionAnswer}
                  />
                </Reveal>
              )}
            </>
          ) : (
            <Reveal>
              <div className="bg-white/60 rounded-2xl px-4 py-4 text-center">
                <p className="text-sm text-gray-500">No closely matching passage in the library for this entry.</p>
                <p className="text-xs text-gray-400 mt-1">Adding a little more context can help.</p>
              </div>
            </Reveal>
          )}

          <Reveal>
            {onWriteNewPerspective && (
              <button
                onClick={onWriteNewPerspective}
                className="w-full bg-green-deep text-white text-[15px] font-medium py-3.5 rounded-full hover:opacity-90 active:scale-[0.98] transition-all mb-3"
              >
                Write a New Perspective
              </button>
            )}
            <p className="text-[11px] text-gray-400 text-center leading-relaxed">
              Prompts for self-reflection, not medical advice or diagnosis.
            </p>
          </Reveal>
        </motion.div>
      )}
    </section>
  );
}

// ── Prescription card: source + your words + pattern + author note ────────────

function PrescriptionCard({ insight }: { insight: BookInsight }) {
  const { chunk, kind, label, keyIdea, evidence, whyItRelates } = insight;
  const tint = KIND_TINT[kind];

  return (
    <article className="bg-white rounded-3xl shadow-sm overflow-hidden" aria-label={`${KIND_LABEL[kind]}: ${label}`}>
      <div className="px-4 pt-4 pb-4">
        <SourceBadge source={chunk.source} />

        {/* The user's own words — verified server-side to appear in the entry */}
        {evidence && (
          <figure className="mt-4">
            <figcaption className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1">
              In your words
            </figcaption>
            <blockquote className="font-serif text-[17px] leading-snug text-gray-800">
              <mark
                className="text-inherit px-0.5 rounded-sm [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
                style={{ background: `linear-gradient(transparent 55%, ${tint.mark} 55%)` }}
              >
                &ldquo;{evidence}&rdquo;
              </mark>
            </blockquote>
          </figure>
        )}

        {/* Pattern / technique / principle */}
        <div className="mt-4">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">{KIND_LABEL[kind]}</p>
          <h4 className="font-serif text-[22px] leading-tight text-gray-900 mt-0.5">{label}</h4>
          <p className="text-sm text-gray-600 leading-relaxed mt-1">{keyIdea}</p>
        </div>
      </div>

      {/* Author note */}
      <div className="flex items-start gap-2.5 px-4 py-3.5 border-t border-gray-100">
        <Monogram author={chunk.source.author} />
        <SpeechBubble text={whyItRelates} className={cn(tint.bubble, tint.text)} />
      </div>
    </article>
  );
}

function SourceBadge({ source }: { source: BookChunk["source"] }) {
  const title = source.title.split(":")[0].trim(); // "Feeling Good: The New Mood Therapy" → "Feeling Good"
  const chapter = source.chapter?.match(/chapter\s*(\d+)/i)?.[1];
  const location = [chapter ? `Ch.${chapter}` : null, source.page ? `p.${source.page}` : null]
    .filter(Boolean)
    .join(", ");

  return (
    <p
      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-cream px-2.5 py-1 text-[11px] text-gray-500"
      title={`${source.title} · ${source.author}${source.chapter ? ` · ${source.chapter}` : ""}`}
    >
      <IconBook className="w-3.5 h-3.5 shrink-0 text-gray-500" />
      <span className="truncate">
        <cite className="font-serif italic text-gray-700">{title}</cite>
        <span aria-hidden="true"> · </span>
        {source.author}
        {location && (
          <>
            <span aria-hidden="true"> · </span>
            <span className="font-mono text-[10px] tracking-tight">{location}</span>
          </>
        )}
      </span>
    </p>
  );
}

/** "David D. Burns" → "DB", "Dale Carnegie" → "DC" */
function initials(author: string): string {
  const words = author.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^[A-Z]\.?$/.test(w));
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => w[0].toUpperCase()).join("") || "?";
}

function Monogram({ author }: { author: string }) {
  return (
    <span
      className="w-9 h-9 shrink-0 rounded-full border border-gray-200 bg-cream flex items-center justify-center font-serif text-[13px] tracking-wide text-gray-700"
      title={author}
      aria-label={author}
      role="img"
    >
      {initials(author)}
    </span>
  );
}

/** Two lines by default; "More" appears only if the text actually overflows */
function SpeechBubble({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text, expanded]);

  return (
    <div className={cn("relative flex-1 min-w-0 rounded-2xl rounded-tl-md px-3 py-2", className)}>
      <p ref={ref} className={cn("text-[13px] leading-snug", !expanded && "line-clamp-2")}>
        {text}
      </p>
      {(overflows || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-0.5 text-[11px] font-medium underline underline-offset-2 opacity-70 hover:opacity-100"
          aria-expanded={expanded}
        >
          {expanded ? "Less" : "More"}
        </button>
      )}
    </div>
  );
}

// ── Reflection question + one-line answer ─────────────────────────────────────

function ReflectionPrompt({
  entryId,
  question,
  initialAnswer,
}: {
  entryId: string;
  question: string;
  initialAnswer: string | null;
}) {
  const [saved, setSaved] = useState<string | null>(initialAnswer);
  const [editing, setEditing] = useState(!initialAnswer);
  const [draft, setDraft] = useState(initialAnswer ?? "");
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const answer = draft.replace(/\s+/g, " ").trim();
    if (!answer || status === "saving") return;
    setStatus("saving");
    try {
      const res = await fetch("/api/insight", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId, answer }),
      });
      if (!res.ok) throw new Error();
      setSaved(answer);
      setEditing(false);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="bg-lavender-card rounded-3xl px-4 py-4">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-purple-500/80 mb-1.5">Reflect</p>
      <p className="font-serif text-[19px] leading-snug text-gray-900">{question}</p>

      <AnimatePresence mode="wait" initial={false}>
        {editing ? (
          <motion.form
            key="form"
            onSubmit={submit}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-3 flex items-center gap-2 rounded-full bg-white/80 pl-4 pr-1.5 py-1.5 ring-1 ring-black/5 focus-within:ring-purple-300"
          >
            <label htmlFor={`answer-${entryId}`} className="sr-only">Your answer</label>
            <span id={`answer-hint-${entryId}`} className="sr-only">
              Write counter-evidence, a balanced view, or one small step you can take today.
            </span>
            <input
              id={`answer-${entryId}`}
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={280}
              enterKeyHint="send"
              autoComplete="off"
              // Short enough to fit a ~256px field on a 390px phone without clipping;
              // the full hint is in the accessible label
              placeholder="Counter-evidence or one small step..."
              aria-describedby={`answer-hint-${entryId}`}
              className="flex-1 min-w-0 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400 placeholder:text-[13px]"
            />
            <button
              type="submit"
              disabled={!draft.trim() || status === "saving"}
              aria-label="Save answer"
              className="w-8 h-8 shrink-0 rounded-full bg-green-deep text-white flex items-center justify-center disabled:opacity-30 transition-opacity"
            >
              {status === "saving" ? (
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              ) : (
                <IconArrowUp className="w-4 h-4" />
              )}
            </button>
          </motion.form>
        ) : (
          <motion.div
            key="saved"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-3 flex items-start gap-2"
          >
            <IconCheck className="w-4 h-4 mt-0.5 shrink-0 text-green-deep" />
            <p className="flex-1 text-sm text-gray-700 leading-snug">{saved}</p>
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
              className="text-xs text-gray-500 underline underline-offset-2"
            >
              Edit
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {status === "error" && (
        <p className="text-xs text-red-500 mt-2" role="alert">Couldn&apos;t save. Please try again.</p>
      )}
    </div>
  );
}

// ── Small pieces ──────────────────────────────────────────────────────────────

function Reveal({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

// Minimal line icons (Lucide-style, 24px grid, 1.8 stroke) — no emoji anywhere
const lineIcon = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const IconBook = ({ className }: { className?: string }) => (
  <svg {...lineIcon} className={className}>
    <path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14z" />
    <path d="M4 19.5A2.5 2.5 0 006.5 22H20v-5" />
  </svg>
);
const IconRefresh = ({ className }: { className?: string }) => (
  <svg {...lineIcon} className={className}>
    <path d="M20 11a8 8 0 10-2.3 5.7M20 4v7h-7" />
  </svg>
);
const IconArrowUp = ({ className }: { className?: string }) => (
  <svg {...lineIcon} strokeWidth={2.2} className={className}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
);
const IconCheck = ({ className }: { className?: string }) => (
  <svg {...lineIcon} strokeWidth={2.2} className={className}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
