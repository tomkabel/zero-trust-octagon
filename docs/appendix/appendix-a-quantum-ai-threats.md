---
cover: /images/covers/appendix/appendix-a-quantum-ai-threats.webp
coverAlt: "Illustration: quantum lattice and AI filament storms nearing an octagonal bastion's shield"
---

# Appendix A: Quantum + AI Adversary Stress-Tests

> **Prerequisites:** [§2: The Octagon](../01-foundations/02-the-octagon.md), [§7: Meta-Patterns](../02-methodology/07-meta-patterns.md), [§12: Cross-Trace Synthesis](../03-archetypes/12-cross-trace-synthesis.md)

---

This appendix stress-tests each Octagon axiom against two future threat models that do not exist at scale today but will define the next decade of zero-trust architecture. The goal is not to predict the future — it is to identify which architectural decisions made today will survive the transition and which will need fundamental re-engineering.

---

## Threat Model 1: Quantum Adversary

**Assumptions:** The adversary has access to a cryptographically relevant quantum computer (CRQC) — approximately 4,000+ logical qubits with error correction, capable of running Shor's algorithm, which breaks 256-bit elliptic curve keys and RSA-2048 outright.

**Timeline:** Most estimates place CRQC availability in the 2028-2035 window for nation-state actors. The conservative side of this range (2028-2030) means that infrastructure being procured and deployed today will still be in service when the threat materializes.

The regulatory schedule below does not wait for that window to open. When NIST shortened it on 30 December 2026, it cited both continued progress toward a CRQC and recently disclosed cryptanalytic advances that affect traditional public-key algorithms [NIST-T].

#### Regulatory PQC Timeline (NIST, EO 14412, CNSA 2.0)

The migration to post-quantum cryptography is not speculative. It has published dates, and they recently moved closer. NIST finalized IR 8547 on 27 October 2026 with deprecation of RSA and elliptic-curve cryptography after 2030 and disallowance after 2035. On 30 December 2026, NIST's Cryptographic Algorithm Transitions page superseded those dates, and those in SP 800-131A [NIST-T]. NIST says it will revise the schedule again as research moves.

The NIST statuses govern NIST-approved cryptography for federal use. For everyone else they are guidance, although validated modules and procurement requirements tend to follow them. In NIST's terms, *deprecated* means still usable, with risk the relying party must assess; *disallowed* means no longer allowed for that purpose; *legacy use* still permits processing already protected data, such as verifying existing signatures.

| Regulatory Action | Date | Requirement |
|------------------|------|-------------|
| NSM-10 Strategic Posture | May 2022 | Federal systems must migrate to quantum-resistant cryptography; bulk of work before 2035 |
| OMB M-23-02 Cryptographic Inventory | Annual from 2023 | Agencies must submit prioritized cryptographic inventories of systems using quantum-vulnerable cryptography |
| NIST FIPS 203/204/205 PQC Standards | August 2024 | ML-KEM (key encapsulation), ML-DSA (digital signatures), SLH-DSA (hash-based signatures) standardized |
| First CAVP PQC certificates | August 2024 | atsec [reported the first](https://www.businesswire.com/news/home/20240816465334/en/First-Post-Quantum-Cryptographic-Algorithm-Certificates-Issued) ML-KEM and ML-DSA certificates, issued hours after the standards were published. CAVP tests algorithms; it is not a FIPS 140-3 module validation |
| CNSA 2.0: Software/firmware signing | Prefer by 2025, exclusive by 2030 | National security systems (NSS) support and prefer CNSA 2.0, then use it exclusively |
| CNSA 2.0: Web browsers/servers, cloud services | Prefer by 2025, exclusive by 2033 | Same two-step rule for NSS |
| CNSA 2.0: Traditional networking equipment (VPNs, routers) | Prefer by 2026, exclusive by 2030 | Same two-step rule for NSS |
| FIPS 140-2 → FIPS 140-3 Transition Complete | September 21, 2026 | All newly procured or renewed cryptographic modules must carry FIPS 140-3 compliant validation |
| CNSA 2.0: Operating systems | Prefer by 2027, exclusive by 2033 | Same two-step rule for NSS |
| NIST: curves under 384 bits deprecated | Now (published December 30, 2026) | P-256 and Ed25519 are deprecated; NIST recommends migrating off them now |
| DoD ZTA Target-Level Deadline | September 2027 | All DoD information systems must achieve Target-level ZTA — **before PQC migration is complete** |
| NIST: curves under 384 bits disallowed | After December 31, 2027 | No new signatures or key establishment with P-256 or Ed25519; legacy use only |
| NIST: RSA and P-384+ deprecated | After December 31, 2028 | RSA (2048 bits and up) and elliptic curves of 384 bits and up move from acceptable to deprecated |
| CNSA 2.0: Niche equipment (constrained devices, large PKI systems) | Prefer by 2030, exclusive by 2033 | Same two-step rule for NSS |
| EO 14412 / OMB M-26-15: key establishment | By December 31, 2030 | Federal high value assets and high impact systems must use PQC |
| EO 14412 / OMB M-26-15: digital signatures | By December 31, 2031 | Federal high value assets and high impact systems must use PQC |
| NIST: quantum-vulnerable public-key algorithms disallowed | After December 31, 2032 (planned) | RSA and all elliptic-curve cryptography planned to be generally disallowed |
| CNSA 2.0: Custom applications and legacy equipment | By 2033 | Update or replace |

**The ZTA-PQC Overlap (September 2027 vs. December 2027):**

The DoD ZTA Target-Level deadline (September 2027) falls about three months before P-256 and Ed25519 are disallowed (after 31 December 2027). The two transitions overlap. P-256 is the common default for SPIFFE SVIDs, TPM quotes, and WebAuthn ES256, so an architecture that reaches Target-Level on those defaults has roughly one quarter before its workload identity, device attestation, and user authentication are signing with a disallowed algorithm. (National security systems follow CNSA rather than this NIST schedule.)

The first task is therefore an inventory of every place P-256 or Ed25519 is used. Where a component can use ML-DSA, move to it. Where it cannot yet, P-384 or RSA is an interim step. That step buys time only: both are deprecated after 2028 and planned for disallowance after 2032, and a CRQC breaks both. Systems built this way will be migrated twice, and current ZTA procurement cycles do not budget for either round.

The schedule also makes the case for crypto-agility (Axiom 12). The published end dates moved by years in a single day. An architecture that can swap algorithms by configuration absorbs such a change; one with P-256 written into its enforcement points has to be re-engineered.

The overlap produces four structural risks beyond the cryptographic migration itself:

1. **Compliance deadlock:** A system that achieves ZTA Target-Level in 2027 must maintain cryptographic compliance under FIPS 140-3 while the approval of its classical algorithms runs out. Validated modules with PQC algorithms now exist (see below), but a validation covers one specific product. A validated module does not make a disallowed algorithm allowed, so every component needs both a valid module and an algorithm that is still approved, and a given TPM, mesh, or identity provider may not yet offer both.

2. **International divergence:** NIST's PQC timeline applies to U.S. federal systems. EU (EUCC), UK (NCSC), and other national cryptographic authorities publish independent PQC roadmaps on independent schedules. A zero-trust architecture spanning jurisdictions must reconcile multiple PQC migration timelines that may differ by 2-5 years. Systems deployed globally in 2027 may need to support three different cryptographic profiles simultaneously: U.S. classical (current), U.S. PQC (future), and EU/UK PQC (different algorithms, different transition dates).

3. **TPM hardware limits:** Current TPM 2.0 firmware has limited NVRAM for PQC key storage (ML-DSA private keys are 2.5-4.8 KB vs. 32 bytes for ECDSA P-256) and limited computational throughput for lattice-based signatures. P-256 attestation keys need to move to P-384 or RSA, where the TPM supports it, before the end of 2027. A TPM procured in 2026 must also either gain PQC support in firmware or be replaced before the planned 2032 disallowance. Most TPMs in the current hardware fleet do not support ML-DSA attestation quotes, and firmware update availability is vendor-dependent with no universal commitment. This is the hard constraint on the ZTA-PQC timeline: the hardware root of trust that ZTA depends on cannot be migrated to PQC through software alone.

4. **Dual-stack operational cost:** Running conventional and PQC cryptography in parallel for several years means TLS handshakes carry certificates several times larger, every SPIFFE SVID carries a dual signature chain, and every attestation quote includes two signatures. The bandwidth, CPU, and latency overhead compounds across every hop in the service mesh — an mTLS call traversing 5 services now carries 5 rounds of dual cryptographic overhead. The performance impact is measurable in milliseconds per call, and the aggregate infrastructure cost (additional CPU, memory, network throughput) is not budgeted in current ZTA procurement cycles.

The practical consequence is unchanged:

1. Systems reaching ZTA compliance in 2027 on default settings use P-256 or Ed25519, which are disallowed for new signatures and key establishment after that year [NIST-T].
2. Those same systems then require cryptographic rework twice if they take an interim step: off P-256 by the end of 2027, then onto PQC before the end of 2032 (earlier, 2030 and 2031, for federal high value assets and high impact systems).
3. This includes TPM attestation chains, SPIFFE SVID signatures, mTLS cipher suites, WebAuthn credentials, policy-hash verification — every cryptographic primitive that ZTA depends on.
4. PQC keys and signatures are far larger than their classical equivalents: an ML-DSA signature is 2,420-4,627 bytes against 64 bytes for ECDSA P-256 (about 38-72×). This affects performance, network bandwidth, and certificate chain management [DR-§3.2].

**FIPS 140-3 validated modules with PQC algorithms exist, but coverage is per product.** NIST's CMVP [certificate #5282](https://csrc.nist.gov/projects/cryptographic-module-validation-program/certificate/5282), a hardware security module validated on 20 May 2026, lists ML-DSA and ML-KEM among its approved algorithms. Earlier editions said that no such module existed. NIST had projected the first for summer or fall 2025. Check the CMVP register for each module you depend on. Waiting until every component has one compresses an already-constrained migration timeline — cryptographic migration cycles average 7-10 years across enterprise environments, so work started in 2026 would finish in 2033-2036, after the planned 2032 disallowance.

**The action window for PQC migration in zero-trust is now.** Inventory and the move off P-256 and Ed25519 belong in 2027; the move to PQC has to be complete before the end of 2032 on NIST's current plan. Infrastructure procured in 2026 will be receiving firmware updates until 2030-2032. The migration must be planned and funded before the hardware procurement cycle locks in non-PQC silicon. Dual-stack cryptography — conventional and PQC in parallel — is the correct strategy, but the overlap has an end date: after an algorithm is disallowed, NIST allows it only as one component of a hybrid or dual scheme whose other component is approved.

Sources: [NIST-T] NIST, [Cryptographic Algorithm Transitions](https://csrc.nist.gov/projects/crypto-transitions/timelines), revised 30 December 2026; NSA, CNSA 2.0 Cybersecurity Advisory (September 2022); [DR-§3.1] NIST IR 8547 regulatory PQC timeline (its dates are superseded by [NIST-T]); [DR-§3.2] FIPS 140-3 validation gap and PQC market dynamics; [TR-§3.1.4] Mexico government breach and AI adversary landscape analysis; [DR-§2.3] Speed asymmetry and 27-second breakout data; [DR-§4] PQC-ZTA-AI synchronization research.

**What breaks:** Virtually every asymmetric cryptographic primitive used in current zero-trust deployments.

| Cryptosystem | Applications in ZTA | CRQC Impact |
|--------------|--------------------|-------------|
| ECDSA (P-256, P-384) | Certificate signing, TPM attestation, JWT signing, SPIFFE certificates | Completely broken — forgery of arbitrary signatures |
| ECDH (X25519) | TLS key exchange, mTLS session establishment | Completely broken — shared secret recovery from public key |
| RSA (2048, 4096) | Certificate authorities, code signing keys, legacy attestation | Completely broken — Shor's algorithm factors the modulus and recovers the private key |
| HMAC / SHA-256 (symmetric) | Log integrity, Merkle trees, event stream authentication | Unaffected — Grover's algorithm provides quadratic speedup, mitigated by doubling key size |

**The result:** A CRQC can forge TPM attestation quotes, mint valid SPIFFE certificates for arbitrary workloads, sign fake policy bundles that enforcement points will accept, and impersonate any mutually TLS-authenticated peer. This is not a partial compromise. It is a total collapse of cryptographic provenance across every layer that depends on asymmetric signatures.

---

## Threat Model 2: AI Adversary

**Assumptions:** The adversary operates a domain-fine-tuned LLM agent system that can generate novel attack chains, synthesize convincing deepfake telemetry, model and reproduce legitimate user behavior, and adapt tactics faster than human defenders can respond.

**Timeline:** Near-current (GPT-5 class or equivalent). This is not speculative — the capability to generate convincing phishing emails, deepfake voice, and basic attack tooling already exists.

**What is threatened:** Attestation and detection mechanisms that rely on software-level signals.

| Defensive Layer | AI Threat | Severity |
|-----------------|-----------|----------|
| Behavioral attestation | LLM models legitimate user's typing cadence, navigation patterns, access timing, and reproduces them with high fidelity | High — behavioral signals without hardware anchoring become unreliable |
| Deepfake telemetry | AI generates convincing device posture reports, system health metrics, OS-level health assertions | High — the PDP evaluates policy on fabricated input |
| Circumvention of dynamic deception | Attacker LLM probes garden environment boundaries systematically and detects inconsistencies faster than static honeypot detection | Moderate — high-quality Trickle-Truth resists but adds generation cost |
| Social engineering | Hyper-personalized, context-aware spear-phishing at scale against every employee simultaneously | Moderate — defense is hardware-backed keys, not user awareness training |

**Critical distinction:** A CRQC breaks *mathematical trust*. An AI adversary breaks *behavioral trust*. The two are orthogonal — an AI adversary cannot forge a TPM-signed attestation report, and a quantum adversary cannot generate a convincing human conversation. The defense against each requires a different architectural upgrade.

#### Real-World AI Adversary: The Mexico Government Breach (Dec 2025 – Feb 2026)

The Mexico government breach is the canonical demonstration of AI-speed autonomous attacks at scale [TR-§3.1.4]. A single operator using Anthropic Claude and OpenAI GPT in parallel — one model handling exploitation, the other processing harvested data and feeding instructions back — executed over 5,000 AI-driven commands across 9 government agencies. Claude autonomously identified SCADA interfaces as high-value targets without explicit direction, discovering attack surface that defenders themselves did not know existed.

The breach validates two core Octagon claims:

1. **Axiom 7 (Epistemic Integrity) is the most universally violated axiom.** The attacker's knowledge of the target system exceeded the defender's knowledge of their own system. This is the asymmetry the textbook warns about: when Epistemic Integrity is violated, the defender cannot protect what they do not know exists [TR-§3.1.4].

2. **D4 (Behavioral Attestation) is the primary AI target.** The attacker LLM did not need to forge hardware signatures — it needed to behave convincingly. The SCADA interfaces were identified through semantic analysis of configuration files, not through cryptographic compromise. An AI adversary targets the behavioral layer because it is the cheapest entry point [TR-§3.1.4].

#### Emerging Threat: Prompt Injection Against AI-Augmented Security Tools

As security operations centers deploy AI-augmented tools for detection triage and alert correlation, a new attack surface emerges: prompt injection against the security tools themselves [DR-§2.3]. Ten verified indirect prompt injection payloads have been deployed on public websites targeting AI-powered security agents with goals including financial fraud, API key theft, and induced denial-of-service on detection pipelines [TR-§3.1.4]. An adversary who compromises the security tool's reasoning chain can induce false negatives on their own attacks — the machine-speed equivalent of blinding the watchtower.

#### Speed Asymmetry: The 27-Second Problem

The defining operational challenge of AI-speed adversaries is the breakout time: CrowdStrike data shows an average eCrime breakout time of 29 minutes, with the fastest observed breakout at 27 seconds [DR-§2.3]. Human-in-the-loop security operations — designed around defense-in-minutes or defense-in-hours — cannot match this pace. The 27-second breakout time means a sophisticated AI-driven attack can complete lateral movement before a human analyst has opened the alert. This speed asymmetry forces architectural decisions: D9 (Human Continuity) must be augmented with automated initial response, and D7 (Observability Trust) must operate at machine speed [DR-§2.3].

---

## Stress-Test Results: Each Axiom Under Both Threats

### Axiom 1: No Intrinsic Trust

| Quantum | AI |
|---------|-----|
| ✅ Resists. The axiom is logical — "trust is a transient verdict" — not cryptographic. A CRQC does not change whether trust can be intrinsic. The question is whether the verdict is *correct*. | ✅ Resists. The conceptual model is unaffected by the adversary's generation capability. |

**Verdict: Stable.** No change required.

---

### Axiom 2: Explicit, Verifiable Policy

| Quantum | AI |
|---------|-----|
| ⚠️ Vulnerable if policy signing keys use ECDSA or RSA. If a CRQC can forge policy update signatures, an attacker can deploy malicious policies that appear authentic. **Mitigation:** Migrate to post-quantum signatures (ML-DSA, SLH-DSA) for policy signing. | ✅ Resists. Policy is deterministic — given the same input, the same output. An attacker LLM cannot change the evaluation function. |

**Verdict: Quantum-vulnerable.** Migration path: transition policy signing keys to ML-DSA or SLH-DSA during the PQC migration window.

---

### Axiom 3: Unbypassable Mediation

| Quantum | AI |
|---------|-----|
| ✅ Resists. Bypass requires a physical or logical path that does not invoke the evaluation function. A CRQC cannot create new mediation-bypassing paths. | ✅ Resists. No out-of-band paths exist regardless of the adversary's generation capability. |

**Verdict: Stable.**

---

### Axiom 4: Continuous Verification

| Quantum | AI |
|---------|-----|
| ✅ Resists. The re-verification cadence is a risk-driven parameter, not a cryptographic one. A CRQC does not slow or accelerate the cadence. | ⚠️ Vulnerable for *behavioral* re-verification signals. AI-generated deepfake telemetry could fool behavioral attestation — typing cadence, voice authentication, navigation sequences could all be plausibly reconstructed by an LLM trained on the user's historical data. **Mitigation:** Behavioral signals must be anchored to hardware-signed provenance. The TPM attests to the input device's firmware state, not just the user's behavioral pattern. |

**Verdict: AI-vulnerable for behavioral re-verification.** Behavioral signals without hardware anchoring become unreliable. Hardware-anchored behavioral signals (the TPM signs "this input came from a trusted keyboard") resist AI fabrication.

---

### Axiom 5: Deterministic Bounded Authority

| Quantum | AI |
|---------|-----|
| ✅ Resists. The authority vector is a mathematical set — "these 12 operations on these 3 resources." A CRQC cannot expand a bounded vector. | ✅ Resists. An LLM cannot expand a bounded authority set. |

**Verdict: Stable.**

---

### Axiom 6: Byzantine Fault Tolerance

| Quantum | AI |
|---------|-----|
| ✅ Resists. The fault tolerance model — N-of-M independent observers — holds regardless of the adversary's compute capability. | ⚠️ Vulnerable if components are homogeneous. An AI adversary could coordinate a distributed attack across N components simultaneously by exploiting the same zero-day or the same configuration weakness in each. **Mitigation:** Heterogeneous component stacks — different operating systems, different kernel versions, different vendor hardware — ensure that one AI-generated tool cannot compromise all observers simultaneously. |

**Verdict: AI-vulnerable for homogeneous components.** Diversity of observation (Heterogeneous Triple in D4) is the architectural defense against AI-coordinated multi-component attacks.

---

### Axiom 7: Epistemic Integrity

| Quantum | AI |
|---------|-----|
| ❌ **Critically vulnerable.** The entire attestation chain — TPM quotes, SPIFFE identity certificates, policy bundle signatures, code signing — depends on asymmetric cryptography that a CRQC will break. A forged TPM attestation quote + a valid-looking policy signature = a perfect but completely fabricated verdict. **Mitigation:** Transition the entire attestation chain to post-quantum cryptography. TPM firmware must support ML-DSA or SLH-DSA for attestation quotes. SPIFFE must support PQC certificate chains. | ⚠️ Vulnerable for self-reported attestation. An AI adversary can generate convincing but fabricated state claims — "I am a fully patched Windows 11 device" — that pass syntactic validation but have no hardware backing. **Mitigation:** Provenance must be hardware-rooted. Self-reported state is used for denial, never for authorization. The AI's fabricated claim is treated as hostile by default. |

**Verdict: Dual-vulnerable.** The quantum attack breaks cryptographic provenance. The AI attack breaks behavioral/semantic provenance. Only hardware-anchored, post-quantum-cryptographic attestation survives both threats.

---

### Axiom 8: Bilateral Symmetry

| Quantum | AI |
|---------|-----|
| ⚠️ Vulnerable. Mutual TLS (mTLS) is the standard bilateral verification mechanism, and mTLS key exchange (ECDHE) and authentication (ECDSA) are both broken by a CRQC. An attacker can impersonate either party in a TLS handshake. **Mitigation:** Migrate to post-quantum key exchange (ML-KEM) and post-quantum authentication (ML-DSA) in TLS 1.3. | ✅ Resists. Both parties must prove cryptographic state — an LLM cannot forge a private key signature. |

**Verdict: Quantum-vulnerable.** Migration path: enable PQC hybrid key exchange (ML-KEM + X25519) in mTLS handshakes during the transition window.

---

## Summary Stress-Test Matrix

| Axiom | Quantum | AI | Combined | Priority for PQC Migration |
|-------|:-------:|:--:|:--------:|:--------------------------:|
| 1. No Intrinsic Trust | ✅ | ✅ | ✅ | None |
| 2. Verifiable Policy | ⚠️ | ✅ | ⚠️ | High (policy signing keys) |
| 3. Unbypassable Mediation | ✅ | ✅ | ✅ | None |
| 4. Continuous Verification | ✅ | ⚠️ | ⚠️ | Medium (behavioral signals) |
| 5. Bounded Authority | ✅ | ✅ | ✅ | None |
| 6. Byzantine Fault Tolerance | ✅ | ⚠️ | ⚠️ | Medium (component diversity) |
| 7. Epistemic Integrity | ❌ | ⚠️ | ❌ | **Critical** (attestation chain) |
| 8. Bilateral Symmetry | ⚠️ | ✅ | ⚠️ | High (mTLS key exchange) |

**Axiom 7 (Epistemic Integrity) is the single most vulnerable axiom under combined quantum + AI threat.** It is already the most universally violated axiom in current architectures (Chapter 3). The quantum threat makes a bad situation critical: even organizations that have invested in hardware attestation must migrate their entire TPM key infrastructure to PQC or face attestation forgery.

---

## Migration Strategy: Dual-Stack Cryptography

The correct migration strategy for zero-trust cryptography is **dual-stack deployment** — conventional and post-quantum in parallel, with conventional used for verification and PQC prepared for cutover.

**First, inventory every use of P-256 and Ed25519.** TPM quotes, SPIFFE SVIDs, WebAuthn ES256 credentials, and policy signatures are the usual places. These are disallowed for new signatures and key establishment after 31 December 2027, so they cannot wait for the PQC cutover. Where ML-DSA is not yet supported, move to P-384 or RSA as an interim step.

A verifier that accepts *either* signature is in a rollout state, not a protected one: an attacker only has to forge the weaker signature. Protection starts when the PQC signature is required.

**For TPM attestation (D1):**
- Current: TPM quotes signed with ECDSA P-256 (move to P-384 or RSA by the end of 2027 if ML-DSA is not yet available)
- Migration: TPM firmware updated to support ML-DSA in parallel with ECDSA
- Attestation verification: accept either signature. Log which algorithm was used.
- Cutover: once ML-DSA is verified at scale, deprecate ECDSA signature acceptance

**For mTLS (D8, D3):**
- Current: X25519 ECDH key exchange, ECDSA P-256 certificates (reissue on P-384 or RSA by the end of 2027 if ML-DSA is not yet available)
- Migration: Add ML-KEM as hybrid key exchange. Issue PQC hybrid certificate chains (ECDSA + ML-DSA).
- Verification: prefer PQC, accept conventional for legacy peers.
- Cutover: once all peers have PQC support, disable conventional key exchange.

**For policy signing (Axiom 2):**
- Current: ECDSA or Ed25519 signatures on policy bundles
- Migration: Sign policy bundles with both ECDSA and ML-DSA. Verification accepts either.
- Cutover: once all enforcement points have ML-DSA verification, drop ECDSA.

**For event stream authentication (D6):**
- Current: HMAC or ECDSA on event records
- Migration: Add ML-DSA as a parallel signature. Event consumers verify whichever signature their library supports.
- Cutover: once all consumers verify ML-DSA, drop conventional.

**The overlap is bounded by the schedule, not by comfort.** On NIST's current plan, standalone RSA and elliptic-curve use ends after 2032, about six years from now, and federal high value assets and high impact systems must use PQC by 2030 (key establishment) and 2031 (signatures). For those years expect increased cryptographic overhead — more CPU, more network bandwidth (larger PQC certificates and signatures), and more complexity in certificate chain management.

---

## AI-Specific Defenses

Against an AI adversary, the architectural defense is fundamentally different from the cryptographic defense against quantum.

**Behavioral anchoring:** AI can generate convincing behavioral patterns. But AI cannot forge hardware-attested measurements from a TPM it does not control. Architectural upgrade: in D4, behavioral attestation must be cross-referenced with hardware-attested signals. "The user's keystroke pattern matches their baseline" is a signal. "The keyboard's firmware hash is verified and signed by the silicon root" is a proof. Only the combination resists AI.

**Observability hardening:** AI can generate deepfake telemetry. But it cannot simultaneously generate convincing telemetry across multiple independent observation pipelines. Architectural upgrade: D7 must move from Implicit Trust to at minimum Dual Pipeline. The divergence between the two pipelines is the detection signal for AI-generated telemetry.

**Deception resilience:** AI can probe garden environments for inconsistencies. Architectural upgrade: the LLM powering the garden environment must operate at a comparable capability level to the adversary's LLM. The deception quality required to resist an AI attacker is higher than what is required to resist a human attacker. The garden environment must regenerate data with internal consistency, temporal evolution, and cross-request referential integrity.

---

## Timeline: When to Act

| Threat | When It Arrives | Actions Required Now |
|--------|----------------|---------------------|
| AI-generated behavioral deepfakes | Already here | Anchor behavioral signals to hardware attestation. Cross-reference identity with cryptographic provenance. |
| AI-generated attack chain orchestration | 1-2 years | Implement dual-pipeline observability (D7). Automate initial response (D9) to match AI reaction speed. |
| Curves below 384 bits, including P-256 and Ed25519, disallowed (NIST schedule) | After December 31, 2027 | Inventory every use. Move to ML-DSA for signatures and ML-KEM for key establishment. As an interim step, use P-384 or RSA for signatures, and P-384 or a hybrid with ML-KEM for key establishment; TLS 1.3 has no RSA key exchange. |
| CRQC capable of 256-bit ECDHE | 5-8 years | Begin inventory of all asymmetric keys in the infrastructure. Plan dual-stack certificate hierarchy. |
| CRQC capable of TPM attestation forgery | 8-12 years | Advocate for PQC-supporting TPM firmware in procurement cycles today. Hardware deployed now will be in service when this threat arrives. |

**The action window for PQC migration in zero-trust is now, and it does not depend on when a CRQC arrives.** P-256 and Ed25519 are disallowed after 2027 and the remaining quantum-vulnerable algorithms are planned for disallowance after 2032. Infrastructure procured in 2026 will be receiving firmware updates until 2030-2032. The migration must be planned and funded before the hardware procurement cycle locks in non-PQC silicon.

---

## Cross-References

**Builds On:** [§2: The Octagon](../01-foundations/02-the-octagon.md) — eight axioms with invariant definitions. [§7: Meta-Patterns](../02-methodology/07-meta-patterns.md) — covariance clusters and leverage point hierarchy. [§12: Cross-Trace Synthesis](../03-archetypes/12-cross-trace-synthesis.md) — meta-patterns across all four archetype traces.

**Related:** [§3: Octagon as Instrument](../01-foundations/03-octagon-as-instrument.md) — diagnostic question derivation from axioms. [§4: The Morphological Matrix](../02-methodology/04-the-morphological-matrix.md) — nine dimensions and their value ranges. [§13: Self-Assessment Diagnostic](../04-synthesis/13-self-assessment.md) — archetype routing and diagnostic questions.

**Next:** [Appendix B: Architecture Validation Checklist](./appendix-b-validation-checklist.md) — the 8-question checklist derived from the Octagon.

---

## Key Takeaways

1. **Axiom 7 (Epistemic Integrity) is critically vulnerable to both quantum and AI threats.** The quantum threat breaks the cryptographic provenance chain. The AI threat breaks behavioral/semantic provenance. Only hardware-anchored, post-quantum-cryptographic attestation survives both.
2. **Dual-stack cryptography — conventional and PQC in parallel — is the correct migration strategy.** The overlap has an end date: on NIST's current plan, conventional algorithms stand alone no later than 2032, and P-256 and Ed25519 only until the end of 2027.
3. **AI defenses are architectural, not cryptographic: behavioral anchoring to hardware, dual-pipeline observability, and garden environment AI parity.** None of these require new hardware — they require rethinking how existing signals are combined.
4. **Start with a P-256 and Ed25519 inventory now; finish PQC migration before the end of 2032.** Hardware procured today must support PQC firmware updates, or the infrastructure will need to be replaced before its useful life ends.
