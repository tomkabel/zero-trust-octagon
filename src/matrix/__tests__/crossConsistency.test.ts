import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ARCHETYPES, AXIOM_SCREEN, DIMENSIONS, DIMS, EXCLUSIONS,
  assess, axiomsScreenedOut, brokenBy, count, renderTables, type Config, type Dim,
} from '../crossConsistency.ts';

const doc = (path: string) => readFileSync(new URL(`../../../docs/${path}`, import.meta.url), 'utf8');
const result = assess();

describe('cross-consistency assessment', () => {
  it('names only values that exist in the matrix', () => {
    for (const r of EXCLUSIONS) {
      for (const [d, vs] of [r.a, r.b]) for (const v of vs) expect(DIMENSIONS[d], `${r.id} ${v}`).toContain(v);
      expect(r.a[0], r.id).not.toBe(r.b[0]);
    }
    for (const need of Object.values(AXIOM_SCREEN))
      for (const [d, vs] of Object.entries(need) as [Dim, string[]][])
        for (const v of vs) expect(DIMENSIONS[d]).toContain(v);
  });

  it('counts the same as brute force over every combination', () => {
    let coherent = 0;
    let screened = 0;
    // One reused object and flat loops: this visits all 3,888,000 combinations.
    const c = {} as Config;
    const walk = (k: number) => {
      if (k === DIMS.length) {
        for (const { a, b } of EXCLUSIONS) if (a[1].includes(c[a[0]]) && b[1].includes(c[b[0]])) return;
        coherent++;
        if (!axiomsScreenedOut(c).length) screened++;
        return;
      }
      for (const v of DIMENSIONS[DIMS[k]]) {
        c[DIMS[k]] = v;
        walk(k + 1);
      }
    };
    walk(0);
    expect(result.total).toBe(5 * 6 * 6 * 6 * 6 * 6 * 5 * 5 * 4);
    expect(coherent).toBe(result.coherent);
    expect(screened).toBe(result.screened);
  }, 120_000);

  // The four archetypes are deployments the book describes as existing or buildable. A rule set
  // that calls one of them incoherent is wrong about coherence, whatever it says about security.
  it.each(Object.entries(ARCHETYPES))('keeps archetype %s coherent', (_name, config) => {
    expect(brokenBy(config)).toEqual([]);
  });

  // Green cells of the violation matrix in Chapter 3. The screen may miss a violation, since a
  // dimension value says nothing about deployment detail, but must never reject a green cell.
  it('never screens out an axiom the violation matrix scores green', () => {
    const rows = [...doc('01-foundations/03-octagon-as-instrument.md').matchAll(/^\| (\d)\. [^|]+\|(.+)\|$/gm)];
    expect(rows).toHaveLength(8);
    for (const [, axiom, cells] of rows) {
      cells.split('|').forEach((cell, i) => {
        const name = 'ABCD'[i] as keyof typeof ARCHETYPES;
        if (cell.includes('🟢')) expect(axiomsScreenedOut(ARCHETYPES[name]), `${name} axiom ${axiom}`).not.toContain(Number(axiom));
      });
    }
  });

  it('stays usable when a reader rejects every judgement rule', () => {
    const book = EXCLUSIONS.filter((r) => r.basis === 'book');
    const text = renderTables(book);
    expect(text).not.toContain('Removing any single judgement exclusion');
    expect(text).toContain('### All 36 pairs');
  });

  // Why Pattern 8's D6 example for Axiom 8 is not used as an exclusive requirement.
  it('would lose Archetype A if Axiom 8 accepted only Bilateral / Consensus on D6', () => {
    expect(axiomsScreenedOut(ARCHETYPES.A)).toEqual([]);
    expect(ARCHETYPES.A.D6).not.toBe('Bilateral / Consensus');
    expect(result.exclusiveAxiom8).toBeLessThan(result.screened);
  });

  it('only loses configurations as rules are added', () => {
    expect(count([])).toBeGreaterThan(result.bookOnly);
    expect(result.bookOnly).toBeGreaterThan(result.coherent);
    for (const { id, n } of result.dropOne) expect(n, id).toBeGreaterThanOrEqual(result.coherent);
  });
});

describe('published text', () => {
  const figures = [result.total, result.bookOnly, result.coherent, result.screened].map((n) => n.toLocaleString('en-US'));

  it('Appendix H carries the generated tables (npm run matrix -- --write)', () => {
    expect(doc('appendix/appendix-h-cross-consistency.md')).toContain(renderTables(EXCLUSIONS, result));
  });

  it('Chapter 4 quotes the computed counts', () => {
    const chapter = doc('02-methodology/04-the-morphological-matrix.md');
    for (const f of figures) expect(chapter).toContain(f);
  });
});
