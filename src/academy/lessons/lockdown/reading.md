The attacks of module 5 leave the specified operating range. This reading designs a defence in layers against them, with numbers for the sensor, the code and the reaction.

## Think in layers
| Layer | Question | Example |
| Prevent | Can the glitch reach the logic? | internal regulator, internal clock |
| Detect | Do we notice it? | voltage, clock and light sensors |
| Tolerate | Is a single fault harmless? | duplicated check, coded state |
| React | What does an attempt cost? | erase keys, count, lock |

No layer is enough. A detector has a threshold, and an attacker will work just below it.

## A canary for timing
The canary is a copy of the critical path with extra delay. Its output is compared with the expected value at every clock edge. If the canary fails, the real path may be next.

Assume a clock period of 2 ns, a critical path of 1.6 ns, and a canary of 1.8 ns at the nominal voltage. The canary fails when the delay has grown by the factor 2/1.8 = 1.11, and the real path fails at 2/1.6 = 1.25. The window between 11 % and 25 % is the margin for detection.

Two limits. First, the canary sits in one place, and a local EM pulse may hit elsewhere, so several are distributed. Second, a false alarm in the field is a product return. The canary must stay silent in the slowest corner, at the lowest permitted supply, after ten years of ageing.

## Voltage and clock monitors
A regulator with a bandwidth of 1 MHz does not see a 10 ns pulse. The detector has to be faster than the regulation loop: a comparator with a reference, or a flip-flop that is designed to flip first. For the clock, use an internal oscillator, or compare the external clock with one. Limits on both frequency and the length of each single phase are needed, because one short cycle does not move the average.

## Code that survives one skip
```
status = FAIL;                      // 0x3CA5965A
status = verify();                  // OK = 0xC35A69A5
if (status == OK) {
    wait_random();
    if (verify() == OK) start();    // the only way to start
}
lock();
for (;;) ;                          // if lock() itself is skipped
```

- The default is refusal. A skipped assignment leaves FAIL, and every path that does not pass both checks ends in `lock()`. Never write `if (status != OK) lock(); start();`: skipping that one branch starts the chip.
- The two constants differ in all 32 bits. A stuck or cleared register matches neither.
- The second check comes after a random delay, so a second pulse at a fixed distance usually misses.

If a well-tuned glitch succeeds with p = 1 %, two independent ones succeed with p^{2} = 0.01 %. The word "independent" carries the argument. Two identical checks directly after one another may both fall to one long pulse.

In a state machine use the same idea: encode states with a Hamming distance of at least three, and send every unused code to the alarm state. Synthesis removes unreachable states by default, so this needs an explicit setting.

## The reaction decides
Tuning a glitch takes thousands of attempts at different delays and widths. If every alarm increases a counter in non-volatile memory, *before* the sensitive operation continues, then the attacker has a budget. An order that matters: count first, then react. If the device resets first, cutting the power at the right moment avoids the count.

> A sensor without a reaction is a log file. A reaction without a persistent counter is a delay.

## Exercise
A glitch succeeds against a single check with probability 1/2,000 per attempt. The device can be tried 10 times per second.

1. What is the mean time to success with one check?
2. And with two independent checks?
3. A counter locks the device after 20 alarms, and the sensor sees 90 % of the attempts. What is approximately the attacker's chance against the *single* check?

## Solution
1. 2,000 attempts, 200 seconds.
2. 2,000^{2} = 4 million attempts, 400,000 seconds, or 4.6 days.
3. Twenty alarms correspond to about 22 attempts. The chance is about 22/2,000 = 1.1 %. The counter with a single check beats the double check without a counter, because the second attacker only needs patience.
