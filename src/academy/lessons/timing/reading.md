The video showed that a program can tell its secret through its running time. This reading treats time as a measurement with noise, and shows how many samples an attacker needs and what code and hardware must do about it.

## From exponential to linear
A comparison that stops at the first wrong byte splits one large problem into many small ones. For an 8-byte code, blind search needs up to 256^{8} = 1.8 × 10^{19} tries. If the time reveals how many leading bytes are right, the attacker finds byte 1 in at most 256 tries, then byte 2, and so on: at most 8 × 256 = 2,048 tries.

That division into independent steps is the pattern behind nearly every side channel in this module. The channel does not need to reveal much. It only needs to confirm a *partial* guess.

## How many samples
Suppose one more correct byte adds Δ = 5 ns, and a single measurement has a standard deviation of σ = 1 µs. Averaging N runs reduces the noise to σ/√N. To separate two averages by about four standard deviations of their difference:

```
Δ = 4 · σ · √(2/N)   →   N = 32 · (σ/Δ)² = 32 · 200² = 1.28 million
```

That is a lot for a person and little for a script on the same network. Adding a random delay raises σ, so N grows with σ^{2}, but the difference is still there. A random delay is a price, not a cure.

## Time without a branch
Code with no secret-dependent branch can still leak, because time also depends on *where* it reads and *what* it computes.

| Source | Example | What it reveals |
| Branch | if (bit) multiply | the bit |
| Memory address | table lookup T[x ⊕ k] | the cache line, so the upper bits of x ⊕ k |
| Variable-time instruction | division, some multipliers | the size of an operand |
| Prefetcher | data that looks like a pointer | GoFetch, 2024 |
| Frequency scaling | power-dependent clock | Hertzbleed, 2022 |

A 64-byte cache line holds 16 table entries of 4 bytes. Observing the line therefore gives the upper 4 bits of an 8-bit index. The other 4 come from later rounds or from the way tables are aligned.

## Writing constant-time code
The rule: no secret may decide a branch, an address, or the operand of an instruction with variable time.

```
diff = 0
for i in 0..n-1:  diff |= a[i] ^ b[i]
return ((diff - 1) >> 8) & 1        // 1 only when diff == 0
```

All bytes are always read. To choose between two values, use a mask: `r = (x & m) | (y & ~m)`, with m all ones or all zeros.

Then check the *binary*, not the source. A compiler may turn the mask into a branch, because both have the same result. Tools such as dudect compare the timing of two input classes statistically. Tools based on Valgrind mark the key as undefined memory and report each branch or address that depends on it.

## Hardware has the same problem
A bit-serial multiplier that stops at the highest set bit, an early-terminating divider, or a state machine that skips a zero digit are all early exits in silicon. The property to specify is *data-oblivious latency*: the number of cycles is a function of public parameters only. It can be proved formally on two copies of the design, as lesson 9.3 shows. RISC-V has the Zkt extension and Arm has the DIT bit so that software can rely on a list of instructions whose timing does not depend on data.

> Constant time does not mean always the same time. It means that the time, the addresses and the branches do not depend on the *secret*.

## Common failures
- The comparison is constant-time, but the function returns early when the *length* differs, and the length was secret.
- The time to check a MAC depends on how much padding was removed first. That small difference was enough for the Lucky Thirteen attack on TLS in 2013, although the error messages were already identical.
- The code was correct, and a new processor feature broke it. The contract between software and hardware must be written down.

## Exercise
A lock checks a 6-digit code digit by digit and stops at the first wrong one. Each correct digit adds 2 µs. A single measurement has σ = 10 µs.

1. How many guesses are needed at most, if timing is perfectly clean?
2. Use N = 32(σ/Δ)^{2} to find the number of repetitions for each comparison.
3. The lock allows five wrong tries and then waits one minute. How long does the attack take?

## Solution
1. Ten candidates per digit, six digits: at most 60 guesses, instead of 1,000,000.
2. (10/2)^{2} = 25, so N = 800 repetitions of each guess.
3. 60 × 800 = 48,000 tries. In groups of five, that is 9,600 minutes, or 6.7 days. The delay helps, but it does not remove the leak. A constant-time comparison removes it, and a permanent lock after a fixed number of failures bounds what remains.
