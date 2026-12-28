This reading builds on lesson 1.1 (addresses, ports, NAT) and lesson 1.2 (TLS). It answers one question: once a network exists, how do you decide who may talk to whom?

## Start from zero
**What and why.** Once machines can reach each other, so can strangers. You need a way to say who may talk to whom.

**An analogy.** A building has a doorman with a list (firewall), inner doors between departments (segmentation), and a private corridor from your home to the building (VPN). *Where the analogy breaks:* the doorman does not see faces. He sees only addresses and port numbers written on the envelope, which a sender can sometimes forge.

**How a firewall works, step by step.**
1. A packet arrives.
2. The firewall reads where it comes from, where it goes and which port it wants.
3. It goes down its list of rules from the top. The first rule that matches decides: allow or block.
4. If nothing matches, a good list ends with "block".

**How a VPN works.** Your whole packet is encrypted and placed inside a second packet addressed to your gateway. The gateway takes off the outer one, decrypts, and delivers the inner one as if you were in the room.

**Words used in this lesson.**
| Word | Meaning |
| Firewall | a filter that allows or blocks traffic by rules |
| Stateful | it remembers connections you started, so replies can return |
| WAF | Web Application Firewall: reads web requests themselves |
| Segment, VLAN | a separated part of a network |
| Gateway | the machine at the edge through which traffic enters |
| VPN, tunnel | an encrypted packet carried inside another packet |
| Identity | the account a person or device is known by |
| Authentication | proving you are that identity |
| Authorization | what that identity is allowed to do |
| MFA | two different kinds of proof at login |
| Zero Trust | being inside the network earns no trust; each request is checked |

## Firewalls
A **firewall** sits on a path and applies rules to traffic. A *packet filter* looks at addresses, protocol and ports. A *stateful* firewall also keeps a table of connections, so a reply to your own request is allowed while the same packet arriving uninvited is dropped. An *application* firewall (for the web, a WAF) reads the request itself.

A rule set is read in order and should end with **deny everything else**. Rules are needed in both directions: outbound filtering is what stops an implant from calling home.

What a port filter cannot do: if port 443 is open to your web server, an injection attack inside an HTTPS request passes. And it sees nothing between two machines on the same segment.

## Segmentation
Split one network into several, commonly with **VLANs** (tagged virtual networks on shared cabling), and filter between them. The goal is not to stop the first compromise but to limit what it reaches. A practical split for a small lab: office machines, lab instruments, smart devices and guests, servers, and management interfaces.

Segmentation fails quietly, through exceptions: a rule added "for a day", a machine with two network cards, a shared administrator password that works on both sides.

## VPNs
A **virtual private network** encrypts your packets and carries them inside other packets to a gateway, which unwraps them into its network. **WireGuard** uses a small set of modern primitives and identifies peers by public keys. **IPsec** is the older family used widely between sites. TLS-based VPNs are common for remote staff.

A VPN protects the path to the gateway. It does not protect the laptop, does not hide you from the gateway's owner, and gives whoever steals the login the same seat you had. In 2021 the Colonial Pipeline intrusion used a VPN account whose password had leaked and that did not ask for a second factor.

## Zero Trust
The classic design trusts the inside. **Zero Trust** (NIST SP 800-207) removes that assumption: network location is not a reason to trust. Every access to a resource is decided per request from the identity, the state of the device, and the policy, by a **policy decision point**, and applied by a **policy enforcement point** in front of the resource.

| Question | Castle model | Zero Trust |
| What earns trust? | being inside | identity, device and need, each time |
| A stolen laptop inside | reaches most things | reaches what that identity may, if checks pass |
| Main cost | a wall to maintain | identity, inventory, logging, policy |
| Single point to protect | the wall | the identity and policy systems |

## Attack surfaces
Exposed management pages, forgotten remote access accounts, any-to-any rules, devices bridging two segments, and the VPN gateway itself, which faces the internet and has had serious vulnerabilities in many products. Keep it patched and watch its logs.

## Exercise
1. Draw your home network. Mark every device, then draw the walls you would want.
2. Write the firewall rules (from, to, port, action) so that the internet reaches only a web server on 443, and only your laptop reaches its SSH.
3. Your friend says "I use a VPN, so phishing cannot hurt me". Answer in two sentences.
4. An IoT sensor only needs to send data to one cloud address. Which rule do you write for it?

## Solution
1. A good drawing separates at least **smart devices and guests** from the machines that hold your work.
2. Allow any → web server, 443. Allow laptop → web server, 22. **Deny** any → any. With a stateful firewall the replies need no rule.
3. A VPN protects **the path**, not your decisions. A false login page works just as well through a tunnel.
4. Allow sensor → that address and port (plus DNS and time if it needs them), and **deny all other traffic**, in and out.
