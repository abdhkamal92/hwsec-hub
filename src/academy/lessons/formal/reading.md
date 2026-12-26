Simulation asks whether an example works. Formal verification asks whether a counterexample exists. This reading shows how a property becomes a proof, and which properties fit security.

## The size of the problem
Forty input bits at a million tests per second take 2^{40}/10^{6} = 1.1 × 10^{6} seconds, or 12.7 days, for one single clock cycle. With state it becomes impossible. A solver does not enumerate. It learns from each contradiction, and excludes whole regions at once.

## From property to proof
```
assert property ( @(posedge clk)  locked  |->  dbg_out == 0 );
assert property ( @(posedge clk)  locked && !rst  |=>  locked );
```

**Bounded model checking** unrolls the circuit for k cycles and asks the solver for a violation. It finds bugs quickly, and gives a short waveform. No violation up to k = 50 says nothing about cycle 51.

**Induction** covers all time. *Base*: the property holds after reset. *Step*: if it holds now, it holds in the next cycle, from *any* state in which it holds.

The step often fails although the design is correct, because the solver starts in a state that can never be reached. The remedy is an additional *invariant* that excludes it, such as "the state register always has one of the five legal codes". Finding good invariants is the real work.

## Security needs more than one run
"The key does not influence the output" is not a statement about one run. It compares two. Build two copies of the circuit, with equal public inputs and different keys, and prove that all public outputs are equal in every cycle:

```
  copy 1 ( key1, pub ) ->  out1, done1
  copy 2 ( key2, pub ) ->  out2, done2
  assert  done1 == done2          constant time
  assert  out1  == out2           no flow of information
```

This is called *self-composition*, or a miter. For a cipher the second assertion is too strong, since the ciphertext must depend on the key. Declare the permitted output explicitly, and check the rest.

**Taint tracking** is a cheaper approximation: each bit receives a mark, "depends on the secret", and gates propagate marks. A precise rule for an AND gate is that a closed gate stops the mark. If the other input is a clean 0, the output is clean. Simple rules without this exception give false alarms.

## What a proof covers
| Question | Covered? |
| All inputs and all sequences | yes |
| Properties that you did not write | no |
| Assumptions about the environment that are wrong | no |
| Glitches, probes, side channels | only if modelled |
| Changes after synthesis | only with an equivalence check |

Two mistakes turn a green result into nothing. An assumption that contradicts itself makes every property true, so always ask the tool to *cover* a normal scenario. And a condition that never occurs, `locked` tied to zero, makes the implication trivially true.

> A proof is as strong as the sentence that was proved. Let someone else review the sentences, not the proof.

## Where to begin
Choose small, important blocks: access control, lock registers, life cycle, debug authentication, the FIFO of the random generator. They have few states and clear "never" rules. A large multiplier or a whole AES is a poor start.

## Exercise
A counter `fails` (3 bits) counts wrong passwords. The rule: `lock = (fails == 5)`. A wrong password does `fails <= fails + 1`, also when locked.

1. Write the property "once locked, always locked until reset".
2. Find a counterexample.
3. Repair the design, and give the property that makes the induction work.

## Solution
1. `lock && !rst |=> lock`.
2. In the locked state another wrong password gives fails = 6, and lock = 0. The solver shows it after six wrong passwords. The attacker gets two extra states without a lock, and after the overflow to 0 a full set of new attempts.
3. Stop counting at 5, and use `lock = (fails >= 5)`. Invariant: `fails <= 5`. Without the invariant the step would start from the unreachable value 7, which with the old counter would overflow.
