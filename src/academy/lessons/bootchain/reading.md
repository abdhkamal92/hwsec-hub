Secure boot answers one question: is the code that is about to run authorised? This reading follows the chain from the first instruction, and then treats the parts that fail in practice, which are updates, rollback and the difference between verified and measured.

## The anchor
Trust cannot be derived from nothing. The first link is code that cannot be changed, in mask ROM, together with a hash of a public key in fuses. Storing the hash instead of the key saves fuses: 256 bits instead of 3,072 or, for post-quantum keys, some 20,000.

```
ROM: read key K from the image header
     if SHA-256(K) != fused hash           -> stop
     if signature(K, image) is not valid   -> stop
     if image.version < rollback counter   -> stop
     copy into internal RAM *before* the check, run from there
```

The last line is easily missed. If the ROM checks the image in external flash and then runs it from there, somebody who controls the bus can give a good image for the check and another for the execution. This is a time-of-check to time-of-use flaw.

ROM code cannot be patched. It must be small, reviewed, and hardened against glitches as in the previous lesson. A bug in a boot ROM lasts as long as the hardware.

## Revoking a key
If the signing key leaks, all devices accept the attacker's software. So plan more than one fused hash, with a fuse for each that revokes it. Keep the root key offline, and let it sign intermediate keys that do the daily work.

## Rollback
An old version with a known hole still has a valid signature. The signature says *who* made it, not whether it is still good. A monotonic counter in hardware records the lowest acceptable version.

The counter must only be raised *after* the new version has started successfully:

1. Write the new image to slot B, keep A.
2. Boot B on trial. A watchdog returns to A if B does not report success.
3. When B reports success, mark it as good, and then raise the counter.

Raise the counter earlier, and a faulty update makes a brick: B does not run, and A is no longer allowed. If the counter is made from fuses, budget them. One fuse per security release and 64 fuses for a life of 15 years mean about four per year.

## Verified and measured boot
| | Verified boot | Measured boot |
| What it does | refuses unsigned code | records what was started |
| Who decides | the device | a remote party, later |
| Typical root | ROM and fuses | TPM with PCR registers |

A PCR cannot be set, only extended: PCR = H(PCR ‖ H(component)). The final value depends on every component and on their order. Two uses follow: *attestation*, where the device signs its PCR values, and *sealing*, where a key is released only when the PCRs have the expected values.

## DICE, for devices without a TPM
A small device can derive an identity from its software. The first layer combines a unique device secret with the hash of the next layer: CDI = KDF(UDS, H(layer 1)). Then it locks the UDS until the next reset. If layer 1 is changed, its CDI changes, and with it every key derived later. Malware cannot use the keys of the good version, because it never sees them.

> The signature proves the origin. The counter proves freshness. The measurement proves what really ran. You usually need all three.

## What secure boot does not do
It checks at start. A program that is attacked an hour later was still correctly verified. Protection at run time, isolation and attestation come on top.

## Exercise
A device has an RSA-3072 key, whose hash is in fuses, and 32 rollback fuses.

1. How many fuses does the hash approach save compared with storing the modulus?
2. The product lives 12 years. How many security releases per year can raise the counter?
3. A developer proposes to increase the counter as the first step of the installation, "so that nobody can go back". Give the sequence of events that kills the device.

## Solution
1. 3,072 − 256 = 2,816 fuses, not counting redundancy.
2. 32/12 ≈ 2.7 per year. Not every release has to raise it. Raise it only when a release closes a hole that must not return.
3. The counter goes to version 8. The power fails while the image is being written, or version 8 has a fault. Version 7 is intact, but the ROM refuses it. No accepted image is left.
