Neural networks changed profiled side-channel analysis, because they do part of the work that used to need an expert. This reading explains how to train one correctly, how to judge it, and where the usual mistakes lie.

## The setting
**Profiling.** The attacker has a copy of the device with a known key, and records many labelled traces. **Attack.** With a few traces from the target, the network gives a probability for each value of the intermediate, for example Sbox(p ⊕ k).

The classic alternative is the template attack: estimate mean and covariance for each class. It is optimal *if* the noise is Gaussian, the traces are aligned and the interesting points are known. Networks relax the last two conditions. A convolutional network is not sensitive to small shifts, so jitter as a countermeasure loses part of its effect. This was shown on real devices in 2017.

## Combining traces
A single trace gives little. For each candidate key, sum the logarithms:

```
score(k) = Σ_i  log P( Sbox(p_i xor k) | trace_i )
```

Then sort all 256 candidates. The position of the correct key is the *rank*. The average over many repetitions of the attack is the **guessing entropy**. Before the first trace it is about 128. An attack is successful when it reaches 0 (or 1, depending on how one counts).

## Accuracy is the wrong measure
With 256 classes, guessing gives 0.39 %. A network with 0.6 % looks useless, and can still find the key with a few hundred traces, since each trace shifts the probabilities a little.

The reverse is also a trap. With the *Hamming weight* as a label, the classes are unequal: the value 4 occurs in 70 of 256 cases, 27.3 %. A network that always says "4" reaches 27.3 % and has learned nothing. Report the guessing entropy as a function of the number of traces.

## Five usual mistakes
1. **Training and testing with the same key.** The network learns a feature of this key. Test with other keys.
2. **Training and testing on the same device.** Between two chips the traces differ. Include several devices, or the result says nothing about a real target.
3. **Selecting the best of 500 networks on the test data.** Choose with a validation set, and measure once on the test set.
4. **Random plaintext, but mask values known in profiling.** State clearly what the attacker knows.
5. **Only one run.** Training depends on chance. Give an average and a spread.

## Against masking
With two shares, no single point depends on the secret. The network must learn to *combine* two regions, which corresponds to a product. This works, but needs many more traces, and grows exponentially with the order and noise, as lesson 4.1 predicts. Networks do not cancel the mathematics of masking. They spare the attacker the search for the right points.

## For the defender
Use the network as one more test. If it finds something, look at *where*: gradients with respect to the input show which samples matter, and thereby which cycle and which register. If it finds nothing, you know only that this network with this many traces found nothing.

> The network does not create information. It uses what is in the trace, with less help from an expert.

## Exercise
A network is trained on the S-box output. After 100 traces the average rank is 20, after 400 it is 0.

1. The accuracy on single traces is 0.55 %. Is it a failure?
2. A colleague reports 28 % accuracy with Hamming weight labels. What do you ask?
3. The attack is repeated on a second chip and needs 5,000 traces. Give two explanations.

## Solution
1. No. It is above 0.39 %, and 400 traces give the key.
2. Is this compared with 27.3 % for always answering "4"? What is the guessing entropy?
3. Process variation and a different probe position change the shape of the traces. Normalising each trace, training with several devices, and simulated shifts help.
