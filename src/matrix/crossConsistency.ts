// Cross-consistency assessment of the nine-dimension matrix (Chapter 4, Appendix H).
//
// Every exclusion is pairwise and carries its source. `basis: 'book'` means the book states
// the dependency or the two definitions contradict each other. `basis: 'judgement'` means the
// author holds the pair incoherent and a reader may disagree, which is why the counts are
// reported with and without those rules.
//
//   npm run matrix            print the generated tables
//   npm run matrix -- --write rewrite them in docs/appendix/appendix-h-cross-consistency.md

export const DIMENSIONS = {
  D1: ['Software CA', 'Behavioral', 'Hybrid Hierarchical', 'Silicon', 'Distributed'],
  D2: ['Static JIT', 'ABAC', 'Capability-Based', 'Trust Decay', 'Probationary', 'ZSP'],
  D3: ['Network', 'Service Mesh', 'Application / Gateway', 'Data', 'Silicon / Hypervisor', 'Bilateral'],
  D4: ['None (TOFU)', 'Single Source', 'Behavioral', 'Cascading', 'Continuous', 'Heterogeneous Triple'],
  D5: ['Hard Deny', 'Degrade', 'Micro-Friction', 'Auto-Escalate', 'Honeypot', 'Trickle-Truth'],
  D6: ['Push', 'JIT Pull', 'GitOps', 'Embedded', 'Bilateral / Consensus', 'Event-Streamed'],
  D7: ['Implicit Trust', 'Sequence-Verified', 'Dual Pipeline', 'Merkle-Attested', 'Observer Consensus'],
  D8: ['Siloed', 'Fused', 'Economic-Contract', 'Presumptively Wrong', 'Dojo-Trained'],
  D9: ['Single Point of Failure', 'Small Rotation', '24/7 SOC', 'Fully Automated'],
} as const;

export type Dim = keyof typeof DIMENSIONS;
export type Config = Record<Dim, string>;
export const DIMS = Object.keys(DIMENSIONS) as Dim[];

export type Exclusion = {
  id: string;
  /** No configuration may pair any value in `a` with any value in `b`. */
  a: [Dim, string[]];
  b: [Dim, string[]];
  basis: 'book' | 'judgement';
  why: string;
};

const not = (d: Dim, ...keep: string[]) => DIMENSIONS[d].filter((v) => !keep.includes(v));

export const EXCLUSIONS: Exclusion[] = [
  { id: 'X1', a: ['D5', ['Trickle-Truth']], b: ['D6', not('D6', 'Event-Streamed')], basis: 'book',
    why: 'The graft must reach every enforcement point before the next request (Chapter 4, D6 trade-off).' },
  { id: 'X2', a: ['D5', ['Trickle-Truth']], b: ['D4', ['None (TOFU)', 'Single Source']], basis: 'book',
    why: 'Low-signal attestation would deceive legitimate users (Chapter 7, Pattern 1).' },
  { id: 'X3', a: ['D5', ['Trickle-Truth']], b: ['D8', ['Siloed']], basis: 'book',
    why: 'Separate teams cannot run a coordinated graft and de-graft (Chapter 7, Pattern 2).' },
  { id: 'X4', a: ['D5', ['Auto-Escalate']], b: ['D9', ['Fully Automated']], basis: 'book',
    why: 'The definitions contradict each other: one requires a human in the initial response, the other excludes one.' },
  { id: 'X5', a: ['D2', ['Trust Decay', 'Probationary']], b: ['D4', ['None (TOFU)', 'Single Source']], basis: 'book',
    why: 'Both identity models are defined by ongoing behavioral evidence, which these modalities do not produce.' },
  { id: 'X6', a: ['D1', ['Software CA', 'Behavioral']], b: ['D4', ['Cascading']], basis: 'book',
    why: 'The layered chain is defined as starting in silicon.' },
  { id: 'X7', a: ['D1', ['Software CA', 'Behavioral']], b: ['D7', ['Merkle-Attested']], basis: 'book',
    why: 'The Merkle root is defined as signed by a hardware enclave.' },
  { id: 'X8', a: ['D1', ['Software CA', 'Behavioral']], b: ['D4', ['Heterogeneous Triple']], basis: 'judgement',
    why: 'The hardware observer needs a hardware key to sign with.' },
  { id: 'X9', a: ['D1', ['Software CA', 'Behavioral']], b: ['D3', ['Silicon / Hypervisor']], basis: 'judgement',
    why: 'Hardware-enforced isolation is verified against a hardware root.' },
  { id: 'X10', a: ['D1', ['Behavioral']], b: ['D3', ['Data']], basis: 'judgement',
    why: 'An envelope needs a key hierarchy; a behavioral anchor supplies none.' },
  { id: 'X11', a: ['D4', not('D4', 'Heterogeneous Triple')], b: ['D7', ['Observer Consensus']], basis: 'judgement',
    why: 'Consensus telemetry uses the same three observers as the triple.' },
  { id: 'X12', a: ['D3', ['Network']], b: ['D5', ['Micro-Friction', 'Trickle-Truth']], basis: 'judgement',
    why: 'Per-action friction and request rewriting need an enforcement point that sees requests.' },
  { id: 'X13', a: ['D3', ['Network', 'Service Mesh']], b: ['D6', ['Embedded']], basis: 'judgement',
    why: 'Policy that travels inside the data is enforced where the data is opened, not at a transport hop.' },
  { id: 'X14', a: ['D3', ['Network']], b: ['D6', ['Bilateral / Consensus']], basis: 'judgement',
    why: 'A perimeter device has no counterparty to agree a policy version with.' },
  { id: 'X15', a: ['D3', ['Bilateral']], b: ['D6', ['Push']], basis: 'judgement',
    why: 'Scheduled push lets the two sides drift apart, and a version mismatch is a denial.' },
  { id: 'X16', a: ['D3', ['Bilateral']], b: ['D4', ['None (TOFU)']], basis: 'judgement',
    why: 'Mutual evaluation has nothing to evaluate without attestation.' },
  { id: 'X17', a: ['D5', ['Trickle-Truth']], b: ['D7', ['Implicit Trust']], basis: 'judgement',
    why: 'The engagement record must sit outside the pipeline the intruder may control.' },
  { id: 'X18', a: ['D8', ['Dojo-Trained']], b: ['D9', ['Single Point of Failure']], basis: 'judgement',
    why: 'Live-fire team training presumes a team.' },
];

/**
 * Dimension values the book's own tables require for each axiom, at their narrowest reading
 * (Chapter 2 mapping, Chapter 4 on Axiom 8, Chapter 7 Pattern 8, Appendix D). This is a screen,
 * not a proof: passing it is necessary on those tables and does not show that a deployment
 * satisfies the axiom. Axiom 1 is absent because Appendix D allows any identity model.
 */
export const AXIOM_SCREEN: Record<number, Partial<Record<Dim, string[]>>> = {
  2: { D6: ['GitOps', 'Bilateral / Consensus', 'Event-Streamed'] },
  3: { D3: not('D3', 'Network') },
  4: { D2: not('D2', 'Static JIT'), D4: ['Behavioral', 'Continuous', 'Heterogeneous Triple'] },
  5: { D2: not('D2', 'ABAC') },
  6: {
    D5: ['Micro-Friction', 'Trickle-Truth'],
    D7: ['Dual Pipeline', 'Merkle-Attested', 'Observer Consensus'],
    D9: not('D9', 'Single Point of Failure'),
  },
  7: {
    D1: ['Hybrid Hierarchical', 'Silicon'],
    D4: ['Heterogeneous Triple'],
    D7: ['Merkle-Attested', 'Observer Consensus'],
  },
  8: { D3: ['Bilateral'] },
};

/** Configurations as listed in Chapters 8 to 11. A combines two D2 values; either passes. */
export const ARCHETYPES: Record<'A' | 'B' | 'C' | 'D', Config> = {
  A: { D1: 'Silicon', D2: 'Trust Decay', D3: 'Bilateral', D4: 'Heterogeneous Triple', D5: 'Trickle-Truth', D6: 'Event-Streamed', D7: 'Observer Consensus', D8: 'Presumptively Wrong', D9: 'Fully Automated' },
  B: { D1: 'Software CA', D2: 'ABAC', D3: 'Network', D4: 'Single Source', D5: 'Hard Deny', D6: 'Push', D7: 'Implicit Trust', D8: 'Siloed', D9: '24/7 SOC' },
  C: { D1: 'Software CA', D2: 'Static JIT', D3: 'Application / Gateway', D4: 'None (TOFU)', D5: 'Degrade', D6: 'GitOps', D7: 'Implicit Trust', D8: 'Fused', D9: 'Small Rotation' },
  D: { D1: 'Software CA', D2: 'Static JIT', D3: 'Application / Gateway', D4: 'Single Source', D5: 'Auto-Escalate', D6: 'Push', D7: 'Implicit Trust', D8: 'Fused', D9: 'Single Point of Failure' },
};

export const brokenBy = (c: Config, rules: Exclusion[] = EXCLUSIONS) =>
  rules.filter((r) => r.a[1].includes(c[r.a[0]]) && r.b[1].includes(c[r.b[0]]));

export const axiomsScreenedOut = (c: Config) =>
  Object.entries(AXIOM_SCREEN)
    .filter(([, need]) => (Object.entries(need) as [Dim, string[]][]).some(([d, ok]) => !ok.includes(c[d])))
    .map(([n]) => Number(n));

const valuesPassingScreen = (d: Dim) =>
  DIMENSIONS[d].filter((v) => Object.values(AXIOM_SCREEN).every((need) => !need[d] || need[d].includes(v)));

/** Count configurations that break none of `rules`, over the given values per dimension. */
export function count(rules: Exclusion[], values: (d: Dim) => readonly string[] = (d) => DIMENSIONS[d]): number {
  const compiled = rules.map((r) => {
    const [i, j] = [DIMS.indexOf(r.a[0]), DIMS.indexOf(r.b[0])];
    return i < j ? { i, j, x: r.a[1], y: r.b[1] } : { i: j, j: i, x: r.b[1], y: r.a[1] };
  });
  const picked: string[] = [];
  const walk = (k: number): number => {
    if (k === DIMS.length) return 1;
    let n = 0;
    for (const v of values(DIMS[k])) {
      if (compiled.some((r) => r.j === k && r.y.includes(v) && r.x.includes(picked[r.i]))) continue;
      picked[k] = v;
      n += walk(k + 1);
    }
    return n;
  };
  return walk(0);
}

type Assessment = {
  total: number;
  bookOnly: number;
  coherent: number;
  dropOne: { id: string; n: number }[];
  screened: number;
  openValues: Record<Dim, string[]>;
};

let assessed: Assessment | undefined;

/** Counts at each step. The rules are constants, so the result is computed once per process. */
export function assess(): Assessment {
  if (assessed) return assessed;
  const book = EXCLUSIONS.filter((r) => r.basis === 'book');
  const judgement = EXCLUSIONS.filter((r) => r.basis === 'judgement');
  const coherent = count(EXCLUSIONS);
  const dropOne = judgement.map((r) => ({ id: r.id, n: count(EXCLUSIONS.filter((x) => x !== r)) }));
  return (assessed = {
    total: count([]),
    bookOnly: count(book),
    coherent,
    dropOne,
    screened: count(EXCLUSIONS, valuesPassingScreen),
    openValues: Object.fromEntries(DIMS.map((d) => [d, valuesPassingScreen(d)])) as Record<Dim, string[]>,
  });
}

const fmt = (n: number) => n.toLocaleString('en-US');

export function renderTables(): string {
  const r = assess();
  const pct = (n: number) => `${((100 * n) / r.total).toFixed(n / r.total < 0.001 ? 3 : 1)}%`;
  const worst = r.dropOne.reduce((m, x) => (x.n > m.n ? x : m));
  const pairs = DIMS.flatMap((a, i) => DIMS.slice(i + 1).map((b) => [a, b] as const));
  const lines = [
    '### Counts',
    '',
    '| Filter | Configurations | Share |',
    '|---|---:|---:|',
    `| All combinations | ${fmt(r.total)} | 100% |`,
    `| After exclusions stated in the book | ${fmt(r.bookOnly)} | ${pct(r.bookOnly)} |`,
    `| After the author's judgement exclusions as well | ${fmt(r.coherent)} | ${pct(r.coherent)} |`,
    `| And passing the axiom screen | ${fmt(r.screened)} | ${pct(r.screened)} |`,
    '',
    `Removing any single judgement exclusion moves the third row to at most ${fmt(worst.n)} (${worst.id}).`,
    '',
    '### Exclusions',
    '',
    '| ID | Values | Cannot pair with | Basis | Reason |',
    '|---|---|---|---|---|',
    ...EXCLUSIONS.map((x) => `| ${x.id} | ${x.a[0]}: ${x.a[1].join(', ')} | ${x.b[0]}: ${x.b[1].join(', ')} | ${x.basis} | ${x.why} |`),
    '',
    '### All 36 pairs',
    '',
    'Each cell lists the exclusions that apply to that pair of dimensions. A dot means the pair was assessed and no combination was excluded.',
    '',
    `| | ${DIMS.slice(1).join(' | ')} |`,
    `|---|${DIMS.slice(1).map(() => '---').join('|')}|`,
    ...DIMS.slice(0, -1).map((a) => `| **${a}** | ${DIMS.slice(1).map((b) => {
      if (!pairs.some(([x, y]) => x === a && y === b)) return '';
      const ids = EXCLUSIONS.filter((x) => [x.a[0], x.b[0]].sort().join() === `${a},${b}`).map((x) => x.id);
      return ids.join(', ') || '·';
    }).join(' | ')} |`),
    '',
    '### Values that pass the axiom screen',
    '',
    '| Dimension | Values left open |',
    '|---|---|',
    ...DIMS.map((d) => `| ${d} | ${r.openValues[d].join(', ')} |`),
  ];
  return lines.join('\n');
}
