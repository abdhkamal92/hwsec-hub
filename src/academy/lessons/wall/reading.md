The video claimed that the chip is where strong cryptography usually fails. This reading makes the claim precise: what "trust" means between layers, why reliability methods do not carry over, and what a flaw in silicon costs.

## Trust is a direction
In security, a component is *trusted* when its failure can break your policy. It is a statement about dependence, not praise. A component is *trustworthy* when there is evidence that it deserves that position. Draw an arrow from each layer to what it relies on and almost all arrows end in silicon: the application relies on the kernel, the kernel on page tables, the page tables on the memory management unit, and everything on the clock, the supply and the reset.

The set of everything you must trust is the *trusted computing base*. Two rules follow. Make it small, because evidence costs effort for each line and each gate. And look for hidden members: the test controller, the power management firmware, the debug bridge and the memory controller are trusted whether or not anyone wrote it down.

## Why reliability numbers mislead
Reliability engineering multiplies probabilities of independent random events. Take a comparator whose result can be flipped by a glitch.

- As a random fault it might happen once in 10^{9} hours. Duplicate it, and two independent failures at once are practically impossible.
- As an attack, the probability is a function of effort. The attacker aims *one* pulse that covers *both* copies, because they sit side by side, share the supply and switch on the same edge.

Independence is what redundancy buys, and an intelligent attacker removes exactly that. So a triple-redundant circuit that is excellent against cosmic rays can offer almost nothing against a supply glitch. Security redundancy needs *diversity*: different time, different place, different logic.

| | Reliability | Security |
| Cause | chance, wear | intent |
| Events | independent | chosen, repeated, combined |
| Measure | failure rate | cost and skill needed |
| Test | typical and corner conditions | conditions outside the datasheet |
| Success | rare failure | no cheap path |

Functional safety and security meet in cars, and they sometimes disagree. Safety wants a system that keeps running, security may want it to stop. That conflict must be settled per function, in writing.

## Channels in both directions
A chip exchanges more with the world than its pins suggest. Outwards go time, supply current, electromagnetic field, photons from switching transistors, heat and sound. Inwards go voltage, clock, temperature, light and field.

For a CMOS gate the dynamic energy per transition is about `C·V^{2}/2`, plus short-circuit current. A 64-bit register whose bits change with a secret draws charge in proportion to the number of changed bits. With 10 fF per bit at 0.8 V, one bit costs 3.2 fJ. That sounds small. Averaged over 10,000 repetitions the noise shrinks by a factor of 100, and the difference becomes visible. The attacker pays with *repetition*, which is why the number of traces is the natural unit of resistance.

## The price of a silicon flaw
A software bug costs a patch. A silicon flaw has four options, all of them bad.

1. **Microcode or firmware workaround**, if you left a hook. It usually costs performance, as with the Spectre mitigations.
2. **Disable the feature**, by fuse or by setting.
3. **Metal-only revision**, if spare gates are in the right place. Weeks and a partial mask set.
4. **Full revision**. A complete mask set at an advanced node runs to millions of dollars, plus months.

And none of them reaches chips in the field for certain. This is the argument for spending on *crypto agility* and *lifecycle control* early: a way to revoke a key, to switch an algorithm, or to close a port after shipment.

## A short history, as evidence
- 1996: Kocher publishes timing attacks on RSA and Diffie–Hellman.
- 1997: Boneh, DeMillo and Lipton show that one computational fault can factor an RSA modulus.
- 1999: Kocher, Jaffe and Jun publish differential power analysis.
- 2014: Kim and colleagues publish Rowhammer.
- 2018: Spectre and Meltdown turn a performance feature into a leak.

Look at what these have in common. In every case the attack used something the datasheet did not mention: time, power, a neighbouring row, a fault. In most of them the chip did exactly what its specification promised, and the secret was lost anyway.

> Verification asks: does the chip do what the specification says? Security asks: what *else* does it do?

## What this means for a layout engineer
Physical design decides the size of many channels: how far a key wire is from a pad, whether complementary wires are matched, whether a sensitive block shares a supply grid with an accessible one, where the decoupling sits, whether shield wires can be bypassed. DRC and LVS are silent on all of it. Lesson 11.3 and module 11 return to this in detail.

## Exercise
A lock-step safety controller runs two identical cores and compares their outputs in every cycle. A colleague says: "This also protects us against fault injection."

1. Name an attack that defeats it.
2. Propose two changes that make the redundancy useful against an attacker.

## Solution
1. A single supply or clock glitch reaches both cores in the same cycle and can cause the *same* wrong result, so the comparison passes. A second target is the comparator itself: one laser spot on its output, or on the register that stores the error flag.
2. Break the symmetry in time: run the second core a few cycles later, so that one pulse hits different instructions. Many automotive lock-step designs already delay by a couple of cycles. Break it in logic: let one core work on complemented or differently encoded data. Then protect the decision itself: encode "equal" as a multi-bit pattern instead of one wire, check it more than once, and let the default be failure.
