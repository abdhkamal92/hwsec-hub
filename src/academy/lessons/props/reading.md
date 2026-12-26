Seven properties, and no single tool gives them all. Here each one gets an exact definition, the mechanism that provides it, and the way it usually fails.

## Definitions you can test
| Property | The attacker must not be able to | Usual mechanism |
| Confidentiality | learn anything about the content beyond its length | encryption with a fresh nonce |
| Integrity | change a message without detection | MAC, AEAD tag, signature |
| Authenticity | make a message that is accepted as someone else's | MAC with a shared key, signature |
| Freshness | have an old message accepted as new | challenge, counter, timestamp |
| Non-repudiation | (the sender) deny a message to a third party | signature, with an accepted key registry |
| Availability | prevent service at low cost | limits, redundancy, graceful degradation |
| Privacy | link actions to a person or predict their life | minimal data, changing identifiers, padding |

Integrity without authenticity is almost meaningless against an active attacker: a hash proves that the message matches the hash, and Mallory can compute a hash. That is why a MAC gives both at once.

## Malleability, by numbers
In a stream cipher the ciphertext is `C = P ⊕ K`. Mallory sends `C ⊕ Δ`, and Bob gets `P ⊕ Δ`. She needs no key, only a guess about the format.

The character "2" is 0x32 and "9" is 0x39. So Δ = 0x0B turns "24.5" into "94.5". The ciphertext looks just as random as before. A CRC does not help. It is linear, so `CRC(P ⊕ Δ)` can be computed from `CRC(P)` and Δ, and Mallory corrects it blindly under the encryption. The Wi-Fi protocol WEP failed in exactly this way.

## Freshness is a protocol property
A MAC says "someone with the key wrote this once". It says nothing about *when*. There are three standard ways to add time.

- **Challenge and response.** The receiver sends a nonce, and the answer must include it. No clock and no memory are needed on the prover. It costs one extra message, and the receiver must be online.
- **Counter.** Each message carries a number that only grows. One-way traffic works. Both sides must store state that survives a power cut.
- **Timestamp.** Needs synchronised clocks and a tolerance window, and replay remains possible inside that window. The clock itself becomes a target.

For a battery sensor that mostly sends, a counter is natural. Then the engineering question becomes: when is it written to non-volatile memory? Write after each message and the flash wears out. Write every 100 messages and, after a power loss, jump forward by 100. Never go back.

## Binding the context
A frequent mistake is to authenticate the value and forget its meaning. A valid tag on "24.5" can be moved to another sensor, another direction or another field if the tag does not cover the sensor's identity, the direction, the protocol version and the counter. Put everything that gives the message its meaning under the tag. AEAD schemes have a field for this, the *associated data*: authenticated but not encrypted.

```
tag = MAC(key, version | sensor_id | direction | counter | value)
```

Fix the encoding as well. If "1" followed by "23" and "12" followed by "3" give the same bytes, two different messages share a tag. Use fixed-length fields, or include lengths.

## Non-repudiation needs more than mathematics
A signature shows that the private key was used. To hold a *person* to it, you need a trustworthy link between person and key, protection of the key against copying, a record of time, and a way to handle "my key was stolen last week". Where you want the opposite, deniability, as in private messaging, a MAC is the better choice on purpose.

## Privacy after encryption
Encryption leaves length, time, frequency and addresses. A smart meter that reports every minute reveals when people sleep and cook, even in total secrecy. The cures are different from cryptography: report less often, add up over many homes, use identifiers that change, pad messages to one size, send at a fixed rhythm. Each costs energy or accuracy. A device with a PUF needs particular care, because its fingerprint is a permanent serial number. Never send a raw response, and never use the PUF identity as a public name.

> Write one sentence per asset: *this property, for this asset, against this attacker*. If you cannot finish the sentence, you are not ready to choose an algorithm.

## Exercise
A gateway sends an actuator the command `OPEN` or `CLOSE`, encrypted with AES-CTR under a unique nonce, and followed by a CRC-32 that is encrypted too. There is no MAC.

1. Mallory sees one ciphertext and knows it was `OPEN `, padded to five letters. How does she turn it into `CLOSE`?
2. The team replaces the CRC with HMAC over the ciphertext and nonce. What can Mallory still do?
3. Fix that as well.

## Solution
1. She computes Δ = `OPEN ` ⊕ `CLOSE`, letter by letter, and XORs it into the first five ciphertext bytes. For the CRC she XORs the CRC difference that belongs to Δ, which depends only on Δ and the length because the CRC is linear. The actuator decrypts a perfect `CLOSE`.
2. **Replay.** She records a valid `OPEN` message tonight and sends it tomorrow. The MAC is still correct. She can also drop messages, which is an availability problem.
3. Put a counter in the authenticated data, store the highest accepted value in non-volatile memory, and accept only larger ones. Bind the actuator's identity too, or the same message may open a second valve that shares the key.
