import type { L } from "../data/stations";
import type { TaskCheck } from "../engine/check";
import e12 from "./era12.json";
import e34 from "./era34.json";
import e56 from "./era56.json";

export interface StationContent {
  context: L;
  how: L[];
  code: L;
  task: { goal: L; hint: L; check: TaskCheck } | null;
}

export const CONTENT: Record<string, StationContent> = { ...(e12 as Record<string, StationContent>), ...(e34 as Record<string, StationContent>), ...(e56 as Record<string, StationContent>) };
