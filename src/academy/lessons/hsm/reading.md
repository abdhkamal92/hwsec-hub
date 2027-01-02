A hardware security module guards the keys of a whole organisation. The cryptography in it is rarely the problem. This reading looks at the interface, the ceremony and the monitoring, which is where incidents happen.

## What makes it different
| | TPM | HSM |
| Serves | one machine | an organisation |
| Speed | some signatures per second | thousands and more per second |
| Reaction to opening | mostly passive | active: sensors and battery, keys erased |
| Administration | the owner | several people together |

FIPS 140-3 has four levels. Level 2 shows traces of opening. Level 3 resists it, erases keys and separates the interfaces. Level 4 also reacts to voltage and temperature outside of the range. The level says something about the *module*, and not about how you use it.

## The interface trap
PKCS#11 permits keys to be wrapped, that is, exported encrypted under another key. Attributes of the key decide what is allowed. Suppose a key K has the attributes *wrap* and *decrypt*:

```
1.  C = Wrap( K, secret key S )       permitted: S leaves encrypted
2.  S = Decrypt( K, C )               permitted: C is just some data
```

The attacker now has S in the clear, with two permitted commands. Nothing was broken. The rule that prevents it: a key must have *one* purpose, and the module must enforce that wrap and decrypt never meet in the same key, nor in two copies of it.

The method for finding such combinations is the one from lesson 8.1: model the commands as moves, and let a machine search for sequences.

## Who may do what
- **M of N.** The root key is divided among, for example, 5 cards, of which 3 are needed. With M = 1 any single person can steal it. With M = N one lost card is enough to lose it.
- **Ceremony.** Root keys are generated in front of witnesses, following a script, with a record.
- **Separation.** The administrator who grants rights should not be able to use keys.
- **Cloud HSM.** The question is not whether the hardware is certified, but who can grant access. Often it is the cloud account, and thus a password.

## Forty thousand signatures
The most common incident is not a stolen key. A server that is allowed to sign is compromised, and it signs what the attacker sends. The key never leaves the module, and that is no comfort: the signatures are valid.

What helps is a limit and a check of the content:

| Control | Effect |
| Rate limit, e.g. 500 per night | bounds the damage |
| Approval by a second person for critical types | stops silent use |
| Log outside of the attacker's reach | shows *what* was signed |
| Sign the full document, not a hash from outside | the module can check what it signs |

The last entries matter most after the incident. If the log contains only the number of operations, nobody knows which 40,000 documents are now in circulation, and the key must be revoked with everything it ever signed.

> An HSM prevents a key from being copied. It does not prevent it from being *used*.

## Exercise
A signing server normally makes 300 signatures per day, with a peak of 450.

1. Choose a limit per hour and per day, and explain it.
2. An attacker controls the server from 22:00 to 06:00. What is the maximum damage, with and without a limit, if the HSM can make 1,000 signatures per second?
3. Which control tells you afterwards what to revoke?

## Solution
1. For example 600 per day, about a third above the peak, and 100 per hour. An alarm already goes out at 80 % of it. A limit that is too tight will be switched off by the operators, which is worse than a generous one.
2. Without: 8 h × 3,600 × 1,000 = 28.8 million. With: at most 800. The period contains midnight, so if the daily limit resets then, two hours before it allow 200 and the hours after it allow 600. With a rolling 24-hour window instead, it is 600.
3. A log with the hash and the type of each document, written to a separate system that the server cannot change.
