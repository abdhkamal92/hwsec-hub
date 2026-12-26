Everything secret begins with a number that nobody can predict. This reading treats a true random generator as an analog design with a security specification, from the jitter to the seed.

## Three blocks, three jobs
| Block | Job | What it cannot do |
| Noise source | produce entropy from physics | be free of bias |
| Conditioner | compress to nearly full entropy | create entropy |
| DRBG | stretch to a high rate | help if the seed was guessable |

The most frequent misunderstanding: output that *looks* random proves nothing. A counter encrypted with AES under a fixed key passes all statistical tests, and whoever knows the key can predict every bit. Entropy is a property of the source, argued from a physical model, not of the sequence.

## Jitter as a source
Sample a fast ring with a slow clock. Per cycle, thermal noise adds an independent small deviation, so the uncertainty grows with the *square root* of the time:

```
σ(k cycles) = σ_1 · √k
```

Fast ring: period 1 ns, σ_{1} = 2 ps. We want an accumulated σ of about the half period, 500 ps, so that the phase is practically uniform. √k = 250, k = 62,500 cycles, 62.5 µs per bit, 16 kbit/s from one ring.

With a typical smaller jitter it is slower still. In the video, 82,000 cycles at 500 MHz give 164 µs and some 6 kbit/s. Faster sampling is possible, but each bit then has less entropy. It does not come free.

**Flicker noise** accumulates faster, nearly linearly in time, and looks like an abundance of randomness. But it is correlated over long times, so an attacker with past values can partly predict it. A careful model counts only the thermal part.

## Removing bias
Von Neumann's method takes pairs: 01 → 0, 10 → 1, and discards 00 and 11. If the bits are independent with probability p, both outcomes have p(1 − p), so the output is exactly balanced. The yield is p(1 − p) per input bit: 25 % at p = 0.5, and 24 % at p = 0.6. If the bits are *correlated*, the guarantee is gone. A cryptographic conditioner, such as a hash or AES-based compression, is more robust. Put in about twice the entropy that you take out.

## Health tests
A source may die silently, by ageing, temperature or an attack. NIST SP 800-90B requires two tests that run continuously on the *raw* bits:

- **Repetition count.** Alarm when a value repeats C times. With H = 0.5 bit per sample and a false alarm rate of 2^{−30}: C = 1 + 30/0.5 = 61.
- **Adaptive proportion.** In a window of 1,024 bits, alarm if one value is too frequent.

Test before the conditioner. After it, even a dead source looks perfect.

## Attack on the source
Rings lock to a periodic signal. If an attacker injects a frequency near that of the ring into the supply, the jitter relative to that signal collapses. Published work reduced the space of a commercial chip drastically this way. Protect with a local regulator, several rings with periods that have no simple ratio, and a monitor that measures the jitter itself, not only the bits.

## Start-up
Systems often fail at the *first* boot: keys are generated before enough entropy exists. In 2012, large scans of the internet found many network devices sharing primes, and thus breakable RSA keys. Block key generation until the DRBG is seeded, and store a seed for the next boot.

> Look for the entropy in the physics, count it with a model, test it raw, and only then make it pretty.

## Exercise
A ring has a period of 2 ns and a thermal jitter of 1.5 ps per cycle. The raw bits have p(1) = 0.56 and are independent.

1. How many cycles must accumulate for σ = 300 ps? What raw bit rate results?
2. How many output bits per second does the von Neumann method give?
3. How long does a seed of 256 bits take?

## Solution
1. √k = 200, k = 40,000 cycles, 80 µs, 12.5 kbit/s.
2. 0.56 × 0.44 = 0.2464 per raw bit, about 3,080 bit/s.
3. 256/3,080 = 83 ms. This is acceptable at power-up, but only if software waits for it.
