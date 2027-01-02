This lesson needs no background in security. It uses one product, a smart door lock, and walks from "what are we protecting?" to requirements a test can check. The lock and its numbers are invented for teaching.

## Start from zero
**What it is.** *Security by design* means deciding what must be protected, from whom, and how, while the product is still a drawing. Adding protection after release is possible, but the expensive choices (which chip, which ports, where the key lives) are already frozen.

**Analogy.** Moving a door on a house plan takes one line. Moving it after the house is built means breaking a wall. *Where the analogy breaks:* a house has one owner watching it, while a product is copied thousands of times, and an attacker can buy one and study it at leisure.

**Four words used all through this module**

| Word | Meaning | On the lock |
|---|---|---|
| Asset | something of value to protect | the secret key, the entry log, being able to get in |
| Threat | a bad thing that could happen to an asset | someone copies the key |
| Vulnerability | a weakness that makes the threat possible | a debug port left open |
| Control (mitigation) | what reduces the danger | the port is locked at the factory |

A *debug port* is a connector engineers use during development to stop the processor and read its memory.

## Step 1: draw the architecture
List the parts and who talks to whom: the owner's phone, a server on the internet, the lock. Each arrow is a *data flow*. Then draw *trust boundaries*: lines between a zone you trust and one you do not. The link from the internet to the lock crosses one, and so does anyone touching the board. Data that crosses a boundary must be checked: who sent it, was it changed, and is this sender allowed to ask for it.

## Step 2: threat modeling
Threat modeling is four questions:

1. What are we building?
2. What can go wrong?
3. What will we do about it?
4. Did we do a good enough job?

For question 2, **STRIDE** is a checklist of six kinds of threat, each breaking one property:

| Kind | Breaks | Example on the lock |
|---|---|---|
| Spoofing | authentication (who you are) | a strange phone poses as the owner |
| Tampering | integrity (unchanged) | firmware is modified |
| Repudiation | accountability | no record shows who opened the door |
| Information disclosure | confidentiality (secrecy) | the key leaks |
| Denial of service | availability | the owner cannot get in |
| Elevation of privilege | authorization (what you may do) | a one-day guest becomes admin |

Apply the six to every part and every arrow.

## Step 3: risk
A *risk* combines **likelihood** (how probable) and **impact** (how much harm). NIST SP 800-30 describes risk assessment along these two lines. A simple high/medium/low grade is enough to start:

| Threat (invented) | Likelihood | Impact | Order |
|---|---|---|---|
| Key read through an open debug port | high: a screwdriver and a cheap adapter | high: the door opens | first |
| Old log read with a costly lab | low | low | last |

The grades are judgements, not measurements. Their value is that the reasoning is written down and can be challenged.

For each risk choose one: **mitigate** (add a control), **eliminate** (remove the feature), **transfer** (contract or insurance, which moves who pays and does not make the attack harder), or **accept** (and record who agreed).

## Step 4: security requirements
A requirement must be something a test can decide. "The lock shall be secure" cannot be tested. These can:

- The lock shall install a firmware update only if its signature verifies.
- The lock shall refuse PIN entry for one minute after five wrong attempts.
- The debug port shall be disabled before a unit leaves the factory.

Link each requirement to the threat that produced it and to the test that proves it. This is *traceability*: a requirement without a test is a wish. NIST SP 800-160 treats security this way, as part of systems engineering from the start.

## Design principles
- **Least privilege:** each part gets only the rights it needs.
- **Fail-safe default:** on any doubt or error, refuse.
- **Defence in depth:** more than one barrier.
- **Simplicity:** what is small can be reviewed.

## Limits
A threat model rests on assumptions, such as "nobody will open the case". If one is wrong, the conclusions built on it fall. Write assumptions down, and revisit the model when a part or connection is added. A model also finds only what its authors can imagine, so testing is still needed (next lesson and 17.4).

## Exercise
Take a home Wi-Fi router.

1. Name three assets.
2. Give one threat for each of: Spoofing, Denial of service, Elevation of privilege.
3. Rewrite "the router must have strong login security" as a testable requirement.

## Solution
1. For example: the Wi-Fi password, the administrator account, the traffic passing through, the firmware.
2. For example: a fake access point with the same network name; flooding so that it stops answering; a guest device reaching the administration page and gaining control.
3. For example: "The router shall require the user to set a new administrator password before first use, and shall block login for one minute after five failures." Both parts can be tried.

## Sources
- NIST SP 800-30 Rev. 1, Guide for Conducting Risk Assessments.
- NIST SP 800-160 Vol. 1 Rev. 1, Engineering Trustworthy Secure Systems.
- OWASP Threat Modeling Cheat Sheet.
