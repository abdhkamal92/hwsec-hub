The supply network connects everything on a chip. That makes it a channel that nobody drew in the block diagram. This reading uses the usual PDN models to estimate what leaks and what each countermeasure does.

## What the neighbour sees
A secret-dependent current ΔI flows through the shared impedance Z and gives a voltage ΔV = ΔI·Z. Example: 1 mA of difference and 50 mΩ of shared grid give 50 µV. That seems harmless. But a sensor that averages N samples improves by √N. With 1 mV of noise and 50 µV of signal, about 32 × (1/0.05)^{2} = 12,800 samples show it. At 100 MHz this takes 128 µs.

The sensor needs no analog circuit. A delay line in ordinary logic is one: when the supply drops, the edge travels less far in a clock period. On FPGAs shared by several users, this was enough to extract an AES key from a neighbouring design.

## The same path in reverse
Thousands of ring oscillators that switch on together pull current quickly. The voltage falls by L·di/dt and by the resonance of package inductance and on-chip capacitance. For L = 100 pH and C = 100 nF, the resonance is at 1/(2π√(LC)) = 50 MHz. Switching the load at exactly this frequency gives the deepest drop with the least current. The neighbour's logic misses its timing: a fault attack from software.

## Countermeasures, with their physics
| Measure | Attenuates | Weak point |
| Decoupling capacitor | high frequencies | useless below 1/(2πRC), and local EM remains |
| On-chip regulator (LDO) | up to its loop bandwidth | the pass device still draws the load current |
| Switched capacitor supply | separates pin and load | charge at the end of each cycle shows the total |
| Randomised clock or load | time alignment | averaging, realignment |

The third deserves a note. A flying capacitor is charged from the pin, disconnected, and then feeds the core. The pin never sees the core directly. But the capacitor comes back with a remaining charge that depends on the consumption. It must be discharged to a fixed level before it is charged again, which wastes energy on purpose.

An LDO is often overrated. In a linear regulator, the input current equals the output current plus a constant. What it filters is the fast part.

## Substrate, temperature and wires
Isolation in a deep n-well and guard rings break the substrate path. Their connection matters: a guard ring tied to the noisy ground injects instead of protecting. Long parallel wires couple directly. Shield secret buses with quiet ground, or place redundancy next to them, not the pads.

## Twin rails
Dual-rail logic with precharge switches exactly one of two wires per cycle, whatever the data are. The current is constant if both wires have the same capacitance. A mismatch of 5 % between them leaves 5 % of the original signal, hence 400 times more traces, not infinity. The routing must be matched like a differential pair, for thousands of nets. The area roughly doubles or more. This is why masking is more popular for digital logic.

> Every shared impedance is a channel. Either share less, or make sure that the current does not know the secret.

## Exercise
A crypto core draws a secret-dependent current of 2 mA. The shared grid has 40 mΩ. A regulator attenuates by 20 dB at the frequency of interest.

1. What is the signal at the shared node, before and after?
2. By what factor does the number of traces rise?
3. A sensor needed 5,000 traces before. How long does it take now, at 10,000 traces per second?

## Solution
1. 80 µV, and 8 µV after 20 dB (a factor of 10 in amplitude).
2. 10^{2} = 100.
3. 500,000 traces, 50 seconds. Attenuation buys time, and it is a good base for masking. Alone it does not protect a key that is used for years.
