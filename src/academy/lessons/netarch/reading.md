This reading assumes no networking background. It starts from what a network is, follows one web request through it, and only then asks where an attacker can stand. You need nothing from earlier lessons except the idea of a secret that must not travel in the open (lesson 0.1).

## Start from zero
**What and why.** A network is two or more machines that can send each other data. Without one, moving a file means carrying it. The **internet** is many separate networks joined together.

**An analogy.** Think of post. You write a letter, put it in an envelope with an address, and hand it to the nearest post office. No office knows the whole journey. Each one only decides where the letter goes next. *Where the analogy breaks:* a network cuts one message into thousands of small pieces, delivers them in milliseconds, may lose some without telling you, and anyone on the way can copy a letter that is not sealed.

**The parts, and how they work together.**
- Your **device** (laptop, phone, instrument) has a network card with a **MAC address**, used only between direct neighbours.
- A **switch** or Wi-Fi **access point** connects the devices of one local network.
- A **router** connects your network to other networks. At home, one box is usually switch, access point and router together.
- A **server** is a program that waits to be asked. A **client** is the program that asks.

**How it works, step by step,** when you open `example.com`:
1. Your device needs a number, not a name, so it asks **DNS** for the address.
2. DNS answers with an **IP address**, such as `203.0.113.80`.
3. Your data is wrapped in envelopes: a **port** number (which program), inside an IP address (which machine), inside a MAC address (which neighbour next).
4. Each router reads the IP address and passes the packet one hop further.
5. The server's program on that port receives it and answers the same way back.

**Words used in this lesson.**
| Word | Meaning |
| Packet | one small piece of data with its addresses |
| Protocol | an agreed set of rules for a conversation |
| IP address | the number of a machine on a network |
| Port | a number that picks one program on the machine |
| TCP | a protocol that sets up a connection, keeps the order and resends what is lost |
| UDP | a protocol that sends without setting up anything |
| DNS | Domain Name System: turns names into IP addresses |
| MAC address | the address of a network card, used on the local network only |
| ARP | asks the local network which MAC address has a given IP address |
| NAT | Network Address Translation: many private addresses share one public one |
| BGP | Border Gateway Protocol: large networks tell each other which addresses they can reach |
| VLAN | one physical network split into separate logical ones |
| VPN | an encrypted path to a gateway (lesson 1.3) |

Everything below first repeats this journey in more detail. Attacks come only after it.

## What it is and why it exists
A network lets any machine send data to any other. Two engineering choices make it scale. Data is cut into **packets**, each with a header that says where it came from and where it goes, so many conversations share one cable. And the work is split into **layers**, each doing one job and trusting the layer below to carry its bytes.

| Layer | Address it uses | Job |
| Link (Ethernet, Wi-Fi) | MAC address, 48 bits | reach the direct neighbour |
| Internet (IP) | IP address, 32 or 128 bits | reach any machine, hop by hop |
| Transport (TCP, UDP) | port, 16 bits | reach the right program |
| Application (HTTP, DNS, SSH) | names, URLs | what the user wants |

## One request, step by step
1. **Name to address.** Your machine asks a DNS resolver for `example.com`. The resolver asks a root server, then the `.com` servers, then the domain's own server, and caches the answer for a time the owner chose.
2. **Local hop.** The destination is not on your network, so the packet must go to your router. ARP asks "who has 192.168.1.1?" and the answer gives the router's MAC address.
3. **Translation.** The router replaces your private address and port with its own public ones and records the pair in a table (NAT).
4. **Routing.** Each router on the way looks at the destination address and picks the next hop with the longest matching prefix. Large networks tell each other which prefixes they can reach with BGP.
5. **Connection.** TCP exchanges SYN, SYN-ACK and ACK, numbers every byte, resends what is lost and delivers in order. UDP skips all of that.
6. **Application.** Only now does the browser send its request, to port 443 if it uses HTTPS.

Addresses in 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 are **private**: they are reused inside millions of networks and are not routed on the internet.

## Attack surfaces
Every step above trusted somebody.

| Step | Trust assumed | Attack | Main defence | What the defence does not do |
| DNS | the answer is genuine | forged answer, poisoned cache | DNSSEC signatures | does not hide the question |
| ARP | the replier owns the address | ARP spoofing, man in the middle | switch checks, separate networks | useless on a network you do not control |
| BGP | a network announces only its own addresses | route hijack | route origin validation (RPKI) | does not check the whole path |
| TCP | a SYN means a real client | SYN flood | SYN cookies, filtering | does not stop a flood that fills the link |
| UDP | the source address is true | reflection and amplification | providers filter forged sources | works only if many providers do it |

In 2008 Pakistan Telecom, ordered to block YouTube inside the country, announced YouTube's addresses to the outside world. Much of the internet followed the announcement, and YouTube was unreachable for hours. No password was stolen. The system simply believed what it was told.

## Why TLS changes the picture
If the path is hostile, protect the content between the two ends. TLS (next lesson) encrypts, detects changes and checks the server's name. A man in the middle can then still **block**, **delay** and **watch metadata** (addresses, sizes, timing, usually the server name), but cannot silently read or edit.

## In your world
A lab instrument, an FPGA board running a web server, or a home camera is a computer with open ports. Typical problems: a default password, old firmware, and a port forwarded from the internet "for convenience". Put such devices on their own network segment (VLAN), change the password, and reach them through a VPN (lesson 1.3) instead of a forwarded port.

> NAT hides your devices from uninvited callers. It does nothing about the calls your devices make.

## Exercise
Work only on your own network and machines.

1. Find your computer's IP address and your router's address. Is yours private? Which range is it in?
2. A /24 network keeps 24 bits for the network. How many host addresses remain, and how many can be used?
3. A DNS server answers a 60-byte query with 3,000 bytes. An attacker sends 100 Mbit/s of queries with the victim's address. What arrives at the victim?
4. Your lab board is behind NAT and someone outside can still reach it. Give two ways this can happen.

## Solution
1. Use `ip addr` and `ip route` on Linux, or `ipconfig` on Windows. An address starting with 10, 172.16 to 172.31, or 192.168 is **private**.
2. 32 − 24 = 8 bits, so 256 addresses. The all-zeros (network) and all-ones (broadcast) addresses are reserved: **254** hosts.
3. The amplification factor is 3,000 / 60 = 50, so about **5 Gbit/s**, ignoring packet headers.
4. A **port forwarding** rule (set by hand or by UPnP), or the board **itself keeps a connection open** to an outside server that relays commands to it.
