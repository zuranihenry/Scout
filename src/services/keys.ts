const KEY = /[\w.-]{20,}/g;
const KEY_AT_END = /[\w.-]{20,}$/;
const WORD = /^[\w.-]+$/;

/** Everything in the text that could be a key. A long key can wrap, so lines that continue one are also joined. */
export function findKeys(lines: string[]): string[] {
  const texts = lines.map((line) => line.trim());
  const joined: string[] = [];
  const single: string[] = [];

  texts.forEach((text, i) => {
    single.push(...(text.match(KEY) ?? []));
    const start = text.match(KEY_AT_END)?.[0];
    if (!start) return;
    let key = start;
    for (const next of texts.slice(i + 1)) {
      if (!WORD.test(next)) break;
      key += next;
      // Only the last line of a wrapped key is shorter
      if (next.length < text.length * 0.8) break;
    }
    if (key !== start && !joined.some((other) => other.endsWith(key))) joined.push(key);
  });

  return [...new Set([...joined, ...single])];
}
