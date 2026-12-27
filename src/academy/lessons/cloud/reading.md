This reading assumes you have never run anything in a cloud. It builds on lessons 0.5 (authorization) and 1.1 to 1.5.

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
