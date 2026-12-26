A relay attack breaks no cipher. It extends the distance. This reading shows why cryptography alone cannot stop it, and what accuracy in time is needed.

## The attack
A car with keyless entry sends a challenge. The key answers if it is within about two metres. Two people with radio equipment stand in between: one near the car, one near the house door behind which the key lies. They forward the signals. Challenge and answer are genuine, and the car opens. In 2011, researchers showed this on ten models from eight manufacturers.

The assumption that failed: "I can hear you, so you are near." Received *signal strength* does not help, since an amplifier creates any strength.

## Measuring time
Nothing is faster than light. In 1 ns a signal travels 30 cm, and for a distance measurement it goes there and back:

```
d = c · (t_total − t_reply) / 2         1 ns  ->  15 cm
t_total = 320 ns, t_reply = 300 ns  ->  d = 0.15 m/ns · 20 ns = 3 m
```

Relay equipment adds its own delay, at least some tens of nanoseconds, plus the path. 50 m of additional distance alone adds 333 ns.

The key's reply time t_{reply} must be known and *constant*. If it varies by 10 ns, the distance is uncertain by 1.5 m. A processor with software cannot do this. It takes a hardware path with a fixed delay.

## Bandwidth is resolution
The accuracy with which the arrival of a pulse can be measured depends on the bandwidth: Δt ≈ 1/B. Bluetooth with 2 MHz has 500 ns. Ultra-wideband with 500 MHz has 2 ns, about 30 cm in distance with the two-way path. This is why modern car keys use UWB.

## Attacks on the measurement itself
| Attack | Idea | Countermeasure |
| Early detection, late commit | guess the bit from the first part of the symbol, answer sooner | very short pulses |
| Ghost peak | inject a signal that looks like an earlier path | random pulse sequence (STS), checked cryptographically |
| Dishonest key | the key itself lies about its distance | needs other assumptions |

The standard IEEE 802.15.4z adds a sequence generated with AES, the *scrambled timestamp sequence*. The receiver looks for the first path. Here the danger is in the receiver algorithm: if it accepts a very weak early peak, an attacker can create one by chance. Published work has reduced measured distances this way.

## The secret cipher
The Mifare Classic card used a cipher that had been kept secret, with 48 bits. In 2008, researchers photographed the chip, reconstructed the cipher from its gates, and found further weaknesses. Cards could then be read within seconds. Two rules at once: no secret algorithms, and no short keys.

## Simple measures
A motion sensor in the key switches the radio off when it lies still. This costs little and stops the most common case, the key at night in the hall. It does not help in a café.

> Cryptography proves *who*. Only physics proves *where*.

## Exercise
A UWB system measures t_{total} = 412 ns. The key's reply time is 400 ns ± 2 ns.

1. What is the distance, and its uncertainty through the reply time?
2. The limit for opening is 2 m. Should the car open?
3. A relay has 30 ns of additional delay altogether and bridges 20 m. Which distance does the car measure if the key is 1 m from the thief's antenna and the other antenna 1 m from the car?

## Solution
1. 0.15 × 12 = 1.8 m ± 0.3 m.
2. It is close to the limit. Repeat the measurement and average, and require several results below 2 m. Never decide on the basis of a single value.
3. Path: 1 + 20 + 1 = 22 m, plus 30 ns × 0.15 = 4.5 m, so 26.5 m. It stays closed.
