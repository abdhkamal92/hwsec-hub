A TPM is a small trusted witness inside a computer that is not trusted. This reading explains the two services that matter, measuring and sealing, and why the path to the chip is often weaker than the chip.

## What it does
A TPM 2.0 has a protected memory, a random generator, a few algorithms, and at least 24 Platform Configuration Registers (PCRs). It is slow and passive: it answers commands and controls nothing.

**Measuring.** Each boot stage hashes the next one and extends a PCR before it hands over:

```
PCR_new = SHA-256( PCR_old || SHA-256(component) )
```

A PCR cannot be written directly. Malware that starts later can add entries, but cannot remove its own. To reach a chosen value, it would have to break the hash.

**Sealing.** A secret is encrypted by the TPM together with a policy, for example "only if PCR 7 has this value". If another system is started, the TPM refuses.

**Quoting.** The TPM signs the PCR values and a nonce from the verifier, as in lesson 4.4.

## Four forms
| Form | Isolation | Typical weakness |
| Discrete chip | own silicon, tested against attacks | the bus to the processor |
| Integrated | block in the chipset or processor | shares supply and die |
| Firmware TPM | program in a trusted environment | bugs and glitches of the host |
| Virtual | offered by a hypervisor | only as good as the hypervisor |

## The bus story
Disk encryption without a PIN works like this: the machine starts, the PCRs are right, the TPM releases the key, and it travels to the processor over LPC or SPI, *in the clear*. In 2024 a demonstration read it from a laptop within 43 seconds, with a microcontroller board for less than ten dollars.

The TPM was not broken. It gave the key to the correct software, as asked. The policy was the fault. Remedies are:

- **A PIN before start.** The TPM releases the key only with it, and counts wrong attempts.
- **Parameter encryption.** TPM 2.0 can encrypt the parameters of a session on the bus. It must be used by the software, and the software must know the TPM's real public key. Otherwise somebody sits in the middle.
- **Integration**, so that there is no bus on the board.

And integration has its own risk. In 2023 researchers extracted the secrets of a firmware TPM through a voltage glitch on the secure processor that ran it.

## Updates break seals
Each BIOS update changes a PCR. If you seal to exact values, the user sees a recovery screen after each update. Two solutions: seal to PCR 7, which records *who signed* and not *what ran*, or use a policy that is itself signed, so that the manufacturer can approve new values. The first is convenient and coarser. An old signed boot loader with a known hole still satisfies it, until it is revoked.

> A TPM proves what was started and keeps a secret until a condition holds. It does not know whether the condition is wise.

## Exercise
A PCR starts at 0 and is extended with A and then with B.

1. Does the order B, A give the same value? Why is that useful?
2. Malware M starts between A and B. Can it hide by extending something afterwards?
3. A company seals disk keys without a PIN on 500 laptops with a discrete TPM. One is stolen while switched off. Is the data safe?

## Solution
1. No. H(H(0‖A)‖B) differs from H(H(0‖B)‖A). The PCR therefore records the sequence and not only the set.
2. No. The PCR already contains M. To return to the value for A, B, it would need an input that leads there, which means a preimage of SHA-256.
3. Not against someone with a probe. The thief switches it on, the TPM measures the genuine system and sends the key over the bus. With a PIN, the thief would first need the PIN, and the TPM limits the attempts.
