A key has a life: birth, storage, use, change, death. Attackers choose the weakest moment, and it is often the first day in the factory. This reading follows a key through its life and gives the calculations for each stage.

## Birth
| Method | Who knows the private key | Risk |
| Factory injects it from a file | factory, file, backup | one theft reveals all devices |
| Derived from a master key | whoever has the master | the same, in a smaller file |
| Generated inside the chip | nobody else | quality of the TRNG on the first start |

The third is the best. The chip exports only the public key, and the factory certifies it. A million devices then mean a million certificates, about 500 MB. That is no problem, and *none of it is secret*. What remains is integrity: the station that signs certificates needs an HSM and a limit that matches the order. If 1,000,000 chips were ordered, certificate 1,000,001 must raise an alarm.

## Storage
- **Fuses** are permanent, and under a microscope often readable.
- **Antifuses** are harder to see, since the change is a tiny breakdown in the oxide.
- **Flash** can be erased and also manipulated.
- **PUF** stores nothing when the power is off. It needs helper data and error correction.

A good structure: the root key lies in fuses or a PUF, never leaves the hardware and *is used only to derive others*. Application keys are stored encrypted (wrapped) under it in ordinary flash.

## Use: one key, one purpose
```
K_boot   = KDF( K_root, "boot"   , version )
K_store  = KDF( K_root, "storage", 0 )
K_debug  = KDF( K_root, "debug"  , chip id )
```

The label separates the purposes. If K_debug becomes known, nothing follows about K_store, because a KDF cannot be reversed. In addition, each derived key sees fewer traces.

That is also a countermeasure against power analysis. If a key is used for at most 100 blocks and the attack needs 5,000 traces, the attack fails on arithmetic. This is known as *re-keying* or leakage-resilient design. The derivation itself must then be well protected.

## Change
Rotation limits the damage in time. Two things are often forgotten: the *old data* must still be readable or be re-encrypted, and a device that was offline for a year must be able to follow several changes.

## Death
Erasing in flash is not immediate: wear levelling keeps old copies. The robust method is *cryptographic erase*: data are only ever stored encrypted, and one deletes the key. This takes microseconds. Overwrite registers and RAM explicitly, and check that the compiler has not removed the "useless" writing.

In the life cycle of the chip, the states must be a one-way street: test → production → field → return. When a device comes back for analysis, the debug port opens only after the user's keys have been destroyed.

> Ask of each key: who has ever seen it, how often is it used, and what happens on the day after it leaks?

## Exercise
A device encrypts telemetry with AES. The laboratory needs 20,000 traces for a successful attack. The device encrypts 10 blocks per second.

1. How long can an attacker with the device need until the key is out?
2. Choose a re-keying interval with a safety factor of 50.
3. The key derivation uses the root key once for each new key. How often per year is it used, and is that a problem?

## Solution
1. 20,000/10 = 2,000 s, 33 minutes.
2. 20,000/50 = 400 blocks, so a new key every 40 seconds.
3. 31.5 million seconds per year / 40 = 789,000 uses. This *is* a problem: now the root key can be attacked with 20,000 of them, after 9 days. Use a tree or a chain, K_{i+1} = KDF(K_{i}), so that no single key is used often, and mask the derivation.
