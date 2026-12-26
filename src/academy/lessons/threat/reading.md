A threat model turns "is it secure?" into questions that can be answered. This reading is a working method, applied to one small device, with a way to put numbers on the tree.

## Start with assets, not attacks
List what is worth protecting, and which property of it matters. For an industrial sensor node the list may look like this.

| Asset | Property | If lost |
| Device private key | confidentiality | clones, false readings |
| Firmware | integrity, authenticity | full control |
| Calibration data | integrity | silent wrong readings |
| Readings | integrity, freshness | wrong decisions |
| Debug access | authorization | everything above |

Then draw the parts and the data flows, and mark the *trust boundaries*: places where data crosses between parts that you trust to a different degree. The wire between processor and external flash is one that software teams tend to miss, since on the block diagram it is "inside the product".

## Describe the attacker by capability
Names like "hacker" or "nation state" are not usable in design. Describe access, equipment, time, knowledge, and how many samples they may destroy. Common Criteria does this formally: the attack potential adds points for elapsed time, expertise, knowledge of the target, access to samples and equipment, and the sum maps to a resistance level.

| Rung | Access | Typical equipment | Order of cost |
| 0 | network only | a laptop | near zero |
| 1 | code on the same chip | a laptop | near zero |
| 2 | the board, package closed | probe, oscilloscope, glitcher | hundreds to thousands |
| 3 | die exposed, not altered | laser, microscope stage | tens of thousands and up |
| 4 | die altered | FIB, probing station, often rented | higher, plus expert time |

Equipment can be rented by the hour, so the purchase price is an upper bound on cost, not a barrier.

## STRIDE per element
STRIDE is a checklist: spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege. Apply it to each data flow, each store and each process. For the flash wire:

- *Tampering*: replace the image between verification and execution. This is the classic time-of-check to time-of-use gap.
- *Information disclosure*: read keys stored in plain form.
- *Spoofing*: solder on another chip.
- *Denial of service*: hold the chip-select line.

Add two questions the list lacks: can this be *replayed*, and does it *identify a person*?

## Attack trees with numbers
Put the goal at the root. OR nodes need any child, AND nodes need all children. Assign each leaf a cost and compute upwards: **OR takes the minimum, AND takes the sum.**

```
Get the device key                                  min = 200
├─ power analysis of AES                       15 000
├─ read external flash (key in plain)             200
├─ debug port
│   AND ├─ find the pads                           50
│       └─ break the 32-bit password            1 000
└─ open the package AND probe the bus          60 000
```

The system costs 200 to break. Masking the AES moves 15,000 to perhaps 150,000 and leaves the total at 200. Encrypting the flash moves the total to 1,050. Closing debug moves it to 15,000, and *only now* does work on power analysis raise the result. The tree gives you the order of work.

The same tree can carry other values: success probability, time, or "needs physical access: yes or no". The cheapest path and the quietest path may differ.

## Class breaks change the economics
The tree above prices *one* device. Multiply by what the result unlocks. With a unique key per device, 15,000 buys one device. With a shared key, 15,000 buys the whole product line, and it falls to rung 0 for everyone else as soon as the key is published. So ask two costs of every attack: **the first device and the thousandth**. A design with a cheap first device and a cheap thousandth is an emergency. One with an expensive thousandth is usually acceptable.

> Per-device secrets do not make the first break harder. They make the second one just as hard.

## Decide, write, revisit
For each threat choose: mitigate, eliminate, transfer or accept. "Accept" is respectable when it is written down with a name and a reason. Record assumptions as testable sentences, for instance "the bootloader area is write-protected before the first network packet". Assumptions are where later attacks come from. Revisit the model when the interface, the supplier or the deployment changes.

For a paper, the same page becomes the *adversary model*. State what the adversary knows, touches, how often they may query, and what they want. In PUF work say explicitly whether challenges can be chosen, whether raw responses are visible, and whether helper data is public. Many published breaks used an ability that the original paper had never excluded.

## Exercise
A smart lock has three paths to "door opens": (a) radio replay, 100, needs only a laptop near the door; (b) power analysis on one lock, 8,000, reveals a key that is **shared** by all 50,000 locks; (c) drilling the door, 30.

1. What is the cost of the cheapest attack on one door?
2. Does path (b) matter at all?
3. Where do you spend first?

## Solution
1. **30**, drilling. The lock cannot be stronger than the door.
2. Very much. Drilling is loud, leaves traces, needs presence and scales linearly: 1,000 doors cost 30,000 and a thousand risks. Path (b) costs 8,000 once and then nothing per door: 0.16 per lock over 50,000 locks, silent and without traces.
3. First the replay, since it is cheap, quiet and fixable in firmware with a counter or a challenge. Then per-device keys, which remove the class break without making the single attack harder. Hardening the AES comes third. Do not spend on making the lock stronger than the door against a burglar.
