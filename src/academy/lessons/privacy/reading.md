This lesson assumes no background in AI infrastructure. It uses the idea of training from lesson 18.1.

## Start from zero
**Training** adjusts the numbers of a model until its error on examples becomes small. The aim is **generalization**: learning rules that also hold for new cases. A large model has room to do something else as well: **memorization**, storing particular examples. Both happen in the same model. Repeated items, and rare items that no rule explains, are the typical candidates.

An analogy: a student who understands the method, and one who learned last year's solutions by heart. It breaks because a model is both at once, and nobody can point to the place where a fact is stored.

| Term | Meaning |
| Overfitting | doing much better on training data than on new data |
| Membership inference | deciding whether a record was in the training set |
| Model inversion | inferring features of training data from outputs |
| Data extraction | making a model emit training text |
| Differential privacy | a bound on how much one record can change the result |

## Where is a fact kept, and who is asking?
There is no table of names inside a model. A fact is spread over many weights and appears only when a suitable input brings it out, so nobody can search the file and delete it. Before calling a model private, state the threat model: does the attacker hold the weight file or only query it, and what do they already know?

## Membership inference
If a model was trained on patients with one disease, membership alone reveals the disease. Models are often more confident on examples they have seen. Shokri and colleagues (2017) trained **shadow models** to learn that difference. Judge such attacks by how many members they find at a very low false-positive rate, not by average accuracy.

## Model inversion
Fredrikson and colleagues (2015) used the confidence scores of a face recognition model to reconstruct a recognisable image of a person in the training set.

## Training data extraction
Carlini and colleagues (2021) recovered hundreds of verbatim sequences from GPT-2, including names, phone numbers, email addresses and code, some present in only one document. Larger models were more vulnerable. In 2023, Nasr and colleagues found a prompt that made ChatGPT diverge from chat behaviour and emit training data. Training a model to refuse does not delete what it memorized.

## Defences
| When | Measure | Limit |
| Before | remove secrets, duplicates and needless personal data | cleaning misses things |
| During | differential privacy (DP-SGD): clip each example's influence, add noise | accuracy and compute cost |
| After | output filters, query limits, access control | can be bypassed |

Differential privacy is measured by **ε**: smaller means stronger protection. Roughly, adding or removing one record changes the probability of any outcome by at most a factor e^{ε}, plus a small slack δ. NIST SP 800-226 (2025) explains how to evaluate such claims.

**A small picture of noise (invented numbers).** The true count of patients is 107; you publish 105. The statistic stays useful, but no one can be sure that a given person is counted. If the same question may be asked again and again, averaging removes the noise, so every answer spends part of a **privacy budget**.

**Deletion.** Removing a row from the dataset does not remove it from a trained model. Retraining without it is the clear solution; "machine unlearning" is still research.

## Real use
If you fine-tune a model on company code, assume everyone who can query it can reach that code, including any key left in it. For the hospital: prefer a controlled API to a released file, remove identifiers, use differential privacy, attack your own model before release, and state the remaining risk.

## Sources
- [Shokri et al.: Membership Inference Attacks (IEEE S&P 2017)](https://arxiv.org/abs/1610.05820)
- [Fredrikson et al.: Model Inversion Attacks (CCS 2015)](https://doi.org/10.1145/2810103.2813677)
- [Carlini et al.: Extracting Training Data (USENIX Security 2021)](https://www.usenix.org/conference/usenixsecurity21/presentation/carlini-extracting)
- [Nasr et al.: Scalable Extraction of Training Data (2023)](https://arxiv.org/abs/2311.17035)
- [Abadi et al.: Deep Learning with Differential Privacy (2016)](https://doi.org/10.1145/2976749.2978318)
- [NIST SP 800-226](https://csrc.nist.gov/pubs/sp/800/226/final)

## Exercise
An invented attack is tested on 1,000 members and 100,000 non-members. It finds 5 % of the members and wrongly flags 0.1 % of the non-members.

1. How many people are flagged, and how many of them are really members?
2. A team claims ε = 1, another ε = 8. By what factor may the probability of an outcome differ at most (ignore δ)?
3. Why is "the average accuracy of the attack is near 50 %" no proof of safety?

## Solution
1. 50 members and 100 non-members: 150 flagged, one third of them members.
2. e^{1} ≈ 2.7 and e^{8} ≈ 2,981. The second guarantee is far weaker.
3. An average over everybody can hide a few people who are identified with high confidence. Look at the success at low false-positive rates.
