Public-key cryptography solves one problem that symmetric cryptography cannot: agreement between parties that share nothing. Here are the numbers behind the video, checked by hand, and the implementation mistakes that turned good mathematics into broken products.

## The scaling argument
For n devices, pairwise symmetric keys number n(n − 1)/2. For 1,000 devices that is 499,500, and each new device adds a thousand more. With public keys each device has one pair, and trust is concentrated in one root key.

## Diffie–Hellman, worked
Public: p = 23, g = 5. Alice picks a = 6, Bob picks b = 15.

```
A = 5^6  mod 23 = 15625 mod 23 = 8
B = 5^15 mod 23 = 19
Alice: 19^6  mod 23 = 2
Bob:    8^15 mod 23 = 2
```

Eve must solve 5^{x} ≡ 8 (mod 23). With 22 candidates that is trivial. Real groups have at least 2048-bit primes, or elliptic curves of about 256 bits. The curve can be smaller because the best known attack on a good curve is generic and costs about 2^{n/2}, while finite fields and factoring have faster, sub-exponential attacks.

| Security level | RSA or finite-field DH | Elliptic curve |
| 112 bits | 2048 | 224 |
| 128 bits | 3072 | 256 |
| 192 bits | 7680 | 384 |

All three columns fall to a large quantum computer, which is the subject of module 10.

## RSA, worked
p = 61, q = 53, n = 3233, λ(n) = lcm(60, 52) = 780. Choose e = 17. Then d = 413, since 17 × 413 = 7021 = 9 × 780 + 1.

```
sign  m = 65:  s = 65^413 mod 3233 = 588
check:         588^17 mod 3233 = 65
```

Textbook RSA is not a signature scheme. It is multiplicative: the signature of m_{1}·m_{2} is the product of the signatures. Padding such as PSS destroys that structure and is part of the security, not decoration.

## Mistakes that broke real products
- **Unauthenticated exchange.** Diffie–Hellman without identity gives a secure channel to an unknown party.
- **Points not checked.** In elliptic-curve DH, a received point must be on the curve and in the right subgroup. Otherwise the attacker sends points of small order and learns the private key piece by piece. Curve25519 with X25519 was designed to make this mistake hard.
- **Repeated nonce in ECDSA.** Two signatures with the same k give the private key with two lines of algebra (lesson 16.2). RFC 6979 derives k from the key and the message. For fault resistance, add fresh randomness into that derivation too, because a fully deterministic signature lets an attacker compare a faulty run with a correct one.
- **Verification that accepts too much.** In 2022 Java's ECDSA check accepted r = s = 0 for any message. One missing range check, and every signature was valid.

## Certificates and chains
A certificate says: *issuer X states that name N owns public key P, for purposes U, until date T*. Checking a chain means checking each signature up to a trusted root, **and** the dates, the names, the allowed uses, the flag that says "this key may sign other certificates", and revocation. A classic hole is to verify all signatures and forget that last flag, so that any customer of the CA can issue certificates.

For devices, the chain usually goes: manufacturer root (offline, in an HSM), product-line CA, device certificate. The device generates its key pair inside the chip and exports only the public part. The factory signs a statement and never sees the secret.

## Why hybrid
A P-256 operation on a small microcontroller takes milliseconds to hundreds of milliseconds. AES on the same chip handles a block in microseconds. So public-key operations run once per session, and the symmetric keys derived from them do the work. Use *ephemeral* keys for the exchange: when they are erased after the session, a long-term key stolen later opens no recorded traffic. That is forward secrecy.

> Three separate jobs: DH makes a *secret*, a signature gives it an *owner*, a certificate gives the owner a *name*. A protocol that lacks one of them has a hole of exactly that shape.

## What the hardware designer controls
Scalar multiplication must not depend on the scalar in time, in memory addresses or in the sequence of operations. The Montgomery ladder does one addition and one doubling per bit. Its weak spot is the conditional swap, where a secret bit drives 256 multiplexers at once, which is a strong signal. Randomised projective coordinates and scalar blinding (use k + r·n instead of k, with random r) make repeated runs look different.

## Exercise
Use the RSA key n = 3233, e = 17, d = 413.

1. Signatures of 2 and of 3 are known to an attacker, under textbook RSA. Show how to obtain a signature on 6 without the private key.
2. Why does hashing the message first already stop the simple version?

## Solution
1. s_{2} = 2^{413} mod n and s_{3} = 3^{413} mod n. Their product modulo n is (2 · 3)^{413} = 6^{413} mod n, exactly the signature on 6. Check it by raising the product to 17: the result is 6.
2. The attacker now needs messages whose *hashes* satisfy h(m) = h(m_{1}) · h(m_{2}) mod n, and hashes cannot be steered. The full padding schemes add more: they fill the whole width of n, because a 256-bit hash alone is a small number that may factor into small primes, and clever attacks collect enough signatures on such primes.
