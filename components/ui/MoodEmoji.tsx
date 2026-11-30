import Image from "next/image";
import { cn } from "@/lib/utils";

const EMOJI_SRC: Record<string, string> = {
  Anxious: "/emojis/anxious.png",
  Overwhelmed: "/emojis/overwhelmed.png",
  Calm: "/emojis/calm.png",
  Sad: "/emojis/sad.png",
  Energetic: "/emojis/energetic.png",
  Hopeful: "/emojis/hopeful.png",
  Happy: "/emojis/happy.png",
  Angry: "/emojis/angry.png",
};

interface Props {
  mood: string;
  /** Size + extra styles, e.g. "w-8 h-8" (default) */
  className?: string;
  priority?: boolean;
}

/**
 * 3D clay face emoji, cropped to a soft circle.
 * Source PNGs are ~500px / ~300KB; next/image serves a small resized copy.
 */
export default function MoodEmoji({ mood, className, priority }: Props) {
  const src = EMOJI_SRC[mood];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-block w-8 h-8 shrink-0 overflow-hidden rounded-full",
        "bg-white/70 ring-1 ring-black/5 shadow-[0_1px_3px_rgba(0,0,0,0.08)]",
        className
      )}
    >
      {src ? (
        <Image src={src} alt="" fill sizes="96px" priority={priority} draggable={false} className="object-cover" />
      ) : (
        // "Not sure" has no character — a quiet placeholder
        <span className="absolute inset-0 flex items-center justify-center font-serif text-gray-400">?</span>
      )}
    </span>
  );
}
