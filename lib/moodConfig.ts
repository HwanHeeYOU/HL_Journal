/**
 * Per-mood styling. The face emoji itself is rendered by <MoodEmoji mood={…} />.
 */
export interface MoodConfig {
  color: string;         // dot / bar chart color
  gradientClass: string; // pastel card background (globals.css)
  label: string;
  /** Check-in prompt card + selected chip, matched to the 3D character's color */
  checkIn: { bg: string; text: string };
}

export const MOOD_CONFIG: Record<string, MoodConfig> = {
  Anxious:     { color: "#9B85C4", gradientClass: "mood-gradient-anxious",     label: "Anxious",     checkIn: { bg: "#EFEBF9", text: "#6B5B95" } },
  Overwhelmed: { color: "#C49B5C", gradientClass: "mood-gradient-overwhelmed", label: "Overwhelmed", checkIn: { bg: "#FCEEE8", text: "#B85D43" } },
  Calm:        { color: "#6AAB7A", gradientClass: "mood-gradient-calm",        label: "Calm",        checkIn: { bg: "#EBF2EC", text: "#4A6B53" } },
  Sad:         { color: "#7BA4C4", gradientClass: "mood-gradient-sad",         label: "Sad",         checkIn: { bg: "#E8F1F8", text: "#466B8A" } },
  Energetic:   { color: "#C4B45C", gradientClass: "mood-gradient-energetic",   label: "Energetic",   checkIn: { bg: "#FBF4DC", text: "#9A741E" } },
  Hopeful:     { color: "#6AAB8A", gradientClass: "mood-gradient-hopeful",     label: "Hopeful",     checkIn: { bg: "#FDF0E4", text: "#B56527" } },
  // Happy: butter yellow (vs Energetic's olive-mustard dot); Angry: muted coral (vs Overwhelmed's tan)
  Happy:       { color: "#E5B53E", gradientClass: "mood-gradient-happy",       label: "Happy",       checkIn: { bg: "#FDF3D7", text: "#8C5E12" } },
  Angry:       { color: "#D46A57", gradientClass: "mood-gradient-angry",       label: "Angry",       checkIn: { bg: "#FAE7E3", text: "#A23F2E" } },
  // "Not sure" has no character — a neutral warm gray
  NotSure:     { color: "#AAAAAA", gradientClass: "mood-gradient-notsure",     label: "Not Sure",    checkIn: { bg: "#F1EFEB", text: "#6B6660" } },
};

export function checkInColors(mood: string) {
  return (MOOD_CONFIG[mood] ?? MOOD_CONFIG.NotSure).checkIn;
}
