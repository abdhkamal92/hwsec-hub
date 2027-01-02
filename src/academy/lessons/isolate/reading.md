Isolation means that a fault in one part does not reach another. Encryption of memory is one tool for it, and this reading explains why the choice of the mode matters more than the choice of the cipher.

## Levels of separation
| Boundary | Enforced by | Typical failure |
| Process | MMU, page tables | bug in the kernel |
| Region on a microcontroller | MPU | too few regions, set too generously |
| Bus master | firewall in the interconnect | DMA with too many rights |
| Die | separate chip | the link between them |

**DMA** is the classic hole. The processor's MMU does not check accesses of other masters. A network block that can write to all memory is as powerful as the kernel. An IOMMU, or a firewall on the bus with rules for each master, closes it. The default must be *deny*, and the rules must be in place *before* the first master becomes active.

## Encrypting memory
Why not simply AES for each block (ECB)? Equal content gives equal ciphertext, and an image remains recognisable. So the address enters:

**XTS** computes a tweak T from the address, and C = E_{K1}(P ⊕ T) ⊕ T. Equal data at different addresses look different. The size stays the same. This is the standard for disks. But the same data at the *same* address give the same ciphertext, there is no detection of changes, and an old block fits again.

**Counter mode with MAC and a tree** solves this. Each write increases a counter that enters the encryption. A MAC detects changes. A tree over the counters, whose root stays in the chip, detects replay.

| | XTS | Counter + MAC | + tree |
| Hides equal content over time | no | yes | yes |
| Detects changes | no | yes | yes |
| Detects replay | no | no | yes |
| Additional memory | 0 | about 12 to 25 % | a little more |
| Additional accesses | 0 | 1 to 2 | several, without a cache |

For a memory of 1 GB with 64-byte lines there are 2^{24} lines. With a tree of arity 8 there are 8 levels. A cache for the upper levels reduces the average cost considerably, but the worst case remains, and matters for real-time systems.

## A trap with key lengths
Two independent encryptions with 64-bit keys do not give 128 bits. With two or three known pairs of plaintext and ciphertext, compute all 2^{64} encryptions from the front, all 2^{64} decryptions from the back, and look for a match. The effort is 2 × 2^{64} = 2^{65} operations, plus a huge table. This *meet in the middle* is why double DES was never used, and why a home-made combination of ciphers needs an analysis.

The same applies if the halves of a key can be *checked separately*: the sum of the efforts counts, not the product.

## Isolation in time
Two users who share a unit one after the other must not find anything left: registers, caches, buffers, accelerators. Clear on each change, and measure whether the *time* of clearing depends on what was in there.

> Encryption hides. A MAC detects. A counter gives order. Decide which of the three your threat needs, because each has a price in memory and time.

## Exercise
An external DRAM holds a table with access rights. It is encrypted with XTS.

1. The attacker controls the memory bus. Yesterday user U was an administrator, today no longer. What do they do?
2. They do not know any content, and flip one bit of the ciphertext. What does the processor see?
3. The table is 4 KB. Suggest a repair without a tree over the whole memory.

## Solution
1. They write back yesterday's block at the same address. It decrypts correctly, and U is an administrator again.
2. The affected 16-byte block becomes random. No alarm is raised. With luck the random value means "allowed".
3. Move the table to internal SRAM. 4 KB is little. Or store its MAC, or a version counter, inside the chip. Protect fully only what decides, and encrypt the rest.
