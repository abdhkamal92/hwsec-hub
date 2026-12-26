An authenticated key exchange has to deliver more than a secret key. Both sides must agree about *who* shares it. This reading builds such a protocol, explains the name for each property, and counts the bytes for a sensor.

## Three steps to a sound design
**Plain Diffie-Hellman** gives a key with somebody. Whoever is in the middle makes one key with each side.

**Signed exchange.** Both sign the public values. Changing them is no longer possible. But Eve can remove Alice's signature and add her own over the same values. Bob now believes he shares the key with Eve, while Alice believes that she shares it with Bob. Eve does not know the key. If Alice then sends "deposit this in my account", Bob credits Eve. This is *identity misbinding*.

**Binding.** The SIGMA construction adds a MAC over the own identity, with a key that is derived from the shared secret. Eve cannot compute the MAC, because she does not know the secret:

```
A -> B :  g^x
B -> A :  g^y,  B,  Sig_B(g^x, g^y),  MAC_Km(B)
A -> B :  A,  Sig_A(g^y, g^x),  MAC_Km(A)
session key = KDF( g^xy , hash of the whole conversation )
```

The hash of the whole conversation, the transcript, is the modern habit. Everything that was said goes into the key, including the list of offered algorithms. If an attacker removes the strong ones from the offer, the two sides obtain different keys and notice it.

## Properties and their names
| Property | Question |
| Implicit key authentication | can only the intended partner know the key? |
| Key confirmation | do I know that the partner has computed it? |
| Forward secrecy | are old sessions safe if the long-term key leaks today? |
| Resistance to key compromise impersonation | if *my* key leaks, can somebody pretend to me to be another person? |

Forward secrecy needs fresh exponents that are really erased. In a chip this includes registers, shadow copies in RAM and the retention cells of a sleep mode.

## Bytes cost battery
For many radios, sending costs more than computing. Take 0.25 µJ per bit, a plausible value for a low-power short-range radio:

```
TLS 1.3 handshake with certificates, ~3,000 bytes :  6.0 mJ
EDHOC with static keys, ~100 bytes                :  0.2 mJ
```

A coin cell has about 2,400 J. A difference of 6 mJ is unimportant once a day, and matters if a session starts every minute. EDHOC (RFC 9528) keeps the SIGMA idea and compresses the encoding. Post-quantum keys turn the calculation around again, because ML-KEM-768 alone needs 1,184 + 1,088 bytes.

## Where a PUF fits
The PUF regenerates the long-term private key at power-up. The protocol itself remains a standard one, with its proofs. That is the conservative design, and it is easier to defend in a review than a new protocol with raw responses.

> The key and the names belong together. If the names are not in the computation, somebody will exchange them.

## Proof and reality
A proof covers a model. Protocols with proofs have been broken because the model left out a second protocol with the same key, a state that could be read out, or an implementation that skipped the check of a public value. Use the current version of a well-studied protocol and do not remove "unnecessary" fields.

## Exercise
A sensor starts 24 sessions a day, with 100 bytes sent for EDHOC or 3,000 bytes for TLS, at 0.25 µJ per bit. The battery has 2,400 J.

1. How much energy goes to handshakes in ten years, in each case?
2. The designer replaces ephemeral keys by static ones to save 64 bytes. Which property is lost?
3. A certificate is sent, but the signature covers only the public values. Which attack returns?

## Solution
1. 87,600 sessions. EDHOC: 87,600 × 800 bits × 0.25 µJ = 17.5 J, under 1 %. TLS: 526 J, 22 % of the battery.
2. Forward secrecy. Whoever obtains the static key later can decrypt all recorded sessions.
3. Identity misbinding, unless a MAC or the signature binds the identity to this key.
