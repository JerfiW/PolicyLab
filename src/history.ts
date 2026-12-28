import { parseProject, type Project } from "./project";
export type History = {
  past: Project[];
  present: Project;
  future: Project[];
  batch?: string;
};
export const start = (present: Project): History => ({
  past: [],
  present,
  future: [],
});
export function change(h: History, p: Project, batch?: string): History {
  const present = parseProject({ ...p, updated: new Date().toISOString() });
  return {
    past:
      batch && batch === h.batch ? h.past : [...h.past.slice(-59), h.present],
    present,
    future: [],
    batch,
  };
}
export function step(h: History, forward: boolean): History {
  const [head, ...tail] = forward ? h.future : [...h.past].reverse();
  if (!head) return h;
  return {
    past: forward ? [...h.past, h.present] : tail.reverse(),
    present: { ...head, updated: new Date().toISOString() },
    future: forward ? tail : [h.present, ...h.future],
  };
}
