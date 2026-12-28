import { type Project, supported } from "./project";
import { width, height } from "./layout";
import { colors, signs } from "./interface";
export function download(p: Project, svg = false) {
  const file = new Blob([svg ? diagram(p) : JSON.stringify(p, null, 2)], {
    type: svg ? "image/svg+xml" : "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download =
    p.name.replace(/[^a-z0-9_-]+/gi, "-") + (svg ? ".svg" : ".policylab.json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
// SVG XML excludes these control characters.

const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
export function diagram(p: Project) {
  const xs = p.nodes.map((n) => n.x),
    ys = p.nodes.map((n) => n.y);
  const left = Math.min(...xs) - 50,
    top = Math.min(...ys) - 122;
  const w = Math.max(820, Math.max(...xs) - left + width + 50),
    h = Math.max(...ys) - top + height + 70;
  const edges = p.edges
    .map((e) => {
      const a = p.nodes.find((n) => n.id === e.from)!,
        b = p.nodes.find((n) => n.id === e.to)!;
      const x = a.x + width,
        y = a.y + height / 2,
        t = b.x,
        u = b.y + height / 2,
        m = (x + t) / 2,
        v = (y + u) / 2;
      const bend = Math.max(46, (t - x) / 2);
      return `<g><title>${escape(e.relation + " " + e.label)}</title><path d="M${x},${y} C${x + bend},${y} ${t - bend},${u} ${t},${u}" stroke="#607388" stroke-width="2" fill="none" ${supported(e, p) ? "" : 'stroke-dasharray="6 5"'} marker-end="url(#arrow)"/><circle cx="${m}" cy="${v}" r="11" fill="white" stroke="#607388"/><text x="${m}" y="${v + 5}" text-anchor="middle">${signs[e.relation]}</text></g>`;
    })
    .join("");
  const cards = p.nodes
    .map((n) => {
      const lines =
        (n.label || "Untitled")
          .replace(/\s+/g, " ")
          .match(/.{1,22}(?:\s|$)|.{1,22}/gu) ?? [];
      return `<g transform="translate(${n.x} ${n.y})"><title>${escape(n.label)}</title><rect width="${width}" height="${height}" rx="10" stroke="${colors[n.kind]}" stroke-width="2" fill="white"/><text x="14" y="24" font-size="13" fill="${colors[n.kind]}">${n.kind} · ${n.references.length} refs</text>${lines
        .slice(0, 4)
        .map(
          (line, i) =>
            `<text x="14" y="${45 + i * 18}" font-size="14" font-weight="bold">${escape(i === 3 && lines.length > 4 ? line.slice(0, 19) + "…" : line)}</text>`,
        )
        .join("")}</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${w} ${h}" width="${w}" height="${h}" font-family="Arial,sans-serif" fill="#172b3e"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="7" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#607388"/></marker></defs><rect x="${left}" y="${top}" width="100%" height="100%" fill="#f7f9fc"/><text x="${left + 40}" y="${top + 42}" font-size="22" font-weight="bold">PolicyLab · ${escape(p.name.length > 48 ? p.name.slice(0, 45) + "…" : p.name)}</text><text x="${left + 40}" y="${top + 72}" font-size="15">${p.illustrative ? "Illustrative example · " : ""}Proposed relationships only · Dashed = no supporting reference recorded</text>${edges}${cards}<text x="${left + 40}" y="${top + h - 22}" font-size="14">+ Positive    − Negative    E Enables    R Requires    ~ Related    ·    References are user classified</text></svg>`;
}
