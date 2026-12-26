After login, the session is the identity. The video showed how it is stolen. Here we look at what each protection exactly stops, how the modern sign-in flow works step by step, and how a hardware key can make a stolen token worthless.

## Two designs for one job
| | Random identifier | Signed token (such as a JWT) |
| What the browser holds | a meaningless number | a statement with a signature |
| Where the truth lives | a table on the server | inside the token |
| Checking it | a database lookup | a signature check, no lookup |
| Ending it early | delete the row | hard, needs a deny list or a short life |
| Typical mistake | predictable numbers | accepting the wrong algorithm or skipping claims |

An identifier needs at least 128 bits from a cryptographic generator. With 2^{128} values and a million live sessions (2^{20}), a guess succeeds with probability 2^{−108}.

A signed token needs a stricter reader. The server must fix the algorithm itself rather than believe the header of the token, and must check the issuer, the audience, the expiry time and the signature. Early libraries accepted `alg: none`, or let an attacker use the public RSA key as an HMAC secret. Both mistakes come from letting the *message* choose how it is verified, a pattern that appears again in secure boot.

## What each cookie flag stops
- `Secure`: the cookie is never sent over plain HTTP. Stops a listener on the network.
- `HttpOnly`: page scripts cannot read it. Stops theft by XSS. It does not stop a script from *using* the session while the page is open.
- `SameSite=Lax` or `Strict`: the cookie is not attached to most requests that other sites start. Stops cross-site request forgery, not same-site attacks.
- A `__Host-` name prefix: the browser insists on `Secure`, on path `/`, and on no domain attribute, so a hostile subdomain cannot plant a cookie.

None of these helps against malware that copies the browser's cookie store. That is the infostealer trade, and it is the reason for the last section.

One more classic mistake is *session fixation*: the site keeps the same identifier before and after login, so an attacker who planted one beforehand now shares the session. Always issue a new identifier when the privilege changes.

## Signing in with another provider
The authorization code flow with PKCE runs like this.

1. The app makes a random `verifier` and sends the browser to the provider with `challenge = SHA-256(verifier)` and a random `state`.
2. The user logs in on the provider's own page and consents.
3. The provider sends the browser back to a **pre-registered** address with a one-time `code`.
4. The app sends `code` and `verifier` directly to the provider. The provider hashes the verifier, compares, and returns the tokens.

Each piece has one job. `state` ties the answer to the browser that asked. The exact match on the return address stops the code from being delivered elsewhere. PKCE makes a stolen code useless without the verifier. The ID token, added by OpenID Connect, says *who* logged in, for *which* app. An access token only says what may be done. Using an access token as proof of identity is a well-known mistake: a token issued to one app could be replayed to another.

RFC 9700 collects the current advice: use the code flow with PKCE for every client, avoid the old implicit flow, and match return addresses exactly.

## Binding the token to a key
A bearer token is cash. To make it a cheque, tie it to a private key that the thief cannot copy.

- **mTLS binding**: the token contains the hash of the client's certificate.
- **DPoP**: each request carries a small signed proof with the method, the address and a time, made with a key whose hash is inside the token.

The protection is as strong as the storage of that key. In a file, malware copies both. In a TPM or a secure element, malware can use the key while it runs on that machine but cannot take it away. The attack shrinks from "forever, from anywhere" to "now, from here", and that is a large gain.

> Ask two questions about any session: how long does a stolen copy work, and from where? Good design makes both answers small.

## Kerberos in one paragraph
Kerberos solves the same problem with symmetric keys only. The central server gives you a ticket encrypted under *the service's* key, which you cannot read but can deliver, plus a session key for you. The service decrypts the ticket and learns the same session key. The well-known attack follows from the design: whoever steals the central ticket key (`krbtgt`) can forge any ticket for any user, a "golden ticket". The whole trust of a company rests in that one key, so it belongs behind hardware.

## Exercise
A site uses signed tokens that live for 24 hours. An employee is dismissed at 10:00 and the account is disabled in the database at once.

1. Until when could the employee still use the service?
2. The team shortens access tokens to 5 minutes, with a refresh token of 30 days that is checked against the database. Answer again.
3. What load does this add for 10,000 active users?

## Solution
1. Until the token expires, up to **24 hours later**. The signature stays valid and nobody asks the database.
2. The next refresh fails, so at most **5 minutes**.
3. Each user refreshes every 300 seconds: 10,000 / 300 is about **33 database checks per second**, small compared with checking every single request. The token life is simply a dial between load and reaction time.
