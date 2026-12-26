In ECDSA, each signature needs a fresh secret number. This reading derives what happens if it repeats, shows how little a leak needs to be, and gives a safe design.

## The equation
With the group order n, the private key d, the hash h and the nonce k:

```
r = x-coordinate of k·G  mod n
s = k^(-1) · ( h + r·d )  mod n
```

For the attacker, r, s and h are known. One equation, two unknowns: k and d. If k is known, d follows immediately:

```
d = ( s·k − h ) / r  mod n
```

## Used twice
The same k gives the same r, which everybody can see. Two equations, two unknowns:

```
k = ( h1 − h2 ) / ( s1 − s2 )  mod n
```

A small example with n = 101: d = 23, k = 45, r = 17 (assumed). h1 = 10 and h2 = 60. The inverse of 45 mod 101 is 9, as 9 × 45 = 405 = 4 × 101 + 1.

```
s1 = 9·(10 + 17·23) = 9·401 = 3609 mod 101 = 74
s2 = 9·(60 + 391)   = 9·451 = 4059 mod 101 = 19
k  = (10 − 60)/(74 − 19) = −50/55 mod 101 = 45      ✓
```

In 2010 this revealed the signing key of the PlayStation 3, where k was constant.

## Partly known is enough
If only a few leading bits of k are known for many signatures, finding d is a *hidden number problem*, solved with lattice reduction. As a rule of thumb for a 256-bit curve: knowing b bits in each signature requires somewhat more than 256/b signatures. With 8 bits that is some 35, with 4 bits some 70, and with 2 bits it becomes difficult, but possible.

**Minerva** (2020) used time. A scalar multiplication that skips leading zeros is faster for short k. About 2,100 signatures were recorded, and the fastest were chosen. These have a k with several leading zeros. This was found on a certified smart card and in several libraries.

**EUCLEAK** (2024) used EM. The inversion k^{−1} with the extended Euclidean algorithm takes a different sequence of steps for each k. A blinding with a small factor was not enough.

## A safe design
| Step | Measure |
| Creating k | RFC 6979 (derived from key and message) or DRBG, better both combined |
| Multiplication k·G | fixed number of steps, complete formulas, random projective coordinates |
| Inversion | k^{n−2} with constant time, or blinded: (k·b)^{−1}·b with a full-length random b |
| After computing | verify the signature, erase k |

Why both for creating k? A purely deterministic k is repeated if the message is signed twice, and that gives an opportunity for fault attacks: one correct and one faulty signature with the same k reveal d. Mixing in fresh randomness ("hedged") prevents this, and stays safe if the random source fails.

EdDSA derives k by hashing and thus avoids a broken random generator, but has the same sensitivity to faults.

> The nonce is as secret as the key. Each bit of it that leaks is a part of the key that leaks.

## Exercise
A device signs with 256-bit ECDSA. Its random generator fails to set the top 16 bits, so they are always zero.

1. How many signatures does an attacker need, by the rule of thumb?
2. Would a statistical test of the *signatures* show the fault?
3. With n = 101, r = 17, s = 74, h = 10, k = 45: compute d. The inverse of 17 mod 101 is 6.

## Solution
1. Somewhat more than 256/16 = 16, so about 20.
2. No. r and s look perfectly random. The error is only visible in k, so test the generator's raw output.
3. d = (74 × 45 − 10) × 6 mod 101. 3,330 − 10 = 3,320, mod 101 = 88 (32 × 101 = 3,232). 88 × 6 = 528 mod 101 = 23. ✓
