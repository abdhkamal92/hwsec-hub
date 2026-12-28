The last lesson of the main course looks at accelerators for AI, at regulation, and at open research questions. This reading separates the results that have been shown from the problems that are still open, some of which could be your own topic.

## Accelerators as targets
A trained model is a file of numbers that cost much money. Three attacks were demonstrated on real hardware:

| Attack | What the attacker obtains |
| EM side channel | the architecture and parameters of layers |
| Rowhammer on GPU memory | an accuracy that collapses after few bit flips |
| Memory left from other users | parts of prompts or data |

For the first one: a published attack on a commercial edge accelerator recovered the settings of layers (type, number of filters, size of the kernel) with more than 99 % accuracy. That is the *architecture*, and not the billions of weights. The difference matters when you judge the risk.

Why few bit flips are enough: in floating point the bits do not have the same weight. In a 16-bit float, flipping the highest exponent bit turns 0.5 into 32,768. One such value in an early layer covers everything that follows. Quantised integers of 8 bits limit the damage to 128 steps.

## AI as a tool
On the attacker's side, neural networks find the leak in traces without manual alignment. On the defender's side, they rank anomalies and look through RTL for known patterns. In both cases the network finds what resembles its training data. For an evaluation, "the network found nothing" has the same weight as "our t-test found nothing": it is a statement about this test.

## The law
The EU Cyber Resilience Act applies to products with digital elements that are sold in the EU, wherever they are made.

- Since **11 September 2026**: actively exploited vulnerabilities must be reported, with an early warning within 24 hours.
- From **11 December 2027**: all obligations, including secure design, updates over a declared support period (as a rule at least five years) and technical documentation.

A chip design started today will reach the market under these rules. For hardware this means concretely: an update mechanism, a unique identity, no common default password, and a process that somebody operates for years. Check the current text and any guidance for your product class, because details are still being worked out.

## One line through the course
Physics leaks (module 5). Countermeasures cost area, and break in the tools (6, 9). Physics can also identify (7). Protocols decide whether this is worth anything (8). Mathematics changes (10), and so does geometry (11).

## Open questions
1. **A PUF on advanced nodes.** How do backside power, self-heating and stress after bonding change reliability and entropy? Few silicon data are public.
2. **Masking that survives layout.** Is there a sign-off for coupling between shares, the way there is one for crosstalk?
3. **Freshness for large memories.** Counter trees cost bandwidth. Is there a scheme that is acceptable for terabytes?
4. **Proofs for a complete system.** A PUF, a protocol and a ledger each have their own proofs. The composition rarely has one.
5. **Trust between chiplets** of different suppliers, including test and life cycle.

## How to stay up to date
Read CHES (the TCHES journal), HOST, USENIX Security and IEEE S&P. Look for the three questions in each paper: which attacker is assumed, on what silicon was it measured, how many samples? And reproduce one attack per year yourself. It teaches more than ten abstracts.

> The field moves because every abstraction hides something physical. An engineer who knows both sides has work for a long time.

## Exercise
You choose question 1 for a paper.

1. Which measurement would make a contribution that simulations cannot?
2. How many chips do you need to state that the uniqueness is 50 % ± 1 %? Assume 256-bit responses, and note that pairs of chips are not fully independent.
3. What could a reviewer reject immediately?

## Solution
1. The change of the *same* bits before and after bonding, thinning and soldering, plus temperature and ageing. Stress effects are exactly what models do not predict well.
2. One pair has a standard deviation of 0.5/√256 = 3.1 %. With 20 chips there are 190 pairs, and an optimistic error of 3.1/√190 = 0.23 %. Counted carefully, with 10 independent pairs, it is 1 %. So 20 chips are a minimum, and 50 or more are convincing, from several wafers.
3. One wafer only, only room temperature, no bit error rate over corners, or a claim about entropy that rests on uniqueness alone.
