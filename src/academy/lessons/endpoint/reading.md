This reading assumes you know what a process, an owner and the kernel are (lesson 2.1) but nothing about malware or the tools that fight it.

## Start from zero
This part explains the normal machine before anything attacks it.

**What an endpoint is.** The device at an end of a network connection: a laptop, a phone, a server, the computer beside an instrument. Routers and cables carry data; endpoints use it.

**Why it matters.** To use data a machine has to decrypt it. Encryption protects the road, so the two ends are where the content is readable.

**What normally happens when you open a file.**
1. A file is only bytes on the disk. It cannot act by itself.
2. You double-click. The system chooses a program from the file type.
3. It starts that program as a new process **owned by your account**.
4. The program reads the bytes and interprets them: letters, pictures, sometimes **macros** (small programs inside the document).
5. The program may start other programs, write files and open network connections, all with your rights.

**Accounts.** An **ordinary user** can change their own files. An **administrator** (on Linux, **root**) can change the system, install drivers and switch off protections. A program gets the rights of the account that runs it.

**An everyday analogy.** A program is like an assistant who follows written instructions exactly and carries your office keys. Hand the assistant a forged instruction and the keys are used by somebody else. The analogy breaks because a human might find an instruction strange; a program does not judge.

**Where trouble enters, then.** Every step above is normal. An attack only needs one of them to be steered: a misleading file, a macro, a flaw in the program that reads it.

| Word | Meaning |
| Endpoint | a device at the end of a connection |
| Malware | software that does what the owner does not want |
| Phishing | a message that tricks a person into an action |
| Macro | a small program stored in a document |
| Exploit | input or code that uses a flaw |
| Trojan | malware posing as something useful |
| Worm | malware that spreads by itself |
| Ransomware | malware that encrypts files and demands payment |
| Rootkit | malware that hides itself from inspection |
| Privilege escalation | gaining more rights than were given |
| Persistence | arranging to run again after a restart |
| Command and control | the attacker's channel to an infected machine |
| Signature | a recognisable mark of known malware |
| Heuristic | a rule of thumb about suspicious structure or behaviour |
| Antivirus | software that looks for malicious files |
| EDR | endpoint detection and response: records events, raises alerts, can isolate |
| Patch | an update that closes a flaw |
| PLC | programmable logic controller, the small computer that drives industrial equipment |
| USB | the common plug-in bus, here usually a memory stick |

## What an endpoint is
An **endpoint** is a machine that a person or a service works on: a laptop, a server, a lab computer. It is where data is decrypted and readable. A strong network protocol does not help if the attacker runs inside one of its two ends.

**Malware** is a program that does what the owner does not want. It is a normal process with somebody's rights.

| Name | Behaviour |
| Trojan | poses as something useful and waits to be run |
| Worm | spreads by itself, with nobody clicking |
| Ransomware | encrypts files and demands payment, often after copying them |
| Rootkit | changes the system so that inspection tools do not see it |

## The path of an intrusion
| Stage | What happens | A way to break it |
| Delivery | phishing, a cracked program, a USB stick, an exposed service, a poisoned update | filtering, updates, trusted sources only |
| Execution | code runs with the user's rights | allow list, blocked macros |
| Privilege escalation | a kernel or driver bug, a wrong setting, a false password box | patches, no daily administrator |
| Persistence | startup entry, service, scheduled task, account, firmware | monitoring, secure boot |
| Command and control | the infected machine calls out to the attacker | outgoing traffic filtering |
| Action | move to other machines, copy data, encrypt | separated networks, offline backups |

MITRE ATT&CK is a public catalogue of the techniques seen at each stage.

## How the defences work
**Antivirus** compares files with signatures of known malware. It is quick and rarely wrong about what it knows, and a repacked copy may pass. **Heuristics** judge the structure and behaviour of a file: they catch more and raise more false alarms.

**EDR** (endpoint detection and response) records process starts, file writes and connections, and looks at the chain. A word processor starting a shell that downloads a file and contacts an unknown address is suspicious although each step alone is normal. It can stop a process or isolate the machine.

## Limits
- Attackers use tools already on the system, so their work resembles administration.
- A signed but vulnerable driver can give kernel access, and from there the EDR agent can be disabled.
- An alert that nobody reads changes nothing.
- Signatures and allow lists do not help when the trusted vendor's own update is poisoned.

## Real cases
**WannaCry (May 2017)** spread as a worm through a flaw in Windows file sharing. Microsoft had released the patch (MS17-010) in March, about two months earlier.

**Stuxnet (found 2010)** reached isolated industrial networks on USB drives, used stolen code-signing certificates and altered the programs of Siemens PLCs. Isolation raises the cost of an attack; it does not make it impossible.

## In your lab
Instruments that run an old operating system often cannot be patched. Put them on their own network segment, control what reaches them, restrict USB ports, and keep the design data backed up in a place they cannot write to.

> Assume that one layer will fail. Arrange the others so that one failure is not the whole story.

## Exercise
On your own computer, or a machine you are allowed to inspect:

1. List what starts automatically (Startup apps and Task Scheduler on Windows; `systemctl list-unit-files --state=enabled` and `crontab -l` on Linux). Can you explain each entry?
2. Your backup disk is always plugged in. Ransomware runs under your account. What happens to the backup?
3. EDR reports: a spreadsheet started `powershell`, which connected to an unknown address. Give two actions, in order.

## Solution
1. The answer depends on the machine. An entry you cannot explain is worth looking up, not deleting blindly.
2. It can be encrypted too, since your account can write to it. Keep one copy detached or unchangeable.
3. First isolate the machine from the network (keeping it powered on preserves evidence in memory). Then investigate what ran and which accounts it could use, and change those passwords from a clean machine.
