import { useEffect, useState } from "react";
import { optimize, type Solution } from "./optimizer";
import type { Decision } from "./schema";
export function useSolver(d: Decision, enabled: boolean, shock: number) {
  const [last, write] = useState<{
    input: Decision;
    shock: number;
    data: Solution | null;
  }>();
  useEffect(() => {
    if (!enabled || !d.plan.approved) return;
    const worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (e) => write({ input: d, shock, data: e.data });
    worker.onerror = () => write({ input: d, shock, data: null });
    worker.postMessage({ d, shock });
    return () => worker.terminate();
  }, [d, enabled, shock]);
  // A blocked model returns before search. Keep that feedback stable while editing.
  if (enabled && !d.plan.approved) return optimize(d, shock);
  return last?.input === d && last.shock === shock ? last.data : undefined;
}
