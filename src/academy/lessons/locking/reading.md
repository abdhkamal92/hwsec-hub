Logic locking hides the function of a circuit behind a key, so that the factory cannot sell extra chips. The number of keys looks enormous. This reading shows why the number means little, and what a better design has to pay.

## The idea
Insert gates whose second input is a key bit. With the correct key, an XOR gate passes the signal unchanged. With the wrong one, it inverts. The factory makes the chip, and the owner loads the key into it later. With 128 key bits there are 2^{128} = 3.4 × 10^{38} possibilities.

The attacker has two things: the netlist (from the mask data) and a working chip from the shop, called the *oracle*.

## The SAT attack, 2015
Build two copies of the locked circuit in a solver, with the same input X and different keys K1 and K2:

```
repeat:
   find X, K1, K2  with  C(X,K1) != C(X,K2)       a distinguishing input
   ask the oracle:  Y = chip(X)
   add the rule :   C(X,K1) = Y  and  C(X,K2) = Y
until no such X exists
any key that satisfies all rules is functionally correct
```

Each question excludes *all* keys that give the wrong answer for it. If each question removes half of them, 128 questions are enough. In the original work, most circuits of the usual benchmarks fell within hours, and many in seconds.

> The key space is not the security. What matters is how many keys a single question excludes.

You know this sentence already. It is the same as for the arbiter PUF.

## Making questions useless
SARLock and Anti-SAT build a block so that each input excludes only *one* wrong key. Then 2^{n} questions are needed. The price is visible immediately: a wrong key gives wrong outputs for only one input in 2^{n}. A chip with a wrong key then works *almost always*, which is sufficient for a pirate.

| | Many errors with a wrong key | Resists the SAT attack |
| XOR locking | yes | no |
| Point function (SARLock) | no | yes |
| Combination | partly | structure can be found and removed |

Between corruption and SAT resistance there is a fundamental trade-off. Moreover, a point function is a large comparator that depends on all key bits, thus a conspicuous structure. *Removal attacks* find it in the netlist and cut it out.

## Without questions
The attack needs access to internal states, normally through scan. If scan is closed, the questions become much longer sequences. Therefore methods for protecting scan belong to locking. In turn there are attacks that work without an oracle: machine learning recognises from the surrounding structure whether an XOR or an XNOR was inserted originally.

And finally the key itself has to be in the chip. If it can be read from fuses or probed on its way to the gates, all theory was in vain.

## What it is good for
Locking is a research field with a lively exchange of attack and defence. As the only protection for a product it is not reliable today. Against overproduction, activation by certificate (lesson 12.1) has a firmer foundation: chips that are not on the list receive no service.

## Exercise
A circuit has the function Y = A AND B. It was locked with two key gates: Y = (A ⊕ k1) AND (B ⊕ k2).

1. Write down Y for the input (1, 1) for each of the four keys.
2. The oracle answers Y = 1 for (1, 1). How many keys remain?
3. How would the picture change with Y = (A AND B) ⊕ (1 if (A, B) = (k1, k2) and (k1, k2) ≠ (0, 0))? Which keys does the question (1, 1) exclude?

## Solution
1. Key 00: 1. Key 01: 0. Key 10: 0. Key 11: 0.
2. Only key 00. One question excluded three of the four.
3. Only the key 11 gives a wrong value at (1, 1). Keys 01 and 10 still fit, so each needs its own question. Correspondingly, a chip with the key 01 is wrong for one input in four only. With 128 bits it would be one in 2^{128}: nobody would ever notice.
