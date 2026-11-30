"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

interface Props {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Entry title that wraps instead of clipping (e.g. "Feeling Overwhelmed today").
 * A single-line <input> can't wrap, so this is a 1-row textarea that grows to fit.
 * Titles stay one logical line: Enter and pasted newlines are not allowed.
 */
export default function EntryTitleInput({ value, onChange }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };

  // Before paint, so the title never flashes at the wrong height
  useIsomorphicLayoutEffect(fit, [value]);

  // Width changes (rotation, resize) and the serif web font loading both change wrapping
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/[\r\n]+/g, " "))}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.preventDefault();
      }}
      aria-label="Entry title"
      maxLength={120}
      className="block w-full resize-none overflow-hidden font-serif text-[22px] sm:text-2xl leading-tight break-words text-gray-900 bg-transparent border-none outline-none mb-4"
    />
  );
}
