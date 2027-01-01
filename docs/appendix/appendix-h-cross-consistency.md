---
title: "Appendix H: Cross-Consistency Assessment of the Matrix"
---

# Appendix H: Cross-Consistency Assessment of the Matrix

General morphological analysis reduces a configuration space by asking, for every pair of dimensions, which values cannot coexist. Earlier editions of this book applied that step informally and said that "about a dozen" configurations are coherent and defensible. That figure had no published analysis behind it, and the analysis below does not support it. It is withdrawn.

## How to read it

- **An exclusion is about coherence, not quality.** Archetypes B, C and D all survive, because organizations really run them. A weak combination stays in the space; only a contradictory one leaves.
- **Every exclusion has a basis.** "Book" means another chapter states the dependency, or the two definitions contradict each other. "Judgement" means the author holds the pair incoherent and you may disagree, so the counts are given with and without those rules.
- **The axiom screen is a filter, not a proof.** It keeps the values that Chapters 2 and 4 and Appendix D ask for. A configuration that passes can still violate an axiom in how it is deployed. Two relaxations matter. Axiom 1 adds no rule, because Appendix D allows any identity model for it. And the values named in [Pattern 8](../02-methodology/07-meta-patterns.md#pattern-8-the-axiom-to-dimension-mapping) are treated as examples: read as exclusive, they would require D6 to be Event-Streamed for Axiom 3 and Bilateral / Consensus for Axiom 8 at once, which no configuration can meet.

## What it shows

Coherence alone rules out part of the space and leaves more than a million configurations. The axioms do most of the narrowing. They leave hundreds of configurations, not a dozen.

The axioms do act as a floor. On this screen, D3 and D4 each keep one value and D1, D5 and D7 keep two. On those dimensions the choice is close to made. D2, D6, D8 and D9 stay open, and those are the choices that separate one sound architecture from another. Reaching a dozen would mean fixing most of the remaining dimensions to one value each, which would turn the matrix back into the single ladder it replaces.

The screen leaves all five D8 values open, including Siloed, because no axiom table names a required posture. Chapter 7 argues for a fused posture on leverage, not on axiom satisfaction.

## The assessment

The tables are generated from `src/matrix/crossConsistency.ts`. To test a different judgement, edit the exclusions there and run `npm run matrix`. The test suite fails if this page and the code disagree.

<!-- #region matrix -->
### Counts

| Filter | Configurations | Share |
|---|---:|---:|
| All combinations | 3,888,000 | 100% |
| After exclusions stated in the book | 2,401,344 | 61.8% |
| After the author's judgement exclusions as well | 1,590,174 | 40.9% |
| And passing the axiom screen | 912 | 0.023% |

Removing any single judgement exclusion moves the third row to at most 1,945,312 (X10).

If Axiom 8 accepted only Bilateral / Consensus on D6, the last row would be 240, and Archetype A would not be in it.

### Exclusions

| ID | Values | Cannot pair with | Basis | Reason |
|---|---|---|---|---|
| X1 | D5: Trickle-Truth | D6: Push, JIT Pull, GitOps, Embedded, Bilateral / Consensus | book | The graft must reach every enforcement point before the next request (Chapter 4, D6 trade-off). |
| X2 | D5: Trickle-Truth | D4: None (TOFU), Single Source | book | Low-signal attestation would deceive legitimate users (Chapter 7, Pattern 1). |
| X3 | D5: Trickle-Truth | D8: Siloed | book | Separate teams cannot run a coordinated graft and de-graft (Chapter 7, Pattern 2). |
| X4 | D5: Auto-Escalate | D9: Fully Automated | book | The definitions contradict each other: one requires a human in the initial response, the other excludes one. |
| X5 | D2: Trust Decay, Probationary | D4: None (TOFU), Single Source | book | Both identity models are defined by ongoing behavioral evidence, which these modalities do not produce. |
| X6 | D1: Software CA, Behavioral | D4: Cascading | book | The layered chain is defined as starting in silicon. |
| X7 | D1: Software CA, Behavioral | D7: Merkle-Attested | book | The Merkle root is defined as signed by a hardware enclave. |
| X8 | D1: Software CA, Behavioral | D4: Heterogeneous Triple | judgement | The hardware observer needs a hardware key to sign with. |
| X9 | D1: Behavioral | D3: Data | judgement | An envelope needs a key hierarchy; a behavioral anchor supplies none. |
| X10 | D4: None (TOFU), Single Source, Behavioral, Cascading, Continuous | D7: Observer Consensus | judgement | Consensus telemetry uses the same three observers as the triple. |
| X11 | D3: Network | D5: Micro-Friction, Trickle-Truth | judgement | Per-action friction and request rewriting need an enforcement point that sees requests. |
| X12 | D3: Network, Service Mesh | D6: Embedded | judgement | Policy that travels inside the data is enforced where the data is opened, not at a transport hop. |
| X13 | D3: Network | D6: Bilateral / Consensus | judgement | A perimeter device has no counterparty to agree a policy version with. |

### All 36 pairs

Each cell lists the exclusions that apply to that pair of dimensions. A dot means the pair was assessed and no combination was excluded.

| | D2 | D3 | D4 | D5 | D6 | D7 | D8 | D9 |
|---|---|---|---|---|---|---|---|---|
| **D1** | · | X9 | X6, X8 | · | · | X7 | · | · |
| **D2** |  | · | X5 | · | · | · | · | · |
| **D3** |  |  | · | X11 | X12, X13 | · | · | · |
| **D4** |  |  |  | X2 | · | X10 | · | · |
| **D5** |  |  |  |  | X1 | · | X3 | X4 |
| **D6** |  |  |  |  |  | · | · | · |
| **D7** |  |  |  |  |  |  | · | · |
| **D8** |  |  |  |  |  |  |  | · |

### Values that pass the axiom screen

| Dimension | Values left open |
|---|---|
| D1 | Hybrid Hierarchical, Silicon |
| D2 | Capability-Based, Trust Decay, Probationary, ZSP |
| D3 | Bilateral |
| D4 | Heterogeneous Triple |
| D5 | Micro-Friction, Trickle-Truth |
| D6 | GitOps, Bilateral / Consensus, Event-Streamed |
| D7 | Merkle-Attested, Observer Consensus |
| D8 | Siloed, Fused, Economic-Contract, Presumptively Wrong, Dojo-Trained |
| D9 | Small Rotation, 24/7 SOC, Fully Automated |
<!-- #endregion matrix -->

---

## Cross-References

**Builds On:** [§4: The Morphological Matrix](../02-methodology/04-the-morphological-matrix.md), [§7: Meta-Patterns](../02-methodology/07-meta-patterns.md)
**Related:** [Appendix D: Quick-Reference Card](./appendix-d-quick-reference.md)
