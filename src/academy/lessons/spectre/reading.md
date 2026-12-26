Spectre is not a bug in one processor. It follows from a design decision that all fast processors share: work ahead, and throw the results away if they were not needed. This reading shows the mechanism in detail, and how to reason about the defences.

## Why processors guess
A load from main memory takes some 80 ns, which is about 300 cycles at 4 GHz. If a branch depends on that value, a processor that waits loses more than a thousand instructions. So it predicts the direction and continues. If the prediction was wrong, registers and memory writes are rolled back. The *architecture* is as if nothing happened. The *microarchitecture* (caches, predictors, buffers) keeps traces.

## Variant 1, step by step
```
if (x < len)                    // len is not in the cache: slow
    y = probe[ array[x] * 4096 ];
```

1. **Train.** Call with valid x several times. The predictor learns "taken".
2. **Prepare.** Flush len and all of probe from the cache.
3. **Attack.** Call with x that points at a secret byte outside of the array. While len is loading, the processor reads array[x], obtains the secret s, and loads probe[s × 4096].
4. **Roll back.** len arrives, the check fails, y is discarded. The line probe[s × 4096] stays in the cache.
5. **Measure.** Time a load from each of the 256 positions. One is fast. Its number is s.

The factor 4096 puts each candidate on its own page, so that the prefetcher does not blur the result.

The code is *correct*. The bounds check is there. No sequential execution ever reads out of bounds. That is why testing and most proofs about programs do not see it.

## The family
| Name | What is misled | What helps |
| Spectre v1 | direction of a branch | barriers or masks after the check |
| Spectre v2 | target of an indirect jump | retpolines, restricted and flushed predictors |
| Meltdown | nothing: data is forwarded before the permission fault | separate page tables, fixed hardware |
| MDS and similar | stale data in internal buffers | clearing buffers on a switch |

Meltdown-type attacks are repaired in new silicon: do not forward data that the program may not see. Spectre-type attacks remain, because prediction itself is the feature. New variants appear regularly. In 2025, one of them used the short delay between a change of privilege and the moment when the predictors of Intel processors take notice of it.

## Defences in software
- **A barrier** (lfence on x86) after the check stops speculation, and costs the time that speculation had saved.
- **Index masking** is cheaper: compute a mask from the comparison, without a branch, and apply it to x. Even in a wrong guess, x stays within the array.
- **Isolation.** Put secrets into another process. A browser keeps each site in its own process for this reason.
- **Worse clocks.** Coarse timers only slow the measurement. Attackers average, or build a clock from a counting thread.

## Defences in hardware
Two ideas return in research. *Delay*: do not let a speculative load change the cache until it is certain to be needed. *Taint*: allow speculation, but do not let a value that was loaded speculatively form an address. The second loses less speed. Both show that one can write a contract such as "speculatively loaded data never affects timing", and verify RTL against it.

> Rolling back the registers is not enough. Whatever a wrong guess touched is an output, if someone can measure it.

## Bandwidth
One round needs a few microseconds for training, flushing and 256 timed loads. Published attacks read from hundreds of bytes to hundreds of kilobytes per second. A 32-byte key does not need more than an instant.

## Exercise
In a victim, a byte is leaked by one round that takes 60 µs. A round gives the right byte with probability 0.7. A wrong round gives a random other value.

1. How long does a 32-byte key take with 9 rounds for each byte and a majority vote?
2. The array has 16 elements. Write an index mask that keeps x between 0 and 15 without a branch.
3. Why does the mask not need a barrier?

## Solution
1. 32 × 9 × 60 µs = 17.3 ms. With nine rounds the right value is expected about six times, while the wrong ones are spread over 255 values, so the vote is nearly certain.
2. Because 16 is a power of two: `x = x & 15`. For a general length n, derive an all-ones or all-zeros mask from the borrow of x − n and apply it to x.
3. The mask is a data dependency. The load cannot start before the masked index exists, and the masked index is always in range, whatever the branch predictor believes.
