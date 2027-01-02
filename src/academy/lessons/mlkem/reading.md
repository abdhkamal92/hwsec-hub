ML-KEM rests on one idea: linear equations are easy, linear equations with small errors are hard. This reading works through a toy example by hand, then looks at the noise budget with the real parameters.

## Learning with errors
Given A and t = A·s mod q, Gaussian elimination finds s at once. Now add a small error: t = A·s + e. Elimination multiplies and adds equations, the errors grow with each step, and after a few steps they cover everything. For large dimensions nobody knows an efficient method, classical or quantum.

## A toy scheme by hand
Take q = 97, dimension 1, for a single bit.

```
public A = 35,  secret s = 3,  error e = 2
t = 35·3 + 2 = 107 mod 97 = 10            public key (35, 10)

Encrypt bit m = 1 with r = 2, e1 = 1, e2 = -1 :
u = A·r + e1       = 71
v = t·r + e2 + 48  = 20 - 1 + 48 = 67      (48 is about q/2)

Decrypt:  v - s·u = 67 - 213 = -146 mod 97 = 48
48 is close to q/2  ->  m = 1
```

Why does it work? Insert the definitions:

```
v - s·u = (As + e) r + e2 + m·q/2 - s(Ar + e1)
        = m·q/2  +  ( e·r + e2 - s·e1 )
```

The large terms A·s·r cancel. What remains is the message and a small noise, here 2·2 − 1 − 3·1 = 0. Decoding asks only whether the value is closer to 0 or to q/2. Note that r is also small, since it acts as the second secret.

## The real parameters
| | ML-KEM-512 | ML-KEM-768 | ML-KEM-1024 |
| Module rank k | 2 | 3 | 4 |
| Public key, bytes | 800 | 1,184 | 1,568 |
| Ciphertext, bytes | 768 | 1,088 | 1,568 |
| Intended level | AES-128 | AES-192 | AES-256 |

q = 3,329. Each number becomes a polynomial with 256 coefficients, and A is a k × k matrix of polynomials, expanded from a 32-byte seed. Check the key size: 3 × 256 coefficients × 12 bits = 1,152 bytes, plus 32 for the seed, gives 1,184.

## The noise budget
A bit is decoded wrongly if the noise is larger than q/4 = 832. The noise term is a sum of hundreds of small products, hence nearly normal. With a standard deviation of about 40 for the scheme itself, the limit is at 20σ. Compression of the ciphertext adds a larger part, and still the probability of a failure stays below 2^{−136} by the published bounds. This margin is deliberate, because each decryption failure tells an attacker something about s.

## From encryption to KEM
The basic scheme is only safe against passive listeners. An attacker who may send chosen ciphertexts and sees whether the result is valid learns the secret in a few thousand queries. The Fujisaki-Okamoto transform repairs it: after decryption, encrypt again and compare with the received ciphertext. If they differ, return a pseudo-random key, *without an error message*.

This comparison is the most sensitive spot of the implementation. It must be constant-time and protected against glitches and power analysis. Skipping it turns ML-KEM back into the weak scheme.

> The noise is the lock. Too little, and algebra opens it. Too much, and the owner cannot open it either.

## The sibling that signs: ML-DSA
ML-KEM gives two sides a shared secret key. It does not tell you *who* sent something. That is the job of a **digital signature**: the owner of a private key computes a short string over a message, and anybody with the public key can check that the message came from that owner and was not changed. Your device does this when it checks a firmware update or a certificate.

**ML-DSA** is the post-quantum signature that NIST published as FIPS 204 in August 2024. It uses the same family of mathematics as ML-KEM (module lattices, polynomials with 256 coefficients) with a much larger modulus, q = 8,380,417 instead of 3,329.

How a signature is made, in four steps:

1. Pick a fresh random mask y and compute a commitment from A·y.
2. Hash the message together with the commitment. The result is the challenge c.
3. Compute the response z = y + c·s1, where s1 is part of the private key.
4. If z (or a related value) is too large, throw it away and start again with a new mask.

Step 4 is the special one. Without it, many signatures together would slowly reveal s1. The method is called *Fiat-Shamir with aborts*. The verifier checks that z is small and that the hash comes out the same. The secret is never needed for checking.

| | ML-DSA-44 | ML-DSA-65 | ML-DSA-87 |
| Security category (NIST) | 2 | 3 | 5 |
| Public key, bytes | 1,312 | 1,952 | 2,592 |
| Signature, bytes | 2,420 | 3,309 | 4,627 |
| Expected signing attempts | 4.25 | 5.1 | 3.85 |

For comparison, an ECDSA signature on the curve P-256 takes 64 bytes.

**For a chip designer.** Verification has no secret and no retry loop, which suits secure boot: check the size of the signature and the public key in your ROM and buffers first. Signing needs a random generator, a variable number of attempts (so a worst-case time, not only an average, in a real-time system), and protection of s1 against power analysis and faults. FIPS 204 makes the randomised ("hedged") form the default and warns against the deterministic one where side channels or faults are a concern.

## Exercise
Use the toy scheme with the same key (A = 35, t = 10, s = 3, q = 97).

1. Encrypt m = 0 with r = 1, e1 = −1, e2 = 2. Give u and v.
2. Decrypt.
3. How large may the noise be at most in this scheme?

## Solution
1. u = 35 − 1 = 34. v = 10 + 2 + 0 = 12.
2. 12 − 3·34 = −90 mod 97 = 7. This is closer to 0 than to 48, so m = 0. Check the noise: e·r + e2 − s·e1 = 2 + 2 + 3 = 7.
3. Below q/4 ≈ 24 in absolute value.
