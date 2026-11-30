"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useUserId } from "@/hooks/useUserId";
import { useJournalEntry } from "@/hooks/useJournalEntry";
import { useContextSuggestions } from "@/hooks/useContextSuggestions";
import ContextSection from "@/components/journal/ContextSection";
import EntryTitleInput from "@/components/journal/EntryTitleInput";
import VoiceInput from "@/components/journal/VoiceInput";
import { useSpeechRecognition, appendTranscript } from "@/hooks/useSpeechRecognition";
import MoodEmoji from "@/components/ui/MoodEmoji";
import { checkInColors } from "@/lib/moodConfig";
import { MOODS, type MoodType, type ReflectPayload } from "@/types";

// ── Small mood selector shown at top of Journal tab ───────────────────────────
const MOOD_OPTIONS: MoodType[] = MOODS;

const GUIDED_PROMPTS: Record<string, string> = {
  Anxious:     "What is making you feel anxious right now?",
  Overwhelmed: "What feels like too much to handle right now?",
  Calm:        "What helped you feel calm today?",
  Sad:         "What's been weighing on your mind?",
  Energetic:   "What's driving your energy today?",
  Hopeful:     "What are you looking forward to?",
  Happy:       "What made today feel good?",
  Angry:       "What is making you angry right now?",
};

interface Props {
  /** null when there is nothing to reflect on (empty entry) */
  onReflect: (payload: ReflectPayload | null) => void;
}

export default function JournalView({ onReflect }: Props) {
  const userId = useUserId();
  const { saveEntry, saving, error } = useJournalEntry();

  const [mood, setMood] = useState<MoodType>("Anxious");
  const [title, setTitle] = useState("Feeling Anxious today");
  const [content, setContent] = useState("");
  const [contexts, setContexts] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { suggestions, loading: suggesting } = useContextSuggestions(content);

  // Voice-to-text: finalized phrases are appended to the entry
  const speech = useSpeechRecognition({
    onFinal: (phrase) => setContent((prev) => appendTranscript(prev, phrase)),
  });
  // While speaking, show the not-yet-final words inline as a live preview
  const displayText = speech.interim ? appendTranscript(content, speech.interim) : content;

  const now = new Date().toLocaleString("en-US", {
    month: "long", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  });

  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) { ta.style.height = "auto"; ta.style.height = `${ta.scrollHeight}px`; }
  }, [displayText]);

  function selectMood(m: MoodType) {
    setMood(m);
    setTitle(`Feeling ${m} today`);
  }

  async function handleReflect() {
    if (!userId) return;
    // Include words still being dictated, then end the session
    const text = displayText;
    speech.stop();
    if (!text.trim()) { onReflect(null); return; }

    const entry = await saveEntry({ title, content: text, mood, tags: contexts, userId });
    if (entry) onReflect({ entryId: entry.id, entryText: text, mood, contexts });
  }

  return (
    <div className="flex flex-col min-h-dvh bg-cream pb-20 safe-top">

      {/* Header */}
      <header className="flex items-center justify-between px-5 py-3">
        <h1 className="font-serif text-[22px] text-gray-900">Write a note</h1>
        <button aria-label="More options" className="p-1">
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-gray-400">
            <circle cx="5" cy="12" r="1.5" />
            <circle cx="12" cy="12" r="1.5" />
            <circle cx="19" cy="12" r="1.5" />
          </svg>
        </button>
      </header>

      {/* Mood selector strip */}
      <div className="px-5 pb-3">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-2">
          Select emotion
        </p>
        {/* 4 × 2: eight chips in one row would be ~37px each — too small to tap or label */}
        <div className="grid grid-cols-4 gap-x-2 gap-y-2.5" role="radiogroup" aria-label="Select emotion">
          {MOOD_OPTIONS.map((id) => {
            const active = mood === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => selectMood(id)}
                // min-w-0: equal columns even though "Overwhelmed" is wider than its column
                className="group min-w-0 flex flex-col items-center gap-1"
              >
                <span
                  className={cn(
                    "w-full flex items-center justify-center py-1.5 rounded-2xl border-2 transition-all duration-200 ease-out",
                    active ? "-translate-y-0.5" : "border-transparent bg-white/50 group-hover:bg-white/80"
                  )}
                  // Selected chip takes the mood's own pastel + a softened version of its label color
                  style={
                    active
                      ? {
                          backgroundColor: checkInColors(id).bg,
                          borderColor: `${checkInColors(id).text}99`,
                          boxShadow: `0 4px 12px -2px ${checkInColors(id).text}40`,
                        }
                      : undefined
                  }
                >
                  <MoodEmoji
                    mood={id}
                    priority
                    className={cn(
                      "w-9 h-9 transition-all duration-200",
                      // toned down until picked; vivid + slightly bigger when picked
                      active ? "scale-105 opacity-100 saturate-100" : "opacity-55 saturate-[0.35]"
                    )}
                  />
                </span>
                {/*
                  One line, never clipped: the label is centered and allowed to extend a few px
                  past its column. Neighbors (Anxious, Calm) are short, so nothing overlaps.
                */}
                <span
                  className={cn(
                    "text-[10px] max-[359px]:text-[9px] leading-none tracking-tight whitespace-nowrap transition-colors duration-200",
                    active ? "font-semibold" : "text-gray-400"
                  )}
                  style={active ? { color: checkInColors(id).text } : undefined}
                >
                  {id}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-gray-100 mx-5" />

      {/* Write area */}
      <main className="flex-1 px-5 pt-4 overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs text-gray-400">{now}</p>
          <span className="text-xs text-gray-400">{saving ? "Saving..." : "Draft saved"}</span>
        </div>

        <EntryTitleInput value={title} onChange={setTitle} />

        {/* Guided prompt */}
        <div
          className="rounded-2xl px-4 py-3 mb-4 transition-colors duration-200"
          style={{ backgroundColor: checkInColors(mood).bg }}
        >
          <p
            className="text-[11px] font-semibold uppercase tracking-widest mb-1 transition-colors duration-200"
            style={{ color: checkInColors(mood).text }}
          >
            {mood.toUpperCase()} CHECK-IN
          </p>
          <motion.p
            key={mood}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-gray-800"
          >
            {GUIDED_PROMPTS[mood]}
          </motion.p>
        </div>

        <textarea
          ref={textareaRef}
          value={displayText}
          onChange={(e) => setContent(e.target.value)}
          readOnly={speech.listening} // typing during dictation would fight the live transcript
          placeholder={speech.listening ? "Listening..." : "Start writing..."}
          aria-label="Journal entry"
          className="w-full text-[15px] text-gray-700 bg-transparent border-none outline-none resize-none leading-relaxed min-h-[100px]"
        />

        <VoiceInput
          supported={speech.supported}
          listening={speech.listening}
          elapsed={speech.elapsed}
          error={speech.error}
          onToggle={speech.toggle}
        />

        <ContextSection
          contexts={contexts}
          onChange={setContexts}
          suggestions={suggestions}
          loadingSuggestions={suggesting}
        />

        {error && <p className="text-xs text-red-500 mb-3">{error}</p>}

        <button
          onClick={handleReflect}
          disabled={saving || !userId}
          className="w-full bg-green-deep text-white text-base font-medium py-4 rounded-full hover:opacity-90 active:scale-[0.98] disabled:opacity-50 transition-opacity"
        >
          {saving ? "Saving..." : "Reflect"}
        </button>
      </main>
    </div>
  );
}
