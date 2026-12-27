A hardware Trojan is a change that somebody else made to your chip. This reading puts numbers on why testing does not find it, and gives an honest picture of what the detection methods can do.

## Who can insert one
| Stage | Who | What they can change |
| Third-party IP | the supplier | RTL or netlist, with full knowledge of the function |
| Design house | an insider | anything, visible in reviews |
| EDA tools and scripts | whoever controls them | the netlist after your last look |
| Mask making and fabrication | the foundry | layout: cells in empty space, dopant levels |
| Package and test | the assembly house | extra dies, replaced parts |

You must decide which of these you trust. A comparison with a golden model needs a golden model. For bought IP there is none.

## The arithmetic of a trigger
A Trojan has a trigger and a payload. The trigger is chosen so that tests do not reach it. Take a comparator on 64 bits of data. A random test vector hits it with probability 2^{−64}. At 10^{9} vectors per second:

```
2^64 / 10^9 = 1.84 x 10^10 s  =  585 years on average to try them all
half of that for an even chance:  about 290 years, and 63 % after 585
```

The trigger costs some 64 XNOR gates and an AND tree, perhaps a hundred gates in a design of a hundred million. A sequential trigger, which needs several events in order, is even rarer.

The payload can be tiny as well: one multiplexer that sends the key to a radio, or one gate that forces the privilege bit. Payloads that only leak through a side channel do not change any output at all.

## What detection can do
**Before silicon.** Look for logic that never moves: signals with extremely low activity in simulation, inputs that have almost no influence on outputs. Such tools give a list of suspects, with false alarms, since error handlers look the same. Formal checks of information flow ("the key never reaches an output, except through the cipher") catch a payload without knowing the trigger.

**After silicon, without destroying the chip.** Compare power, delay or EM with a model. The Trojan is a small signal under process variation. If a chip draws 100 mA with 5 % variation, then 20 idle gates are hopeless. Measuring region by region helps, because variation is correlated locally and the Trojan is not.

**After silicon, with destruction.** Remove the layers, image them, and compare with the layout. For additional cells this works, and a study published in 2023 did it on several process nodes with good results. It says something about *that die*.

## Making insertion harder
- Leave no empty space: fill with logic that has a function and is tested, as in lesson 11.2.
- Lock or split the design, so that the fab does not understand it. Module 15 shows the limits.
- Monitor at run time: a small, trusted block that checks rules such as "no write to the key register in user mode".

## Test access as a ready-made backdoor
Nobody needs a Trojan if the scan chain is open. Scan connects all flip-flops into a shift register. An attacker who stops an encryption after one round and shifts out the state gets the key with simple algebra. Hence the rule of module 6: entering test mode first clears all secret registers, and in the field the test port needs authentication or is closed for good.

## Counting your own chips
Overproduction is not a change to the design, but the same foundry can do it. If each genuine chip is enrolled, by a PUF response or a key that is certified under your control, then a chip that is missing from your list is recognised at its first contact with the server.

> Tests show that a chip does what it should. Security needs the opposite statement, that it does *nothing else*, and no finite test proves that.

## Exercise
A Trojan triggers when a 40-bit field in a network packet has one value. Your test bench runs 10^{7} random packets per second.

1. What is the mean time until the trigger is hit?
2. You test for a week. What is the probability of finding it?
3. The attacker adds the condition that two such packets must arrive in a row. What changes?

## Solution
1. 2^{40} / 10^{7} = 1.1 × 10^{12} / 10^{7} = 110,000 s, about 30.5 hours.
2. A week is 604,800 s, or 5.5 mean times. 1 − e^{−5.5} = 99.6 %. A 40-bit trigger is a poor one.
3. The mean grows to 2^{80} packets, 1.2 × 10^{17} s, some four billion years. State makes triggers cheap and tests useless, so the search has to look at the *structure* of the logic and not at its outputs.
