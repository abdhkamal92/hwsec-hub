Reverse engineering turns a chip back into a netlist, and then a netlist into understanding. This reading gives the steps and their cost, because the useful question is not whether it is possible but whether it is worthwhile.

## From package to pictures
1. **Open.** Acid or a mill removes the package.
2. **Delayer.** Polishing or plasma removes one layer after the other. Flatness is the difficulty, since a tilt of 100 nm over a chip mixes two layers.
3. **Image.** An electron microscope takes thousands of tiles per layer.
4. **Align.** Software stitches tiles and stacks layers.

How much data is it? A block of 1 mm × 1 mm at 5 nm per pixel has 200,000 × 200,000 = 4 × 10^{10} pixels, 40 GB per layer at one byte each. Ten layers give 400 GB. With 4,096 × 4,096 pixels per tile, that is about 2,400 tiles per layer without overlap.

## From pictures to a netlist
Vias and wires are recognised automatically. Standard cells repeat, so it is enough to understand each of the several hundred cells once. The result is a flat netlist: millions of gates without names or hierarchy.

## From the netlist to meaning
This is where the human effort lies. Useful clues are:

- **Registers that share control signals** belong together. This is how words and buses are found.
- **Regular structures** such as adders, S-boxes and counters are matched with a library.
- **Constants.** The round constants of AES or the initial values of SHA-2 give the block away.
- **Strongly connected parts** in the graph are candidates for state machines.

For an attack, full understanding is not needed. It is enough to find the bus on which the key passes, or the wire that says "debug permitted".

## What obfuscation does
| Method | Effect | Limit |
| Camouflaged cells | one picture, several possible functions | input-output tests narrow it down |
| Doping changes instead of geometry | invisible in ordinary images | visible with special preparation |
| Dummy vias | false connections | cost in yield and reliability |
| Logic locking | function depends on a key | the next lesson |

All of these increase the effort. None of them replaces a secret *key*. Kerckhoffs's principle from 1883 still applies: the system must be secure if everything except the key is known.

## Do the calculation
Assume that the way to one secret costs 100,000 euros.

| Product | The attacker gains |
| Same key in 1,000,000 devices | a million devices, 0.10 euros each |
| Unique key in each | one device |

Not a single transistor differs. The *economics* are different. Designs should be judged by the cost for each device opened and not by the cost of the first.

## Legal remark
Reverse engineering for analysis is permitted in many countries under certain conditions, and restricted in others by contract or copyright. Clarify this before you start, not after publication.

> Assume that your netlist will be known. Then ask what the attacker still lacks. The answer should be one key, of one device.

## Exercise
A block of 2 mm × 2 mm with 12 layers is imaged at 4 nm per pixel. The microscope makes 20 million pixels per second.

1. How many pixels per layer?
2. How long does the imaging take for all layers, without overhead?
3. The attacker already knows where the key register is, in an area of 50 µm × 50 µm. How long does it take now? What does this say about layout?

## Solution
1. (2 × 10^{6} nm/4 nm)^{2} = 500,000^{2} = 2.5 × 10^{11}.
2. 12 × 2.5 × 10^{11}/2 × 10^{7} = 150,000 s, about 42 hours.
3. 12,500^{2} × 12 = 1.9 × 10^{9} pixels, 94 seconds. Imaging is not the obstacle. The search is. A key register that stands alone, beside a labelled fuse block, saves the attacker the most expensive step. Distribute it among other logic.
