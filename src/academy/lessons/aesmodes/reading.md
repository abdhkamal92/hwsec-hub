The video showed ECB leaking a picture and CTR failing when a nonce repeats. This reading adds the arithmetic: how long a nonce must be, what the GCM tag really is, and how to size the hardware.

## A block cipher is a keyed permutation
AES with a fixed key maps 128-bit blocks to 128-bit blocks, one to one. That is all it does. A *mode* turns this small permutation into something that protects messages of any length. Security proofs say: if AES looks like a random permutation and the mode's rules are respected, then the whole is secure up to some amount of data. Practical failures almost always break the *rules*, not AES.

| Mode | Hides repeats | Detects change | Parallel | Breaks when |
| ECB | no | no | yes | always, for repeated data |
| CBC | yes | no | decryption only | the IV is predictable, or padding errors are visible |
| CTR | yes | no | yes | a counter block repeats |
| GCM | yes | yes | yes | a nonce repeats, or tags are cut short |
| XTS | yes, except over time at the same place | no | yes | you need integrity |
| GCM-SIV | yes | yes | yes, in two passes | only reveals equal messages when a nonce repeats |

## Inside one round
SubBytes is the only non-linear step: an inversion in GF(2^{8}) followed by an affine map. ShiftRows and MixColumns spread changes, and after two rounds every output byte depends on every input byte. AddRoundKey brings in the key. AES-128 has 10 rounds, AES-256 has 14.

For a designer the S-box is the main decision. A look-up table is fast and big. A tower-field implementation (Canright's is the classic) needs roughly 200 to 250 gate equivalents per S-box (the smallest known circuits use about 115 logic gates, and an XOR counts for more than one gate equivalent), and it is the natural starting point for masking.

| Architecture | S-boxes | Cycles per block | Typical use |
| Byte-serial | 1 | about 160 to 230 | RFID, tiny sensors |
| 32-bit column | 4, plus 4 for the key | about 44 to 54 | microcontrollers |
| Full round | 16, plus 4 | 11 | SoC engines |
| Unrolled pipeline | 160 and more | 1 result per cycle | networking, memory encryption |

Side channels scale with the same choice. In a byte-serial core one S-box works at a time, so the signal per byte is clean. In a full-round core, 15 other bytes add *algorithmic noise*, which costs the attacker traces but is not protection.

## What GCM adds
GCM runs CTR for secrecy and a polynomial for integrity. It computes `H = AES_K(0)`, then treats the associated data and ciphertext blocks as coefficients of a polynomial evaluated at H in GF(2^{128}). The result is XORed with the encryption of the first counter block, and that is the tag.

This explains what happens when a nonce repeats. Two tags under the same nonce carry the *same* mask. XOR the tags and the mask cancels, leaving a polynomial equation in H alone. Solving for its roots gives a handful of candidates for H, and with H the attacker can forge messages under that key. So one repeat costs the secrecy of two messages *and* the integrity of the key.

## How long may one key live?
With 96-bit nonces there are two safe disciplines.

- **Deterministic**: a counter, unique as long as it never goes back. Up to 2^{32} blocks minus 2 per message.
- **Random**: a collision becomes likely by the birthday bound. NIST limits random 96-bit nonces to 2^{32} messages per key, which keeps the collision probability around 2^{−33}. The estimate is n^{2}/2^{97} with n = 2^{32}.

A device that sends one message per second reaches 2^{32} in 136 years, so random nonces are fine there, provided the generator is good *right after reset*. If you cannot trust either a counter or a generator, use a misuse-resistant mode such as AES-GCM-SIV.

> Write the nonce rule next to the key in the specification: who generates it, where it is stored, and what happens at power loss, at rollback of a snapshot, and when two units share the key.

## Release nothing before the tag is checked
A streaming receiver is tempted to use decrypted data as it arrives. Until the tag is verified, those bytes may be Mallory's. Buffer the message, or cut it into chunks, each with its own tag and its position in the associated data, plus a marker for the last chunk so that truncation is noticed.

## Small devices: Ascon
NIST SP 800-232, published in August 2025, standardises Ascon for constrained devices: an AEAD, a hash, and extendable output functions, all on one 320-bit permutation. Its S-box is only 5 bits wide and has low algebraic degree, so masked versions are cheaper than masked AES. One permutation for all jobs also saves area.

## Exercise
A memory encryption engine uses AES-CTR. The counter block is made only from the physical address, so that no counter storage is needed.

1. What does an attacker learn who records the bus and sees two different ciphertexts C_{1} and C_{2} written to the *same* address at different times?
2. XTS also has no counter. What does the same attacker learn there?
3. What must be stored to fix both, and what does it cost?

## Solution
1. The key stream depends only on the address, so C_{1} ⊕ C_{2} = P_{1} ⊕ P_{2}. The key stream cancels. If one value is known, for example zeros after initialisation, the other is read directly. This is a two-time pad.
2. XTS is a permutation per address, so different plaintexts give unrelated ciphertexts. But *equal* plaintexts at the same address give equal ciphertexts. The attacker sees when a value returns, which was enough for the ciphertext side-channel attacks on encrypted virtual machines.
3. A version counter per memory line, which must never repeat, plus a MAC per line, plus protection of the counters against replay (a tree with its root on the chip). With a 56-bit counter and a 56-bit MAC per 64-byte line, that is 14 bytes per 64, about **22 %** of memory before optimisation, plus extra traffic. This price is why large-memory designs dropped replay protection, and why lesson 13.4 exists.
