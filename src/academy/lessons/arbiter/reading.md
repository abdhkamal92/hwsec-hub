The arbiter PUF is the most studied delay PUF, and the first lesson about why unclonable does not mean unpredictable. This reading derives the model that breaks it, and then looks at the layout, which decides whether it works at all.

## The circuit
Two copies of one edge run through n stages. In each stage a challenge bit decides whether the paths go straight or cross. At the end a latch decides which edge arrived first. There are 2^{n} challenges, 1.8 × 10^{19} for n = 64. From this number came the hope that nobody could ever record them all. True, and irrelevant.

## The model
Let stage i add a delay difference to the running difference D. Straight: D → D + p_{i}. Crossed: D → −D + q_{i}. Unrolling the recursion, and writing the challenge bits as c_{i} = ±1, gives

```
x_i = c_i · c_(i+1) · ... · c_n          (x_(n+1) = 1)
D   = w_1 x_1 + w_2 x_2 + ... + w_(n+1) x_(n+1)
response = sign(D)
```

So 64 stages have only **65 numbers**. The response is on one side or the other of a flat plane in 65 dimensions. Finding such a plane from examples is the oldest problem in machine learning: logistic regression does it in less than a second.

A useful rule from the literature is that the prediction error falls roughly as ε ≈ 0.5 (n + 1)/N. For N = 640: 0.5 × 65/640 = 5.1 %, so 95 % correct. For N = 18,000: 0.18 %, so more than 99.8 %.

> The size of the challenge space is not the security. The number of unknowns behind it is.

## What a good one looks like
| Metric | Meaning | Ideal |
| Uniqueness | distance between two chips, same challenge | 50 % |
| Reliability | same chip, repeated reading | 100 % |
| Uniformity | share of ones in one chip | 50 % |

With 1 mV or 1 ps of noise at the latch, the challenges with |D| close to zero are unreliable. Asking only challenges with a large |D| improves reliability. It also tells the attacker something, because which challenges are stable is information about the weights. An attack in the next lesson uses exactly that.

## The layout decides
The difference of a random mismatch per stage is perhaps a picosecond. Any *systematic* difference is common to all chips, so it destroys uniqueness. Suppose the random part of D has a standard deviation of σ = 10 ps in total, and routing adds a fixed 10 ps. Then P(1) = Φ(1) = 84 % on every chip. Two chips agree with probability 0.84^{2} + 0.16^{2} = 73 %, so the uniqueness is 27 % instead of 50 %.

What an analog layout engineer does by reflex is necessary here: identical wiring for both paths including vias, dummies at the ends, the same orientation, common centroid for the pairs, the same density of metal above, and a symmetrical latch with symmetrical loads. Automatic place and route gives none of this. On FPGAs, where routing cannot be symmetrical, arbiter PUFs are poor for this reason.

One reversal is worth a thought. In normal analog design, mismatch is what you fight by using a larger area: σ(ΔV_{th}) = A_{VT}/√(WL). In a PUF, the random part is the signal, so the devices are small. The systematic part is still the enemy.

## Exercise
An arbiter PUF has 128 stages.

1. How many unknown weights does the model have?
2. Estimate the number of challenge-response pairs for 98 % prediction, with ε ≈ 0.5 (n + 1)/N.
3. An authentication uses 100 pairs each time and an eavesdropper listens. After how many authentications is the model ready?
4. Does doubling the stages to 256 solve the problem?

## Solution
1. 129.
2. N = 0.5 × 129/0.02 = 3,225.
3. After about 33 authentications.
4. No. The required number doubles to about 6,400, or 65 authentications, while the challenge space is squared. The effort grows linearly. It takes non-linearity, not length, and the next lesson shows its price.
