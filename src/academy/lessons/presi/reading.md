Before silicon, a simulator can already show most of the leakage that a laboratory would find later. This reading explains the method, the number of traces and, most importantly, what a clean result does not mean.

## Toggles as power
Dynamic energy per cycle is approximately Σ ½·C_{i}·V^{2} over all nets that toggle. The simplest model sets all C equal and counts flips in the registers. The levels of accuracy:

| Level | Sees | Speed |
| RTL, register flips | architecture, reuse of registers | very fast |
| Gate level with delays | glitches | 10 to 100 times slower |
| Post-layout with extracted C | wire loads, some coupling | slower again |
| SPICE | everything in the model | only small blocks |

Start at the top. A design that fails at RTL needs no further simulation.

## Which quantity leaks
In a core with one round per cycle, the state register changes from S_{9} to S_{10}, the ciphertext. For one byte, with the last round undone:

```
S9[j]  = InvSbox( C[i] xor k )
hypothesis = HW( S9[j] xor C[j] )      256 guesses for k
```

Positions i and j differ because of ShiftRows. Forgetting that is the most common reason why a first attempt finds nothing. With 2,000 simulated encryptions, the right guess stands out for each byte, and the main key follows from the last round key by running the key schedule backwards.

## How many traces
From lesson 3.2: N ≈ 28/ρ^{2}. For a correlation of 0.2, this gives 700, and the more exact formula about 650. In a parallel core the other 15 bytes are noise. If all bytes contribute equally, then one byte has ρ = √(1/16) = 0.25 even in a noiseless simulation, because its variance is one sixteenth of the total.

That is useful: simulation has no measurement noise, so it is the *best case for the attacker*. If simulation needs 1,000,000 traces, a laboratory needs more.

## A pass or fail test
Do not wait for a full key recovery. Use the fixed-against-random t-test on simulated traces, with |t| < 4.5, for each module. It takes minutes and can run every night, next to the functional regression.

For masked blocks a stricter model exists. In the *glitch-extended probing model*, a probe on a wire sees all register outputs that feed the logic cone of this wire. The block is secure at first order if no such set depends on the secret. Tools can verify this exactly for small blocks, without traces.

## What simulation does not see
- Coupling between neighbouring wires, unless extracted and modelled.
- IR drop, which connects the timing of one share with the current of the other.
- The package, the board and the EM field.
- Everything that synthesis or place and route change after the simulated netlist.

So plan three gates before tape-out: RTL, the netlist after synthesis, and the netlist after layout. The leak often appears between the first and the second.

> A failed simulation is a fact. A clean simulation is a statement about the model.

## Exercise
An unprotected core has ρ = 0.25 for one byte in simulation. In the laboratory, measurement noise has three times the variance of the core's total signal.

1. Estimate N in simulation with 28/ρ^{2}.
2. What is ρ in the laboratory? The byte has 1/16 of the signal variance.
3. How many traces are needed there?

## Solution
1. 28/0.0625 = 448.
2. Total variance is signal (1) plus noise (3), so 4. The byte has 1/16 of 1. Then ρ = √((1/16)/4) = 0.125.
3. 28/0.0156 = 1,792 traces. Four times more, since ρ was halved.
