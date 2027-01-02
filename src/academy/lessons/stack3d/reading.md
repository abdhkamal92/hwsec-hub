Backside power, chiplets and stacked dies change what an attacker can reach. This reading sorts the effects into better, worse and new, and is careful to say what is measured and what is only expected.

## Power from behind
In a classical chip, signals and supply share the metal above the transistors, and the back is bare silicon. Failure analysis uses that: thin the silicon, and look at the transistors with infrared light at 1.1 to 1.3 µm.

With backside power delivery, the supply metal covers the back. Intel's 18A with PowerVia has entered production, and TSMC has announced its version for the A16 process, with volume production expected in 2027.

| Attack | Effect |
| Optical probing and laser faults from the back | harder, metal is in the way |
| Probing the front | bonded carrier wafer, so hard as well |
| Editing with FIB from the back | must pass the supply metal, but signals on that side may be nearer |
| Side channel over the supply | the grid has lower resistance, so a smaller signal, but a clean one |

The first line is a side effect and not a security feature. Openings can be cut into power metal, and research on this is young. Do not put it into a security target as a countermeasure.

## A package with several owners
A package with chiplets contains dies from several suppliers, and links that used to be inside one chip. Four questions:

1. **Who is there?** Does each die prove its identity at start-up? A swapped chiplet looks the same on X-ray.
2. **Who is listening?** Links between dies run at the edge or through the interposer. Is the data encrypted and authenticated, or do you trust the package?
3. **Who starts first?** One die needs the root of trust. The others are measured before they get access.
4. **Who tested what?** Test access to the stack crosses the borders of suppliers. A closed port on one die is worth nothing if the neighbour can drive it.

The answer to question 2 costs something. Counter mode with authentication adds some nanoseconds, while the raw link has a latency of only a few. Decide by link: coherent memory traffic needs it, a clock enable does not.

## Dies above one another
In a 3D stack, the upper die shares heat and supply with the lower one. Two consequences are plausible and partly shown. Heat of one die is measured by sensors in the other, a slow channel. And current of the lower die through TSVs shows as noise in the upper. On the positive side, a die in the middle is hard to probe without destroying the connections.

Face-to-face hybrid bonding puts thousands of connections at a pitch of a few micrometres between the dies. A probe has no access there without separating the stack.

## A fingerprint of the package
An interposer has thousands of wires, whose delay varies with manufacturing. Measuring them gives a fingerprint of the *assembly*. If somebody replaces a die or opens the package, it changes. This is a PUF that covers a system and not a die. The open problems are known from lesson 7.3: the drift over temperature and ageing, and the mechanical stress after soldering, which shifts everything once.

> New geometry moves the attack surface. It does not remove it. Draw the new cross-section, and mark for each layer who can reach it.

## Exercise
A product combines a processor die of your own, a bought I/O chiplet and stacked memory.

1. Name for each of the three the most probable threat.
2. The link to the I/O chiplet has 64 GB/s. An AES-GCM core processes 16 bytes per cycle at 1 GHz. How many cores are needed?
3. Which die should hold the root of trust, and why not the I/O chiplet, although it is the first to receive power?

## Solution
1. Processor: attacks on keys, side channels. I/O chiplet: manipulated or replaced part, since you do not control its design. Memory: reading and replay of the content.
2. 64/16 = 4 cores for each direction.
3. Your own processor die. The root of trust must be the part whose design and supply chain you control best. The order of power-up can be changed by design: hold the other dies in reset until the root of trust has checked them.
