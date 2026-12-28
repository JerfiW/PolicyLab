import type { Card, Project } from "./project";
import dagre from "@dagrejs/dagre";
export const width = 208,
  height = 108;
export const framing = {
  padding: { x: 0.12, y: "78px" },
  maxZoom: 1.12,
} as const;
export function arrange(p: Project): Card[] {
  const graph = new dagre.graphlib.Graph()
    .setGraph({ rankdir: "LR", ranksep: 100, nodesep: 70 })
    .setDefaultEdgeLabel(() => ({}));
  for (const n of p.nodes) graph.setNode(n.id, { width, height });
  for (const e of p.edges) graph.setEdge(e.from, e.to);
  dagre.layout(graph);
  return p.nodes.map((n) => {
    const point = graph.node(n.id);
    return { ...n, x: point.x - width / 2, y: point.y - height / 2 };
  });
}
export function vacant(nodes: Card[], x: number, y: number) {
  while (
    nodes.some(
      (n) => Math.abs(n.x - x) < width + 8 && Math.abs(n.y - y) < height + 68,
    )
  )
    y += height + 74;
  return { x, y };
}
