A certificate is a precise statement about a precisely defined object. This reading helps you to read one, to compare the systems, and to plan the work before the tape-out.

## Read these five lines first
1. **Which object?** Chip version, firmware version, configuration.
2. **Against which attacker?** For Common Criteria: the class AVA_VAN.
3. **Under which assumptions?** "The environment protects the device physically" shifts the problem to you.
4. **Who tested?** Accredited laboratory, or the manufacturer.
5. **Until when?** Date, and what happens after an update.

## Three systems
| System | Object | Statement |
| Common Criteria | any product with a security target | EAL describes the *depth of the evaluation*, AVA_VAN the resistance |
| FIPS 140-3 | a cryptographic module | requirements in levels 1 to 4 |
| PSA Certified, SESIP | chips and platforms for the IoT | lighter, with levels |

**EAL is misunderstood.** EAL4 does not mean "more secure than EAL3". It means that more documents, tests and design details were examined. The attack resistance is in AVA_VAN.1 to 5. A smart card typically has EAL5+ with AVA_VAN.5: the plus stands for additional requirements.

**Dates.** FIPS 140-2 certificates were moved to the historical list in September 2026. New procurements need 140-3. In the EU, the EUCC scheme, based on Common Criteria, has issued certificates since 2025.

## Calculating the attack potential
In the Common Criteria for smart cards, a laboratory adds up points for time, expertise, knowledge of the design, number of samples, equipment, and open samples, separately for *finding* the attack and *repeating* it. Above a certain sum, the attack counts as out of reach for the claimed level.

The consequence for design: a countermeasure does not have to make the attack impossible. It has to increase the sum. Doubling the time brings few points. Requiring a laser *and* a needle at the same time brings many.

## Plan before the tape-out
| When | What |
| Concept | security target, choice of system and level |
| Architecture | list of assets, threats, countermeasures, assigned to modules |
| RTL | evidence: review, properties, leakage tests |
| Before tape-out | discussion with the laboratory, test modes, open samples |
| Silicon | own measurements first, then the laboratory |
| Afterwards | process for vulnerabilities, updates and re-assessment |

Documents that are written afterwards cost twice, since nobody remembers the reasons. And a finding in the laboratory may require a new mask set.

The *guidance* is part of the evaluated product. It says, for example, "check every signature twice". A customer who does not do so uses a certified chip in an uncertified manner.

## Composition
A product consists of a certified chip, a certified operating system and your application. Each certificate has conditions for the next layer. The composite evaluation checks whether these are fulfilled. The gaps are usually there, and not in the parts.

> A certificate answers the question that was asked. Read the question before you rely on the answer.

## Exercise
A supplier writes: "Our microcontroller is EAL4+ certified and therefore protected against side-channel attacks."

1. Which two pieces of information do you request?
2. The certificate is for firmware 2.1. You receive 2.4. What does that mean?
3. The guidance requires that keys are changed after 10,000 uses. Your application makes 50 operations per minute. What follows?

## Solution
1. The AVA_VAN component, and whether side channels belong to the threats in the security target. EAL4 normally includes AVA_VAN.3, which corresponds to an attacker with "enhanced-basic" potential.
2. Strictly speaking, 2.4 is not certified. Ask for the maintenance report or the re-assessment.
3. 10,000/50 = 200 minutes. You need a change of keys every 3.3 hours, thus a derivation as in lesson 12.1. Otherwise you leave the certified operation.
