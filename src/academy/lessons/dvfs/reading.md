Power management decides about voltage and frequency from software. This makes it a tool for faults and a side channel at the same time. As a circuit designer you know the curves. This reading shows how an attacker uses them.

## The safe area
Each voltage has a maximum frequency. With the model f_{max} ∝ (V − V_{th})^{α}/V, V_{th} = 0.35 V and α = 1.3, normalised to 2.0 GHz at 0.9 V:

| Voltage | f_max |
| 0.9 V | 2.0 GHz |
| 0.8 V | 1.73 GHz |
| 0.7 V | 1.43 GHz |

A pair (V, f) is safe only if it lies below the curve. Two *separate* limits, V ≥ 0.7 V and f ≤ 2.0 GHz, also permit the pair (0.7 V, 2.0 GHz). Each value is allowed, the combination violates timing by about 40 %. The check must concern the *pair*, and it must be in hardware.

The order in a transition matters as well. Going faster: raise the voltage first, then the frequency. Slower: first the frequency. If two software threads interleave these steps, a dangerous moment can arise in between. A hardware sequencer with one request, "go to operating point 3", excludes it.

## Faults by software
**CLKSCREW** (2017) used the frequency control of a phone from the normal world to disturb the *secure* world, and extracted a key. **Plundervolt** (2019/2020) did the same with an undocumented voltage interface against SGX enclaves. No oscilloscope was needed, and the attack could be carried out remotely.

The lesson for architecture: whoever controls the operating conditions of a trusted unit belongs to its trusted base. Either take the control away from the untrusted software, or give the secure block its own supply and clock.

## Frequency as a side channel
**Hertzbleed** (2022): under a power limit, the processor lowers its frequency if the load needs much power. Power depends on data, so frequency does too, and with it the *run time*. Constant-time code suddenly has a variable time, since the cycles are constant but not their duration. The attack worked over a network against a post-quantum algorithm.

For a hardware designer the general form is important: every control loop that reacts to power (DVFS, thermal throttling, droop detectors with clock stretching) translates power into time. Time can be measured from far away.

## Countermeasures
| Measure | Works against | Price |
| Table of permitted pairs in hardware | faults by software | flexibility |
| Secure block on its own domain | both | area, level shifters |
| Fixed frequency during cryptography | the side channel | energy |
| Droop detector that stops the secure block | glitches of all kinds | false alarms |
| Masking | the side channel | area, random bits |

> Software may *wish* for an operating point. Hardware must decide whether it exists.

## Exercise
Use the table above.

1. The software may set f in {1.2, 1.6, 2.0} GHz and V in {0.7, 0.8, 0.9} V. Which of the nine pairs are unsafe?
2. Ageing and temperature reduce f_{max} by 10 %. Which pairs are now unsafe?
3. Write the rule for the hardware check so that it needs only one comparison.

## Solution
1. (0.7, 1.6), (0.7, 2.0) and (0.8, 2.0).
2. The limits become 1.29, 1.56 and 1.80 GHz. Additional: (0.8, 1.6) and (0.9, 2.0). The pair (0.7, 1.2) has only about 7 % margin left. A margin for ageing belongs in the table.
3. Store the lowest permitted voltage for each frequency, and allow a request only if V ≥ V_{min}(f). Compare with the *measured* voltage and not with the requested one, because the regulator needs time.
