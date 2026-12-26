Ring oscillators and SRAM are the PUFs that reached products. This reading explains how to count the information they really give, which is always less than the number of bits you read.

## Ring oscillators
Two rings of identical layout run at slightly different frequencies. Count both for a fixed time and compare. The comparison is differential, so voltage and temperature mostly cancel.

How much information do N rings contain? Comparing every pair gives N(N − 1)/2 bits, but they depend on each other. If A > B and B > C, then A > C is known. The true amount is the number of possible orders, N!:

```
N = 128 :   pairs = 8,128      log2(128!) = 716 bits
```

A design that claims 8,128 bits from 128 rings is wrong by a factor of eleven. The simple and honest choice is disjoint pairs: 64 bits.

**Reliability by selection.** From a group of eight rings choose the fastest and the slowest. Their distance is large, so noise and temperature do not change the order. You get one bit from eight rings instead of four, but a stable one. The choice of the pair is public helper data, and it must be made so that it does not reveal which is faster.

**Layout.** Rings next to a large driver run warmer. Rings at the edge of the array see different density. Compare neighbours, use the same orientation, and switch off all rings that are not being measured, because running rings lock to each other through the supply.

## SRAM at power-up
A 6T cell without data is a symmetrical latch. The mismatch of the two sides decides to which state it falls when the supply rises. Most cells have a strong preference and always start the same way. A few are balanced, and noise decides.

| Quantity | Typical |
| Errors between two readings, same conditions | 3 to 6 % |
| Errors over the full temperature range | up to about 15 % |
| Distance between two chips | near 50 % |

Errors rise mainly at extreme temperature, and with a different supply ramp. Ageing has a special effect: NBTI weakens the pMOS that is on. If a cell holds its own power-up value for years, it drifts towards balance and becomes less reliable. Storing the *inverse* reinforces it instead.

A security point that is easily missed: any software that reads the array before the PUF code does, or a debug port, gets the fingerprint. Read it first after reset, derive the key, then overwrite it.

## How much is in it
Suppose 58.6 % of the cells start at 1. The attacker always guesses 1. Per bit, the min-entropy is

```
H_min = -log2( 0.586 ) = 0.771 bits
```

So 1,000 cells contain at most 771 bits, if there is no other structure. Correlations between neighbours, from the layout or from the lithography, lower it further. Min-entropy, not Shannon entropy (0.978 here), is the right measure, because an attacker starts with the best guess.

## Testing with few chips
If you test 100 chips and see no failure, what can you claim? The rule of three: with 95 % confidence the failure rate is below 3/n, here 3 %. For a claim of 1 ppm you would need three million chips. So reliability at this level is *extrapolated* from a model of the bit error rate, and the model needs to be stated.

> Count the orders, not the pairs. Count min-entropy, not bits.

## Exercise
You have 64 ring oscillators and need a key with 128 bits of min-entropy.

1. How many bits do disjoint pairs give?
2. What is the upper limit, given log2(64!) ≈ 296?
3. You use SRAM instead, with a bias of 55 % ones. How many cells contain 128 bits of min-entropy, before error correction?

## Solution
1. 32 bits. Not enough.
2. 296 bits exist in the order. In principle it is enough, but the extraction needs neighbouring frequencies to be told apart, which noise prevents. In practice, use more rings.
3. −log2(0.55) = 0.862 bits per cell, so 128/0.862 = 149 cells. Error correction reveals information through its helper data and multiplies this number, as the next lesson shows.
