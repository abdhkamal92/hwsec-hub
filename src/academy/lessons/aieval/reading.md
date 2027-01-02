This lesson explains how to test an AI system and how much a test result means. It assumes the lessons on prompt injection, retrieval and agents.

## Start from zero
Ordinary code gives the same output for the same input. A language model **samples** its answer from probabilities, and its input is free human language. So you measure **rates**, not a single pass or fail.

- **Test set:** fixed cases that can be run again.
- **Attack success rate (ASR):** successful attempts divided by all attempts.
- **Utility:** how well normal tasks are still done. **Over-refusal** is refusing harmless requests.
- **Red team:** people who attack with permission to find what fixed tests miss.
- **Regression test:** a case that once failed and is now run after every change.

## The loop
1. Write down the harms that must not happen.
2. Write cases and a success check for each, automatic where possible.
3. Run each case many times.
4. Fix, and keep the failing case in the set.
5. Rerun after any change of model, prompt, tool or data source.

## How much do zero failures prove?
If no success is seen in *n* independent trials, the 95 % upper bound on the true rate is about **3/n** (the rule of three).

| Trials with 0 successes | Rate may still be up to |
|---|---|
| 20 | about 15 % |
| 100 | about 3 % |
| 1,000 | about 0.3 % |

The rule assumes independent trials that resemble real use. An attacker chooses and adapts, so it is optimistic against an adversary.

## One study
A NIST technical blog (January 2025) on agent hijacking reported, for one model: the strongest baseline attack succeeded 11 % of the time, and the strongest new red-team attack 81 % on held-out tasks. Repeating five attacks 25 times each raised the average success from 57 % to 80 %. These numbers belong to that setup.

## Red teaming rules
Written authorisation, a defined scope, a test environment with fake data, **canary** secrets to detect leaks, the whole system under test (sources, tools, memory, output), and reproducible findings.

## Reporting
State the cases, the number of trials, the rate, the version and what was **not** tested. Benchmarks such as AgentDojo (97 user tasks, 629 security test cases) help comparison but are not your system. NIST AI 600-1 is a starting list of generative AI risks.

## References
- [NIST AI 600-1: Generative AI Profile](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf)
- [NIST: Strengthening AI agent hijacking evaluations](https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations)
- [AgentDojo](https://arxiv.org/abs/2406.13352)

## Exercise
On paper.

1. An attack succeeded in 0 of 60 trials. What is the approximate 95 % upper bound?
2. You must claim a rate below 1 %. How many clean trials do you need, at least?
3. A filter lowers attack success from 20 % to 1 % and refuses 30 % of normal requests. Is it a good result?

## Solution
1. 3/60 = 5 %.
2. 3/n ≤ 0.01 gives n ≥ 300, and only for trials that represent the attacker.
3. No. It loses much of the usefulness, and 1 % against an attacker who can retry for free is still reachable. Controls outside the model are needed.
