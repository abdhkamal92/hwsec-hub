Attestation lets a remote party decide whether to trust a device that may be compromised. This reading builds the protocol piece by piece. Each piece answers a specific attack.

## Building the message
| Attempt | Attack that breaks it |
| "I am fine" | the malware says so too |
| H(firmware) | the malware sends the known good hash |
| Sign(key, H(firmware)) | record an old report and replay it |
| Sign(key, H(firmware) ‖ nonce) | the malware computes the hash over a stored clean copy, or uses the key |
| The same, with key and measurement in a root of trust | good, for the moment of measurement |

The nonce must come from the verifier, be unpredictable and be used once. The measurement must be made by code that the application cannot influence, and the key must be usable only by that code.

## The roles
RFC 9334 gives names to the parties. The *attester* produces evidence. The *verifier* knows the reference values, and judges. The *relying party* acts on the result. Separating them is practical: a door lock does not need to know the hashes of all firmware versions, it only needs to trust the verifier.

The verifier needs an answer to a question that is organisational and not technical: which hashes are good *today*? Each release and each patch changes the list. Many projects fail here and not in the cryptography.

## The gap between check and use
Attestation at 10:00 says nothing about 10:01. Malware may move out of the way during the measurement and come back later. Options are:

- **Measure at start** and control what may start. Attacks at run time remain.
- **Repeat at random times**, triggered by a timer that the software cannot read or stop.
- **Atomic measurement.** Interrupts are off, so that malware cannot copy itself from an unmeasured region to a measured one during the hash.
- **Control flow attestation.** Record the path the program took. This also catches attacks that only reuse existing code, but it produces much data.

## Cost on a small device
Hashing dominates. Software SHA-256 on a small microcontroller takes on the order of 50 cycles per byte:

```
512 KB x 50 cycles = 26 M cycles  ->  0.4 s at 64 MHz
```

That is a long time with interrupts off for a motor controller. A hardware hash engine with about one cycle per byte brings it to 8 ms. Alternatively, hash in blocks and accept a weaker statement.

## Attestation can be used for denial of service
If anyone may request a report, an attacker keeps the device busy and empties its battery. The request itself must therefore be authenticated, with a cheap MAC, and carry a counter so that it cannot be replayed.

## Groups and swarms
A thousand sensors cannot all be queried one at a time. In collective schemes, a node checks its neighbours and passes on one combined result. That is efficient. The price is precision: "one of the group is bad" may be all you learn, and a physically opened node can lie for its branch.

## The link with PUFs
A PUF can supply the attestation key, so that no key is stored when the power is off. It does not replace the root of trust: the malware must still not be able to ask the PUF. The access control is in the hardware around it.

> Evidence is only as good as the independence of the part that measures from the part that is measured.

## Exercise
A verifier checks 10,000 sensors once an hour. The nonces are 16 bits.

1. An attacker records reports with their nonces from one clean sensor for a year, one each hour. How many of the possible nonces does that cover, approximately?
2. After compromising the sensor, how likely can the attacker answer the next request with a recording?
3. What nonce length would you choose, and why?

## Solution
1. 8,760 requests from 65,536 values. Few repeat, so about 65,536 × (1 − e^{−0.134}) ≈ 8,200 different nonces, 12.5 %.
2. About 12.5 % for each request. After one failure the verifier could react, but over a few thousand sensors many would pass.
3. 128 bits. With random nonces, a repeat becomes likely only after about 2^{64} requests. The extra 14 bytes cost nothing compared with the signature.
