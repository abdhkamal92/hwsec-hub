A secure element is a computer that expects to be attacked in the hand of its owner. This reading shows what its certificate covers, how it is used well, and how good hardware is wasted by a bad key plan.

## What is inside
A small processor with its own memory, sensors, a shield, encrypted buses and masked cryptography. It speaks through a narrow interface, usually ISO 7816, SPI or I²C. The narrow interface is part of the protection: few commands can be reviewed.

Certification to Common Criteria with EAL5+ or 6+ and AVA_VAN.5 means that a laboratory attacked the chip with a high attack potential and documented equipment. It is a strong statement about a *particular version*, in a *particular configuration*, following the guidance document. If the application ignores the guidance, the certificate says nothing.

## Certified and still vulnerable
In 2024 the EUCLEAK work showed that a widely used cryptographic library in certified chips had a leak. The modular inversion for ECDSA was not constant-time. An antenna over the chip and some minutes of recording were enough to obtain the key, after which considerable mathematics followed. The library had passed many evaluations over some fourteen years.

The correct conclusion is not that certificates are useless. The attack required physical access, expensive equipment and expertise, so the bar was high. But a certificate is a statement about the knowledge of the time, and there must be a plan for the day when it no longer holds: key replacement, a software update for the library, and a list of the affected devices.

## The key plan matters more
| Plan | Cost of one broken element |
| The same key in all | all devices |
| Key per device, derived from a master in the server | one device |
| Key pair per device, generated inside | one device, and the server knows no secrets |

Derivation: K_{device} = KDF(K_{master}, serial number). It is simple, but *the master must never be in a device*. If a reader needs to check cards offline, it needs the master, and then the reader must contain a secure element too.

## Connecting it to the processor
An element that answers "yes" over I²C can be replaced by a wire that says "yes". Two rules:

1. The channel must be authenticated and encrypted, with a key that was paired in production.
2. The result must be *useful*, not a yes or no. The element should release a key that decrypts the application, rather than a bit that a glitch in the processor can skip.

## Phones and cards
In a payment phone, the element holds the card's token. The processor shows the image and forwards messages. Even malware with full rights gets no key. It can however try to *trigger* a payment, which is why the confirmation (fingerprint, double click) must reach the element on a path that software cannot imitate.

> Good hardware raises the cost of opening one device. The key plan decides what the attacker finds in it.

## Exercise
Opening a secure element costs 50,000 euros and one month. A lock maker sells 200,000 locks, each protecting goods of about 500 euros.

1. All locks have the same key. Is the attack worthwhile?
2. Each lock has its own key. And now?
3. The server derives the keys from a master key in a file. What does the attacker do?

## Solution
1. Yes. 50,000 euros open 200,000 locks: 0.25 euros per lock.
2. No. 50,000 euros against 500 per lock.
3. They ignore the element and attack the server. The master belongs in an HSM, and the derivation is done there. A chain of protection is as strong as the cheapest place where the same secret exists.
