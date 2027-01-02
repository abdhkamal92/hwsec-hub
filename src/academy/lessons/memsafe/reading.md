Two families of bugs account for a large share of break-ins over fifty years: memory errors and injection. Here we look at them more exactly, including what each hardware defence does and does not guarantee.

## What a memory error is
A C pointer is an address without a birth certificate. The language says an object has bounds and a lifetime, and the machine keeps neither. So there are two families.

- **Spatial errors**: access outside the bounds. Overflow, over-read, a wrong index.
- **Temporal errors**: access outside the lifetime. Use after free, double free, a pointer to a stack frame that has returned.

An error becomes an exploit through *primitives*. The attacker first wins a small ability, such as writing 8 chosen bytes at a relative offset. That is grown into arbitrary read and write, and finally into control: a changed return address, function pointer, or simply a changed variable such as `is_admin`. The last kind is called a data-only attack, and it passes every defence that watches only control flow.

## The ladder of defences
| Defence | What it stops | How it is bypassed |
| Stack canary | a linear overflow up to the return address | leak the canary, or write past it by index |
| No-execute pages | running injected data as code | reuse existing code (ROP) |
| ASLR | knowing where that code is | one leaked pointer |
| Shadow stack | changed return addresses | forward calls, data-only attacks |
| Landing pads (BTI, IBT) | jumping into the middle of code | jumping to other valid entries |
| Memory tagging | many overflows and use after free | guess a 4-bit tag: 1 chance in 16 |
| CHERI capabilities | spatial errors completely, temporal with revocation | logic errors remain |

Each row removes a technique, not the bug. The numbers matter when you judge them. A 4-bit memory tag stops an attempt with probability 15/16. That is excellent for *detecting* a campaign against a million phones, and weak against one attacker who may try repeatedly on a service that restarts.

ASLR deserves the same arithmetic. With 28 bits of randomness a blind guess is hopeless on a process that crashes and alerts. If the service forks and every child has the *same* layout and the *same* canary, the attacker can find an 8-byte canary byte by byte, in at most 8 × 256 = 2048 tries instead of 2^{64}.

## Why the root cure works
Rust checks bounds at run time and lifetimes at compile time, through ownership: each value has one owner, and references cannot outlive it. Code marked `unsafe` is where a person takes over the proof, so review can concentrate there.

Google's published figures for Android are striking because old code was *not* rewritten. Memory safety bugs fell from 76 % of Android's vulnerabilities in 2019 to below 20 % in 2025 mainly because *new* code moved to safe languages. The explanation is that vulnerabilities have a half-life: old code has been searched for years, and new code is where most bugs are. For a team with limited hours this gives a clear priority: change what you write from today, and isolate the rest.

## Injection is a parsing problem
In `"... WHERE name = '" + input + "'"`, the database receives a single string and has to guess where the command ends and the data begins. The attacker's quote moves that border. A prepared statement sends the command first, so its structure is fixed *before* any data arrives. No character in the data can change it.

The same structure appears in many places: shell commands, HTML pages (XSS), LDAP, log viewers, and format strings in C. The cure always has the same shape: separate channels, or an encoder that is exact for that context. Lists of forbidden characters fail because the attacker knows more encodings than you do.

> Memory errors confuse *data with addresses*. Injection confuses *data with commands*. In both, input was allowed to change the structure of the program.

## Heartbleed, exactly
The request had a payload and a separate length field. The server allocated a reply, copied `length` bytes from the request buffer, and never compared `length` with the bytes received. Each request returned up to 64 KB of nearby heap. It left nothing in ordinary logs, and private keys were recovered in public experiments. Canaries, no-execute and shadow stacks do not help, because nothing was overwritten. Bounds checking would have ended it.

## The same bugs in RTL
A register file whose address is wider than its depth, a FIFO whose write pointer can pass the read pointer, a DMA length checked in one unit and used in another: these are spatial errors in silicon. A buffer that is reassigned to another security domain without being cleared is a use after free. An assertion such as "write enable implies not full" costs one line, and formal tools can prove it for every input (lesson 9.3).

## Exercise
A function has `char name[16]`, then a boolean `is_admin`, then a canary, then the return address. It copies input without a limit.

1. The attacker wants administrator rights and does not want to crash the program. How many bytes do they send, and does the canary notice?
2. Which defences in the table would stop this?

## Solution
1. **17 bytes**: 16 to fill the name, and one non-zero byte that lands in `is_admin`. The canary sits after it and is untouched, so nothing is noticed. This is a data-only attack.
2. No-execute, ASLR, shadow stack and landing pads do not apply: no code address was changed. Memory tagging works on granules of 16 bytes and would usually not separate variables inside one frame unless the compiler tags each of them. Bounds checking stops it: a safe language, a CHERI capability with the bounds of `name`, or simply a copy with a limit. Compilers also move arrays next to the canary, above the scalars, which removes this particular layout.
