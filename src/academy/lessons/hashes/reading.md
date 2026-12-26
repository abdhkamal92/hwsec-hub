A hash is the quiet workhorse behind signatures, boot, key derivation and ledgers. This reading makes the three promises quantitative, shows why the construction matters, and takes SHA-256 down to the critical path.

## The three promises, in work
For an n-bit hash without structural weaknesses:

| Goal | Attacker wins if they | Work |
| Preimage | find any input for a given digest | 2^{n} |
| Second preimage | find another input for a *given* input | 2^{n} |
| Collision | find any two inputs with the same digest | 2^{n/2} |

The birthday estimate: after q random digests, the chance of a collision is about q^{2}/2^{n+1}. For n = 256 and q = 2^{128} that reaches a constant. For a truncated 64-bit digest, 2^{32} attempts are enough, minutes on a laptop.

Which promise do you need? A firmware image that *you* wrote needs only second-preimage resistance. As soon as someone else can influence the content, for example a supplier who hands you a file to sign, collision resistance matters, because they can prepare two versions in advance. The SHA-1 collision in 2017 (SHAttered) produced two different PDFs with one digest.

## Why the prefix MAC falls
SHA-256 uses the Merkle–Damgård construction. The message is padded, cut into 512-bit blocks, and each block updates a 256-bit state. The digest *is* the final state. So from `SHA-256(key | message)` and the length, anyone can load the state and continue with more blocks. That is length extension.

HMAC closes the door:

```
HMAC(K, m) = H( (K ⊕ opad) | H( (K ⊕ ipad) | m ) )
```

The outer hash hides the inner state. SHA-3 does not have the problem. It is a sponge, and the digest reveals only part of its 1600-bit state, so the key can simply be placed in front (KMAC does this properly). SHA-512/256 and SHA-384 also resist extension, because they are truncated.

## From one secret to many keys
Never use one key for two jobs. HKDF does the split in two steps. *Extract* takes an uneven secret, such as a Diffie–Hellman result or the output of a fuzzy extractor, and produces a uniform key: `PRK = HMAC(salt, secret)`. *Expand* then makes as many independent keys as you need: `HMAC(PRK, label | counter)`. The label is the important part: "encryption, device to server" and "authentication, server to device" must be different strings.

Extraction cannot create entropy. If the PUF response holds 60 bits of min-entropy, the 256-bit key also holds 60 bits.

## SHA-256 as a circuit
Eight 32-bit registers, a to h. In each of 64 rounds:

```
T1 = h + Σ1(e) + Ch(e,f,g) + K[t] + W[t]
T2 = Σ0(a) + Maj(a,b,c)
h=g; g=f; f=e; e=d+T1; d=c; c=b; b=a; a=T1+T2
```

The critical path is the new `a`: seven operands into one result. The tools an arithmetic designer reaches for apply directly.

- **Carry-save adders** compress 3 operands to 2 without a carry chain. Seven operands need four levels of 3:2 compressors (7 → 5 → 4 → 3 → 2) and one final carry-propagate adder.
- **Pre-computation**: K[t] + W[t] can be added one cycle early, since both are known.
- **Unrolling** two rounds per cycle helps throughput per block and usually lowers the clock.

One block costs 64 cycles plus one or two. HMAC of a short message needs four compressions, about 260 cycles. The two that absorb the key pads depend only on the key, so their states can be stored and reused, which halves the work. If you store them, protect them like the key itself.

## Leakage
The first block of HMAC mixes a secret key with a constant, so the key does not meet changing data there. In the second block the secret *state* meets the known message, and DPA works on that. Adding modulo 2^{32} is what makes masking SHA-2 expensive: Boolean masks fit XOR and AND, arithmetic masks fit addition, and SHA-2 alternates between the two. SHA-3 uses only XOR, AND, NOT and rotation, so it masks far more cheaply. If you need a masked hash, that is a solid argument for the sponge.

> Speed is decided by the additions. Security is decided by the comparison, the key separation, and whoever can watch the second block.

## Trees
Hash the leaves, then hash pairs up to one root. To prove that a leaf belongs to a tree of n leaves you send log_{2} n digests: 20 hashes, 640 bytes, for a million leaves. Put different prefixes on leaves and inner nodes, or an inner node can be passed off as a leaf.

## Exercise
You implement a tag check in hardware. The received 256-bit tag is compared with the computed one, 32 bits per cycle, and the block raises `fail` as soon as a word differs.

1. The attacker can measure cycles exactly and may submit as many tags as they like. How many attempts does forging one tag take, at most?
2. Describe a comparator that fixes it, and one fault attack against your comparator.

## Solution
1. The first word can be found in at most 2^{32} attempts, then the second, and so on through eight words: 8 × 2^{32} = 2^{35} attempts, instead of 2^{256}. At 100,000 attempts per second that is about four days.
2. XOR the two tags word by word and OR the differences into an accumulator for all eight cycles. Decide only at the end, so the time never changes. A fault attack: glitch the accumulator's reset or its final load so that it stays at zero, which reads as "equal". Start the accumulator from a non-zero constant that must be reached exactly, encode the result in several bits, and count that all eight words were really processed.
