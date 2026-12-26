A zero-knowledge proof convinces without explaining, and differential privacy publishes without exposing. Both sound like philosophy. This reading shows the numbers.

## A proof in three moves
Public: a prime p, a generator g of order q, and y = g^{x}. Peggy wants to prove that she knows x.

```
commit    :  Peggy sends  R = g^r        (r fresh and random)
challenge :  Victor sends c
response  :  Peggy sends  s = r + c·x mod q
check     :  g^s = R · y^c
```

This is the Schnorr protocol. With p = 23, g = 2, q = 11, x = 7: y = 128 mod 23 = 13. Take r = 5: R = 32 mod 23 = 9. For c = 3: s = 5 + 21 = 26 mod 11 = 4. Check: 2^{4} = 16, and 9 × 13^{3} = 9 × 2,197 = 19,773 mod 23 = 16. ✓.

**Soundness.** Someone who can answer two different challenges for the same R knows x: subtract the two equations. So a liar can prepare for one challenge at most, and is caught with probability 1 − 1/q. In the cave with two paths it is 1/2 per round, and twenty rounds give one in a million.

**Zero knowledge.** Victor could have made the conversation alone: choose s and c first, then compute R = g^{s}·y^{−c}. A record that anyone can fake proves nothing to a third person, so it also transports no knowledge.

## The deadly mistake
Two responses with the same r and different c:

```
x = (s1 − s2) / (c1 − c2)  mod q
```

The property that makes the proof sound is also what gives away the key if the nonce repeats. ECDSA has the same structure. It takes only a *bias* of a few bits in r over many signatures.

## From conversation to signature
Fiat and Shamir replace Victor by a hash: c = H(R, message). This gives a signature, and the proof can be checked by anyone at any time. The hash must include *everything*: the statement, the public key and R. Leaving out part of it has broken real systems.

Modern proof systems compress statements about whole programs into a few hundred bytes. Verifying is quick, but creating the proof costs orders of magnitude more than running the program.

## Two harmless questions
"What is the average salary of the 50 employees?" "And of the 49 without Mona?" Each answer looks harmless. The difference is Mona's salary.

**Differential privacy** adds noise so that the result hardly depends on one person. With the Laplace mechanism the noise has the scale b = Δ/ε, where Δ is the largest influence of one person. For a count, Δ = 1. With ε = 0.5: b = 2, and the standard deviation is √2·b = 2.8. For a count of 10,000 people it is unnoticeable. For a count of 5 it hides the answer, and that is intended.

**The budget adds up.** k questions with ε each cost up to k·ε. If the same question is asked 1,000 times, the noise averages out: 2.8/√1000 = 0.09. So a system must keep count and at some point refuse.

> A proof without knowledge needs a fresh r. An answer without exposure needs a budget. Both fail through repetition.

## Exercise
Use p = 23, g = 2, q = 11, y = 13. Peggy uses r twice, by mistake. The responses are (c = 3, s = 4) and (c = 8, s = 6).

1. Compute x. The inverse of 5 mod 11 is 9.
2. Check with y.
3. A count is published with ε = 0.1. What is the standard deviation of the noise?

## Solution
1. x = (4 − 6)/(3 − 8) = (−2)/(−5) = 2/5 = 2 × 9 = 18 mod 11 = 7.
2. 2^{7} = 128 mod 23 = 13. ✓
3. b = 10, so √2 × 10 = 14.
