This reading builds on lesson 1.1: you know what a packet, a port and a DNS answer are, and that any machine on the path may be hostile. Here you see how two programs that have never met protect their conversation across such a path.

## Start from zero
**What and why.** Your browser and a server need to talk. **HTTP** is the language they speak. It was written as plain text, so anyone carrying your packets could read it. **TLS** is the protection wrapped around it, and HTTP inside TLS is called **HTTPS**.

**An analogy.** HTTP is writing on postcards. TLS puts them in a locked box whose key only you and the other side have, and first checks the other side's identity card. *Where the analogy breaks:* the two sides have never met and have no shared key. They have to create one while others listen.

**How it works, step by step.**
1. The browser says hello and offers half of a key agreement.
2. The server answers with its half, plus a **certificate** (a signed statement that a public key belongs to a name).
3. The server **signs** the conversation, which proves it owns the key in the certificate.
4. Both sides compute the same secret key.
5. From then on, everything is encrypted with it.

**The tools.** A **symmetric key** is one secret that both locks and unlocks. A **public and private key** are a pair: the public half is shown to everyone, the private half never leaves its owner. A **digital signature** is made with the private half and checked with the public half.

**Words used in this lesson.**
| Word | Meaning |
| Request, response | the question the browser sends and the answer it gets |
| Method | what the request wants to do: GET reads, POST sends |
| Status code | a number summarising the answer: 200 done, 404 not found |
| Header | a line of extra information with a request or response |
| Cookie | a small value the site asks the browser to send back later |
| Certificate (X.509) | name + public key + dates, signed by an issuer |
| Certificate authority (CA) | an organisation whose signature your device accepts |
| Root store | the list of authorities your system trusts |
| Diffie–Hellman (DH) | a way to agree a secret over a line others can read |
| AEAD | encryption that also detects any change |
| HSTS | a site telling the browser to use only HTTPS for it |

## HTTP: the conversation itself
The web runs on **HTTP**, a request and a response. A request names a method (GET to read, POST to send), a path, and headers such as `Host` and `Cookie`. A response carries a status code (200 success, 301 moved, 403 forbidden, 404 not found, 500 server error), headers and a body. HTTP has no memory of its own: each request stands alone, which is why lesson 0.5 needed sessions.

Plain HTTP protects nothing. Whoever forwards your packets can read the password and rewrite the page.

## TLS: three promises
**TLS** sits between HTTP and TCP and promises confidentiality, integrity and authentication of the server.

1. **Key agreement.** Both sides send a Diffie–Hellman value computed from a fresh secret. Both reach the same key; a listener cannot.
2. **Authentication.** DH alone does not say who answered. The server sends its **certificate** and signs the handshake with the matching private key.
3. **Records.** All further data is encrypted with an AEAD cipher (lesson 4.1), so a changed bit is rejected.

Because the DH secrets are thrown away afterwards, a server key stolen later does not open recorded traffic (**forward secrecy**).

## Certificates and the chain of trust
A certificate (format X.509) says: this public key belongs to these names, from this date to that date, and is signed by this issuer. Your operating system or browser ships a list of **root** authorities. A site certificate is usually signed by an **intermediate**, which a root signed. The browser checks every signature in the chain, the dates, the name against the address you asked for, and revocation where available.

Most certificates today are **domain validated**: an automatic test that the requester controls the name. That is exactly as much as the padlock means.

## Attack surfaces
| Weak point | Attack | Defence | Limit of the defence |
| The first visit over HTTP | keep the victim on HTTP (stripping) | HSTS, preload list | the first visit without preload stays open |
| The authority | mis-issued certificate | Certificate Transparency logs | detects after issuing, somebody must watch |
| The user | look-alike domain with a valid certificate | passkeys (lesson 0.3), reading the name | people do not read addresses |
| The device | rogue root installed | do not install unknown certificates, device management | malware with administrator rights can do it |
| The client code | certificate check disabled "for testing" | tests that expect failure with a bad certificate | only if the test exists |
| The endpoints | malware on either side | endpoint security (module 2) | TLS protects the wire, not the ends |

## Real systems
Your browser, app updates, cloud APIs and most device-to-cloud links use TLS. Company networks sometimes inspect traffic by installing their own root on company laptops: the same mechanism as the attack, used with the owner's authority. It is why you should know which roots your machine trusts.

For embedded devices, verifying a certificate needs a trustworthy clock, a root store, and a way to replace that store years later. Plan all three, or the product will either fail when a root expires or be shipped with checking turned off.

## Exercise
1. Open the certificate of a site you use. Write down the names it covers, the issuer and the expiry date.
2. A device's clock resets to 1970 after power loss. What happens to certificate checking, and what would you do?
3. A company proxy shows its own certificate for your bank. Which promise of TLS still holds, and between whom?
4. A colleague fixes a connection error with `verify=False`. What did they give up?

## Solution
1. In most browsers, click the icon by the address and open the certificate. The names are listed under **Subject Alternative Name**.
2. Every certificate looks **not yet valid** and is rejected. Get the time from a source you can authenticate or keep a battery-backed clock, and never solve it by ignoring dates.
3. Confidentiality and integrity hold **from you to the proxy**, and separately from the proxy to the bank. The proxy reads everything.
4. **Authentication**, and with it the other two against a man in the middle: the traffic is encrypted to whoever answers.
