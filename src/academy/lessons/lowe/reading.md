A protocol can fail while all of its cryptography holds. This reading repeats the attack in detail and draws from it a way of reading any protocol, which is to ask after each message what the receiver may conclude.

## The attacker's rules
In the Dolev-Yao model, the attacker *is* the network. They can record, delete, reorder, replay and send messages. They can also be a normal participant with their own valid key. They cannot decrypt without the key, forge a signature or guess a fresh nonce. The model separates two questions: is the *cipher* strong, and is the *conversation* sound?

## The protocol and the attack
Needham and Schroeder, 1978, with {m}_{X} meaning "encrypted with the public key of X":

```
1.  A -> B :  {Na, A}_B
2.  B -> A :  {Na, Nb}_A
3.  A -> B :  {Nb}_B
```

Alice starts an honest session with Ivan, who is an attacker with a valid account:

```
1.   A -> I     :  {Na, A}_I
1'.  I(A) -> B  :  {Na, A}_B        Ivan re-encrypts for Bob
2'.  B -> A     :  {Na, Nb}_A       Ivan cannot read it, he forwards it
3.   A -> I     :  {Nb}_I           Alice answers her partner, Ivan
3'.  I(A) -> B  :  {Nb}_B           Bob is convinced he talks to Alice
```

Alice did nothing wrong. She served as an oracle that decrypts N_{b} for Ivan. Ivan now knows both nonces, and if a key is derived from them, he has it.

## One word
Lowe's repair, 1995, adds the name to message 2: {N_{a}, N_{b}, B}_{A}. Alice expects the name Ivan, sees Bob and stops.

The general principle, from Abadi and Needham, is that each message should say what it means, without depending on context. A receiver should be able to read from the message alone who sent it, to whom, in which run, and as which step.

## What exactly is promised
Lowe also gave names to levels of agreement. Suppose B has completed a run, apparently with A.

| Property | What B may conclude |
| Aliveness | A has at some time run the protocol |
| Weak agreement | A has run it, with B as intended partner |
| Non-injective agreement | and both agree on the data |
| Injective agreement | and each run of B belongs to exactly one run of A, so no replay |

The original protocol gives Bob aliveness only: Alice was active, but not with him. When you specify a protocol, write down the level, for both sides. "Mutual authentication" alone is not a specification.

## Let the machine search
The state space of a small configuration is finite. In the lab, a program of ninety lines searches 136 states and finds the attack by itself. Tools such as Tamarin and ProVerif treat an unlimited number of sessions. They do not always terminate, and they work on the model that you wrote. A forgotten assumption, such as a counter that returns to zero after a reset, stays forgotten.

> Do not ask "is it encrypted?". Ask "what does the receiver know now that it did not know before?".

## In hardware
The same pattern appears on a chip. A bus command that says "key slot 3 is ready", without saying for *which master*, lets another master use it. A debug unlock response without the chip's identity opens a second chip. The cure is the same: bind identity, freshness and purpose into the message.

## Exercise
A lock and a key fob share a secret K. The lock sends a random N, the fob answers MAC(K, N). A second protocol lets the *fob* check the lock: the fob sends N', the lock answers MAC(K, N').

1. An attacker stands in front of the lock without a fob. How can they open it?
2. What is the name of this kind of attack?
3. Repair it with one change.

## Solution
1. The lock sends N. The attacker opens a second session, pretends to be the fob that checks the lock, and sends N' = N. The lock answers MAC(K, N). The attacker returns this in the first session.
2. A reflection attack. The lock serves as an oracle against itself.
3. Bind the role: MAC(K, "fob" ‖ N) and MAC(K, "lock" ‖ N'). Better still, include both identities and both nonces, or use a different key for each direction.
