This reading builds on lesson 1.4 (the web) and lesson 0.4 (sessions and tokens). APIs are where applications, devices and services actually talk.

## What an API is
An **application programming interface** is a contract between programs: these requests exist, with these fields, giving these answers. A web API commonly follows **REST** conventions: a path names a thing, a method names the action, and data travels as **JSON**. Status codes matter: 401 means not authenticated, 403 means authenticated but not allowed.

The website, the phone app and the sensor usually call the same API. The screen is one client among many, and an attacker writes their own.

## Knowing the caller
| Method | What it is | Strength | Weakness |
| API key | a long static secret | simple | rarely expires; leaks from code and apps |
| Session cookie | reference to server state | easy to revoke | made for browsers |
| JWT access token | signed claims: who, for whom, until when | no lookup needed | readable; hard to revoke before expiry |
| Mutual TLS | each client has a certificate | strong device identity | certificates must be issued and renewed |

A JWT must be checked for signature (with an algorithm the server chose), expiry, issuer and audience. **OAuth 2.0** lets a user grant another application a limited right (a scope) without handing over the password.

## The flaws that matter (OWASP API Security Top 10, 2023)
- **Broken object level authorization**: the identifier of another user's object is accepted. First on the list.
- **Broken object property level authorization**: the client reads or writes fields it should not, such as `role` (mass assignment).
- **Unrestricted resource consumption**: no limits on rate, size or cost.
- **Improper inventory management**: old versions and test hosts still answer.

## Defences and their limits
A **gateway** can terminate TLS, verify tokens, limit rates and log. It cannot know that invoice 1042 belongs to someone else: **object ownership** is checked in the application. Accept only listed fields. Return only needed fields. Keep an inventory of every published endpoint. Put details of errors in logs, not replies.

## IoT
Give every device its **own** identity (key or certificate), allow it only its own data, and be able to revoke one device without touching the rest. A shared key compiled into all firmware images is one extraction away from worthless.

## Exercise
1. `GET /users/17/reports` returns reports. Write the check the server must make.
2. Your mobile app contains a key for a paid AI service. What can go wrong, and what is the better design?
3. A six-digit reset code, no limit, 50 tries a second. How long to try half of the codes?
4. A JWT is valid for 30 days. A phone is stolen on day 2. What are your options?

## Solution
1. The caller is authenticated **and** is user 17, or holds a role that may read user 17's reports. Otherwise **403**.
2. Anyone can extract the key and **spend your money**. Keep the key on **your server**, which authenticates the user, applies limits and calls the service.
3. Half of 1,000,000 is 500,000; at 50 a second that is 10,000 s, about **2.8 hours**.
4. Keep a **deny list** of revoked tokens or sessions until they expire, or move to **short-lived** access tokens with a revocable refresh token.
