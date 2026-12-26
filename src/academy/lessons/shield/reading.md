An active shield turns the top metal into a sensor. This reading treats it as a layout problem with an opponent: what does the attacker need, what does each option cost, and what must happen after an alarm?

## The ways in
| From | Tool | What it needs |
| Front | needle on a pad made by FIB | open passivation, access to a wire |
| Front | FIB edit: cut or connect | a hole of about a micrometre or less, depth to width around 10:1 |
| Back | photon emission, laser probing | thinned silicon, infrared passes through |
| Side | EM probe | nothing opened |

The shield covers only the first two. A plan that forgets the back side protects one door out of three.

## The mesh as a circuit
Wires in the upper metals cover the sensitive blocks. A pattern goes in at one end, and is compared at the other. A cut or a short changes it.

**The pattern must be unpredictable.** If it is constant, the attacker connects the far end to the supply and removes the mesh. With n wires carrying random bits, a guess passes one check with probability 2^{−n}. Eight wires give 1/256 per check. After 1,000 checks nothing remains of that chance.

**The routing must not reveal which wire is which.** With parallel, straight lines, an attacker sees input and output of a wire at once, places a bypass, and then removes the section in between. So the wires wind and change places, in a pattern that differs between products.

## Geometry
Let the mesh have a width of 0.4 µm and a space of 0.4 µm, so a pitch of 0.8 µm. A FIB hole of 0.5 µm diameter hits at least one wire, because the space is smaller. But a hole of 0.2 µm fits into the space without touching anything. The rule: the *space* must be smaller than the smallest hole that can reach the depth of the target. With an aspect ratio of 10 and a target 3 µm below, the hole is about 0.3 µm wide at the top. A space of 0.4 µm is not enough here.

Two layers, shifted by half a pitch, close the gap. Placing the critical nets in the lowest metals increases the depth and costs nothing. This is the cheapest countermeasure of all.

## The cost
- The upper metals are what the supply grid needs. Every track of mesh is taken from IR drop.
- Coupling from the mesh into analog blocks below. A mesh that toggles next to a PLL or a reference will be visible in the jitter.
- Checks while the chip sleeps need current. Without them, an attacker works with the power off. Then the check at start is the only one, so nothing secret may be loaded before it has passed.

## The reaction
Erase the keys, first of all from registers and RAM. Then count the event in non-volatile memory. A permanent lock is the strongest answer, and also the most dangerous for the manufacturer. Assume a false alarm rate of 10^{−6} per device and day, and 1,000,000 devices: one device dies each day, without an attacker. Staged reactions are usual: erase and restart first, lock after repeated alarms.

> A shield does not make the attack impossible. It makes it need better tools, more samples and more time than the secret is worth.

## Exercise
A mesh has 16 wires, and is checked with a new random pattern every 10 µs.

1. An attacker has cut all the wires and drives random values at the far end. What is the probability of passing one check? And of surviving 1 ms?
2. A designer uses an 8-bit counter as the pattern "to save the random generator". What does the attacker do?
3. The alarm is a single wire to the key register's reset. What is the next target?

## Solution
1. 2^{−16} per check. 100 checks in 1 ms: 2^{−1600}, effectively zero.
2. They observe a few cycles and drive the continuation. The pattern is predictable, so the mesh is worth nothing.
3. The alarm wire. One FIB cut disables everything. Use several alarm wires, active in the healthy state (a missing signal is an alarm), hidden in the lower metals under the mesh itself.
