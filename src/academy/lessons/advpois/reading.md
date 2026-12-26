A model can be deceived at the moment of use, by an altered input, or long before, by altered training data. This reading explains both with simple mathematics.

## Many small steps
Take a linear part of a network: y = w·x. Change each input by at most ε, always in the direction of the sign of the weight. The output changes by

```
Δy = ε · Σ |w_i|
```

The change of each input stays tiny, but the sum grows with the number of inputs. With 1,000,000 pixels, average |w| = 0.001 and ε = 0.01: Δy = 0.01 × 1,000 = 10. For a person the image is unchanged. For the decision, ten may be a great distance.

A random disturbance with the same ε gives only ε·√(Σw²), here about 0.01, a thousand times less. So robustness against *noise* says nothing about robustness against an *opponent*.

The attack FGSM does this in one step: x' = x + ε·sign(∂L/∂x). Attacks with many small steps are stronger, and are the minimum for a serious evaluation.

**Without access to the model.** Examples often work on other models trained for the same task. One trains a substitute and transfers the examples. In the physical world, stickers on signs have worked, with larger and more robust patterns.

## Defences
| Approach | State |
| Hiding the gradient | broken regularly, gives false confidence |
| Adversarial training | works best in practice, costs computing time and some accuracy |
| Certified robustness | real guarantee, but only for small ε |
| Second sensor with different physics | effective at system level |

The last line is the engineer's answer. A sign that the camera reads as "120" contradicts the map and the speed of the other cars.

## Poisoning
The attacker contributes to the training data. A **back door** ties a trigger to a behaviour: whenever a certain small pattern appears, the answer is X. Without the trigger everything is normal, so ordinary tests pass. This is a hardware Trojan from lesson 3.6 in another material.

How much is needed? For a long time a *share* of the data was assumed. A study from 2025 by Anthropic, the UK AI Security Institute and the Alan Turing Institute found a nearly constant *number* instead: about 250 documents were enough for a simple back door (nonsense output on a trigger) in models from 600 million to 13 billion parameters. The larger models had seen more than 20 times as much clean data.

What this does not show: that the same number is enough for complicated behaviour, or for much larger models. The authors say so themselves.

## Protecting the data
- Know the origin of each source, with a hash and a signature.
- Compare models trained with and without a source.
- Look for unusual clusters in the internal representations.
- Freeze a test set that nobody outside can influence.

> An adversarial example exploits a property of the model. Poisoning creates one. The first needs a robust system, the second a clean supply chain.

## Exercise
A network has 250,000 inputs with an average |w| of 0.002. The distance to the decision threshold is 3.

1. Which ε is enough for a linear attack?
2. Pixel values run from 0 to 1 with 8 bits. How many steps is that?
3. A training set of 10^{9} documents is scraped from the web. What share are 250 documents, and what follows for random inspection?

## Solution
1. Σ|w| = 500, so ε = 3/500 = 0.006.
2. One step is 1/255 = 0.0039. So 1.5 steps, in practice 2, invisible to the eye.
3. 2.5 × 10^{−7}. If you inspect 10,000 documents at random, you find one with a probability of 0.25 %. Random inspection is useless here. The origin has to be controlled.
