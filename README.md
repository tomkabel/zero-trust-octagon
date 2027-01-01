<div align="center">

# Zero-Trust Octagon

A vendor-neutral reference book that defines zero-trust as eight testable axioms, with reference code in TypeScript.

[![CI](https://img.shields.io/github/actions/workflow/status/tomkabel/zero-trust-octagon/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white)](https://github.com/tomkabel/zero-trust-octagon/actions/workflows/ci.yml)
[![Read online](https://img.shields.io/badge/read-online-2d5be0?logo=vitepress&logoColor=white)](https://tomkabel.github.io/zero-trust-octagon/)
[![Text: CC BY-SA 4.0](https://img.shields.io/badge/text-CC%20BY--SA%204.0-lightgrey)](LICENSE)
[![Code: MPL 2.0](https://img.shields.io/badge/code-MPL%202.0-lightgrey)](LICENSES/MPL-2.0.txt)
[![Last commit](https://img.shields.io/github/last-commit/tomkabel/zero-trust-octagon/main)](https://github.com/tomkabel/zero-trust-octagon/commits/main)

**[Read the book →](https://tomkabel.github.io/zero-trust-octagon/)**

<img src="docs/public/images/covers/index.webp" alt="Line drawing of an eight-sided instrument, one symbol per axiom, wired to an open book on a workbench" width="720">

</div>

> [!IMPORTANT]
> An architecture that fails one axiom is not zero-trust by this book's definition. Passing all eight does not make it secure. Chapter 2 lists the [assumptions](docs/01-foundations/02-the-octagon.md#assumptions) the axioms rest on and the [failures they do not cover](docs/01-foundations/02-the-octagon.md#what-the-axioms-do-not-cover).

## What this covers

Maturity models measure how far an adoption programme has progressed. This book asks a different question: which properties must hold before the architecture can be called zero-trust at all? It answers in four steps:

1. **Axioms.** Eight requirements, each turned into an audit question scored green, yellow or red.
2. **Matrix.** Nine design dimensions that replace the single maturity ladder.
3. **Breach traces.** Four example organizations attacked step by step, from first access to post-mortem.
4. **Pathways.** Hardening plans for 24, 12 and 6 months, with gate checks and a pivot for each way they fail.

It is written for security architects, SREs, security engineers and technical leaders. You need working knowledge of containers, orchestration and service mesh, plus the basics of TLS, JWT and PKI.

## Start here

| If you want to… | Read |
| --- | --- |
| Audit an architecture | [The Octagon as Validation Instrument](docs/01-foundations/03-octagon-as-instrument.md) · [Validation checklist](docs/appendix/appendix-b-validation-checklist.md) |
| Find your archetype and plan | [Self-Assessment](docs/04-synthesis/13-self-assessment.md), twelve questions |
| Understand the argument | [The Case for Zero Trust](docs/01-foundations/01-the-case-for-zero-trust.md) · [The Octagon](docs/01-foundations/02-the-octagon.md) |
| See how designs fail under attack | [Cross-Trace Synthesis](docs/03-archetypes/12-cross-trace-synthesis.md) |
| Map it to CISA's maturity model | [CISA ZTMM v2.0 crosswalk](docs/appendix/appendix-e-cisa-ztmm-crosswalk.md) |
| Plan for post-quantum and AI threats | [Quantum + AI stress-tests](docs/appendix/appendix-a-quantum-ai-threats.md) |
| Look something up | [Quick-reference card](docs/appendix/appendix-d-quick-reference.md) · [Glossary](docs/appendix/appendix-c-glossary.md) |
| Build it | [Engineering specs](docs/engineering/index.md) · [Reference code](#reference-code) |

The [online edition](https://tomkabel.github.io/zero-trust-octagon/) adds full-text search, a sidebar and dark mode.

## The eight axioms

| # | Axiom | Requirement |
| --- | --- | --- |
| 1 | [No Intrinsic Trust](docs/01-foundations/02-the-octagon.md#axiom-1-no-intrinsic-trust) | Trust is a verdict made for each access decision, never a property of the entity |
| 2 | [Explicit, Verifiable Policy](docs/01-foundations/02-the-octagon.md#axiom-2-explicit-verifiable-policy) | Policy is declared, non-contradictory, and a third party can replay its decisions |
| 3 | [Unbypassable Mediation](docs/01-foundations/02-the-octagon.md#axiom-3-unbypassable-mediation) | No path between subject and object escapes evaluation |
| 4 | [Continuous Verification](docs/01-foundations/02-the-octagon.md#axiom-4-continuous-verification) | Verdicts expire, and risk sets how often they are renewed |
| 5 | [Deterministic Bounded Authority](docs/01-foundations/02-the-octagon.md#axiom-5-deterministic-bounded-authority) | The blast radius of a grant can be calculated before the grant is made |
| 6 | [Byzantine Fault Tolerance](docs/01-foundations/02-the-octagon.md#axiom-6-byzantine-fault-tolerance) | The system keeps its integrity when a bounded number of its own components act maliciously |
| 7 | [Epistemic Integrity](docs/01-foundations/02-the-octagon.md#axiom-7-epistemic-integrity--provenance-of-state) | Inputs carry cryptographic proof of origin; unattested data may deny access, never grant it |
| 8 | [Bilateral Symmetry](docs/01-foundations/02-the-octagon.md#axiom-8-bilateral-symmetry--mutual-verification) | Requester and resource each prove their state before any data moves |

## Key results

### The axioms narrow the design space, but not to one answer

The [matrix](docs/02-methodology/04-the-morphological-matrix.md) has nine dimensions, from trust anchor to human continuity. The code in [`src/matrix`](src/matrix/crossConsistency.ts) counts the combinations that survive each filter:

| Filter | Configurations left |
| --- | ---: |
| All combinations | 3,888,000 |
| Minus contradictions stated in the book | 2,401,344 |
| Minus contradictions the author judges incoherent | 1,590,174 |
| Passing the axiom screen | 912 |

The screen is a filter, not a proof, and some exclusions are judgement calls. [Appendix H](docs/appendix/appendix-h-cross-consistency.md) lists every rule with its reason. If you disagree with one, edit it in the code and run `npm run matrix` to see the new counts.

### Three of the four example architectures fail most axioms

| Archetype | Satisfied | Partial | Violated | Way in | Hardening plan |
| --- | ---: | ---: | ---: | --- | --- |
| [A: Holy Grail](docs/03-archetypes/08-archetype-a-holy-grail.md) | 8 | 0 | 0 | Compromised user | None: this is the target |
| [B: Fortune 500](docs/03-archetypes/09-archetype-b-fortune-500.md) | 0 | 1 | 7 | Stolen session token | [24 months](docs/04-synthesis/14-enterprise-turnaround.md) |
| [C: Startup](docs/03-archetypes/10-archetype-c-startup.md) | 1 | 2 | 5 | Typosquatted dependency | [12 months](docs/04-synthesis/15-velocity-defender.md) |
| [D: Lean Defense](docs/03-archetypes/11-archetype-d-lean-defense.md) | 2 | 1 | 5 | MFA fatigue and SaaS session hijack | [6 months](docs/04-synthesis/16-scaling-pat.md) |

These are the author's scores for constructed scenarios, not measurements of real companies. Axioms 4, 6 and 7 are violated in all three deployments that fail. Scores per axiom are in [Chapter 3](docs/01-foundations/03-octagon-as-instrument.md#the-violation-matrix-all-four-archetypes).

## Reference code

The [16 engineering specs](docs/engineering/index.md) describe how to build the identity layer. Part of that design exists as tested TypeScript:

| Module | What it does |
| --- | --- |
| [`matrix`](src/matrix/crossConsistency.ts) | Counts coherent matrix configurations and generates the tables in Appendix H |
| [`webauthn-server`](src/webauthn-server/EnterpriseWebAuthnServerValidator.ts) | Verifies registration and sign-in, and requires trusted attestation from an approved authenticator model |
| [`webauthn-client`](src/webauthn-client/WebAuthnClientHandler.ts) | Creates and uses credentials in the browser, with enterprise attestation |
| [`enrollment`](src/enrollment/createEnrollmentOrchestrator.ts) | Runs device enrollment and sets up attestation trust at start-up |
| [`zta-redis`](src/zta-redis/ZtaRedisPipelineManager.ts) | Issues single-use challenges and records session revocations |
| [`zta-siem`](src/zta-siem/ztaLogger.ts) | Writes structured security events as JSON |
| [`identity-fabric`](src/identity-fabric/IdentityFabric.ts) | Scores risk signals and routes sessions to allow, step-up or block |
| [`nfc-defense`](src/nfc-defense/AntiRelayEnrollmentEngine.ts) | Flags NFC relay attacks from latency, distance and elapsed time |
| [`channel-binding`](src/channel-binding/SoTAAntiRelayValidator.ts) | Binds an enrollment transaction to one NFC session |

> [!WARNING]
> Do not deploy this code as it is. The eIDAS and OID4VP token checks in `enrollment` and `identity-fabric` decode the token **without verifying a signature**, so anyone can forge one. Recorded session revocations are not yet checked anywhere, and the relying-party ID is a placeholder.
>
> Multi-region Redis, the SOAR playbook and the Go gRPC authorization service exist only as specs.

## Run it locally

Requires Node.js 22.18 or newer. CI uses Node.js 24.

```bash
git clone https://github.com/tomkabel/zero-trust-octagon.git
cd zero-trust-octagon
npm ci

npm run docs:dev     # the book, at http://localhost:5173/zero-trust-octagon/
npm test             # all tests; no Redis server needed
npm run typecheck
npm run matrix       # print the matrix counts and exclusion rules
```

Every pull request runs the type check, the tests and the production docs build. Changes to the book on `main` deploy to GitHub Pages.

## Repository layout

```text
.
├── docs/                  # The book (VitePress source)
│   ├── 01-foundations/    # Preface, axioms, audit method
│   ├── 02-methodology/    # Morphological matrix and meta-patterns
│   ├── 03-archetypes/     # Four breach traces and their synthesis
│   ├── 04-synthesis/      # Self-assessment, pathways, conclusion
│   ├── appendix/          # Appendices A to H
│   └── engineering/       # Implementation specs
├── src/                   # Reference code and tests
├── research/              # Annotated bibliography and source notes
├── docker-compose.yml     # Redis for the challenge pipeline
├── fluent-bit.conf        # Log forwarding example
└── CITATION.cff           # Citation metadata
```

## Corrections

The book has changed its claims under criticism before: an earlier edition said "about a dozen" configurations were defensible, and [Appendix H](docs/appendix/appendix-h-cross-consistency.md) withdraws that figure and publishes the count. If you find an error, [open an issue](https://github.com/tomkabel/zero-trust-octagon/issues) with the chapter, the claim and a source that contradicts it. Pull requests are welcome; run `npm test` and `npm run docs:build` first.

Report security problems in the reference code [privately](https://github.com/tomkabel/zero-trust-octagon/security/advisories/new), not in a public issue.

## Cite this work

GitHub's **Cite this repository** button reads [`CITATION.cff`](CITATION.cff) and exports APA or BibTeX.

## License

Copyright © 2026 Tom Kristian Abel. The license depends on the content:

- **Text and figures** (`docs/`, `research/` and all other prose): [Creative Commons Attribution-ShareAlike 4.0 International](LICENSE) (CC BY-SA 4.0). You may share and adapt it, including commercially, with attribution; adaptations must be released under the same license.
- **Code and configuration** (`src/`, build and test configuration, `docker-compose.yml`, `fluent-bit.conf`): [Mozilla Public License 2.0](LICENSES/MPL-2.0.txt) (MPL-2.0). You can use the reference implementations in any project; changes to these files must stay under MPL-2.0.

Copies obtained under the earlier CC BY 4.0 notice keep those terms.

---

<div align="center">
Written by <a href="https://github.com/tomkabel">Tom Kristian Abel</a>
</div>
