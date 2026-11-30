"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PSYCHOLOGY_FACTS, type PsychologyFact } from "@/data/psychologyFacts";

interface Props {
  /** Set to true when the server response has arrived */
  done: boolean;
  /** Called once the bar has visibly reached 100% */
  onFinished: () => void;
}

/**
 * The request is a single round-trip (no streaming), so the server can't report
 * real stages. Progress follows an ease-out curve tuned to the typical ~18s
 * response, caps at 95% while waiting, and jumps to 100% when the answer lands.
 */
const CAP = 95;
const TAU_MS = 7000; // ~73% at 9s, ~88% at 15s, ~93% at 19s
const FINISH_MS = 350;

const STAGES = [
  { upTo: 30, label: "Analyzing your entry context..." },
  { upTo: 70, label: "Searching psychology archives (RAG)..." },
  { upTo: 100, label: "Formulating tailored reflection..." },
];

function stageFor(pct: number) {
  return STAGES.find((s) => pct <= s.upTo) ?? STAGES[STAGES.length - 1];
}

export default function ReflectLoader({ done, onFinished }: Props) {
  const reduceMotion = useReducedMotion();
  const [pct, setPct] = useState(0);
  const startRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  // ── Progress ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (done) return;
    let raf = 0;
    const tick = (now: number) => {
      startRef.current ??= now;
      const elapsed = now - startRef.current;
      setPct(CAP * (1 - Math.exp(-elapsed / TAU_MS)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [done]);

  useEffect(() => {
    if (!done || finishedRef.current) return;
    finishedRef.current = true;
    setPct(100);
    const id = setTimeout(onFinished, reduceMotion ? 0 : FINISH_MS);
    return () => clearTimeout(id);
  }, [done, onFinished, reduceMotion]);

  const shown = Math.round(pct);
  const stage = done ? STAGES[STAGES.length - 1] : stageFor(shown);

  return (
    <div className="space-y-4" aria-busy={!done}>
      {/* Progress */}
      <div className="bg-white rounded-3xl px-4 pt-4 pb-4 shadow-sm">
        <div className="flex items-baseline justify-between gap-3 mb-2.5">
          <div className="relative h-5 flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={stage.label}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 text-[13px] text-gray-600 truncate"
                aria-live="polite"
              >
                {stage.label}
              </motion.p>
            </AnimatePresence>
          </div>
          <span className="font-mono text-[13px] tabular-nums text-gray-900">{shown}%</span>
        </div>

        <div
          role="progressbar"
          aria-label="Generating your reflection"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={shown}
          className="h-2 rounded-full bg-cream overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-green-deep"
            style={{
              width: `${pct}%`,
              // rAF drives the fill smoothly; only the final jump to 100% gets a transition
              transition: done && !reduceMotion ? `width ${FINISH_MS}ms ease-out` : "none",
            }}
          />
        </div>

        {/* Stage markers */}
        <ol className="mt-2.5 grid grid-cols-3 gap-2" aria-hidden="true">
          {["Context", "Library", "Reflection"].map((name, i) => {
            const reached = done || shown > (i === 0 ? 0 : STAGES[i - 1].upTo);
            return (
              <li key={name} className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${reached ? "bg-green-deep" : "bg-gray-200"}`}
                />
                <span className={`text-[10px] uppercase tracking-widest transition-colors duration-300 ${reached ? "text-gray-600" : "text-gray-300"}`}>
                  {name}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <FactCard />
    </div>
  );
}

// ── Did you know: one random fact per loading screen ──────────────────────────

const LAST_FACT_KEY = "hl_journal_last_fact";

/** Random index, never the same as the one shown on the previous loading screen */
function pickFactIndex(): number {
  const n = PSYCHOLOGY_FACTS.length;
  let last = -1;
  try {
    last = Number(sessionStorage.getItem(LAST_FACT_KEY) ?? -1);
  } catch {
    // storage unavailable (private mode etc.) — a plain random pick is fine
  }
  // Draw from the other n-1 facts, then shift past the last one
  let i = Math.floor(Math.random() * (last >= 0 && last < n ? n - 1 : n));
  if (last >= 0 && last < n && i >= last) i++;
  try {
    sessionStorage.setItem(LAST_FACT_KEY, String(i));
  } catch {
    /* ignore */
  }
  return i;
}

function FactCard() {
  const reduceMotion = useReducedMotion();
  // Picked on mount (client only), so server and client render the same empty card first
  const [fact, setFact] = useState<PsychologyFact | null>(null);

  useEffect(() => {
    setFact(PSYCHOLOGY_FACTS[pickFactIndex()]);
  }, []);

  return (
    <aside
      aria-label="Did you know"
      className="rounded-3xl border border-black/5 bg-yellow-card px-4 pt-3.5 pb-4"
    >
      <p className="flex items-center gap-1.5 mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-yellow-800/70">
        <IconLightbulb className="w-3.5 h-3.5" />
        Did you know
      </p>

      {/* Min height reserves space so the card doesn't grow when the fact appears */}
      <div className="min-h-[88px]">
        {fact && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
          >
            <p className="font-serif text-[16px] leading-snug text-gray-800">{fact.text}</p>
            <p className="mt-2 text-[11px] text-gray-500">{fact.source}</p>
          </motion.div>
        )}
      </div>
    </aside>
  );
}

const lineIcon = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const IconLightbulb = ({ className }: { className?: string }) => (
  <svg {...lineIcon} className={className}>
    <path d="M9 18h6M10 22h4" />
    <path d="M12 2a7 7 0 00-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0012 2z" />
  </svg>
);
