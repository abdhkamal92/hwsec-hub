This reading builds on lesson 1.1 (networks) and 1.2 (HTTP and TLS). It explains what runs where when you open a page, then the four families of flaw that matter most.

## Start from zero
**What and why.** A **website** is a program on someone else's computer that your browser talks to. It exists so that anyone can use a service without installing it.

**The three files a page is made of.** **HTML** says what is on the page. **CSS** says how it looks. **JavaScript** is a program that runs inside your browser and can change the page or send requests.

**An analogy.** The server is a restaurant kitchen, the browser is your table, the database is the storeroom. *Where the analogy breaks:* part of the "kitchen's" instructions (the JavaScript) runs at your table, where you can read and change it.

**How it works, step by step.**
1. The browser requests a page.
2. The server program reads what it needs from a **database**, which keeps data in tables and answers questions written in **SQL**.
3. It sends back HTML, CSS and JavaScript.
4. You log in. The server gives your browser a **cookie**, like a cloakroom ticket.
5. The browser attaches that cookie to later requests by itself, so the server knows it is still you.

**Words used in this lesson.**
| Word | Meaning |
| Origin | scheme + host + port, such as `https://shop.example:443` |
| Same-origin policy | the browser rule keeping one site's code away from another's data |
| CORS | the server's permission for another origin to read its answers |
| Cookie, session | the ticket the browser sends, and the server's memory behind it |
| Database, SQL | the data store, and the language of questions to it |
| Encode | write special characters so they are shown, not run |
| XSS | Cross-Site Scripting: someone's script runs as the site |
| CSRF | Cross-Site Request Forgery: another site makes your browser act |
| Injection | typed data becomes part of a command |
| CSP | Content Security Policy: the site lists which scripts may run |

## What runs where
A page is **HTML** (content), **CSS** (appearance) and **JavaScript** (a program). Your browser downloads all three from the server and runs the program on your machine. On the other side a server program receives requests, consults a database and builds responses. HTTP remembers nothing, so the server gives your browser a **cookie**, which the browser sends back automatically.

## The wall between sites
Because every site's code runs in your browser, the browser separates them. An **origin** is scheme, host and port: `https://bank.example:443`. The **same-origin policy** stops script from one origin reading data of another. A page may still *send* many kinds of request to another origin; what it cannot do is read the answer unless that server allows it (CORS).

## Four families of flaw
| Flaw | What happens | Root cause | Main fix | Extra layer |
| Cross-site scripting | attacker's script runs as the site | user text treated as code | encode on output | Content Security Policy, HttpOnly |
| Request forgery (CSRF) | your browser performs an action for another site | cookies sent automatically | SameSite cookies, anti-forgery token | confirm dangerous actions |
| Injection (SQL, shell) | data becomes part of a command | strings joined into commands | prepared statements, no shell | least-privilege accounts |
| Broken access control | a user does what they may not | the server does not check | check on every request | deny by default, tests |

Cross-site scripting comes **stored** (saved by the site and shown to all), **reflected** (carried in a link) or **DOM-based** (created by the page's own script). The Samy worm of 2005 was stored: each infected profile carried the code to the next visitor.

Broken access control is the first item of the OWASP Top 10 in its 2021 and 2025 editions.

## The one rule
The browser is under the control of its user, who may be the attacker. Hiding a button, checking a field in JavaScript or disabling a control is **usability**, not security. Every decision that matters is made again on the server.

## Embedded devices
Routers, cameras and lab instruments expose web interfaces, often written quickly and rarely updated, running with full rights. A page that pings an address you type is a classic shell injection; a settings form without an anti-forgery token can be submitted by any site you visit while logged in. Keep their pages off the internet, log out, and update them.

## Exercise
Use only a training application on your own machine (for example OWASP Juice Shop).

1. A search page shows "No results for X", where X is what you typed. What do you test, and what should the server do?
2. A bank changes an email address with `GET /change?mail=...`. Give two problems.
3. A developer removes the Delete button for normal users. What request do you send to check the fix is real?
4. Why does HttpOnly not stop all harm from an XSS flaw?

## Solution
1. Type harmless markup and see whether it is **interpreted** instead of shown. The server must **encode** the text for HTML when writing it into the page.
2. Any other site can trigger it with a simple link or image (**request forgery**), and the address is recorded in **logs and history**. Use POST with an anti-forgery token and ask for the password again.
3. Log in as a normal user and send the **delete request by hand**. It must be refused by the server.
4. The script cannot read the cookie, but it **runs inside your session**: it can click, send requests and read the page.
