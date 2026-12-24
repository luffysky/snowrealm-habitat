export interface InteractionStep {
  uid: string; type: string; title: string; hint: string; reveal: string;
  image: string | null; count: number; question: string; answer: string;
  doors: string[]; targetX: number; targetY: number;
  ornaments: string[] | null; requireTopStar: boolean;
  timeLimit: number; retryAllowed: boolean;
}
export interface InteractionPlan {
  steps: InteractionStep[]; allowSkip: boolean; sound: boolean;
}
export const MAX_STEPS: number;
export const interactionCatalog: { id: string; name: string; desc: string }[];
export function defaultStep(type: string, occasion?: string): InteractionStep;
export function presetPlan(occasion?: string): InteractionPlan;
export function emptyPlan(): InteractionPlan;
export function normalizePlan(plan: unknown): InteractionPlan;
export function answerMatches(input: string, answer: string): boolean;
export function findFeedback(distPct: number): "found" | "hot" | "warm" | "cold";
export function findDirection(dx: number, dy: number): string;
