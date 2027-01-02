A key must be exact and a PUF is not. The fuzzy extractor closes the gap. This reading does the bookkeeping, since the errors that you correct and the entropy that you lose are two sides of one equation.

## Code offset
```
Enrol:      choose random key message s, codeword c = Encode(s)
            helper data  h = w xor c          (public)
Reproduce:  read w' = w xor e
            c' = w' xor h = c xor e
            s  = Decode(c')                   (right if e is small enough)
            key = Hash(s or w)
```

The PUF acts as a one-time pad for the codeword. The decoder removes the pad's errors.

## What the helper data reveals
An [n, k] code has 2^{k} codewords. Whoever knows h knows that w is one of 2^{k} candidates instead of 2^{n}. So up to n − k bits are lost:

```
remaining  ≥  H_min(w) − (n − k)
```

If w has full entropy, k bits remain, as expected. If w is biased, the loss is painful. With a min-entropy rate of 0.77 and a repetition code [5, 1]: 5 × 0.77 = 3.85, minus 4, gives less than zero. The bound guarantees nothing. This is the *repetition code pitfall*, and it was found in published designs. Remedies are a debiasing step before the code, or codes with a higher rate.

## A worked design
Take a BCH-like code of length 64 with 7 data bits. It corrects t = 15 errors. How many blocks for a key of 128 bits, from a perfectly random PUF? 128/7 = 18.3, so 19 blocks, and 19 × 64 = 1,216 PUF bits.

Now the failure rate. For a bit error rate of 6 %, the number of errors in 64 bits has a mean of 3.8. More than 15 occur with a probability of about 8.6 × 10^{−7}. With 19 blocks, the key fails in about 1.6 × 10^{−5} of all starts, or one start in 61,000. With a million devices started once a day, 16 refuse every day, and a cold or aged chip has more than 6 % errors. That is too many for a product.

| Step | Effect |
| Repeat 3 and vote first | 6 % → 1.04 % at three times the bits |
| Then the same code | failure far below 10^{−9} |
| Cost | 3,648 PUF bits, some 0.5 KB of SRAM |

This is why practical designs concatenate a simple inner code with a stronger outer one.

## Helper data is an input from the enemy
It lies in ordinary flash. The attacker can change it and watch whether the device still works. Flip bits in one block until the decoder is at its limit. Then a further flip fails or not, depending on a PUF bit. Repeating this has recovered whole keys in published attacks. So the helper data must be authenticated, for example by including a hash of it in the key derivation, and the device must not permit unlimited failures.

## And the decoder leaks
Error correction works with the secret itself, and simple decoders have power and timing that depend on the errors. A key that never exists in memory can still be read from a decoder without side-channel protection.

> Errors corrected, entropy lost, area used: choose two. And never trust the helper data.

## Exercise
A PUF has a bit error rate of 10 % and no bias.

1. You use majority voting over 5 cells. What is the remaining error rate? Three, four or five errors make it fail.
2. How many bits of helper data does each key bit need with that code?
3. For a key of 128 bits with only this code, what is the probability that the key is wrong?

## Solution
1. 10 × 0.1^{3} × 0.9^{2} + 5 × 0.1^{4} × 0.9 + 0.1^{5} = 0.0081 + 0.00045 + 0.00001 = 0.86 %.
2. Four, since n − k = 4.
3. 1 − (1 − 0.0086)^{128} = 1 − e^{−1.10} = 67 %. Useless on its own. A second code, or a longer repetition, is needed.
