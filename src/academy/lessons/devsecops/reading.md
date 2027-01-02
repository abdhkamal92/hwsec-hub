This lesson assumes no programming background. It starts with how software gets from a text file to a user, then shows where security checks fit and what each of them can and cannot find.

## Start from zero
**Source code** is the set of text files a programmer writes. A **build** turns them into something a machine can run. **Testing** runs it to see that it does what is wanted. **Deployment** puts it in front of users. **Version control** records every change, who made it and when, so that a change can be examined or undone.

In a team these steps run automatically on every change. The chain of automatic steps is a **pipeline**, usually called **CI/CD** (continuous integration and continuous delivery). **DevOps** is the practice of building and operating software as one job. **DevSecOps** puts security checks inside the same pipeline instead of leaving them to a review before release.

*Analogy:* a production line with inspection stations. *Where it breaks:* a factory inspects random manufacturing defects, while software faults are copied identically to every user, and someone is searching for them on purpose.

## Two mistakes worth knowing
**Apple "goto fail" (CVE-2014-1266).** A line `goto fail;` appeared twice. The indentation made the second one look as if it belonged to the `if` above it. It did not: it always ran, jumping past the signature check while the result still said "no error". Devices accepted forged servers. A warning for unreachable code, braces around every `if` body, or a test that expects a bad signature to be rejected could each have exposed it.

**Heartbleed (CVE-2014-0160), OpenSSL.** A peer could send a short "heartbeat" message and claim it was much longer. The server trusted the claimed length and replied with that much of its own memory, up to about 64 KB per request, which could include passwords and private keys. The missing step was one comparison between claimed and real length.

## Secure coding
- Treat all input from outside as hostile: check type, length and range.
- Prefer memory-safe languages where you can. They remove a whole class of errors such as reading past the end of a buffer.
- Keep data apart from commands (parameterised database queries).
- Make failure mean refusal.
- Never write passwords or keys into source code.

## The checks
| Check | How it works | Finds well | Misses or costs |
|---|---|---|---|
| Code review | a second person reads the change | logic and design mistakes | tires quickly on large changes |
| SAST (static) | a tool reads the code without running it | risky patterns, unreachable code | false positives; weak on design errors |
| DAST (dynamic) | a tool attacks the running program from outside | real behaviour and configuration | only what it reaches; does not name the line |
| Fuzzing | huge numbers of random or malformed inputs | crashes in parsers | needs time; deep states are hard to reach |
| Negative tests | assert that bad input is refused | missing checks | only the cases someone thought of |
| Secret scanning | searches the code for keys and passwords | accidental leaks | unusual formats |

A **security gate** stops a change when a serious problem is found. If it stops everything, people find ways around it, so severity levels and the handling of false positives are part of the design.

## NIST SSDF
NIST SP 800-218, the Secure Software Development Framework (version 1.1, 2022; a draft of version 1.2 has been public since December 2025), groups practices into four: **Prepare the Organization**, **Protect the Software**, **Produce Well-Secured Software**, and **Respond to Vulnerabilities**. The last one admits that bugs will be found after release: you need a way to receive reports and to ship fixes.

## For a chip designer
Lint is a cousin of SAST, random-stimulus simulation of fuzzing, and sign-off of a security gate. The comparison is rough: functional verification asks whether the design does what it should, security also asks what else it can be made to do.

## Limits
Passing every check means these checks found nothing. It does not show that no flaw exists.

## Exercise
```
if (user_len <= 32)
    copy(name, input, msg_len);
```
`name` holds 32 bytes, `user_len` is a number the client sent, and `msg_len` is the real size of the received data.

1. What is wrong?
2. Which of SAST, fuzzing and DAST has a chance to find it, and why?
3. Write one negative test.

## Solution
1. The check is on `user_len` (claimed by the client) but the copy uses `msg_len`. A client can claim 10 and send 500 bytes, overflowing `name`.
2. SAST may flag the unchecked copy length. Fuzzing with mismatched lengths is very likely to crash it. DAST can find it if it reaches this message and varies the length.
3. Send a message with `user_len` = 10 and 500 bytes of data; the program must reject it and keep running.

## Sources
- NIST SP 800-218, Secure Software Development Framework.
- D. A. Wheeler, "The Apple goto fail vulnerability: lessons learned".
- OWASP, Heartbleed Bug.
