This reading assumes no operations experience. It explains logs and monitoring, what happens when an alarm is real, how evidence is preserved and how a system comes back.

## Start from zero
A **log** is a record a program writes: time, who, what and the result. Operating systems, firewalls, applications and cloud accounts all keep logs. **Monitoring** means collecting them and watching for what should not happen.

Prevention fails sometimes. The work described here answers three questions: how do we notice, what do we do, and how do we recover.

## Logs that can be trusted
Send them at once to a separate store, so an intruder on one machine cannot rewrite its history. Synchronise clocks. Keep them longer than an intruder may stay unnoticed. Never write passwords or keys into them. NIST SP 800-92 is the classic guide.

## SIEM, EDR and alerts
A **SIEM** (security information and event management) collects logs, searches them and applies rules that relate events, such as many failed sign-ins followed by a success. **EDR** (endpoint detection and response) watches behaviour on a machine and can isolate it. Both raise alerts; too many false ones and people stop reading them.

## The incident
NIST SP 800-61r3 places incident response inside the Cybersecurity Framework: prepare (govern, identify, protect), then detect, respond and recover, and improve continuously. In practice: **detect and analyse**, **contain** (isolate the machine, disable the account), **eradicate** the cause, **recover** from a clean state, **review**.

Decide beforehand who leads, who may shut a service down, who talks to customers and which legal notification deadlines apply. Use a channel outside the affected system.

## Evidence
Collect the most volatile data first (RFC 3227): memory and network connections, then disk. Image the disk, compute a hash of the image, and record every hand that touches it (**chain of custody**). Pulling the power or reinstalling first destroys evidence. Sometimes stopping damage matters more than evidence; that is a decision, not a reflex.

## Backups and recovery
**3-2-1**: three copies, two kinds of media, one off site. Keep at least one offline or immutable, because ransomware goes after backups. Test restores. **RPO** is how much data may be lost; **RTO** is how long the service may be down. Restore from a point before the intrusion and replace secrets that the attacker could have read.

## References
- NIST SP 800-61r3: https://csrc.nist.gov/pubs/sp/800/61/r3/final
- NIST SP 800-92: https://csrc.nist.gov/pubs/sp/800/92/final
- RFC 3227: https://www.rfc-editor.org/rfc/rfc3227

## Exercise
Your server is backed up every night at 02:00. Logs are kept 14 days. On a Wednesday at 16:00 you find ransomware; the logs show the first strange sign-in 10 days earlier.
1. How much work is lost if you restore last night's copy, and why might you not want that copy?
2. What would have happened with 7 days of logs?
3. Write your first three actions.

## Solution
1. About 14 hours (02:00 to 16:00). The intruder was already inside, so last night's copy may contain the intruder's changes. A copy older than 10 days is cleaner, then reapply data carefully.
2. The first sign-in would already be deleted and the way in might stay unknown.
3. Isolate the machine from the network, preserve memory and logs, and tell the person who leads incidents through a channel outside that server.
