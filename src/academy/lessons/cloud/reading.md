This reading assumes you have never run anything in a cloud. It builds on lessons 0.5 (authorization) and 1.1 to 1.5.

## Start from zero
**What and why.** Running a service needs computers, disks, network and someone to look after them. The **cloud** means renting these from a provider by the hour or by use, instead of buying them.

**An analogy.** Electricity from the grid instead of your own generator. *Where the analogy breaks:* electricity holds none of your secrets. In the cloud your data sits on their machines, and your own settings decide who can fetch it.

**How it works, step by step.**
1. You open an account. It starts with one all-powerful identity.
2. You (or a script) send a request: "create a server with this much memory".
3. The provider checks who signed the request and whether the rules allow it.
4. A **hypervisor** carves a **virtual machine** out of a physical server.
5. You use it through the network, you pay while it exists, you delete it when done.

**The parts.** **Compute** runs programs. **Storage** keeps data. **Network** decides what can reach what. **IAM** (identity and access management) decides who may do what, and every other part asks it.

**Words used in this lesson.**
| Word | Meaning |
| Virtual machine | a computer made by software on a shared physical one |
| Hypervisor | the program that creates and separates virtual machines |
| Container, function | smaller units that run a program without a whole machine of your own |
| Bucket | a named store of files in object storage |
| IaaS, PaaS, SaaS | renting infrastructure, a platform, or finished software |
| Principal, action, resource | who, doing what, to which thing |
| Policy, role | the written permissions, and a set of them that can be taken on temporarily |
| Credential | the key or password that proves an identity |
| Metadata service | an internal address where a virtual machine reads facts about itself, including temporary keys |
| SSRF | Server-Side Request Forgery: tricking a server into sending a request for you |

## What it is
Cloud computing is computing resources rented over a network, started and stopped on demand through an API, and paid by use (NIST SP 800-145). One physical server is divided by a **hypervisor** into many virtual machines (lesson 2.3).

| Level | You manage | Example |
| Infrastructure (IaaS) | operating system and everything above | a virtual machine |
| Platform (PaaS) | code and data | a managed application or database |
| Software (SaaS) | users and data | web mail, a code host |

## The parts
**Compute** (virtual machines, containers, functions), **storage** (object storage in "buckets", disks, databases), **network** (private networks and firewall rules) and **identity and access management**, which decides every request.

## Shared responsibility
The provider secures buildings, hardware and the virtualisation layer. The customer secures identities and permissions, configuration, data, and whatever code and systems they run. The line moves with the level, but **data and who may access it are always yours**.

## Identity is the perimeter
A policy says: this **principal** may do this **action** on this **resource**, under these conditions. Grant only what is needed. Give programs **roles** that hand out temporary credentials instead of keys written into files. Protect people with MFA and keep the all-powerful root account unused.

## The Capital One case, 2019
An attacker exploited a misconfigured web application firewall to make the server request the **instance metadata service**, an address reachable only from inside the machine, which returned temporary credentials of the server's role. That role could list and read many storage buckets. Data of about 106 million people was taken (the company's figure). Two separate weaknesses were needed: a **server-side request forgery** and an **over-broad role**. Providers now offer a hardened metadata service that requires a session token, which blocks the simple form of this request.

## Common failures
Public buckets, keys in repositories, wildcard permissions, management ports open to the internet, logging switched off, and no spending limit, so that stolen keys run up a large bill mining cryptocurrency.

## Exercise
1. You rent a virtual machine and run a database on it. Who patches the database?
2. Rewrite "allow any action on any resource" for a script that only uploads results.
3. You committed a cloud key to a public repository ten minutes ago. List your steps in order.
4. Which two changes would each have limited the Capital One breach?

## Solution
1. **You** do. With a managed database service the provider would.
2. Allow **only the upload action**, on **only the results bucket**, for a role the script assumes.
3. **Disable the key**, create a new one, read the **logs** for use of the old key, remove anything the attacker created, then clean the repository.
4. A **hardened metadata service** (or fixing the request forgery), and a **role limited** to the few buckets the server needed.
