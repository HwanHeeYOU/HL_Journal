import type { BookChunk, KnowledgeKind } from "@/types";

const HANGUL = /[\u3131-\u318E\uAC00-\uD7A3]/;

/** The knowledge base mixes English and Korean; the app UI is English-only. */
export function isEnglish(text: string): boolean {
  return !HANGUL.test(text);
}

export function englishTags(tags: string[] = []): string[] {
  return tags.filter((t) => t && isEnglish(t));
}

/**
 * Burns distortions  → "pattern"   (a way of thinking to examine)
 * Beck / general CBT → "technique" (a tool to try)
 * Carnegie           → "principle" (a relationship skill)
 */
export function knowledgeKind(chunk: Pick<BookChunk, "source" | "distortionType">): KnowledgeKind {
  const author = chunk.source.author ?? "";
  if (/carnegie/i.test(author)) return "principle";
  if (/beck/i.test(author) || chunk.distortionType?.startsWith("General")) return "technique";
  return "pattern";
}

/**
 * Which CBT intervention the reflection question should perform for a reference.
 * - "counter-evidence": test a negative conclusion (evidence against it, exceptions, a friend's view)
 * - "micro-action":     shrink pressure/avoidance into one small step doable today in 5-10 minutes
 * Decided here from the reference itself, so the model doesn't have to guess.
 */
export type Intervention = "counter-evidence" | "micro-action";

// Beck / general techniques that are about doing, not re-thinking
const BEHAVIORAL = /graded task|behavioral activation|activity monitoring|pleasure and mastery|problem-solving|motivation and action/i;

export function interventionFor(chunk: Pick<BookChunk, "source" | "distortionType">): Intervention {
  const kind = knowledgeKind(chunk);
  if (kind === "principle") return "micro-action"; // Carnegie: one small step toward the other person
  if (kind === "technique" && BEHAVIORAL.test(chunk.distortionType ?? "")) return "micro-action";
  return "counter-evidence"; // Burns distortions, thought records, self-compassion, ...
}

/** "General — Self-Compassion" → "Self-Compassion" */
export function displayLabel(distortionType = ""): string {
  return distortionType.replace(/^General\s*[—-]\s*/, "").trim();
}

export const KIND_LABEL: Record<KnowledgeKind, string> = {
  pattern: "Possible thinking pattern",
  technique: "CBT technique",
  principle: "Relationship principle",
};
