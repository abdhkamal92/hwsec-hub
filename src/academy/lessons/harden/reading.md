This reading assumes you have used Linux a little but never had to secure it. It covers one home server or lab workstation that you administer yourself. Lesson 2.1 explains processes and the kernel; the VPN and firewall ideas come from lesson 1.3.

## Start from zero
**What a server is.** A computer running programs that wait for requests from other computers. It can be a small box at home. "Server" is its role, not special hardware.

**How a request finds its program.** The machine has a network address. Each listening program has a **port** number. By convention HTTPS uses 443 and SSH uses 22.

**How you work on it.** A server usually has no screen. From your laptop you open a **terminal** and connect with **SSH**. A **shell** on the server reads each line you type, starts the program you named and sends the output back.

Four commands to recognise: `ls -l` lists files with owners and permissions; `cd /var/log` changes folder; `cat notes.txt` prints a file; `sudo apt update` runs one command with root rights (here, refreshing the list of updates on Debian or Ubuntu).

**Where things live.** One tree of folders starts at `/`. `/home/you` holds your files, `/etc` the settings, `/usr` installed programs, `/var/log` the records, `/tmp` scratch space.

**Proving who you are.** Either a password, or a **key pair**: two numbers that belong together. The **private key** stays on your laptop. The **public key** is copied to the server. The server sends a challenge, your laptop signs it, the server checks the signature with the public key. The secret never travels.

**An everyday analogy.** The server is an office with numbered service windows; a firewall is the guard who decides which windows the public can reach. It breaks because strangers from the whole internet can try a window thousands of times a day, patiently and automatically.

| Word | Meaning |
| Server / client | the side that waits for requests / the side that asks |
| Port | the number that selects the program |
| Terminal / shell | the text window / the program that reads commands |
| root | the account that passes almost every check |
| sudo | runs one command with another account's rights, usually root's |
| User / group | an account / a named set of accounts |
| SSH | Secure Shell, encrypted remote access |
| Key pair, passphrase | private and public key; the password that locks the private one |
| Fingerprint | a short digest that identifies a key |
| Firewall | a filter on which connections may pass |
| VPN | virtual private network, an encrypted tunnel into a network |
| LUKS | the usual Linux disk encryption format |
| TPM | Trusted Platform Module, a chip that can hold keys |
| Patch | an update that closes a flaw |
| Secret | a password, key or token that grants access |

## Users, root and ownership
Linux attaches an owner (a user ID) and a group to every file and every process. When a process opens a file, the kernel compares them. **root** (user ID 0) passes almost every check, so work as an ordinary user and use `sudo` for single commands. Run each service under its own account, so that a flaw in the web server gives only the web server's rights.

## Permissions
`ls -l` shows something like `-rw-r-----`. The first character is the type. Then come three groups of read, write, execute for **owner**, **group** and **others**. As numbers, r = 4, w = 2, x = 1, so this file is `640`.

| Mode | Meaning | Typical use |
| 600 | owner reads and writes | private keys, password files |
| 644 | owner writes, all read | ordinary documents |
| 750 | owner all, group read and enter | a project folder |
| 777 | everyone does everything | almost always a mistake |

Two details surprise newcomers. The kernel uses **one** class only: if you are the owner, the owner bits decide, even if "others" have more. And for folders, `r` lists names, `x` lets you pass through, and `w` (with `x`) lets you create, rename and delete entries. So deleting a file depends on its folder.

A **setuid** program runs with the rights of its owner. `passwd` needs this to update the password file. A flaw in a setuid-root program gives root, so keep them few. **Capabilities** split root's power into parts, such as binding a low port, so a service need not be root.

## SSH
SSH gives an encrypted command line on a remote machine. It authenticates both ends.

1. The server proves itself with its **host key**. The first time, compare the fingerprint with the one read on the server (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`). Your client stores it in `known_hosts`.
2. You prove yourself with your own key pair: `ssh-keygen -t ed25519`, with a passphrase. The public half goes into `~/.ssh/authorized_keys` on the server (`ssh-copy-id`). The private half never leaves your machine.
3. After testing key login in a second session, set `PasswordAuthentication no` in the server's SSH configuration and reload it.

Keys do not help if your laptop is infected while the key is unlocked.

## Disk encryption
**LUKS** encrypts a whole partition. A random volume key encrypts the data, and your passphrase unlocks a copy of that key. It protects a machine that is **off** or a disk that was removed. It does not protect a running, unlocked system. A headless server needs remote unlocking or a TPM-bound key; TPM unlock without a PIN means a thief who boots the whole machine gets an unlocked disk, and must then only get past the login. Back up the LUKS header and keep a recovery passphrase elsewhere.

## Patching, services and secrets
- Enable automatic security updates (`unattended-upgrades` on Debian and Ubuntu). Restart after kernel updates.
- Upgrade before the distribution leaves support.
- `ss -tlnp` lists listening services. Remove what you do not need and deny incoming connections by default (for example with `ufw`).
- Keep secrets out of code and Git. A secret that was committed must be **revoked**, because history and clones keep it.
- Keep backups, with one copy disconnected, and test a restore.

| Measure | Covers | Does not cover |
| Least privilege | a broken service | a kernel flaw that gives root |
| SSH keys | password guessing | a stolen unlocked key |
| Disk encryption | theft while off | an attacker on the running system |
| Updates | known flaws | unknown flaws |
| Offline backup | ransomware, disk death | theft of the data |

## Exercise
Only on your own machine.

1. What can the owner, group and others do with a file of mode `754`?
2. A file is `-r--------` and owned by you, in a folder you can write. Can you read it, change it, delete it?
3. Run `ss -tlnp`. For each listening port, say who needs it.
4. Your repository history contains an API key that you removed last week. What do you do?

## Solution
1. Owner: read, write, execute. Group: read and execute. Others: read.
2. Read: yes. Change its content: no (although as owner you could first add the write bit). Delete: **yes**, the folder decides.
3. The answer depends on the machine. Anything listening on `0.0.0.0` is reachable from the network; `127.0.0.1` only from the machine itself.
4. **Revoke** the key at the provider, issue a new one, check the usage logs, and only then consider cleaning the history.
