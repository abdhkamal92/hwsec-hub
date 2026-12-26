The weights of a model are among the most valuable files that a chip processes, and they must be open in memory while it computes. This reading looks at the accelerator with the tools of the whole course.

## Assets and ways
| Asset | Way | Shown |
| Architecture | EM and power profile | yes, on commercial devices |
| Weights | correlation analysis of the multipliers | yes, for small networks |
| Correct function | bit flips in memory | yes, on GPU memory |
| User data | leftover memory content | yes, several manufacturers |
| Attestation key | interposer on the memory bus | yes, on server platforms |

## Correlation on a multiplier
A systolic array multiplies known inputs x by secret weights w and accumulates. This is the setting of lesson 3.2: guess w (256 values for 8 bits), predict the Hamming distance of the accumulator, and correlate.

The difference lies in quantity. AES has 16 key bytes, and a model has millions of weights, processed in parallel. If 256 multipliers work simultaneously, one of them has 1/256 of the signal variance, so ρ = 1/16 = 0.0625 at best and N ≈ 28/ρ^{2} = 7,200 traces for one group. That is possible for selected weights, and tedious for a billion. In practice the attacker therefore prefers the *architecture*, which appears as a clear pattern over time. In 2024 it was recovered on a commercial edge accelerator, layer after layer, with more than 99 % accuracy for the settings.

## One bit is enough
In 16-bit floating point (1 sign, 5 exponent, 10 mantissa bits), 0.5 has the exponent 01110. If the top exponent bit flips, 11110 results: 2^{15} = 32,768. That is a factor of 65,536. All following sums are dominated by it.

In 2025, researchers produced such flips with Rowhammer in the GDDR6 memory of an NVIDIA graphics card. Eight flips were found on the tested card, and a single one in the right place reduced the accuracy of a network from about 80 % to below 1 %. ECC corrects single flips, and costs some memory and speed. It should be on for shared cards.

## What the last user left behind
If a GPU does not clear its local memory between two programs, the next one reads the rest. This was shown in 2024 on devices from several manufacturers, up to reconstructing the answers of a language model of another user. The remedy is simple, and it is the one from lesson 12.2: clear on each change. The reason for its absence was performance.

## Protecting the accelerator
- **Weights encrypted** outside of the chip, with a MAC and a version, and the key from the root of trust.
- **Attestation** of processor *and* accelerator together, with an encrypted link between them.
- **Plausibility checks** in the data path: clamping of values to the range seen in training stops the 32,768 at almost no cost.
- **Constant sequence** independent of the data. Skipping zeros saves energy and shows in time how many zeros there were.

The last point is a real conflict of goals. Sparsity is one of the most effective optimisations of modern accelerators, and at the same time a side channel.

> For the chip, a weight is just a number. For the owner it is the product. Protect it like a key, and accept that there are too many to mask them all.

## Exercise
An accelerator with 64 parallel multipliers holds 8-bit integer weights.

1. What is the largest correlation for one multiplier without measurement noise, and N?
2. What is the maximum change if the top bit of an 8-bit two's complement weight flips? Compare with the 16-bit float.
3. Clamping limits the activations to [−8, 8]. A flipped weight gives 20,000. What happens to the result?

## Solution
1. ρ = √(1/64) = 0.125, N ≈ 28/0.0156 = 1,800.
2. 128 steps, half of the total range. With the float the factor is 65,536. Quantised models are more robust against single flips.
3. The affected output becomes 8 instead of 20,000. One neuron is wrong, and the others work on. The accuracy falls a little instead of collapsing.
