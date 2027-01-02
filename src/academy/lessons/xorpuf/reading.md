Since the arbiter PUF is linear, designers add non-linearity. This reading follows two decades of attempts and shows the common limit: whatever makes the model harder also makes the response noisier.

## XOR of k chains
Run k arbiter chains with the same challenge and XOR their outputs. The product of k signs is no longer one plane. The training effort for the pure machine-learning attack grows roughly as (n+1)^{k}, so exponentially in k.

The error grows too. If one chain is wrong with probability e, the XOR is wrong if an odd number of chains is wrong:

```
P = ( 1 - (1 - 2e)^k ) / 2

e = 1.5 % :   k = 3 →  4.4 %     k = 6 →  8.4 %     k = 10 → 13.1 %
```

At 13 % errors a server needs many more bits to separate the right device from a guess. Reliability therefore limits k to about ten, and that is where the attacks catch up.

## Attack the noise
In 2015, Becker showed that reliability is a side channel. Ask the same challenge several times. If the answer flips, one of the k chains has a small |D|. This is information about *one* chain, not about the XOR. An evolutionary algorithm looks for weights that explain when the answers are unstable, and it finds the chains one after the other.

The effort then grows about *linearly* in k and not exponentially. Large XOR PUFs that had been considered safe fell. The defence that suggests itself, to permit each challenge only once, must be enforced by hardware, since a protocol rule does not bind an attacker who holds the chip. It is also not enough on its own: a 2023 attack chooses related, never repeated challenges and models XOR arbiter PUFs even when their answers are perfectly reliable.

## The other proposals
| Design | Idea | State |
| Feed-forward | an internal arbiter sets a later stage | modelled with evolutionary or neural methods |
| Lightweight secure | each chain gets a transformed challenge | modelled by machine learning in 2010 |
| Interpose (iPUF, 2019) | one chain's output is inserted into the challenge of the next layer | resisted at first, then split and learned layer by layer |
| Controlled PUF | a hash on challenge and response | hides raw answers, but the helper data of its error correction can reveal reliability, and Becker's attack then applies |

The last line is different in kind. With a hash behind the PUF, the attacker sees no raw response bits. The hash requires exact bits, so error correction and helper data come in. And if you have a hash, error correction and a protected area, you can store a key. What is left of the advantage has to be argued case by case.

## Strong and weak
- A **strong PUF** has many challenges, and its raw answers are used in a protocol. It needs resistance against modelling.
- A **weak PUF** has few or one, and its answer never leaves the chip. It produces a key. Modelling does not apply, because there is nothing to observe.

"Weak" is not a judgement. Everything that ships in volume belongs to this class.

> Ask of each new strong PUF: how many unknown parameters, how many pairs can an attacker get, and was it tested with *reliability* information?

## If you publish in this field
Reviewers have seen many "machine-learning resistant" designs. A convincing evaluation contains the number of pairs up to millions, several attacks including those with reliability, data from silicon and not only from simulation, and published data so that others can try. A claim such as "a neural network reached only 55 %" shows the limit of that network and not of the PUF.

## Exercise
A chain has an error rate of 2 %.

1. Compute the error rate of an XOR of 4 and of 8 chains.
2. A server accepts a device if at most 25 % of the answers are wrong. Why is a pure guess still rejected?
3. An attacker has a model of each chain with an accuracy of 97 %. How accurate is the model of the 8-XOR, and does it pass?

## Solution
1. (1 − 0.96^{4})/2 = (1 − 0.849)/2 = 7.5 %. (1 − 0.96^{8})/2 = (1 − 0.721)/2 = 13.9 %.
2. A guess is wrong in 50 % of the bits. With 128 bits, the expected number is 64 with a standard deviation of 5.7. The limit of 32 is 5.7 standard deviations away.
3. Each chain is wrong in 3 %, so (1 − 0.94^{8})/2 = (1 − 0.610)/2 = 19.5 % errors. It passes, with 80.5 % accuracy. The threshold that tolerates the noise of the genuine chip also tolerates an imperfect model.
