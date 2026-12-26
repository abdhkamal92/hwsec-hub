Most counterfeit chips are not copies. They are genuine chips with a false history. This reading looks at the types, at the statistics of testing, and at what identity on the chip can contribute.

## Types
| Type | Origin | Does it work? |
| Recycled | taken from old boards, cleaned and sold as new | yes, but aged |
| Remarked | a slower or commercial grade with a new print | yes, outside of its range no |
| Overproduced | extra run at the factory | yes |
| Rejected | failed test, sold anyway | mostly |
| Cloned | copied design | depends |
| Forged papers | real part, invented certificate | yes |

Because most of them work, an ordinary function test finds little.

## The statistics of a sample
In a delivery, a fraction p is fake. You test n parts, and each test recognises a fake with certainty. The probability of finding none is (1 − p)^{n}.

```
p = 0.1 % (1 in 1,000),  n = 50  :  0.999^50 = 95 %  undetected
p = 5 %,                 n = 50  :  0.95^50  = 7.7 % undetected
to find 0.1 % with 95 % confidence :  n = 3 / 0.001 = 3,000 parts
```

This is again the rule of three. Sampling recognises bad *lots*. It does not recognise single fakes.

## Signs of age
A recycled chip has a history that physics remembers. NBTI and hot carriers raise V_{th}, so ring oscillators run slower. The sensor: two identical rings, one of which runs in the field and one of which is switched on only for the measurement. The difference in frequency grows with use, roughly as t^{n} with n of about 0.2. The early change is therefore large: after a month one already sees a good part of what a year gives. This is favourable, as even short use is noticed. Temperature and variation largely cancel in the comparison.

A cheaper version is a counter in antifuses that records operating hours.

## Identity on the chip
- **ECID**, a serial number in fuses: easy to read, easy to copy onto another chip.
- **Key pair with a certificate**: the chip proves its identity by signing a nonce. Copying the number is no longer enough.
- **PUF** as the source of the key: nothing to read when the power is off.

With a register one also recognises *duplicates*: the same identity in two places, or an identity that was already installed in another device. This check needs a common database, and someone who reports events. It is a question of organisation.

## Split manufacturing
The front end and lower metals come from one factory, the upper ones from another. The first one sees millions of gates without knowing all the connections. The hint that remains is *proximity*: placement tools put connected cells near one another, so many missing connections can be guessed. One can disturb the placement against this, and pays with wire length and speed. In addition, two factories have to align their layers precisely. In advanced nodes the backside supply and chiplets provide natural borders, which makes the idea interesting again.

> Testing asks: does it work? For counterfeits the question is: *what happened to it before it came to me?*

## Exercise
A lot of 10,000 chips contains 2 % recycled ones. Your ageing sensor recognises 90 % of these, and gives a false alarm for 0.5 % of the new ones.

1. You test all of them. How many alarms do you expect, and what share of them is really recycled?
2. You test only 100. What is the probability that no recycled chip raises an alarm?
3. A supplier proposes a function test at 25 °C as proof of authenticity. Your answer?

## Solution
1. 200 recycled × 0.9 = 180 correct alarms. 9,800 × 0.005 = 49 false ones. 180/229 = 79 % are really recycled.
2. Per chip, 0.02 × 0.9 = 1.8 %. 0.982^{100} = 16 %.
3. Recycled and remarked chips pass this. Useful tests are over the full temperature range, the ageing sensor, and a signature with the key of the individual chip.
