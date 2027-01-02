There are three ways to stop a wire from talking: make it always say the same, drown it in noise, or make what it says independent of the secret. The first two are *hiding*, the third is *masking*. This reading shows why only masking changes the growth of the effort, and where it breaks in silicon.

## Splitting a secret
First-order Boolean masking stores a secret bit x as two shares:

```
r  = fresh random bit
x0 = x xor r      x1 = r        x = x0 xor x1
```

Each share alone is a fair coin, whatever x is. A probe or a trace that sees one share learns nothing. With d + 1 shares, an attacker needs information from all d + 1 at once. Linear operations work on each share alone. The difficulty is in the AND gate, because a product mixes shares.

## The masked AND
We want z0 ⊕ z1 = (a0 ⊕ a1)(b0 ⊕ b1) = a0b0 ⊕ a0b1 ⊕ a1b0 ⊕ a1b1. Two of the four terms mix the domains 0 and 1. Domain-oriented masking (DOM) refreshes them and stores them in a register before adding them:

```
z0 = a0 b0  xor  Reg( a0 b1 xor r )
z1 = a1 b1  xor  Reg( a1 b0 xor r )
```

The price of one AND is four ANDs, four XORs, two registers, one random bit per cycle and one cycle of latency. With d + 1 shares the number of products is (d+1)^{2} and the number of random bits is d(d+1)/2.

| Order d | Shares | Products per AND | Random bits per AND |
| 0 | 1 | 1 | 0 |
| 1 | 2 | 4 | 1 |
| 2 | 3 | 9 | 3 |
| 3 | 4 | 16 | 6 |

## Why the register is not optional
Remove the registers and the logic is still correct. It also leaks. Suppose the random bit r arrives late, so that a0b1 and a0b0 meet first at the final gate. For some picoseconds that gate computes a0b0 ⊕ a0b1 = a0(b0 ⊕ b1) = a0·b. The output toggles depending on the unmasked b. The glitch is enough. The register makes sure that no combined value exists before the random bit is in it.

Synthesis is the second danger. A tool that optimises area sees that r cancels in z0 ⊕ z1 and may restructure the logic. Masked blocks need a preserved hierarchy and "don't touch" attributes, and a check of the *final* netlist.

## What it buys
If each share leaks with noise variance σ^{2}, the traces needed grow roughly as (σ^{2})^{d+1}. Compare the same noise with and without masking. If unprotected needs N = 1,000, and noise is made ten times larger in variance:

- Unprotected: about 10,000.
- First order: the effect of the noise is squared, a factor of 100 instead of 10.
- Second order: a factor of 1,000.

This is why noise and masking belong together. Masking without noise can be broken with few traces, because combining two clean samples is easy.

## Coupling between shares
The proof assumes that each wire leaks alone. In layout, two long parallel wires with x0 and x1 share a coupling capacitance. The energy per transition depends on whether they switch in the same direction, so it depends on x0 ⊕ x1. That is the secret. The number of pairs also grows quickly: 30 wires have 30 × 29/2 = 435 pairs.

Rules for layout follow. Place the share domains in separate regions, keep wires of different shares apart or put a grounded shield between them, and do not let them share a local supply branch without decoupling. Then measure, because the extraction will not call this an error.

> Masking is a statement about independence. Synthesis, glitches and coupling are three ways to lose independence while the function stays correct.

## Exercise
A masked S-box has 34 AND gates at first order, two shares.

1. How many random bits does one evaluation need? How many for a whole AES-128, with 200 S-box evaluations (160 for the data and 40 for the key schedule)?
2. The core runs 10 such encryptions per microsecond. What rate must the random generator deliver?
3. A colleague proposes to reuse the same random bit for all ANDs of an S-box. What is the danger?

## Solution
1. 34 bits, and 34 × 200 = 6,800 bits for one encryption.
2. 68,000 bits per microsecond, or 68 Gbit/s. No physical source does that. A fast cipher-based generator, seeded from a true source, is needed.
3. Intermediate values from different ANDs then contain the same mask. If they are combined later, by logic, a glitch or coupling, the mask cancels and the secret appears. Reuse is possible, but only with a proof for that particular circuit.
