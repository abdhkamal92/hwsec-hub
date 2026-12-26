The video showed why a fast hash loses the race. This reading puts numbers on the race, looks at what the slow functions really do inside, and shows how to choose their settings.

## The guessing budget
An offline attack is a budget problem. If the attacker tries R guesses per second for T seconds, and the password was chosen uniformly from N possibilities, the chance of success is about `R·T / N`. Everything a defender does moves one of these three numbers.

- **Raise N**: longer passwords, or words drawn by a machine rather than by a person.
- **Lower R**: a function that is expensive to compute.
- **Lower T**: notice the theft early and replace the passwords before the attacker finishes.

Eight lower-case letters give 26^{8}, about 2.1 × 10^{11}. At 10^{10} guesses per second that is 21 seconds for the whole space. Bits make comparison easier: log_{2}(26^{8}) is 37.6 bits, and every extra bit doubles the work.

The word *uniformly* carries the weight. People do not choose uniformly. A cracker orders its guesses by probability: leaked passwords first, then those with common changes (a capital at the start, a year at the end), then combinations of dictionary words. Entropy formulas based on "uppercase, digit, symbol" assume a random choice that nobody made, so they overestimate real strength badly.

## What a password hash must do
A password hash needs three things that an ordinary hash such as SHA-256 does not offer.

1. **A salt**, unique per user. It stops one computation from being compared with every account, and it makes precomputed tables useless. It is stored in the open.
2. **A work factor** that can be raised as hardware gets faster.
3. **Memory hardness**, so that specialised hardware gains little.

The third point is the one a chip designer should enjoy. SHA-256 fits in some tens of thousands of gates and needs almost no memory, so a GPU or ASIC can place thousands of cores side by side. Argon2 fills a large block of memory, for example 64 MiB, and reads it back in an order that is costly to fake with less memory. A thousand parallel guesses then need 64 GB of fast RAM. The attacker's cost is no longer arithmetic but DRAM area and bandwidth, and nobody gets those much cheaper than you do.

| Function | Work factor | Memory hard | Note |
| SHA-256, once | none | no | never for passwords |
| PBKDF2 | iterations | no | accepted by FIPS, weakest against GPUs |
| bcrypt | cost, a power of two | about 4 KB | ignores input beyond 72 bytes |
| scrypt | N, r, p | yes | memory and time are tied together |
| Argon2id | time, memory, lanes | yes | the usual choice for new systems |

## Choosing the settings
Work backwards from the login. Decide how long a login may take on your server, perhaps 100 to 300 ms, and how many logins arrive at the busiest moment. The product tells you how many cores and how much memory the settings will occupy. Choose the largest memory that fits, then raise the time parameter until you reach the target.

There is a trap: an expensive login is also a way to overload you. Whoever sends a thousand logins a second makes you compute a thousand slow hashes. Limit attempts by account and by source *before* the hash is computed.

## Pepper, and why hardware changes the game
A pepper is a secret key mixed in with HMAC, kept outside the database. If only the database leaks, the attacker has nothing to guess against. Put the key in an HSM and even a stolen server image is not enough, because each guess needs a call to the box, which can count.

This is the same idea that protects a phone's PIN. Six digits are just 20 bits. No slow hash can save 20 bits offline: at even one guess per second the space is gone in under 12 days. The PIN is safe only because the secure chip mixes it with a key that cannot leave, and enforces the waiting time itself. An *offline* guessing attack was turned into an *online* one.

> Ask of every secret: can it be tested offline? If yes, it needs real entropy, 80 bits or more. If no, a counter in hardware can protect even a short one.

## What still goes wrong
- Credential stuffing uses correct passwords from another site, so hashing does not matter. Only a second factor, or a check against leaked lists, helps.
- Reset links and support calls often bypass everything above.
- The comparison itself must take constant time, and "unknown user" must cost as much time as "wrong password", or the login page reveals who has an account.

## Exercise
A device protects its debug port with a 32-bit password, stored as one unsalted SHA-256 hash in a flash chip beside the processor. The attacker can read that flash.

1. How long does the attack take at 10^{10} guesses per second?
2. The team proposes 100,000 iterations of the hash. How long now?
3. What would you change instead?

## Solution
1. 2^{32} is 4.3 × 10^{9}, so the whole space takes **0.43 seconds**.
2. The rate falls to 10^{5} per second: 4.3 × 10^{4} seconds, about **12 hours**. Better, and still useless. Slowing the function cannot rescue 32 bits.
3. Use a random 128-bit value per device, so that no guessing is possible, or replace the password with a challenge and a signature. If a short code is unavoidable, check it inside the chip with a counter that survives a power cut, so the attacker cannot guess offline. Do not reuse one password across devices, whatever its length.
