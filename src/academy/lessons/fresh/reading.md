Two questions decide whether a cryptographic system is alive: could anyone have predicted this number, and did this happen now? This reading gives you the measure for the first and the design rules for the second.

## Measuring surprise
Shannon entropy is an average. An attacker does not care about averages. They try the most likely value first. So security uses *min-entropy*: `H_min = −log2(p_max)`, where p_max is the probability of the most likely outcome.

Take an 8-bit value that is 0 half the time and uniform over the other 255 values otherwise. Shannon entropy is about 5 bits. Min-entropy is exactly 1 bit: a guesser who always says 0 is right every second time.

| Source | Looks like | Min-entropy |
| Time of boot in seconds, one day known | 32 bits | 16.4 bits |
| 16-bit seed expanded to a 256-bit key | 256 bits | 16 bits |
| LFSR of 64 bits, state unknown | endless stream | 64 bits in total |
| Fair coin, 128 tosses | 128 bits | 128 bits |

Deterministic processing never increases entropy. A hash of a 16-bit seed looks perfect and has 65,536 possible values.

## Why tests cannot certify
Statistical test suites compare a stream with what a *uniform* source would give. AES in counter mode with an all-zero key passes every test, and everybody can predict it. The tests can detect a broken source. The claim "unpredictable" needs a *physical model*: which noise, how much per sample, and why an attacker cannot control it. SP 800-90B formalises this. The designer must justify the entropy estimate, and the tests may only lower it.

## The generator chain
1. **Noise source.** Jitter of ring oscillators, metastability, or avalanche noise.
2. **Health tests** on the raw samples. SP 800-90B asks for two simple ones that run all the time. The *repetition count test* raises an alarm if the same value repeats too often. The *adaptive proportion test* raises an alarm if one value dominates a window. For a source with H bits per sample and a false alarm rate of 2^{−20}, the repetition cut-off is 1 + ⌈20/H⌉: with H = 0.5 it is 41 equal samples in a row.
3. **Conditioning.** A hash or a block-cipher construction turns many weak samples into a full-entropy seed. To get 256 bits from a source with 0.5 bits per sample you need at least 512 samples, and the standard asks for a margin of 64 bits on top.
4. **DRBG.** Hash-, HMAC- or CTR-based, reseeded at intervals.

An alarm must be *used*. The output must stop. A design that raises a status bit that no software reads has no health test.

## The first seconds of life
The 2012 studies by Heninger and others and by Lenstra and others found many devices with shared RSA factors. The mechanism is instructive. The key was generated at first boot, before the operating system had gathered any randomness. Two devices started with the same state, produced the *same first prime*, then diverged because a clock tick changed between the first and second prime. Same p, different q: `gcd(n1, n2) = p`.

Three fixes: a hardware source that is ready before any key generation, a generator that *blocks* until it is seeded, and a unique secret per device injected in production and mixed into the seed, so that even a dead noise source does not produce identical devices.

## Freshness: choose by constraint
| | Challenge | Counter | Timestamp |
| Extra messages | one round trip | none | none |
| Needs on the prover | nothing | storage that survives power loss | a trustworthy clock |
| Needs on the verifier | good randomness | last value per device | a clock and a tolerance |
| Replay window | none | none | the tolerance |
| Typical failure | predictable or reused nonce | counter goes back after a reset | clock changed by the attacker |

**Counters in practice.** Flash wears out, so reserve in blocks. At boot, write `limit = stored + 1000`, then use numbers below the limit from RAM. After a power loss you skip up to 1,000 numbers and never repeat one. With a 32-bit counter and one message a second, even with a reset every hour the counter lasts about 100 years.

**Nonces in practice.** 128 random bits. Store each issued nonce with its expiry time, delete it at first use *whatever the result*, and never let the device choose both sides of the freshness.

## Unambiguous encoding
A MAC protects bytes, not meanings. If `id = "a", data = "bc"` and `id = "ab", data = "c"` serialise to the same bytes, one tag serves for both. Use fixed-width fields or length prefixes, and put a protocol label and a version first, so that a message from one protocol cannot be replayed into another.

> Randomness is a claim about the attacker's knowledge. Freshness is a claim about time. No cipher provides either, so the design has to.

## Exercise
A sensor derives its session nonce as `SHA-256(serial number | boot counter)`. The boot counter is stored in flash and increases at each start. Within one session, the nonce is increased by one per message.

1. Is the nonce unpredictable? Does AES-GCM need it to be?
2. The device runs from a battery that browns out during a flash write, and the old counter value survives. What happens?
3. Suggest a safe order of operations.

## Solution
1. It is **predictable** for anyone who knows the serial number. GCM needs nonces to be *unique*, not secret or unpredictable, so that alone is fine. If the same value were used as a *challenge* for another party, predictability would be a real hole.
2. Two sessions start with the same nonce under the same key. Key streams repeat, and GCM's authentication key can be recovered. An attacker who controls the supply will trigger this on purpose.
3. Write the new counter value, read it back and verify it, and only then derive the nonce and send the first message. Use two storage slots with a checksum each, always overwriting the older one, so that an interrupted write cannot destroy the last valid value. If neither slot verifies, stop rather than start from zero.
