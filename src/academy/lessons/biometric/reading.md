A biometric system is a detector. You already know the tools for detectors: two distributions, a threshold, and error rates that must be measured with enough samples. This reading applies them, then turns to the attacks that statistics do not cover.

## Two distributions and a threshold
Each comparison returns a score. Scores from the same finger form one distribution, scores from different fingers another. A threshold τ cuts both.

- **False match rate (FMR)**: the share of different-finger scores above τ.
- **False non-match rate (FNMR)**: the share of same-finger scores below τ.

Moving τ trades one for the other. The curve of FNMR against FMR is called the DET curve, and it is the honest datasheet of a sensor. A single "accuracy 99.9 %" hides which point was chosen and how many samples stood behind it. The *equal error rate*, where both are the same, is handy for comparing algorithms and is not where products operate.

The parallel with a PUF is close. The spread within one finger is the reliability problem, the spread between fingers is the uniqueness problem, and the threshold plays the role of the error-correction limit. The difference is that a PUF response can stay secret, while a finger is left on every glass.

## How many samples prove a rate?
If you test n independent comparisons and see no false match at all, the 95 % upper bound on the rate is about 3/n. This is the *rule of three*. To claim FMR below 1 in 50,000 you need at least 150,000 independent impostor comparisons without a single error. Ten fingers compared in every order are not independent samples, because the same few people appear again and again. Ask how many *people* were tested, not how many comparisons.

## One to one, one to many
Verification asks one question. Identification asks N questions, and errors add up. The chance of at least one false match against a database of N is `1 − (1 − FMR)^{N}`, close to N × FMR while that is small.

| Database size | FMR 1 in 50,000 | FMR 1 in 1,000,000 |
| 1 | 0.002 % | 0.0001 % |
| 1,000 | 2 % | 0.1 % |
| 1,000,000 | certain, about 20 wrong hits | 63 % |

This is why a system that is excellent for unlocking a phone can be dangerous for finding a suspect in a national database.

## Attacks: the zero-effort number does not apply
The published FMR describes a stranger who simply tries. It says nothing about somebody who *prepares*.

- **Presentation attacks**: a cast finger, a photo, a mask. Testing follows ISO/IEC 30107-3, which reports success per type of artefact, never one overall figure.
- **Injection**: the attacker replaces the sensor's data on the bus. Liveness detection never sees a fake finger, because no finger is there. The defence is an authenticated and encrypted link between sensor and secure processor, with pairing at the factory.
- **Template theft**: from a stolen template a finger image that matches can often be reconstructed. "It is only a mathematical representation" is not protection.
- **Threshold games**: sensors with a small area store many partial prints, and any one of them may match. More stored partials means a higher effective FMR.

## Where the comparison happens
The strong design is *match on device*. The template is encrypted with a key that only the secure processor has. The comparison happens there. The output is not the word "yes" sent to an application, because an application that waits for a "yes" can be fooled by malware that says it. The output is the *release of a key*, which then signs a challenge. If you review such a design, find the wire or the function that carries the decision and ask what happens if it is forced to 1.

> A biometric should unlock a key inside a chip. It should never be the secret itself, because it is public and cannot be replaced.

## Fallback sets the floor
Five failed tries lead to the passcode, so a thief who watched the passcode does not need the finger. The biometric adds convenience and lets people choose a *longer* passcode, since they type it rarely. That indirect effect is its main security benefit.

## Exercise
A door uses fingerprint identification without a card. It has 2,000 enrolled employees and an FMR of 1 in 100,000 per comparison.

1. What is the chance that a random stranger's finger opens the door on one touch?
2. The same door asks for a card first and then compares one template. What is the chance now, if the stranger found a lost card?
3. Which change would you make first?

## Solution
1. 1 − (1 − 10^{−5})^{2000} is about 0.0198, so **2 %**. One stranger in fifty walks in on the first touch, and more with repeated touches.
2. One comparison: **0.001 %**, two thousand times better, and the stranger also needs a card that has not been reported lost.
3. Add the card, or a PIN, which turns identification into verification. Raising the threshold would also lower the FMR, at the price of refusing more real employees, and it does not remove the factor of 2,000.
