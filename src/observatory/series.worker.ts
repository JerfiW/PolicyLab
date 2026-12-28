import { validate, type Series } from "./model";
async function digest(data: ArrayBuffer) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
self.onmessage = async ({
  data,
}: {
  data: { base: string; part: Series; codes: string[]; n: number };
}) => {
  const { part, base, codes, n } = data;
  try {
    const res = await fetch(new URL(part.path, base));
    if (!res.ok) throw Error();
    const bytes = await res.arrayBuffer();
    const h = await digest(bytes);
    if (h !== part.sha256 && h !== part.decoded) throw Error();
    const stream = new Blob([bytes]).stream();
    const reader = (
      h === part.sha256
        ? stream.pipeThrough(new DecompressionStream("gzip"))
        : stream
    ).getReader();
    let offset = 0;
    const raw = new Uint8Array(part.size);
    for (;;) {
      const b = await reader.read();
      if (b.done) break;
      raw.set(b.value, offset);
      offset += b.value.length;
    }
    if (offset !== part.size || (await digest(raw.buffer)) !== part.decoded)
      throw Error();
    self.postMessage({
      block: validate(
        JSON.parse(new TextDecoder().decode(raw)),
        part,
        codes,
        n,
      ),
    });
  } catch {
    self.postMessage({ error: part.id });
  }
};
