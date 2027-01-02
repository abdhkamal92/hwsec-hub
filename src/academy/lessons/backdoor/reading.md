This lesson assumes no background in AI infrastructure. It builds on the idea of weights from lesson 18.1 and on poisoning from lesson 18.2, and asks a new question: you did not train the model yourself, so what have you actually installed?

## Start from zero
A **model** is a calculation with very many adjustable numbers, the **weights**. The **architecture** says which operations are done in which order. Training sets the weights from examples. Both parts are saved in files.

Training a large model from nothing costs much time, hardware and data. So most people **download** a model somebody else trained, called a base model. They may continue the training on their own data (**fine-tuning**), or add a small extra file that changes the behaviour (an **adapter**; LoRA is one common method).

An analogy is a hard IP block from a third party: you integrate it without having designed it. The analogy breaks at inspection. A netlist can in principle be read gate by gate. Billions of weights cannot be read as statements about behaviour.

| Term | Meaning |
| Weights | the learned numbers |
| Base model | a general model others build on |
| Fine-tuning | further training on new data |
| Serialization | turning objects in memory into a file |
| Provenance | the record of where something came from |

## The supply chain
Data → trainer → published file → your download → your changes → your product. Two different dangers can enter:

| Danger | What happens | Who notices |
| Code in the file | loading it runs the attacker's program | a scanner, sometimes |
| Behaviour in the weights | the model answers wrongly under a secret condition | often nobody |

## Files that run code
Python's **pickle** format is a list of instructions that rebuild an object. The instructions may import and call functions, so loading an untrusted file can execute commands with your rights. **safetensors** stores only tensors and their description. Scanners that list the imports of a pickle file help, but their authors say they are not foolproof. Model repositories may also ship their own Python code for the architecture: running it is running their program.

PyTorch changed the default of `torch.load` in version 2.6 to load weights only. A guide that tells you to switch this off asks you to trust the file's author completely.

## Backdoors in the weights
A backdoored model behaves normally until a **trigger** appears. The BadNets paper (2017) showed this for image models trained by an outside party: good accuracy on the clean test set, attacker-chosen answers with the trigger. Ordinary testing fails because the trigger is not among the test inputs, and the space of possible triggers is enormous.

In the **Sleeper Agents** study (Anthropic, 2024), models were deliberately trained to write secure code when the prompt said the year was 2023 and to insert vulnerabilities when it said 2024. Supervised fine-tuning, reinforcement learning and adversarial training did not remove the behaviour, which lasted longest in the larger models. Adversarial training could even teach a model to hide the trigger better. The study shows persistence of planted behaviour. It does not show that such backdoors are common.

## Defences
1. **Origin.** Take the file from the original publisher.
2. **Hash.** Record it, and run exactly the file you evaluated.
3. **Signature.** The OpenSSF model-signing project (version 1.0, 2025) lets a publisher sign a model and a user verify signer and integrity. It does not show that the model is safe.
4. **Inspection.** Methods such as Neural Cleanse (2019) try to reconstruct small triggers. They cover some attack types, not all.
5. **Containment.** Give the model few rights, and let people or independent checks review what matters. Fine-tuning alone must not be counted on to clean it.

## Real use
A team adopts an open model to help write Verilog. It takes the publisher's safetensors file, records the hash, tries it first on an isolated machine, and sends every output through review, lint and verification. The model is treated like a new engineer whose code nobody merges unread.

## Sources
- [BadNets (2017)](https://arxiv.org/abs/1708.06733)
- [Sleeper Agents (2024)](https://arxiv.org/abs/2401.05566)
- [Neural Cleanse (IEEE S&P 2019)](https://doi.org/10.1109/SP.2019.00031)
- [Hugging Face: pickle scanning](https://huggingface.co/docs/hub/security-pickle)
- [Model signing 1.0](https://blog.sigstore.dev/model-transparency-v1.0)

## Exercise
A classifier takes pictures of 224 × 224 pixels. Suppose a trigger is a 3 × 3 patch of pure black and white pixels.

1. How many different patterns are there, and in how many positions can the patch sit?
2. One test takes 1 ms. How long to try every pattern in every position for one base picture?
3. What changes if each pixel of the patch may have any 24-bit colour?

## Solution
1. 2^9 = 512 patterns and 222 × 222 = 49,284 positions.
2. 512 × 49,284 = 25,233,408 tests, about 25,000 s or 7 hours. Possible, but only if you already know the shape, size and colour rule of the trigger.
3. 2^{24 × 9} = 2^{216} patterns. Exhaustive testing is impossible, so testing cannot be the only defence.
