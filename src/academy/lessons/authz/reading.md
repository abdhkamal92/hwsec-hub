Authentication fails loudly and authorization fails silently: the wrong person receives a perfectly normal page. This reading gives you a precise vocabulary, compares the models, and connects each to a piece of hardware.

## The reference monitor
A decision has three inputs: a **subject**, an **action** and an **object**. The component that decides is called the reference monitor, and since 1972 three properties have been asked of it.

1. It is **always invoked**. No path to the object avoids it.
2. It is **tamper-proof**. Subjects cannot change it or its rules.
3. It is **small enough to verify**.

These are testable. On the web, "always invoked" fails when one forgotten API route skips the check. In a chip, the memory management unit is a reference monitor for the CPU, and the property fails when a DMA engine reaches memory without passing through it.

## Lists and capabilities
Take Lampson's access matrix: subjects as rows, objects as columns, rights in the cells.

- Stored **by column** it becomes an access control list. It answers "who can touch this file?" at once. Removing a person means visiting every object.
- Stored **by row** it becomes capabilities: unforgeable references that carry the right with them. It answers "what can this person do?" at once. Taking a right back is the hard part.

The difference is more than storage. With a list, the program *names* an object and the system looks up the *ambient* rights of whoever runs. With a capability, naming and right are the same thing. That removes the confused deputy: the client hands the print service a capability for the client's own file, and the service has no other way to reach any file on the client's behalf. CHERI processors bring this idea to every pointer (lesson 10.3).

## Roles, attributes, relationships
| Model | The rule looks like | Strength | Weakness |
| RBAC | accountants may read payroll | easy to review | role explosion, forgotten roles |
| ABAC | allow if department matches and device is healthy | fine-grained | hard to answer "who can see this?" |
| Relationship-based | allow if the user is an owner of the parent folder | fits sharing | needs a graph service |

A practical combination is roles for the coarse shape and a few attributes for the exceptions. Keep the policy in one place, versioned and tested like code. Write *negative* tests: for each role, list what must be refused. Teams test that Nadia can read payroll and forget to test that the receptionist cannot.

## The most common hole
Broken object-level authorization is the invoice example. The request `GET /invoice/501` is authenticated and the server returns the row without asking whose it is. Random identifiers make guessing harder and do not fix it, because identifiers leak in links, logs and e-mails.

The robust fix puts ownership into the query itself:

```
SELECT * FROM invoices WHERE id = ? AND owner = ?
```

Then forgetting the check returns nothing, instead of returning everything. This is *fail closed*, expressed in one line.

## Least privilege as damage control
Imagine that each account is stolen with a small probability p per year. The expected loss is p times what the account can reach. You rarely control p well. You do control the reach. That is why the first review question is "what does the attacker get with this account?" rather than "do we trust this person?".

Three practices follow from it.

- **Just-in-time rights**: administrator access is granted for an hour, for a reason, and expires by itself.
- **Separation of duties**: whoever creates a supplier may not also approve its payments.
- **Break glass**: an emergency path exists, is loud, and is reviewed afterwards. Without it people build quiet workarounds.

## Down in the silicon
| Software idea | Hardware counterpart |
| Roles | privilege levels: user, supervisor, machine, secure world |
| Access list | page-table bits (R, W, X) and the memory protection unit |
| Policy at each door | bus firewalls that see the initiator's ID |
| Confused deputy | a DMA engine used by code that lacks the right |
| Deny by default | unmapped or undefined addresses return an error, not data |

An SoC review is therefore an authorization review. For each master and each slave, ask what the master can reach, who configures the rule, and whether the configuration is locked after boot.

> An authorization bug never shows up in a demo. It appears only when somebody asks for something they should not have, so somebody on your side has to ask first.

## Exercise
A clinic app has three roles. A doctor may read files of patients assigned to them. An emergency override opens any file, with a written reason and a review on the next day. An attacker steals one doctor's session and downloads files at 100 per minute.

1. The doctor has 80 patients and the clinic has 40,000. What does the attacker get without the override?
2. And if the override has no limit?
3. Add one rule that keeps the emergency useful and the theft small.

## Solution
1. At most **80 files**. The assignment rule is the wall.
2. All **40,000**, in 400 minutes, which is under seven hours: one night, before anyone reviews the log.
3. Limit the *rate*: for example three overrides per hour, each asking for fresh proof with a passkey, and an immediate alert to a supervisor at the second one. A real emergency needs one file, not thousands. Review the next day is detection. A rate limit is prevention.
