The NTT decides the area, the speed and a large part of the leakage of a lattice accelerator. This reading takes it apart, from the counting to the floorplan.

## Why transform
Multiplying two polynomials with 256 coefficients directly takes 256 × 256 = 65,536 products. The number theoretic transform is an FFT with exact integers modulo q. In the transformed domain, multiplication is nearly pointwise.

It needs a root of unity. With q = 3,329, q − 1 = 3,328 = 2^{8} × 13. So there is an element of order 256, namely 17, but none of order 512. Hence Kyber's transform stops one layer early: seven layers, ending in 128 small polynomials of degree 1.

```
butterflies per NTT      :  7 × 128        = 896
two forward, one inverse :  3 × 896        = 2,688
base multiplications     :  128 × 5        =   640
scaling after the inverse:                    256
total                                       ≈ 3,584     instead of 65,536
```

## The butterfly
```
t = w · b mod q
a' = a + t mod q        b' = a - t mod q
```

One multiplier, one reduction, one adder, one subtractor. The factors w are constants from a table of 128 entries.

## Reduction without a divider
**Barrett** replaces division by q with a multiplication: q^{−1} × 2^{24} ≈ 5,039.6, rounded down to 5,039. Then quotient = (x × 5,039) >> 24, and r = x − quotient × q, followed by at most one conditional subtraction.

Example x = 10,000,000: 10^{7} × 5,039 / 2^{24} = 3,003.5, quotient 3,003. r = 10,000,000 − 3,003 × 3,329 = 3,013. It is below q, and correct.

**Montgomery** divides by a power of two instead, and needs numbers in a special form. It suits hardware with chained multiplications.

A general divider must never be used here: its time depends on the operand. In 2024 the KyberSlash work showed that a division in the reference code leaked the secret key on several processors.

Both reductions have a small enough input range to be tested *completely*: 3,329^{2} ≈ 11 million products. Exhaustive simulation takes seconds and replaces all arguments.

## On the chip
| Block | Share of the attention it deserves |
| Butterfly units | small: a few thousand gates each |
| Coefficient memory | large, with an access pattern that decides the speed |
| SHA-3 core | often the largest logic block, and the bottleneck |

With one butterfly per cycle, an NTT takes 896 cycles and needs two reads and two writes per cycle. Two dual-port memories, or one memory with pairs of coefficients in one word, solve that. Two butterfly units halve the time only if the memory delivers twice as much. In floorplanning, start with the memories, then place SHA-3, and put the butterflies between them.

SHA-3 dominates because the matrix A is generated from a seed. A common mistake is to optimise the NTT until it is ten times faster than needed while the total time hardly moves.

## Where it leaks
In decapsulation, the secret polynomial is multiplied by values from the ciphertext, which the attacker knows. That is the setting for correlation analysis from lesson 5.2. Masking needs *arithmetic* shares (s = s0 + s1 mod q) for the NTT and *Boolean* shares for SHA-3. The conversion between them is expensive, and it is where designs make mistakes.

> The transform is a solved problem. The memory, the hash and the conversion of masks are where your design is decided.

## Exercise
An accelerator at 200 MHz has one butterfly per cycle.

1. How long does one NTT take?
2. ML-KEM-768 decapsulation needs 11 transforms: 3 forward and 1 inverse to decrypt, then 6 forward and 1 inverse for the re-encryption. Assume the public key is stored in transformed form. How much time is this?
3. SHA-3 needs 24 cycles per permutation, and about 40 permutations are needed. Which part should be improved first?

## Solution
1. 896/200 MHz = 4.5 µs.
2. 11 × 896 = 9,856 cycles, or about 49 µs.
3. SHA-3: 40 × 24 = 960 cycles, 4.8 µs. In *this* design the NTT dominates, not the hash, so add butterfly units. If SHA-3 were done in software at some 10,000 cycles per permutation, it would need 2 ms and the answer would be reversed. Always compute the balance for your own design first.
