This reading covers two hardware answers to two different problems: programs that make mistakes with memory, and computers that belong to somebody else.

## Seventy percent
Microsoft and Google have each reported that about 70 % of their serious vulnerabilities were memory errors: access beyond a boundary, or after release. New code in memory-safe languages is the lasting solution. The existing billions of lines are the reason for hardware support.

## Pointers with a fence: CHERI
A pointer becomes a *capability* of 128 bits: address, bounds, permissions, plus one hidden tag bit that software cannot set. Each access is checked by hardware. If ordinary writes touch a capability in memory, the tag is cleared, and it is only data from then on.

- It is deterministic: access out of bounds always fails.
- Pointers double in size. For programs with many pointers, caches fill earlier.
- Programs must be recompiled, and some adapted. New processors are necessary.

## Colours: MTE
Memory tagging gives each 16-byte block a tag of 4 bits, and each pointer carries the same colour in unused upper bits. If they differ, the access fails.

```
random guess passes      :  1/16   (6.25 %)
with tags chosen so that neighbours differ :  linear overflow always caught
memory for the tags      :  4 bits per 128 = 3.1 %
```

It is probabilistic. For *finding* bugs in the field that is excellent: with a million devices, a bug that passes one time in sixteen is found at once. As protection against an attacker who can try repeatedly, it depends on the reaction to the first failure and on the tags remaining secret. Speculative execution has been used to test tags without a crash.

| | CHERI | MTE |
| Guarantee | exact | statistical |
| Pointer size | 128 bits | 64 bits |
| Change in software | recompile, partly adapt | allocator and settings |
| Available | research and first products | in Arm cores in phones |

## When the machine belongs to someone else
Confidential virtual machines remove the *operator* from the trusted group. The memory is encrypted, the hypervisor cannot read it, and attestation shows what was started. What remains in the trusted group: the processor maker, the firmware, and your own software.

The limits are those of lesson 3.4. The large server systems encrypt without freshness, so someone with physical access can replay old content, and equal plaintexts at the same address are visible. In 2025, interposers for less than fifty dollars were used to show it. The manufacturers classify physical attacks of this kind as outside their threat model. That is a legitimate position, as long as the customer reads it.

## Choosing
Ask *who* the opponent is:

- A bug in your own code: memory-safe language, MTE, CHERI.
- Another tenant or an administrator with remote access: a confidential VM.
- Somebody with a screwdriver in the data centre: none of these alone. Physical control or a different location is needed.

> Each mechanism names whom it does not trust. Read this sentence first, and the marketing afterwards.

## Exercise
A service crashes on a tag mismatch and restarts automatically. An attack needs one access with an arbitrary wrong tag.

1. What is the probability of success on one attempt with 4-bit tags?
2. And of success within 20 attempts, if tags are drawn again at each restart?
3. What change in *operation* helps most?

## Solution
1. 1/16 = 6.25 %.
2. 1 − (15/16)^{20} = 1 − 0.275 = 72.5 %.
3. Do not restart silently. Treat the first mismatch as an attack: raise an alarm, delay the restart, block the source. This limits the number of attempts, and thereby the 72 % returns to near 6 %.
