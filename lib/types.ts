/** Rubric sub-scores on coaching reports (excludes overall). */
export type CoachingRubricDimension =
  | "discovery"
  | "positioning"
  | "objectionHandling"
  | "valueArticulation"
  | "cta";

export type CustomPersona = {
  id: string;
  name: string;
  role: string;
  company: string;
  linkedinUrl?: string;
  sourceSnippet?: string;
  generatedPrompt: string;
  generatedFirstMessage: string;
  difficulty: "Hard" | "Technical" | "Warm";
  blurb: string;
  objectionsPreview: string[];
  voiceHint?: "male" | "female" | "neutral";
  createdAt: string;
};

export type GeneratedPersonaContent = Omit<
  CustomPersona,
  | "id"
  | "name"
  | "role"
  | "company"
  | "linkedinUrl"
  | "sourceSnippet"
  | "createdAt"
>;
