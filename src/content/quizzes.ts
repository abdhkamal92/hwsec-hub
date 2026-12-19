// Authored multiple-choice questions per chapter. `answer` holds the indices of correct options (multi-select allowed).
export interface Mcq { id: string; q: string; options: string[]; answer: number[]; why: string }

export const QUIZZES: Record<number, Mcq[]> = {
  1: [
    { id: '1a', q: 'A firmware image is AES-encrypted but not signed. Which properties does the update channel provide?', options: ['Confidentiality', 'Integrity', 'Authenticity', 'Freshness'], answer: [0], why: 'Encryption alone gives confidentiality. With a malleable mode an attacker can even make chosen changes; nothing stops old or modified images.' },
    { id: '1b', q: 'A lock accepts a correctly MACed “open” command. Which property is missing if Mallory records and resends it?', options: ['Integrity', 'Freshness', 'Confidentiality', 'Non-repudiation'], answer: [1], why: 'Replay is a freshness failure. Add a counter, nonce or timestamp covered by the MAC.' },
    { id: '1c', q: 'Why can a MAC not provide non-repudiation?', options: ['MACs are too short', 'Both parties hold the same key, so either could have produced the tag', 'MACs are not collision resistant', 'MACs leak the key'], answer: [1], why: 'A third party cannot tell whether Alice or Bob computed the tag. Signatures use a key only the signer holds.' },
    { id: '1d', q: 'Two messages are encrypted with AES-CTR under the same key and nonce. What does Eve obtain directly?', options: ['The key', 'P₁ ⊕ P₂', 'Nothing useful', 'The nonce'], answer: [1], why: 'C₁ ⊕ C₂ = P₁ ⊕ P₂: the key stream cancels. Known structure in one plaintext reveals the other.' },
    { id: '1e', q: 'Collisions in an n-bit hash are expected after about…', options: ['2ⁿ samples', '2^(n/2) samples', 'n² samples', 'n samples'], answer: [1], why: 'The birthday bound. 64-bit identifiers collide after ~4×10⁹ records.' },
    { id: '1f', q: 'Which statements about tag = SHA-256(key ‖ message) are true?', options: ['It is vulnerable to length extension', 'HMAC-SHA-256 fixes it', 'SHA-3 in the same construction is not vulnerable to length extension', 'It is the recommended MAC'], answer: [0, 1, 2], why: 'SHA-256’s digest is its internal state, so anyone can extend it. HMAC’s outer hash and SHA-3’s sponge capacity prevent this.' },
    { id: '1g', q: 'Mosca’s inequality says data encrypted today is at risk when…', options: ['x + y > z', 'x < z', 'y > x + z', 'z > x + y'], answer: [0], why: 'x = secrecy lifetime, y = migration time, z = time until a cryptographically relevant quantum computer.' },
  ],
  2: [
    { id: '2a', q: 'An early-exit PIN comparison leaks…', options: ['The number of correct leading digits through its timing', 'Nothing if the PIN is long', 'Only the PIN length', 'The key of the MCU'], answer: [0], why: 'Each correct digit adds iterations. The attack is linear in length instead of exponential.' },
    { id: '2b', q: 'If measurement noise doubles, the number of traces a CPA needs roughly…', options: ['Doubles', 'Quadruples', 'Stays the same', 'Halves'], answer: [1], why: 'Traces scale as 1/ρ²; doubling noise halves ρ.' },
    { id: '2c', q: 'Which leakage model fits a register that is overwritten each cycle?', options: ['Hamming weight of the new value', 'Hamming distance between old and new value', 'Identity model', 'None, registers do not leak'], answer: [1], why: 'CMOS dynamic power is drawn by toggling bits, i.e. the Hamming distance of the transition.' },
    { id: '2d', q: 'In Spectre v1 the secret leaves the speculative window through…', options: ['Architectural registers', 'Cache state measured by timing', 'The branch target buffer only', 'DRAM refresh'], answer: [1], why: 'Squashed loads still change cache contents; flush+reload reads it back.' },
    { id: '2e', q: 'Why is TRR not a complete Rowhammer fix?', options: ['It tracks only a few aggressor rows; many-sided patterns overflow it', 'It disables refresh', 'It only works on SRAM', 'It needs ECC to function'], answer: [0], why: 'TRRespass (2020) showed many-sided hammering bypasses in-DRAM trackers.' },
    { id: '2f', q: 'Why does random functional testing rarely detect a hardware Trojan?', options: ['Its trigger condition is extremely rare', 'Trojans have no logic gates', 'Simulators cannot model Trojans', 'Trojans only exist in analog blocks'], answer: [0], why: 'A trigger on k rare nets fires with probability ~2⁻ᵏ per vector.' },
  ],
  3: [
    { id: '3a', q: 'With d+1 Boolean shares, the probing model guarantees security against…', options: ['d probes', 'd+1 probes', 'any number of probes', 'one probe only'], answer: [0], why: 'Any d shares are uniformly random and independent of the secret.' },
    { id: '3b', q: 'What is the difference between secure and measured boot?', options: ['Secure boot halts on a bad signature; measured boot records hashes for later attestation', 'They are the same', 'Measured boot is faster', 'Secure boot needs a TPM'], answer: [0], why: 'Enforce vs record. They are complementary.' },
    { id: '3c', q: 'What does the anti-rollback counter stop?', options: ['Booting an old, validly signed but vulnerable image', 'Unsigned images', 'Side channels', 'Fault injection'], answer: [0], why: 'Old images verify correctly; only a monotonic version check rejects them.' },
    { id: '3d', q: 'Why must an attestation quote include a verifier nonce?', options: ['Freshness: to prevent replay of an old good quote', 'To make the signature shorter', 'To encrypt the PCRs', 'For privacy'], answer: [0], why: 'Without a nonce, a recorded quote from clean firmware can be replayed after compromise.' },
    { id: '3e', q: 'Which statements about RO-TRNGs are correct?', options: ['Entropy comes from accumulated jitter relative to the period', 'Passing NIST statistical tests proves unpredictability', 'Continuous health tests are required by SP 800-90B', 'Von Neumann debiasing removes correlation between bits'], answer: [0, 2], why: 'Tests cannot certify unpredictability; von Neumann fixes bias only for independent bits.' },
    { id: '3f', q: 'Which device is designed for certified key storage in a small IoT node at low BOM cost?', options: ['Secure element', 'HSM', 'GPU', 'FPGA bitstream'], answer: [0], why: 'Secure elements are small certified chips; HSMs are data-centre appliances.' },
  ],
  4: [
    { id: '4a', q: 'Paillier encryption is homomorphic for…', options: ['Addition of plaintexts', 'Multiplication of plaintexts', 'Both, unlimited', 'Neither'], answer: [0], why: 'E(m₁)·E(m₂) = E(m₁+m₂). Fully homomorphic schemes add multiplication.' },
    { id: '4b', q: 'In Schnorr identification, a prover reuses r for two different challenges. Then…', options: ['x can be computed from the two responses', 'Nothing happens', 'The verifier rejects automatically', 'Only the commitment leaks'], answer: [0], why: 'x = (s₁ − s₂)/(c₁ − c₂) mod q.' },
    { id: '4c', q: 'A cheating Schnorr prover with 1-bit challenges passes 20 rounds with probability…', options: ['2⁻²⁰', '1/20', '0', '1/2'], answer: [0], why: 'She must guess each challenge in advance.' },
    { id: '4d', q: 'In the Laplace mechanism, the noise scale is…', options: ['Δ/ε', 'ε/Δ', 'Δ·ε', '1/Δ'], answer: [0], why: 'Smaller ε (stronger privacy) means more noise.' },
    { id: '4e', q: 'Additive secret sharing among n parties keeps each input private against…', options: ['up to n−1 colluding parties', 'only one party', 'no parties', 'n parties'], answer: [0], why: 'Any n−1 shares are uniformly random.' },
    { id: '4f', q: 'Confidential computing (TEEs) protects data…', options: ['In use, from the host OS/hypervisor', 'At rest only', 'In transit only', 'From physical side channels completely'], answer: [0], why: 'TEEs target the software stack; physical and microarchitectural side channels remain research topics.' },
  ],
  5: [
    { id: '5a', q: 'A 64-stage arbiter PUF has 2⁶⁴ challenges. Why is it still a poor strong PUF?', options: ['Its responses are a linear function of 65 hidden weights', 'It is too slow', 'It is not unique', 'It needs a TRNG'], answer: [0], why: 'A few hundred CRPs fit the model with logistic regression.' },
    { id: '5b', q: 'XORing k arbiter chains with flip rate ε each gives a flip rate of about…', options: ['kε', 'ε/k', 'εᵏ', 'ε'], answer: [0], why: 'For small ε, 1 − (1−ε)ᵏ ≈ kε. Security vs reliability.' },
    { id: '5c', q: 'Which entropy measure matters for key generation?', options: ['Min-entropy', 'Shannon entropy', 'Uniqueness', 'Uniformity'], answer: [0], why: 'The attacker makes the best guess; H∞ = −log₂ max P.' },
    { id: '5d', q: 'Code-offset helper data of an [n, k] code leaks up to…', options: ['n − k bits of min-entropy', 'k bits', 'nothing', 'n bits'], answer: [0], why: 'Biased responses may be left with no secret bits; debias first.' },
    { id: '5e', q: 'Uniqueness measured on 5 chips is reported as 49.8 %. What is missing?', options: ['A confidence interval and more chips', 'Nothing', 'The challenge length only', 'The FPGA vendor'], answer: [0], why: 'Every PUF number needs an interval and stated conditions.' },
    { id: '5f', q: 'Why does an SRAM PUF not work on an FPGA’s block RAM?', options: ['Configuration initialises block RAM, erasing the power-up state', 'Block RAM is too small', 'FPGAs have no SRAM', 'It works perfectly'], answer: [0], why: 'The bitstream load overwrites the start-up values.' },
  ],
  6: [
    { id: '6a', q: 'What did Lowe’s attack exploit in Needham–Schroeder?', options: ['Message 2 did not name its sender', 'Weak RSA keys', 'A nonce collision', 'Timing side channels'], answer: [0], why: 'Adding B to message 2 fixes it.' },
    { id: '6b', q: 'A Dolev–Yao attacker can…', options: ['Read, block, replay and compose messages', 'Break encryption without keys', 'Read memory inside devices', 'Only listen'], answer: [0], why: 'Perfect cryptography, full network control.' },
    { id: '6c', q: 'Signed DH without identity binding is vulnerable to…', options: ['Identity misbinding', 'Key recovery', 'Replay only', 'Nothing'], answer: [0], why: 'SIGMA MACs the identity under the derived key.' },
    { id: '6d', q: 'Anchoring a Merkle root of sensor readings on a ledger guarantees…', options: ['Tamper-evidence and ordering of what was anchored', 'That the readings are true', 'Confidentiality of the readings', 'Availability of the sensors'], answer: [0], why: 'Ledgers cannot verify the physical truth of inputs, and hashes of low-entropy data are guessable.' },
    { id: '6e', q: 'The size of a Merkle inclusion proof for N leaves is…', options: ['log₂ N hashes', 'N hashes', '√N hashes', 'one hash'], answer: [0], why: 'One sibling per level.' },
  ],
  7: [
    { id: '7a', q: 'Precise GLIFT marks AND(key, 0) as…', options: ['Untainted', 'Tainted', 'Undefined', 'An error'], answer: [0], why: 'The output does not depend on the key when the other input is 0.' },
    { id: '7b', q: '“No counterexample up to depth k” from BMC means…', options: ['The property holds for k cycles only, not a proof', 'The property is proved', 'The design is secure', 'The solver timed out'], answer: [0], why: 'Unbounded proofs need induction or IC3/PDR.' },
    { id: '7c', q: 'Why do masked hardware gadgets add registers?', options: ['To stop glitches combining shares inside combinational logic', 'To increase clock speed', 'To save area', 'To remove randomness'], answer: [0], why: 'Glitch-extended probes see every input of the combinational cloud.' },
    { id: '7d', q: 'Pre-silicon CPA on simulated toggle counts uses which leakage model?', options: ['Hamming distance / toggle count', 'Hamming weight of inputs', 'Temperature', 'Instruction count'], answer: [0], why: 'Simulation gives transitions per net directly.' },
    { id: '7e', q: 'Which are hardware CWE examples?', options: ['Debug unlock without authentication', 'Uninitialised security registers at reset', 'Missing lock bit on a key register', 'Using too many flip-flops'], answer: [0, 1, 2], why: 'MITRE’s hardware CWE list covers lock bits, debug, reset values and more.' },
  ],
  8: [
    { id: '8a', q: 'What does Shor’s algorithm break?', options: ['RSA and ECC', 'AES-256', 'SHA-3', 'Hash-based signatures'], answer: [0], why: 'Factoring and discrete logs. Grover only gives a square-root speed-up on symmetric search.' },
    { id: '8b', q: 'ML-KEM is standardised in…', options: ['FIPS 203', 'FIPS 204', 'FIPS 205', 'FIPS 197'], answer: [0], why: 'FIPS 204 is ML-DSA, 205 is SLH-DSA, 197 is AES.' },
    { id: '8c', q: 'The NTT reduces polynomial multiplication from…', options: ['O(n²) to O(n log n)', 'O(n log n) to O(n)', 'O(2ⁿ) to O(n²)', 'It does not change complexity'], answer: [0], why: 'Pointwise products in the transform domain.' },
    { id: '8d', q: 'Why can ML-KEM (q = 3329) only use a 128-point incomplete NTT for n = 256?', options: ['q − 1 is divisible by 256 but not by 512, so no primitive 512th root exists', 'q is not prime', 'Because of patents', 'It uses a complete NTT'], answer: [0], why: '3328 = 2⁸·13.' },
    { id: '8e', q: 'KyberSlash is an example of…', options: ['A timing leak from secret-dependent division', 'A quantum attack', 'A lattice reduction break', 'A fault attack on the NTT'], answer: [0], why: 'Variable-time division on secret data leaked through timing.' },
  ],
  9: [
    { id: '9a', q: 'A heavier PDN low-pass filter against CPA…', options: ['Reduces ρ and raises the trace count, but does not remove the leak', 'Stops CPA completely', 'Has no effect', 'Increases ρ'], answer: [0], why: 'A filter, not a fence: traces scale as 1/ρ².' },
    { id: '9b', q: 'The A2 Trojan’s trigger is…', options: ['A capacitor charged by toggles of a victim wire', 'A hidden counter in RTL', 'A firmware backdoor', 'A JTAG command'], answer: [0], why: 'Charge pump vs leakage, crossing a comparator threshold.' },
    { id: '9c', q: 'A timing canary must be designed…', options: ['Slightly longer than the critical path, tracking it over PVT', 'Shorter than the critical path', 'Exactly equal to the clock period', 'Independent of PVT'], answer: [0], why: 'It must fail first, but not fire at nominal conditions.' },
    { id: '9d', q: 'A dynamic active shield beats a static one because…', options: ['Random per-line signals make a FIB bridge detectable unless it reconnects exactly the same line', 'It uses less area', 'It blocks EM emission', 'It needs no comparator'], answer: [0], why: 'Static DC shields can be bridged.' },
    { id: '9e', q: 'On shared cloud FPGAs, remote attackers can…', options: ['Build on-chip voltage sensors from logic (e.g. TDCs) to read power side channels', 'Never measure anything', 'Only read bitstreams', 'Only cause DoS'], answer: [0], why: 'Ring oscillators and TDCs act as sensors and power-wasters.' },
  ],
}
