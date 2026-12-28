import { records } from "./model";
import { z } from "zod";
const file = z.object({
  path: z.string().regex(/^[0-9a-f]{16}\.json\.gz$/),
  decodedHash: z.string().regex(/^[0-9a-f]{64}$/),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  records: z.int().positive().max(1500),
  rawBytes: z.int().positive().max(8000000),
  domain: z.string(),
});
self.onmessage = async ({ data }) => {
  try {
    const base = new URL(data.base);
    const res = await fetch(new URL("release.json", base));
    const manifest = z
      .object({ schema: z.literal(1), files: z.array(file).max(300) })
      .parse(await res.json());
    const parts = manifest.files.filter((x) =>
      !data.domain ? !data.skip.includes(x.domain) : x.domain === data.domain,
    );
    if (!parts.length && data.domain) throw Error();
    for (const part of parts) {
      const r = await fetch(new URL(part.path, base));
      if (!r.ok) throw Error();
      const bytes = await r.arrayBuffer();
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      const compressed = hash === part.sha256;
      if (!compressed && hash !== part.decodedHash) throw Error();
      const stream = new Blob([bytes]).stream();
      const reader = (
        compressed
          ? stream.pipeThrough(new DecompressionStream("gzip"))
          : stream
      ).getReader();
      const decoded = new Uint8Array(part.rawBytes);
      let n = 0;
      while (true) {
        const block = await reader.read();
        if (block.done) break;
        decoded.set(block.value, n);
        n += block.value.length;
      }
      if (n !== part.rawBytes) throw Error();
      const rows = records.parse(JSON.parse(new TextDecoder().decode(decoded)));
      if (
        rows.length !== part.records ||
        rows.some(
          (r) =>
            r.kind !== "Publication" ||
            r.verification !== "Unverified" ||
            r.topic !== part.domain,
        )
      )
        throw Error();
      self.postMessage({ rows });
    }
    self.postMessage({ done: true });
  } catch {
    self.postMessage({ error: true });
  }
};
