Correlation power analysis is the workhorse of side-channel evaluation. This reading writes down the statistics, so that you can estimate the effort of an attack before you have a chip, and judge what a countermeasure is worth.

## Where the signal comes from
A CMOS node that rises from 0 to V_{DD} draws the charge C·V_{DD} from the supply. A register of eight bits with 10 fF per bit at 1 V draws up to 80 fC when all bits rise. The number of toggles per clock edge depends on the data, so the current does too. Two simple models describe it:

- **Hamming weight**, HW(v): right for precharged buses that start each cycle from a known state.
- **Hamming distance**, HD(old, new) = HW(old ⊕ new): right for registers that are overwritten.

For a uniform byte, both have a mean of 4 and a variance of 8 × ¼ = 2.

## The attack in five lines
```
for each trace i:           known plaintext byte p_i
for each guess k in 0..255: h_i,k = HW( Sbox(p_i xor k) )
for each time sample t:     r_k(t) = correlation( h_k , trace(t) )
the right key gives the highest |r|, at the time where it is used
repeat for the 16 bytes:    16 x 256 guesses, not 2^128
```

The S-box matters. It is non-linear, so a guess that is wrong in one bit predicts something entirely different. Attacking the input of the S-box, before it, gives wrong guesses that correlate almost as well.

## How many traces
Write the measured sample as L = a·HW + noise. The signal-to-noise ratio is SNR = Var(a·HW)/Var(noise), and the correlation for the right key is

```
ρ = 1 / sqrt(1 + 1/SNR)
```

The number of traces for a reliable distinction is approximately N ≈ 28/ρ^{2} for small ρ (with 99.99 % confidence, from Fisher's transform).

| SNR | ρ | N |
| 1 | 0.71 | about 40 |
| 0.1 | 0.30 | about 300 |
| 0.01 | 0.10 | about 2,800 |
| 0.001 | 0.032 | about 28,000 |

The practical law follows: **halving ρ costs the attacker four times the traces.** A countermeasure that reduces the amplitude ten times raises N a hundred times. That is useful, and it is not a proof of security, because recording 10^{6} traces takes hours, not years.

## TVLA is a smoke detector
Test Vector Leakage Assessment compares traces with a fixed input to traces with random inputs, using Welch's t-test at each sample. |t| > 4.5 means that the two groups differ, with a false alarm probability of about 10^{-5} per sample. Three cautions:

- With 100,000 samples per trace, about one false alarm is expected. Repeat the test with new data and require the same position.
- A failure shows that *data* matters, not that the *key* can be recovered.
- A pass shows only that this test, with this number of traces, saw nothing.

## Templates: use a twin
With a device that you control, you can learn the mean and covariance of the noise for each value and then classify a single trace of the victim. Profiled attacks need far fewer traces from the target. They are the reason why evaluations assume that the attacker can buy the same chip.

> Traces needed ∝ 1/ρ^{2}. Every hiding countermeasure is an attempt to make ρ small. Only masking changes the exponent.

## What to look at in your own layout
The leak is created where a secret-dependent net carries much capacitance: long buses, wide registers with high fan-out, output drivers. The first thing to reduce is the capacitance on those nets. On-chip decoupling and a regulator filter the current at the pin, but an EM probe over the die sees the local loop before the filter.

## Exercise
A lab measures ρ = 0.08 on your unprotected AES.

1. Estimate the number of traces with N ≈ 28/ρ^{2}.
2. You add a noise generator that doubles the standard deviation of the noise. What is N now, approximately?
3. The noise generator costs 15 % more power. Would you accept it as the only countermeasure for a product where the attacker can record 100 traces per second?

## Solution
1. 28/0.0064 = 4,375 traces.
2. The noise variance is four times higher, so SNR falls by 4. For small SNR, ρ ≈ √SNR, so ρ halves to 0.04 and N becomes about 17,500.
3. 17,500 traces at 100 per second take 175 seconds, about three minutes, instead of 44 seconds. No. Noise supports masking, where its effect is raised to a power, but alone it only buys minutes.
