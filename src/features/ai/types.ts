export type Milestone = { season: number; episode: number };
export type FilmQuestion = {
  slug: string;
  through: Milestone | null;
  question: string;
};
export type FilmAnswer =
  | { kind: "intro" | "unknown"; text: string; citation?: never }
  | { kind: "answer"; text: string; citation: Milestone & { href: string } };
