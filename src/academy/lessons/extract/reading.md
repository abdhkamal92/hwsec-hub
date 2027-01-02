This lesson assumes no background in AI infrastructure. It needs the idea of weights from lesson 18.1; the arbiter PUF from Module 7 is a helpful comparison.

## Start from zero
A **model** turns an input into an output using learned numbers, the **weights**. Many companies do not hand out the weights. They offer an **API**: you send a request over the network and receive an answer. Seen from outside the model is a **black box**.

An answer may be a single **label** ("cat") or may carry **confidence scores** (cat 0.90, dog 0.10). The scores say how close the decision was.

An analogy: tasting dishes and then reproducing the recipe. It breaks in one respect: an attacker can send millions of exact, chosen questions and measure each answer precisely.

| Term | Meaning |
| API | a defined way for programs to ask a service |
| Black box | only inputs and outputs are visible |
| Weight theft | the weight file itself is taken |
| Model extraction | behaviour is copied through queries |
| Distillation | training a student model on a teacher's outputs |

Why is this possible? A model is a function that answers whenever asked. The recorded questions and answers form exactly the kind of table a new model is trained on, and the service does the labelling for the attacker. The questions need not be random: choosing inputs near the boundary between answers gives more information per query (**active learning**), much as a binary search finds a threshold with few trials.

## Two different thefts
Weight theft takes the file from storage or memory, or through side channels (lesson 18.6). Encryption, access control and hardware protection help. **Extraction** leaves the file where it is and uses the service as a customer would. Encryption of the file does nothing against it.

## The simplest case
For y = w1·x1 + w2·x2 + b, the query (0, 0) returns b, and (1, 0) and (0, 1) then give w1 and w2. Three queries give an exact copy. Tramèr and colleagues (2016) applied equation solving and related methods to real prediction services. Leaving out confidence scores made extraction costlier but did not prevent it.

## Networks
A large network cannot be solved directly. The attacker collects questions and answers and trains a **substitute** on them. The copy need not be identical, only useful. In Knockoff Nets (2019), image models were copied with query pictures different from the original training data. The arbiter PUF attack is the same idea with a very simple "model".

## Language models
Copying a large language model from its answers is very hard. Parts can still leak: Carlini and colleagues (2024) recovered the final projection layer of OpenAI's Ada and Babbage through the API for under 20 US dollars, which also revealed their hidden dimensions. Providers changed their APIs afterwards.

## Why it matters
Saving training cost, copying a product, and gaining a private target. Adversarial examples computed on a copy often **transfer** to the original.

## Defences and their limits
| Defence | Helps with | Limit |
| Label only or rounded scores | less information per query | honest users get less too |
| Authentication and rate limits | slower collection | many accounts |
| Monitoring query patterns | noticing collectors | careful attackers look normal |
| Watermarks and fingerprints | showing a copy is yours | prove, do not prevent |
| Contract and law | consequences | act afterwards |

## Real use
A company sells a wafer-defect classifier. One client suddenly sends millions of generated-looking pictures. A measured answer: stop returning scores, apply a limit, check the contract, keep logs, and talk to the customer before accusing anyone.

## Sources
- [Tramèr et al.: Stealing Machine Learning Models via Prediction APIs](https://arxiv.org/abs/1609.02943)
- [Knockoff Nets (CVPR 2019)](https://doi.org/10.1109/CVPR.2019.00509)
- [Carlini et al.: Stealing Part of a Production Language Model](https://arxiv.org/abs/2403.06634)

## Exercise
A service hosts a logistic regression with 20 input features. It returns the probability p = 1/(1 + e^{−(w·x + b)}).

1. How many unknowns are there?
2. How can one query with probability p give a linear equation?
3. An invented price: 0.01 US dollars per query. What does exact extraction cost, and what changes if only the label is returned?

## Solution
1. 20 weights and 1 bias: 21.
2. ln(p / (1 − p)) = w·x + b. Each query with an independent x gives one linear equation.
3. 21 queries, 0.21 dollars. With labels only there are no equations, only which side of the boundary a point lies on. Many more queries are needed to locate the boundary, and the result is approximate.
