Rowhammer is a reliability problem that became an attack. For an analog engineer it is the clearest case of all: charge on a small capacitor, disturbed by a neighbour. This reading follows the charge, the arms race, and what encryption of memory does and does not add.

## The cell and its budget
A DRAM cell stores a bit as charge on a capacitor of roughly 10 fF or less, behind one access transistor. Leakage empties it, so each row is refreshed every 64 ms (32 ms at high temperature, and also as the DDR5 default). The design guarantees that the charge survives that window, *if the neighbours are quiet*.

Every activation of a row swings its word line and disturbs the rows next to it. Electrons are pushed or trapped near the shared region, and a little charge is lost from the victim cell. One activation does nothing. Tens of thousands of them inside one refresh window can bring a weak cell below the sensing threshold.

The geometry gets worse with scaling. Published studies measured the smallest number of activations that flips a bit at about 139,000 in early DDR3 parts, and below 10,000 in some newer LPDDR4 parts.

## How many activations fit
A row can be activated once per row cycle time, t_{RC}, about 46 ns:

```
64 ms / 46 ns = 1.39 million activations per window
```

That is far above the threshold, which is why software alone can do it. The program only has to bypass the cache, by flushing lines or by choosing addresses that evict each other. Double-sided hammering uses both neighbours of the victim, so their disturbances add up on one row.

## From one bit to a machine
A random flip is a crash. An attack needs a flip in a useful place. The classic target is a page table entry: the bits that say which physical page a program may see. The attacker fills memory with page tables, flips one address bit, and with some luck an entry now points to another page table, which the attacker can write. From then on, all physical memory is open. Other targets have been a bit in an RSA public modulus, which makes it easy to factor, and the weights of a neural network.

## The arms race
| Defence | Idea | What happened |
| Faster refresh | shorter window | cost in power and bandwidth, lowers the count only linearly |
| ECC | correct single flips | several flips in one word pass, and correction time leaks |
| TRR in DDR4 | refresh neighbours of rows that look busy | TRRespass (2020): many-sided patterns overflow the small tracker |
| Improved sampling in DDR5 | less predictable tracking | Phoenix (2025) synchronised with the refresh pattern on tested modules |
| PRAC in new DDR5 | a counter for each row, and an alert | counts exactly, costs timing and cell area |

The common weakness of the first generation was an *approximate* tracker with secret rules. Attackers measured the rules. A counter in each row is the first approach with a guarantee that can be argued about.

## Reading memory instead of changing it
A different attacker sits on the memory bus, with a probe or a small interposer board. Memory encryption answers that, but the details matter. The large server processors encrypt with a key and a tweak that depends on the *address*, without a version counter. Hence:

- The same value at the same address always gives the same ciphertext, so the observer sees when a value returns.
- An old ciphertext, written back later, decrypts correctly. There is no freshness.

In 2025, researchers showed interposers for less than fifty dollars that used exactly this to break the guarantees of server enclaves.

> Refresh protects against time. ECC protects against accidents. Neither was designed against an opponent who chooses the access pattern.

## Lessons for your own memories
Embedded SRAM does not suffer from Rowhammer, but the way of thinking carries over. Ask of each storage cell what neighbour activity it was verified against, and whether software can create a worse pattern than your characterisation did. The worst case for security is not a corner of process, voltage and temperature. It is a *program*.

## Exercise
A module has t_{RC} = 46 ns, a refresh window of 32 ms, and its weakest cell flips after 20,000 activations of its neighbours in total.

1. How many activations fit into one window?
2. How many different victims could be hammered within one window, double-sided?
3. The refresh rate is doubled. Does that stop the attack? What refresh window would?

## Solution
1. 32 ms / 46 ns ≈ 696,000.
2. Each victim needs 20,000 activations, so about 34 victims.
3. With 16 ms, about 348,000 activations still fit, 17 times too many. The window would have to be shorter than 20,000 × 46 ns = 0.92 ms, which is 35 times more refresh than now. The memory would do little else. This is why counting per row is the only practical direction.
