Lesson 4.4 showed how a device produces evidence. This reading takes the other side. Who judges it, against what, and what happens then?

## The roles in RFC 9334
```
Attester  -- evidence -->  Verifier  -- result -->  Relying party
                              ^    ^
         reference values ----+    +---- endorsements
         (which hashes are good)         (which key belongs to genuine hardware)
```

**Endorsements** come from the maker of the chip: a certificate that says that the attestation key belongs to a genuine device. **Reference values** come from the maker of the software: the hashes of good versions. The **policy** comes from the operator: what is accepted, and with what consequence.

The relying party receives only a short, signed result. A charging station's back end needs to know "healthy, valid for 10 minutes", and not the hashes of 40 components.

## Two ways through
| Model | Path | Good when |
| Passport | the attester gets the result from the verifier and carries it | many relying parties, verifier not always reachable |
| Background check | the relying party forwards the evidence to the verifier | few relying parties, always online |

A passport must have an expiry date, and it must be bound to the holder's key. Otherwise a healthy device lends its passport to a sick one.

## Freshness
| Method | Advantage | Weakness |
| Nonce from the verifier | exact | a round trip |
| Timestamp | no round trip | needs a trusted clock in the device |
| Epoch number, distributed regularly | one message for all | as coarse as the epoch |

## The connection must be the same
The most frequent practical error: a device proves its health in one message, and then data flow over another connection. An attacker forwards the request for evidence to a healthy device and sends the data himself. The evidence must contain the public key of the *session*, so that the healthy state and the channel belong together.

## Decisions are not binary
A thousand chargers send evidence each night. After an update some have the old version, a few are offline, one has an unknown hash. If the policy knows only yes and no, either the operation stops or nobody looks any more. A staged plan:

1. **Known and current**: full access.
2. **Known and old**: access, plus an order to update within a period.
3. **Known and vulnerable**: only the update server is reachable.
4. **Unknown**: isolated, and a person looks at it.

Keep the evidence. When a hole becomes known next month, you will want to know which devices ran this version last week.

## Privacy
A unique attestation key identifies the device everywhere. For consumer products one uses a separate key per service, or group signatures, which prove "a genuine device" without saying which one.

> Evidence says what is. Reference values say what should be. Policy says what follows. If one of the three is missing, attestation is only a log entry.

## Exercise
A passport is valid for 24 hours. A device is compromised 30 minutes after it received one.

1. How long can the attacker use it at most?
2. The operator reduces the validity to 10 minutes, for 50,000 devices. How many verifications per second does the verifier need to handle?
3. Verification has an outage of one hour. What happens, and what do you plan for it?

## Solution
1. 23.5 hours.
2. 50,000/600 s = 83 per second. This is not much for a server.
3. After 10 minutes all devices lose access. Plan a second verifier, a random spread of renewals, and a decision in advance about which functions continue with an expired passport, for example charging at reduced power but no payment.
