import minutes from './minutes.json'
import type { LessonContent, LessonMeta, ModuleMeta } from './types'

const files = import.meta.glob<{ lesson: LessonContent }>('./lessons/*/index.ts')
/** A lesson can be watched once voice.py has recorded it, which adds its length to minutes.json. */
const p = (id: string, name: string, title: string, sections: string, labs: string, summary: string): LessonMeta => {
  const length = (minutes as Record<string, number>)[name]
  return { id, name, title, sections: sections ? sections.split(' ') : [], labs: labs ? labs.split(' ') : [], summary, ...(length ? { load: () => files[`./lessons/${name}/index.ts`]().then((m) => m.lesson), audio: `./academy/${name}.mp3`, minutes: length } : {}) }
}

/** Light metadata only: Home, search and the module list import this without pulling in any lesson. */
export const MODULES: ModuleMeta[] = [
  { num: 1, title: 'Security mindset', goal: 'Name what you protect, and from whom.', hue: '#e6b273', icon: '🧭', lessons: [
    p('1.1', 'wall', 'Why the chip is the weak wall', '1.1', 'stack-of-trust', 'A steel door in a plasterboard wall: why attackers skip the mathematics and go for the chip, and what the lowest layer owes the ones above it.'),
    p('1.2', 'props', 'One message, seven security properties', '1.2', 'properties-wire', 'One message crosses a hostile wire. Break one property at a time, from confidentiality to freshness, and see which tool restores it.'),
    p('1.3', 'threat', 'Threat models: name your attacker', '1.3', '', 'Before any defence: what are you protecting, from whom, and at what price? Build a threat model you can put a number on.')] },
  { num: 2, title: 'Cryptographic toolbox', goal: 'The few primitives every secure chip is built from.', hue: '#60a5fa', icon: '🔑', lessons: [
    p('2.1', 'aesmodes', 'AES, modes of operation and AEAD', '1.4 1.5', 'ecb-ctr', 'The same strong cipher, used badly, still shows the picture. From one AES block to ECB, CTR and GCM.'),
    p('2.2', 'hashes', 'Hashes, HMAC and SHA-256 as a circuit', '1.6 1.11', 'avalanche', 'Change one letter and half the output flips. How hashes and HMAC work, and what SHA-256 looks like as a circuit.'),
    p('2.3', 'pubkey', 'Public keys: Diffie–Hellman, signatures, certificates', '1.7', 'dh rsa', 'Two strangers agree on a secret in public. Diffie–Hellman, signatures and certificates with numbers small enough to check by hand.'),
    p('2.4', 'fresh', 'Randomness and freshness', '1.8 1.10', 'trng', 'A perfect message, replayed, opens the door again. Nonces, counters, timestamps, and where good randomness comes from.')] },
  { num: 3, title: 'How chips are attacked', goal: 'See each attack work, then see why.', hue: '#f87171', icon: '⚡', lessons: [
    p('3.1', 'timing', 'Timing and cache attacks', '2.1 2.2', 'timing', 'A comparison that stops at the first wrong byte gives the password away. Timing and cache attacks, and code that takes the same time.'),
    p('3.2', 'power', 'Reading a key from a power trace', '2.3 2.12', 'cpa presi-cpa masking pdn', 'Current follows data. Watch a correlation attack pull an AES key byte out of noise, then see what hiding, masking and decoupling really buy.'),
    p('3.3', 'fault', 'Fault injection: one glitch, one skipped check', '2.4', 'glitch', 'One badly timed glitch and the check never happens. How faults are injected, and why one wrong AES result can cost the key.'),
    p('3.4', 'rowhammer', 'Rowhammer and memory-bus attacks', '2.5 2.7', 'rowhammer', 'Read two rows often enough and their neighbour changes. Rowhammer, memory-bus probing, and what really stops them.'),
    p('3.5', 'spectre', 'Spectre and transient execution', '2.6', 'spectre', 'The processor guesses, is wrong, and takes it all back, except for a trace in the cache. Transient execution step by step.'),
    p('3.6', 'trojan', 'Trojans, supply chain and debug ports', '2.8 2.9 2.10 2.11', 'trojan', 'A few extra gates that wake up once. Trojans, the supply chain, and the debug port somebody left open.')] },
  { num: 4, title: 'Defences and trusted devices', goal: 'Build a device that can prove what it runs.', hue: '#34d399', icon: '🛡️', lessons: [
    p('4.1', 'masking', 'Hiding and masking', '3.1 3.2 3.13', 'masking', 'Make the noise louder or make the data meaningless. Hiding, masking, and the glitch that breaks a correct proof.'),
    p('4.2', 'lockdown', 'Stopping faults and locking the chip down', '3.3 3.4 3.11 3.12', 'iot-planner', 'Detect the fault, spread the check, lock the debug port, and spend a limited budget where it counts.'),
    p('4.3', 'bootchain', 'Roots of trust and secure boot', '3.5 3.6', 'secure-boot', 'Every stage checks the next before it runs. Where the first trust comes from, and the mistake that opened a console.'),
    p('4.4', 'attest', 'Attestation, DICE, TPMs and TEEs', '3.7 3.8', 'attestation', 'How a device proves which software it runs. Measurements, DICE, TPMs and TEEs, and what a signature does not prove.')] },
  { num: 5, title: 'PUFs and random numbers', goal: 'Turn mismatch and jitter into keys.', hue: '#fbbf24', icon: '🧬', lessons: [
    p('5.1', 'arbiter', 'The arbiter PUF, a race inside the chip', '3.9 5.2', 'arbiter puf-model puf-metrics fuzzy', 'Two identical chips are never identical. Follow two edges racing through the silicon, measure the fingerprint, and see why 65 numbers are enough to break it.'),
    p('5.2', 'xorpuf', 'Modelling attacks and why strong PUFs fall', '5.3', 'puf-model', 'Add XORs and the attack gets harder, and so does reading your own chip. Why strong PUFs keep falling to machine learning.'),
    p('5.3', 'ropuf', 'RO and SRAM PUFs, measured with error bars', '5.4 5.5', 'puf-metrics', 'Ring oscillators and memory cells as fingerprints: how to measure uniqueness and reliability with honest error bars.'),
    p('5.4', 'fuzzy', 'Min-entropy and the fuzzy extractor', '5.1 5.6', 'min-entropy fuzzy', 'A fingerprint that changes a little every time cannot be a key. Count its real entropy, then correct it without leaking it.'),
    p('5.5', 'trng', 'True random number generators', '3.10 5.7', 'trng', 'Jitter into random bits: sampling, bias, correction, and the health tests that notice when the source dies.')] },
  { num: 6, title: 'Protocols, IoT and ledgers', goal: 'Good primitives still fail inside a bad protocol.', hue: '#2dd4bf', icon: '🌐', lessons: [
    p('6.1', 'lowe', 'The network is the attacker: Needham–Schroeder', '6.1 6.2 6.3 6.4', 'lowe', 'A protocol trusted for 17 years, broken by a man in the middle who breaks no cipher. Find the missing name.'),
    p('6.2', 'ake', 'Authenticated key exchange for small devices', '6.5 6.6', 'sigma', 'Two small devices agree on a key and prove who they are. What each message is for, and what forward secrecy costs.'),
    p('6.3', 'ledger', 'PUF protocols and blockchain anchoring', '5.8 6.7 6.8', 'merkle', 'A PUF inside a protocol, and what a blockchain really adds: one small hash that nobody can quietly rewrite.')] },
  { num: 7, title: 'Secure RTL and verification', goal: 'Find the bug before the mask set.', hue: '#c084fc', icon: '🔍', lessons: [
    p('7.1', 'rtlbugs', 'How RTL gets security bugs', '7.1 7.2 7.8', '', 'The test passed and the key still leaked. Four classic RTL holes, state machines that survive a fault, and what synthesis removes.'),
    p('7.2', 'presi', 'Finding leakage before silicon', '7.3 7.4 7.7', 'presi-cpa masked-and', 'Attack your own RTL before the mask set exists: count bit flips, run the correlation, then hunt glitches in a masked gate.'),
    p('7.3', 'formal', 'Formal proofs and information-flow tracking', '7.5 7.6', 'bmc glift', 'Do not try inputs, prove a sentence. Bounded checking, induction, and following a secret like ink through the gates.')] },
  { num: 8, title: 'Post-quantum hardware', goal: 'What changes on the chip, and by when.', hue: '#f472b6', icon: '⚛️', lessons: [
    p('8.1', 'quantum', 'The quantum threat and the migration clock', '1.9 4.7 8.1 8.2 8.7', 'mosca pqc-sizes strength', 'What a quantum computer breaks, what it does not, and one inequality that tells you when to start moving.'),
    p('8.2', 'mlkem', 'Inside ML-KEM: hiding a bit in noise', '8.3', 'lwe', 'Equations with a small error that nobody can solve. Encrypt one bit on a clock of 3329 numbers and read it back.'),
    p('8.3', 'ntt', 'The NTT, division-free reduction and leaks', '8.4 8.5 8.6', 'ntt barrett', 'The hardware heart of ML-KEM: a butterfly, a remainder without a division, and the leaks that follow the secret.')] },
  { num: 9, title: 'Physical design and analog security', goal: 'Where layout engineers decide security.', hue: '#fb923c', icon: '📐', lessons: [
    p('9.1', 'shield', 'Shields, sensors and timing canaries', '9.1 9.2 9.5', 'shield canary', 'A needle on the key wire. Build an active shield, light sensors and a timing canary, and see how each one is fooled.'),
    p('9.2', 'a2', 'A2: an analog Trojan the size of a gate', '9.4 4.11', 'a2', 'A Trojan the size of one gate that counts with charge instead of flip-flops. You need to think like an analog designer to see it.'),
    p('9.3', 'pdn', 'Power delivery, shared FPGAs and layout as a defence', '9.3 9.7 9.8', 'pdn', 'Your neighbour in the cloud reads your key from the shared power. What decap hides, what it does not, and why matching is security.'),
    p('9.4', 'stack3d', 'Backside power, 3D stacking and chiplets', '9.6 4.9', '', 'Power moves behind the chip and dies are stacked. What that does to old assumptions, with facts and judgement kept apart.')] },
  { num: 10, title: 'Privacy and the frontier', goal: 'Compute on data you are not allowed to see.', hue: '#818cf8', icon: '🔭', lessons: [
    p('10.1', 'hidden', 'Computing on hidden data: FHE and MPC', '4.1 4.2 4.3', 'paillier mpc', 'Add up five salaries without seeing one. Secret sharing, homomorphic encryption, and the noise that limits it.'),
    p('10.2', 'zk', 'Zero-knowledge proofs and differential privacy', '4.4 4.5', 'zk dp', 'Prove you know the word without saying it, and publish statistics without exposing a house. Both with a budget.'),
    p('10.3', 'confid', 'Confidential computing and memory-safe chips', '4.6 4.8', '', 'Pointers with fences, memory with colours, and servers that cannot read you, until somebody opens the case.'),
    p('10.4', 'frontier', 'AI hardware, regulation and open research', '4.10 4.12 4.13 4.14', '', 'AI chips as victims and as tools, the new European law, and four open questions worth a paper.')] },
]
export const LESSONS = MODULES.flatMap((m) => m.lessons)
/** The lesson a lab belongs to: the one that teaches the lab's topic, else the first that links to it. */
export function lessonOfLab(lab: { id: string; section?: string }): { lesson: LessonMeta; module: ModuleMeta } | undefined {
  const all = MODULES.flatMap((module) => module.lessons.filter((l) => l.labs.includes(lab.id)).map((lesson) => ({ lesson, module })))
  return all.find((x) => !!lab.section && x.lesson.sections.includes(lab.section)) ?? all[0]
}
