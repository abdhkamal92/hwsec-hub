Passkeys look simple to the user, and their security rests on a few exact details. Here is what is signed, what the server must check, and which parts of the promise depend on hardware.

## Why a typed code cannot be saved
Six digits from an app are `HMAC(secret, floor(time / 30))`, cut to six digits. The mathematics is fine. The trouble is the channel: a person reads the code and types it wherever they are asked to. A relay site forwards it within the validity window, and the bank sees a correct code from a correct user. Shortening the window does not help, because the relay takes less than a second.

There is also a weakness on the server side. The app and the server share *the same* secret, so a stolen server database lets the thief generate everybody's codes. Public-key methods remove both problems.

## What happens in a passkey login
There are three players: the site (called the relying party), the browser, and the authenticator that holds the key.

1. At registration the authenticator makes a key pair for that site's identifier, for example `bank.example`. The site stores the public key and a credential ID.
2. At login the site sends a fresh random challenge.
3. The browser builds a small record holding the challenge and the **origin it is really connected to**, and hashes it.
4. The authenticator checks the user (finger, face or PIN) and signs its own data together with that hash. Its data contains a hash of the site identifier, flags such as "user present" and "user verified", and a counter.

A phishing page at `bank-login.example` fails twice. The browser will not offer a key that belongs to `bank.example`, and if a signature were made, the wrong origin would be inside it. The user's attention plays no part.

## What the server must check
The protocol is only as good as the check. A server that verifies the signature but skips the rest throws the protection away.

- The challenge is the one it sent, and it is used once.
- The origin is exactly its own.
- The hash of the site identifier matches.
- The "user verified" flag is set, if the policy asks for it.
- The signature verifies under the stored public key for this account.

The counter was meant to reveal cloned keys. Synced passkeys usually report zero, so it is a hint at best.

## Two kinds of keys, two threat models
| | Synced passkey | Device-bound key |
| Where the private key lives | in every device of the account, encrypted in transit | in one secure element or token |
| Lost device | nothing is lost | needs a second registered key |
| Weakest point | the cloud account and its recovery | physical attacks on the token |
| Good for | the public, most staff | administrators, signing, payments |

Attestation lets a company tell them apart. During registration the token can prove its model with a certificate from its maker. That is useful inside a company, and a privacy question on the public web, so consumer sites normally do not ask for it.

## The hardware underneath
The claim "the key cannot be copied" is a statement about a chip. In 2024 the EUCLEAK work showed a side channel in the ECDSA code of a widely used Infineon library: with physical access, an opened token, laboratory equipment and the user's PIN or cooperation where required, researchers recovered the private key. It did not break FIDO, and phishing resistance stayed intact. It did show that "cannot be copied" always means "cannot be copied by an attacker with this budget".

> Phishing resistance comes from the origin inside the signature. Clone resistance comes from the chip. They are separate promises, and you should test them separately.

## The way around: recovery
Attackers moved from the login to the recovery path: the help desk, the SMS fallback, the "add a new device" page, and the session cookie issued after a perfect login. When you review a deployment, list *every* way to obtain a session and mark the weakest. A passkey next to an SMS fallback has the strength of SMS.

## Exercise
A company turns on passkeys. The server checks the signature and the account's public key, but a developer removed the origin check because "it failed in the test environment".

1. The browser still refuses to use the key on another domain. Is there any attacker who now wins?
2. Name one other check whose removal would allow a replay.

## Solution
1. Yes. The browser's check protects a user with an honest browser on an unrelated domain. The missing server check matters when the origin is *related*: a key scoped to `company.example` may be used from any of its subdomains. An attacker who controls one forgotten subdomain, such as an old marketing page, can request a real signature there, and the server no longer notices that the origin is wrong. A server check also covers bugs in clients.
2. The challenge. If the server does not insist on its own fresh challenge, used once, a recorded response works again. This is the freshness property of lesson 1.2.
