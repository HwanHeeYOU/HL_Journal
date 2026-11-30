export type MoodType =
  | "Anxious"
  | "Overwhelmed"
  | "Calm"
  | "Sad"
  | "Energetic"
  | "Hopeful"
  | "Happy"
  | "Angry";

/** Display order everywhere (mood pickers, charts) */
export const MOODS: MoodType[] = ["Anxious", "Overwhelmed", "Calm", "Sad", "Energetic", "Hopeful", "Happy", "Angry"];

export interface MoodOption {
  id: MoodType;
  emoji: string;
  bgColor: string;
  borderColor: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  mood: MoodType;
  content: string;
  tags: string[];
  createdAt: string;
  status: "draft" | "in_progress" | "completed";
}

// ─── RAG / Book Citation Types ───────────────────────────────────────────────

/**
 * A single chunk retrieved from Pinecone.
 * All fields come from stored metadata — never AI-generated.
 */
export interface BookChunk {
  id: string;
  /** Verbatim text from the source book */
  quote: string;
  /** Human-verified source metadata */
  source: {
    title: string;
    author: string;
    chapter?: string;
    page?: number;
    edition?: string;
  };
  /** Similarity score from Pinecone (0–1) */
  score: number;
  /** Socratic questions stored in Pinecone metadata */
  socraticQuestions?: string[];
  /** CBT distortion type label */
  distortionType?: string;
  /** Moods this chunk is relevant to */
  relatedMoods?: string[];
  /** Topic tags (mixed English / Korean in the current knowledge base) */
  tags?: string[];
}

/** What kind of knowledge a chunk represents — drives the card label. */
export type KnowledgeKind = "pattern" | "technique" | "principle";

/**
 * The RAG "prescription" card in the AI feedback.
 * - chunk / label / kind: from Pinecone metadata (never AI-generated)
 * - keyIdea, evidence, whyItRelates, reflectionQuestion: LLM-generated, English, length-capped
 */
export interface BookInsight {
  chunk: BookChunk;
  kind: KnowledgeKind;
  /** Display name of the pattern / technique / principle */
  label: string;
  /** One-sentence English definition, paraphrased from the stored passage */
  keyIdea: string;
  /** The user's own words that illustrate this — verified to exist in the entry, else null */
  evidence: string | null;
  /** At most 2 sentences / 35 words, in the author's perspective */
  whyItRelates: string;
  /** The single key Socratic question — non-diagnostic */
  reflectionQuestion: string;
}

/** Bump when the stored shape changes; older rows are regenerated on next open */
export const INSIGHT_FORMAT_VERSION = 2;

export interface InsightResponse {
  version: number;
  /** One sentence, at most ~20 words */
  entrySummary: string;
  /** At most one card. Empty = no relevant material found; never force-fill */
  insights: BookInsight[];
  /** Set only when the entry mentions self-harm or harm to others */
  safetyNote: string | null;
  /** The user's one-line answer to the reflection question, if they left one */
  reflectionAnswer: string | null;
  generatedAt: string;
}

/** Passed from the journal editor to the insight screen after saving */
export interface ReflectPayload {
  entryId: string;
  entryText: string;
  mood: string;
  contexts: string[];
}

// ─── Emotion Dashboard Types ──────────────────────────────────────────────────

export interface EmotionDataPoint {
  date: number;
  emotion: MoodType;
}

export interface RecurringTheme {
  tag: string;
  count: number;
}
