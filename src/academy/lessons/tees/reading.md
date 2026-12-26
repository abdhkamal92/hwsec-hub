A trusted execution environment lets a secret part run on a processor that also runs untrusted software. This reading compares the designs through one question: what is in the trusted computing base, and what is outside the promise?

## Three designs
| Design | Unit of isolation | What you must trust |
| Arm TrustZone | one secure world for the whole chip | all code in the secure world, plus the hardware |
| Intel SGX | an enclave, part of a process | the processor and your enclave |
| AMD SEV-SNP, Intel TDX, Arm CCA | a whole virtual machine | the processor, its firmware, your whole guest system |

The trend goes from small to large. A small enclave has little code to trust, but programs must be split. A confidential virtual machine runs existing software without changes, and with it a complete operating system enters the trusted base.

## How the hardware separates
In TrustZone, each bus access carries a bit, NS, that says whether it is secure or not. Memory controllers and peripherals check it. A DMA controller that does not carry the bit correctly, or a peripheral that forgets to check, opens the world. This is an RTL question like those of lesson 7.1.

SGX keeps a table that states for each page to which enclave it belongs. The operating system still manages the pages, but the hardware checks each mapping.

## What the operating system can still do
It controls scheduling, page tables and interrupts. This makes it a much stronger attacker than an ordinary neighbour:

- **Page faults as a side channel.** Remove the access rights from a page, and each access reports itself. The attacker sees the sequence of 4 KB pages of the enclave without noise.
- **Single stepping.** With a timer the enclave is interrupted after each instruction. Timing measurements become extremely precise.
- **Denial of service.** The operating system can always refuse to run it. No TEE promises availability.
- **Rollback of stored data.** The enclave encrypts its file, and the system hands it an older version. A monotonic counter is necessary.

So code in enclaves must be constant-time in a strict sense: no secret-dependent branch, address or *page*.

## Interfaces
Data that come from outside are input from an enemy. If a pointer is passed, check that it lies *outside* of the enclave, copy the content inside, and then check the copy. If you check first and copy later, the content may change in between.

## The physical limit
Memory encryption in the large server designs has no protection against replay. In 2025, a board between processor and memory, for less than a thousand dollars, was used to extract attestation keys on several platforms. With such a key, an attacker can produce valid evidence for a machine that is not protected at all. The manufacturers regard this kind of access as outside of their model.

> Read each TEE as a contract. It names whom it protects against. It does not mention availability, side channels in your code, or the person at the memory slot.

## Exercise
An enclave searches a sorted list of 1,024 customer numbers, 16 per page, with a binary search.

1. How many pages does the list occupy, and how many steps does the search take?
2. What does the operating system learn from the page faults?
3. Suggest a repair and its price.

## Solution
1. 64 pages and about 10 steps.
2. The first six steps select one of the 64 pages. The system sees the final page, thus the group of 16 customers: 6 of the 10 bits.
3. Read *all* pages in a fixed order and select the match with a mask. This costs 1,024 comparisons instead of 10, but still only microseconds. For large tables there is oblivious RAM, whose cost grows roughly with the logarithm of the size, with a large constant.
