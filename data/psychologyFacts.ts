/**
 * "Did you know" facts shown while the AI reflection is generated.
 * Bundled with the app (no DB / network). Each item cites the research it is based on.
 * Phrasing is deliberately cautious ("linked to", "tend to"): most findings are averages, not guarantees.
 */

export interface PsychologyFact {
  text: string;
  /** Short attribution shown under the fact */
  source: string;
}

export const PSYCHOLOGY_FACTS: PsychologyFact[] = [
  {
    text: "Putting a feeling into words, known as affect labeling, has been shown in brain scans to calm activity in the amygdala, the brain's alarm center.",
    source: "Lieberman et al., 2007",
  },
  {
    text: "People who wrote about a difficult experience for 15 to 20 minutes on a few consecutive days later reported better well-being and made fewer visits to the doctor.",
    source: "Pennebaker & Beall, 1986",
  },
  {
    text: "Writing down three good things each evening for one week was linked to higher happiness that lasted up to six months.",
    source: "Seligman et al., 2005",
  },
  {
    text: "Our minds give bad events more weight than equally strong good ones. This negativity bias is why one critical comment can outweigh several compliments.",
    source: "Baumeister et al., 2001",
  },
  {
    text: "Reframing how you interpret a situation tends to lower distress more effectively than trying to push a feeling down.",
    source: "Gross & John, 2003",
  },
  {
    text: "We overestimate how much others notice us. In one study, people wearing an embarrassing T-shirt guessed twice as many observers noticed it as actually did.",
    source: "Gilovich et al., 2000",
  },
  {
    text: "Unfinished tasks keep tugging at the mind. Simply writing a concrete plan for a task has been shown to quiet those intrusive thoughts.",
    source: "Masicampo & Baumeister, 2011",
  },
  {
    text: "Anxious students who spent 10 minutes writing about their worries right before an exam scored higher than those who did not.",
    source: "Ramirez & Beilock, 2011",
  },
  {
    text: "Talking to yourself in the third person, as in \"Why is Alex upset?\", creates distance from a feeling and helps people think more calmly.",
    source: "Kross et al., 2014",
  },
  {
    text: "A single night of lost sleep made the amygdala about 60 percent more reactive to negative images in one brain imaging study.",
    source: "Yoo et al., 2007",
  },
  {
    text: "People who can name their emotions precisely, such as \"disappointed\" rather than just \"bad\", tend to regulate them more effectively.",
    source: "Barrett et al., 2001",
  },
  {
    text: "We remember an experience mostly by its most intense moment and by how it ended, not by its total length.",
    source: "Kahneman et al., 1993",
  },
  {
    text: "We tend to explain other people's behavior by their character, but our own by the situation. Psychologists call this the fundamental attribution error.",
    source: "Ross, 1977",
  },
  {
    text: "People consistently underestimate how long their own tasks will take, even when they know similar tasks ran late before.",
    source: "Buehler et al., 1994",
  },
  {
    text: "Plans phrased as \"If X happens, then I will do Y\" make people noticeably more likely to follow through on their goals.",
    source: "Gollwitzer & Sheeran, 2006",
  },
  {
    text: "Being kind to yourself after a setback, rather than self-critical, is consistently associated with lower anxiety and greater resilience.",
    source: "Neff, 2003",
  },
  {
    text: "Replaying \"Why does this always happen to me?\" tends to deepen low mood, while asking \"What can I do next?\" supports problem solving.",
    source: "Nolen-Hoeksema, 2000",
  },
  {
    text: "In an 80-year study of adult life, the warmth of people's relationships predicted their health and happiness better than wealth or fame.",
    source: "Harvard Study of Adult Development",
  },
  {
    text: "Spending about two hours a week in nature, all at once or spread out, was linked to better reported health and well-being.",
    source: "White et al., 2019",
  },
  {
    text: "Writing and delivering a letter of gratitude to someone produced a boost in happiness that participants could still feel a month later.",
    source: "Seligman et al., 2005",
  },
];
