import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const readme = read('README.md');

// GitHub's anchor rule: lower-case, drop punctuation, one hyphen per space. VitePress differs: it
// collapses the double hyphen that an em dash leaves, so anchors copied from the site can break here.
const slug = (heading: string) =>
  heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

const anchors = (markdown: string) =>
  [...markdown.replace(/^```[\s\S]*?^```/gm, '').matchAll(/^#{1,6} (.+)$/gm)].map((m) => slug(m[1]));

const links = [...readme.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)]
  .map((m) => m[1] ?? m[2])
  .filter((target) => !/^https?:/.test(target));

describe('README', () => {
  it.each([...new Set(links)])('links to something that exists: %s', (target) => {
    const [path, anchor] = target.split('#');
    if (path) expect(existsSync(new URL(path, root))).toBe(true);
    if (anchor) expect(anchors(path ? read(path) : readme)).toContain(anchor);
  });

  // The matrix tests hold Appendix H to the computed counts, so reading them there avoids a slow recount.
  it('quotes the matrix counts published in Appendix H', () => {
    const counts = (text: string, row: RegExp) => [...text.matchAll(row)].map((m) => m[1]);
    const published = counts(
      read('docs/appendix/appendix-h-cross-consistency.md'),
      /^\| (?:All combinations|After|And) ?[^|]*\| ([\d,]+) \| [\d.]+% \|$/gm,
    );
    expect(published).toHaveLength(4);
    expect(counts(readme, /^\| (?:All|Minus|Passing) [^|]+\| ([\d,]+) \|$/gm)).toEqual(published);
  });

  it('scores the archetypes as the violation matrix in Chapter 3 does', () => {
    const rows = [...read('docs/01-foundations/03-octagon-as-instrument.md').matchAll(/^\| \d\. [^|]+\|(.+)\|$/gm)]
      .map((m) => m[1].split('|').map((cell) => cell.trim()));
    expect(rows).toHaveLength(8);
    const expected = ['A', 'B', 'C', 'D'].map((name, i) => [
      name,
      ...['🟢', '🟡', '🔴'].map((mark) => String(rows.filter((r) => r[i] === mark).length)),
    ]);
    const quoted = [...readme.matchAll(/^\| \[([A-D]): [^|]+\| (\d) \| (\d) \| (\d) \|/gm)].map((m) => m.slice(1, 5));
    expect(quoted).toEqual(expected);
  });
});
