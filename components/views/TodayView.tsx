"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { MoodType } from "@/types";

const MOODS: {
  id: MoodType;
  description: string;
  gradientClass: string;
}[] = [
  { id: "Anxious",     description: "Worried or on edge",    gradientClass: "mood-gradient-anxious" },
  { id: "Overwhelmed", description: "Too much at once",      gradientClass: "mood-gradient-overwhelmed" },
  { id: "Calm",        description: "Settled and at ease",   gradientClass: "mood-gradient-calm" },
  { id: "Sad",         description: "Low or heavy-hearted",  gradientClass: "mood-gradient-sad" },
  { id: "Energetic",   description: "Lively and motivated",  gradientClass: "mood-gradient-energetic" },
  { id: "Hopeful",     description: "Looking forward",       gradientClass: "mood-gradient-hopeful" },
  { id: "Happy",       description: "Light and joyful",      gradientClass: "mood-gradient-happy" },
  { id: "Angry",       description: "Frustrated or irritated", gradientClass: "mood-gradient-angry" },
];

interface Props {
  onMoodSelect: (mood: MoodType | "NotSure") => void;
}

export default function TodayView({ onMoodSelect }: Props) {
  const [selected, setSelected] = useState<MoodType | null>(null);

  const today = new Date()
    .toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
    .toUpperCase();

  return (
    <div className="flex flex-col min-h-dvh bg-cream pb-20 safe-top">
      <header className="px-5 py-3">
        <h1 className="font-serif text-[22px] text-gray-900">Mood check-in</h1>
      </header>

      {/* pb-24: the last card row can scroll fully clear of the sticky button */}
      <main className="flex-1 px-5 pt-1 pb-24">
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-1.5">{today}</p>
        <h2 className="font-serif text-[30px] leading-[1.15] text-gray-900">
          How are you feeling<br />right now?
        </h2>
        <p className="text-sm text-gray-500 mt-2 mb-5">A little space for every feeling.</p>

        {/* 2 × 4 mood grid — 2 columns keep names and descriptions readable at 390px */}
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Select your mood">
          {MOODS.map((mood, i) => (
            <MoodCard
              key={mood.id}
              {...mood}
              index={i}
              selected={selected === mood.id}
              onSelect={() => setSelected(mood.id)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => onMoodSelect("NotSure")}
          className="block mx-auto mt-4 text-sm text-gray-400 underline underline-offset-4 hover:text-gray-600"
        >
          Not sure how I feel
        </button>

        {/* Confirm — stays visible above the tab bar while scrolling */}
        <div className="sticky bottom-[84px] z-10 mt-4 -mx-5 px-5 pt-3 pb-2 bg-gradient-to-t from-cream via-cream/95 to-transparent">
          <motion.button
            type="button"
            disabled={!selected}
            onClick={() => selected && onMoodSelect(selected)}
            whileTap={selected ? { scale: 0.98 } : undefined}
            className={cn(
              "w-full py-4 rounded-full text-base font-medium transition-colors duration-300",
              selected ? "bg-green-deep text-white shadow-lg shadow-green-deep/20" : "bg-gray-200 text-gray-400"
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={selected ? "on" : "off"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="block"
              >
                {selected ? "This is how I feel" : "Choose a feeling"}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </main>
    </div>
  );
}

function MoodCard({
  id,
  description,
  gradientClass,
  index,
  selected,
  onSelect,
}: {
  id: MoodType;
  description: string;
  gradientClass: string;
  index: number;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={`${id}: ${description}`}
      onClick={onSelect}
      className={cn(
        "relative flex flex-col rounded-3xl border-2 p-2.5 pb-3 text-left transition-[border-color,box-shadow] duration-200",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-green-deep/40",
        gradientClass,
        selected ? "border-green-deep shadow-md" : "border-transparent"
      )}
    >
      {/* Character — transparent animated WebP straight on the pastel card */}
      <div className="relative w-full aspect-square">
        {/* soft floor shadow under the feet */}
        <span
          aria-hidden="true"
          className="absolute left-1/2 bottom-[7%] h-[9%] w-[52%] -translate-x-1/2 rounded-[50%] bg-black/15 blur-[6px]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element -- animated WebP: next/image would re-encode it */}
        <img
          src={`/characters/${id.toLowerCase()}.webp`}
          alt=""
          width={300}
          height={300}
          loading={index < 4 ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="relative w-full h-full object-contain select-none pointer-events-none"
        />
      </div>

      <span className="px-1.5 mt-1.5 text-[15px] font-semibold text-gray-800">{id}</span>
      <span className="px-1.5 text-xs text-gray-500 leading-snug">{description}</span>

      {selected && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-green-deep flex items-center justify-center"
          aria-hidden="true"
        >
          <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3">
            <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.span>
      )}
    </button>
  );
}
