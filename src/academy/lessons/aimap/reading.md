Before we discuss single attacks on AI systems, we need a map. This reading describes the parts of such a system, what an attacker wants from each, and why the known rules of security apply only partly.

## Start from zero
**Program and model.** In an ordinary program a person writes the rules. For "is there a cat in this photo?" nobody can write them, so the rules are replaced by a **model**: a function with numbers in and numbers out, whose behaviour is set by numbers called **weights**.

**Inside.** The input becomes numbers (pixels, or pieces of text). Layers of multiply-and-add transform them, the same MAC operation you know from hardware, with a simple non-linear step between layers. The output is a set of scores, read as probabilities.

**The analogy and where it breaks.** Training is like trimming a circuit with millions of knobs until the measured output matches the wanted one. It breaks because a circuit has a specification and equations you can check. A model has only the examples it saw and the tests you ran.

**The lifecycle**

| Stage | What happens | Who could interfere |
| Collect data | examples are gathered and labelled | anyone who can write into the source |
| Train | weights are adjusted to reduce the error | whoever controls the code or the machines |
| Evaluate | tested on examples held back | a test set that misses the attack |
| Package | weights are saved to a file | whoever can swap the file |
| Deploy | a server with a GPU loads it | whoever controls the server |
| Use | new inputs, answers out (inference) | every user, and every document it reads |
| Update | retrained or replaced | same as the first stages again |

**Glossary.** *Model*: the function. *Weights*: its stored numbers. *Training*: setting the weights. *Inference*: using them. *Parameter*: another word for a weight or bias. *GPU*: a chip with many multipliers working in parallel. *LLM*: a large model of text.

## Two phases
**Training.** Data go in, and weights come out. The weights are changed in small steps so that the error falls: w ← w − η·∂L/∂w. This is repeated millions of times.

**Inference.** The weights are fixed. An input is multiplied through the layers, and the result is a probability for each class or for the next word.

A model with 7 billion weights of 16 bits is a file of 14 GB. It contains no line that says "if this, then that". So there is also no line that one could review. That is the central difference from ordinary software.

## The map
| Part | Attack | Effect | Lesson |
| Training data | poisoning, back door | wrong behaviour on a trigger | 18.2, 18.3 |
| Input | adversarial example | wrong decision for one input | 18.2 |
| Context of a language model | prompt injection | the model follows the attacker | 19.1 |
| Interface | extraction by queries | a copy of the model | here, 18.4 |
| Outputs | reconstruction of training data | private data | here, 18.5 |
| Chip and memory | EM, Rowhammer, leftover data | weights stolen or destroyed | 18.6 |

Ask for each the classic questions: confidentiality, integrity, availability.

## Copying by asking
An attacker sends questions, records the answers and trains a new model on them. If the interface returns probabilities to many decimals, each answer contains much information. For a linear model with n weights, n + 1 exact answers are enough: this is a system of equations. You know this: it is the attack on the arbiter PUF from lesson 7.1, with a different label.

Remedies: round the outputs, limit the number of queries, look for systematic patterns. All three make it more expensive, none excludes it.

## What a model remembers
Large models can repeat rare training examples literally. **Membership inference** asks whether a particular record was in the training data. Typically, the model is more certain about data that it has seen. The strict remedy is differential privacy from lesson 12.2, with a cost in accuracy.

## Whose fault is a wrong answer?
A language model produces *probable* text. Probable is not the same as true. In 2024 a Canadian tribunal decided that an airline was liable for wrong information that its chatbot had given to a customer. The operator could not refer to the model. From an engineering view this means: an output that has consequences needs a check that does not consist of the same model.

## What is new and what is not
Not new: access control, logs, signed files, updates, separation of rights. These cover many real incidents.

New: instruction and data share one channel, behaviour cannot be proven, and errors occur statistically. For the last point the way of thinking from reliability helps: with 200 tests without a failure, the failure rate is below 3/200 = 1.5 % with 95 % confidence, and not zero. An attacker does not draw at random either, but searches for the failure.

> Treat a model as a component with an unknown specification: useful, tested, and never the last line of defence.

## Exercise
A service offers a linear classifier with 100 weights and an offset. It returns the exact value.

1. How many queries reveal the model?
2. The service rounds and returns only "yes" or "no". Estimate the queries for 99 % agreement with the formula ε ≈ 0.5·(n + 1)/N.
3. What does this say about a limit of 1,000 queries per day?

## Solution
1. 101 queries with linearly independent inputs.
2. N = 0.5 × 101/0.01 = 5,050.
3. After six days the model is copied, or in one day with six accounts. The limit slows the attacker down and does not stop them. It must be combined with detection.
