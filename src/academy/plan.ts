import type { LessonMeta, ModuleMeta } from './types'

const p = (id: string, title: string, sections: string, labs = ''): LessonMeta => ({ id, title, sections: sections.split(' '), labs: labs ? labs.split(' ') : [] })

/** Light metadata only: Home, search and the module list import this without pulling in any lesson. */
export const MODULES: ModuleMeta[] = [
  { num: 1, title: 'Security mindset', goal: 'Name what you protect, and from whom.', hue: '#e6b273', icon: '🧭', lessons: [
    p('1.1', 'Why the chip is the weak wall', '1.1', 'stack-of-trust'), p('1.2', 'One message, seven security properties', '1.2', 'properties-wire'), p('1.3', 'Threat models: name your attacker', '1.3')] },
  { num: 2, title: 'Cryptographic toolbox', goal: 'The few primitives every secure chip is built from.', hue: '#60a5fa', icon: '🔑', lessons: [
    p('2.1', 'AES, modes of operation and AEAD', '1.4 1.5', 'ecb-ctr'), p('2.2', 'Hashes, HMAC and SHA-256 as a circuit', '1.6 1.11', 'avalanche'), p('2.3', 'Public keys: Diffie–Hellman, signatures, certificates', '1.7', 'dh rsa'), p('2.4', 'Randomness and freshness', '1.8 1.10', 'trng')] },
  { num: 3, title: 'How chips are attacked', goal: 'See each attack work, then see why.', hue: '#f87171', icon: '⚡', lessons: [
    p('3.1', 'Timing and cache attacks', '2.1 2.2', 'timing'),
    { ...p('3.2', 'Reading a key from a power trace', '2.3 2.12', 'cpa presi-cpa masking pdn'), summary: 'Current follows data. Watch a correlation attack pull an AES key byte out of noise, then see what hiding, masking and decoupling really buy.', load: () => import('./lessons/power').then((m) => m.lesson), audio: './academy/power.mp3', minutes: 5 },
    p('3.3', 'Fault injection: one glitch, one skipped check', '2.4', 'glitch'), p('3.4', 'Rowhammer and memory-bus attacks', '2.5 2.7', 'rowhammer'), p('3.5', 'Spectre and transient execution', '2.6', 'spectre'), p('3.6', 'Trojans, supply chain and debug ports', '2.8 2.9 2.10 2.11', 'trojan')] },
  { num: 4, title: 'Defences and trusted devices', goal: 'Build a device that can prove what it runs.', hue: '#34d399', icon: '🛡️', lessons: [
    p('4.1', 'Hiding and masking', '3.1 3.2 3.13', 'masking'), p('4.2', 'Stopping faults and locking the chip down', '3.3 3.4 3.11 3.12', 'iot-planner'), p('4.3', 'Roots of trust and secure boot', '3.5 3.6', 'secure-boot'), p('4.4', 'Attestation, DICE, TPMs and TEEs', '3.7 3.8', 'attestation')] },
  { num: 5, title: 'PUFs and random numbers', goal: 'Turn mismatch and jitter into keys.', hue: '#fbbf24', icon: '🧬', lessons: [
    { ...p('5.1', 'The arbiter PUF, a race inside the chip', '3.9 5.2', 'arbiter puf-model puf-metrics fuzzy'), summary: 'Two identical chips are never identical. Follow two edges racing through the silicon, measure the fingerprint, and see why 65 numbers are enough to break it.', load: () => import('./lessons/arbiter').then((m) => m.lesson), audio: './academy/arbiter.mp3', minutes: 5 },
    p('5.2', 'Modelling attacks and why strong PUFs fall', '5.3', 'puf-model'), p('5.3', 'RO and SRAM PUFs, measured with error bars', '5.4 5.5', 'puf-metrics'), p('5.4', 'Min-entropy and the fuzzy extractor', '5.1 5.6', 'min-entropy fuzzy'), p('5.5', 'True random number generators', '3.10 5.7', 'trng')] },
  { num: 6, title: 'Protocols, IoT and ledgers', goal: 'Good primitives still fail inside a bad protocol.', hue: '#2dd4bf', icon: '🌐', lessons: [
    p('6.1', 'The network is the attacker: Needham–Schroeder', '6.1 6.2 6.3 6.4', 'lowe'), p('6.2', 'Authenticated key exchange for small devices', '6.5 6.6', 'sigma'), p('6.3', 'PUF protocols and blockchain anchoring', '5.8 6.7 6.8', 'merkle')] },
  { num: 7, title: 'Secure RTL and verification', goal: 'Find the bug before the mask set.', hue: '#c084fc', icon: '🔍', lessons: [
    p('7.1', 'How RTL gets security bugs', '7.1 7.2 7.8'), p('7.2', 'Finding leakage before silicon', '7.3 7.4 7.7', 'presi-cpa masked-and'), p('7.3', 'Formal proofs and information-flow tracking', '7.5 7.6', 'bmc glift')] },
  { num: 8, title: 'Post-quantum hardware', goal: 'What changes on the chip, and by when.', hue: '#f472b6', icon: '⚛️', lessons: [
    p('8.1', 'The quantum threat and the migration clock', '1.9 4.7 8.1 8.2 8.7', 'mosca pqc-sizes'), p('8.2', 'Inside ML-KEM: hiding a bit in noise', '8.3', 'lwe'), p('8.3', 'The NTT, division-free reduction and leaks', '8.4 8.5 8.6', 'ntt barrett')] },
  { num: 9, title: 'Physical design and analog security', goal: 'Where layout engineers decide security.', hue: '#fb923c', icon: '📐', lessons: [
    p('9.1', 'Shields, sensors and timing canaries', '9.1 9.2 9.5', 'shield canary'), p('9.2', 'A2: an analog Trojan the size of a gate', '9.4 4.11', 'a2'), p('9.3', 'Power delivery, shared FPGAs and layout as a defence', '9.3 9.7 9.8', 'pdn'), p('9.4', 'Backside power, 3D stacking and chiplets', '9.6 4.9')] },
  { num: 10, title: 'Privacy and the frontier', goal: 'Compute on data you are not allowed to see.', hue: '#818cf8', icon: '🔭', lessons: [
    p('10.1', 'Computing on hidden data: FHE and MPC', '4.1 4.2 4.3', 'paillier mpc'), p('10.2', 'Zero-knowledge proofs and differential privacy', '4.4 4.5', 'zk dp'), p('10.3', 'Confidential computing and memory-safe chips', '4.6 4.8'), p('10.4', 'AI hardware, regulation and open research', '4.10 4.12 4.13 4.14')] },
]
export const LESSONS = MODULES.flatMap((m) => m.lessons)
