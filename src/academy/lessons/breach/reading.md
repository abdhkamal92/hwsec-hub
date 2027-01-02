The video told one breach as a story. This reading gives you the working tools behind it: the exact job of TLS and firewalls, the mathematics of alarms, and a response plan that you can write down.

## The chain, and where it breaks
| Stage | What the attacker needs | What stops or shows it |
| Entry | one click, one unpatched service, one password | passkeys, patching what faces the internet |
| Foothold | code that survives a restart | application allow-lists, endpoint monitoring |
| Call home | an outbound path | outbound filtering, DNS logs |
| Escalation | administrator credentials | separate admin accounts, credential isolation |
| Movement | reachable neighbours | segmentation, no shared local passwords |
| Theft | time and bandwidth | alerts on unusual outbound volume |
| Impact | reachable backups | an offline or immutable copy |

The defender has a real advantage here: the attacker must succeed at every stage, and each stage makes noise. The attacker's advantage is that entry only has to work once. With a click rate of 1 % and 500 employees, the chance that nobody clicks is 0.99^{500}, about 0.7 %. Plan for the click.

## What TLS proves, exactly
A TLS 1.3 handshake does three things. An ephemeral Diffie–Hellman exchange creates fresh keys, so recorded traffic stays safe even if the server's long-term key leaks later (forward secrecy). A certificate and a signature prove that the server holds the private key for that name. AEAD encryption then protects every record.

It does *not* prove that the site is honest, that the server is uncompromised, or that the user meant that name. It also hides the attacker's traffic as well as yours. Some information stays visible: addresses, sizes, timing, and usually the server name. Defenders use exactly that metadata to spot a machine that calls the same new domain every 60 seconds.

Trust hangs on certificate authorities. Certificate Transparency publishes the certificates of publicly trusted authorities in append-only logs, built on the Merkle tree of lesson 8.3, so that a domain owner can notice a certificate nobody asked for.

## Alarms and base rates
Suppose a detector finds 99 % of attacks and raises a false alarm on 0.1 % of normal events. There are a million events a day, and 10 are real.

- True alarms: 9.9
- False alarms: 0.001 × 999,990, about 1,000
- The chance that an alarm is real: 9.9 / 1,010, about **1 %**

The detector is not bad. The event is rare. That is the base-rate problem, and there are three honest ways out: reduce false alarms, combine weak signals (a new country *and* a new device *and* an unusual hour), or watch things that have no innocent explanation. A fake administrator account that nobody uses, called a honeytoken, is a perfect alarm: its base rate of normal use is zero.

## The plan, on one page
NIST's SP 800-61 Revision 3 ties incident response to everyday risk management. A usable plan answers these questions before anything happens.

1. **Who decides** to disconnect production, at three in the morning, without asking further?
2. **How do we talk** when e-mail and chat are compromised? A phone tree on paper is fine.
3. **What do we preserve?** Memory first, then disk, then logs. A switched-off machine loses its memory, which may hold the encryption key.
4. **What do we contain?** Isolate from the network and keep the power on. Disable accounts and end their sessions.
5. **When is it clean?** Rebuild from known media. Rotate every credential that touched a compromised machine.
6. **Whom must we notify, and by when?** Laws often count in hours.
7. **What did we learn?** Describe conditions, not culprits.

Two recovery numbers drive the budget. The *recovery point* is how much data you may lose, and it sets how often you copy. The *recovery time* is how long you may be down, and it sets how fast you must restore. Most companies discover their real recovery time during the incident. Measure it in a drill.

> A backup is a claim. A restore test is evidence.

## Below the operating system
If the attacker wrote to firmware, a clean disk does not help. The implants LoJax and BlackLotus showed two different routes: writing into the board's flash, and subverting the boot chain. Defence means verified boot from an immutable root, protection of the flash against writing, and remote attestation that reports what really started. A machine that cannot prove its boot state should be treated as unknown, not as clean.

## Exercise
Your detector flags logins at unusual hours. It sees 20,000 logins a day, 2 of which are attacks. It catches both, and flags 1 % of normal logins.

1. How many alarms a day, and what share is real?
2. You add a second, independent signal, "new device", which is true for all attacks and for 2 % of normal logins. You alarm only when both are true. Repeat.
3. What hidden assumption makes the second result optimistic?

## Solution
1. About 200 false alarms and 2 real ones: **202 alarms, 1 % real**.
2. False: 20,000 × 0.01 × 0.02 = 4. Real: 2. So **6 alarms a day, 33 % real**. One analyst can handle that.
3. *Independence*. Somebody who travels logs in from a new device *and* at a strange hour. The two signals are correlated, so the real false-alarm count is above 4. Measure the joint rate on your own logs instead of multiplying.
