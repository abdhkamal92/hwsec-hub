This short introduction gives you the vocabulary that every later lesson assumes. No security background is needed.

## Three properties: the CIA triad
- **Confidentiality**: information reaches only those who should have it. Broken by a stolen laptop with a readable disk.
- **Integrity**: information and systems are not changed without detection. Broken by a silently edited measurement file.
- **Availability**: the system works when needed. Broken by a failed disk on submission day, or by ransomware.

Later lessons add others, such as authenticity (who sent it) and freshness (is it new). Lesson 3.2 treats seven of them on one message.

## Attack surface
The **attack surface** is every point where someone can interact with a system: open ports, login forms, files it opens, USB sockets, radio links, update mechanisms, administrators and users. Each new feature adds to it. Reducing it (switching off what is not used) is usually the cheapest defence there is.

## Trust boundaries
Draw your system as boxes and arrows. Wherever data moves from a part you trust less into a part you trust more, draw a line. That line is a **trust boundary**, and it is where the checks belong: who is sending (authentication), may they do this (authorization), and is the data well formed (validation).

## A first threat model
Four questions, from the OWASP threat modelling guidance, in plain words:

1. What are we building?
2. What can go wrong?
3. What are we going to do about it?
4. Did we do a good job?

For a home file server:

| Item | Content |
| Assets | research drafts, measurement data, your accounts |
| Likely attackers | automatic scanners, someone on the same Wi-Fi, a thief with the laptop |
| What can go wrong | weak password, exposed port, malicious attachment, disk failure |
| Decisions | no exposed port, VPN and SSH keys, disk encryption, a backup that is disconnected |
| Accepted | a well-funded state attacker is not defended against |

Saying what you **accept** is part of the model. Lesson 3.3 builds the same idea into a method for chips.

## Risk, roughly
Order the work by how likely a thing is and how much damage it does. The product is a guide for ranking, not a measurement: you rarely know either number precisely. A dead disk is likely and costly, so the backup comes before anything elaborate.

## Exercise
1. For each case name the property mainly broken: (a) exam questions appear online; (b) a grade is changed in the database; (c) the university portal is down on registration day.
2. List five items of the attack surface of your phone.
3. A sensor sends readings to a server, which stores them and shows them on a web page. Mark the trust boundaries.
4. Write the four answers, one line each, for your own laptop.

## Solution
1. (a) **Confidentiality**; (b) **integrity**; (c) **availability**.
2. For example: apps you install, text messages and links, Wi-Fi and Bluetooth, the USB port, the lock screen.
3. Between **sensor and server** (the network), between the server's input code and its **database**, and between the web page's **user** and the server.
4. Any honest answer is good if it names an **asset**, a realistic **attacker**, one **decision** and how you would **check** it.
