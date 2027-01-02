Post-quantum migration is a planning problem before it is a mathematical one. This reading separates what is known from what is estimated, and gives you the calculation to decide about a product that you design today.

## Two algorithms with very different effects
**Shor** finds periods, and thereby solves factoring and discrete logarithms efficiently. RSA, Diffie-Hellman and elliptic curves fall completely. A longer key does not help.

**Grover** searches N possibilities in about √N steps. A 128-bit key then has a theoretical strength of 2^{64} steps. But the steps must run one after another, and parallel machines help only little: p machines give a factor of √p. For practical purposes AES-128 is considered acceptable, and AES-256 removes the discussion. Hashes of 256 bits remain fine.

## Where the machines are
Resource estimates matter more than the number of qubits in the news. *Logical* qubits with error correction need many *physical* ones.

| Estimate for RSA-2048 | Physical qubits | Time |
| Gidney and Ekerå, 2019 | 20 million | 8 hours |
| Gidney, 2025 | under 1 million | under a week |
| Pinnacle architecture, 2026 (preprint) | under 100,000 | about a month |

Machines today have hundreds to a few thousand physical qubits with errors. So nobody can break RSA now. But the estimate fell from 20 million to under 100,000 in seven years, by better algorithms and better error-correcting codes. The assumptions differ: the newest figure needs longer connections between qubits and much more time. Elliptic curves are the nearer target: Google estimated in 2026 that a 256-bit curve needs fewer than 500,000 physical qubits and some minutes. Predictions of a year are opinions, and should be treated as such.

## Mosca's inequality
Let x be the time during which the data must remain secret, y the time for the migration, and z the time until a relevant machine exists. If

```
x + y > z
```

then you are already late, because data recorded today will be read. For hardware, add the life of the product. A chip designed in 2026, sold from 2028 and used for 15 years, is in the field until 2043. Its boot ROM cannot be replaced.

The two uses have different urgency. *Confidentiality* is exposed now, through recording. *Signatures* are exposed only when the machine exists. The exception is a verification key in ROM: that one must be chosen today.

## The new standards
| Standard | Use | Key / message sizes |
| ML-KEM-768 (FIPS 203) | key exchange | 1,184 / 1,088 bytes |
| ML-DSA-65 (FIPS 204) | signatures | 1,952 / 3,309 bytes |
| SLH-DSA (FIPS 205) | signatures, hash-based | 32 to 64 / 7,856 to 49,856 bytes |
| LMS, XMSS (SP 800-208) | firmware signing | small key, but the signer must keep state |

For secure boot, the hash-based schemes are attractive: their security relies only on the hash, and verification needs only SHA-2 or SHA-3 hardware. LMS requires that no one-time key is ever used twice, so the signer needs careful state handling, also after restoring a backup.

## How to move
1. **Inventory.** Where do RSA and ECC occur, including ROM, certificates and suppliers?
2. **Hybrid.** Combine X25519 and ML-KEM: key = KDF(both secrets). An attacker must break both. This protects against surprises in the younger mathematics.
3. **Agility.** Leave room for longer keys, larger buffers and a second algorithm. A field of 64 bytes for a signature is the hardware version of the year 2000 problem.
4. **Hardware.** Plan for an NTT unit, a fast SHA-3 core and more RAM.

> The question is not when the machine arrives. It is how long your data and your silicon must survive.

## Exercise
A smart meter is designed in 2027, installed until 2030, and used for 15 years. Consumption data must be confidential for 5 years. The migration of the back end takes 4 years.

1. Until which year must the boot signature hold?
2. Suppose a relevant machine exists in 2038. From which year on is recorded traffic at risk?
3. Which two decisions belong in the first tape-out?

## Solution
1. 2030 + 15 = 2045.
2. Data must be secret for 5 years, so traffic recorded from 2033 on would be readable within its period of protection. The key exchange must be hybrid by then. With 4 years for the migration, it starts in 2029 at the latest.
3. A ROM that verifies a post-quantum signature (LMS or ML-DSA, possibly in addition to ECDSA), and buffers, memory and hash hardware large enough for ML-KEM and ML-DSA.
