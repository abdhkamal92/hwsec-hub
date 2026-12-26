Between a good PUF and a secure system lies a protocol. This reading gives a checklist for PUF protocols and then a sober assessment of the blockchain, including a calculation. For a thesis that combines the two, these are the questions that reviewers will ask.

## Four questions for each PUF protocol
1. **What is stored where?** A table of raw responses at the server is a secret of high value. If it leaks, every device can be cloned.
2. **What can an eavesdropper collect?** Raw challenge-response pairs in the open train a model.
3. **What can a holder of the device do?** Someone who holds it for an hour can ask questions, unless the interface forbids it.
4. **What happens if a message is lost?** Protocols that update a secret in each round lose synchronisation when the last message is blocked. This is a denial of service that costs the attacker one packet.

The review of nineteen protocols from 2015 found that most failed at one of these points. Few failures were in the PUF itself.

## The conservative construction
```
at power-up :  K = FuzzyExtractor( PUF, helper data )
request     :  server -> device :  nonce
answer      :  device -> server :  HMAC( K, nonce, identity, data )
then        :  erase K
```

An observer now attacks HMAC and not a delay chain. The price: a stable key, error correction, and a server that knows K. If the server should not know it, derive a private key from K and register only the public key. Then the server's list is no longer a secret, only its *integrity* counts.

## What a ledger gives
That last sentence is the best argument for a ledger. A list of public keys, or of events in the life of a device, needs no secrecy but must not be changed unnoticed.

| Need | Ledger | Signed database |
| Nobody changes old entries unnoticed | yes | yes, with a published hash |
| Several parties that do not trust each other write | yes | difficult |
| Confidential data | no | yes |
| Corrects a false entry at the source | no | no |

The last line is the oracle problem. A ledger preserves what was written. Whether the sensor told the truth, or whether the chip in the package is the registered one, is decided outside. The PUF is useful exactly there: it ties the entry to an object.

## Write the root only
Suppose 16,384 readings of 32 bytes per hour. Writing them all costs 524 KB per hour. A Merkle tree needs one root of 32 bytes. The proof that one reading belongs to it consists of log2(16,384) = 14 hashes, 448 bytes, and stays off the chain.

## A hash does not hide a small secret
If a response has 20 bits, somebody who sees H(response) tries all 1,048,576 values in less than a second. Hash only values with at least 128 bits of entropy, or add a random salt of 128 bits and keep it secret. And what is written once remains, so a mistake cannot be withdrawn.

## Do you need one?
Ask in this order. Do several parties write? Is there no party that all of them accept? Must the history be verifiable without asking anyone? Three times yes: a permissioned ledger is reasonable. Otherwise a signed log with a published root does the same for less.

> For a paper: first state the threat that a signed log does not solve. If you cannot find one, the ledger is decoration.

## Exercise
A supply chain registers 1,000,000 chips. Each entry is a public key of 32 bytes.

1. How large is a Merkle proof for one chip, with hashes of 32 bytes?
2. A colleague stores SHA-256 of a 32-bit chip number "to keep it anonymous". At 10^{8} hashes per second, how long does it take to reverse all numbers?
3. A dishonest distributor puts a registered, genuine chip into a counterfeit board. What does the ledger say?

## Solution
1. log2(10^{6}) ≈ 19.9, so 20 hashes, 640 bytes.
2. 2^{32}/10^{8} = 43 seconds.
3. It says that the chip is genuine, and that is true. The statement about the board was never made. Bind chip and board at assembly, with an entry signed by the assembler, or the ledger answers a question that nobody asked.
