A2 is the best argument for having analog engineers in hardware security. Its trigger does not exist in any netlist simulation, because it counts with charge. This reading works out the numbers.

## Why not a digital counter
A digital trigger for a rare event needs state. Counting to a million takes 20 flip-flops plus logic, more than a hundred gates, which a comparison of the layout can find. The analog trigger replaces this by one small capacitor, a few transistors, and leakage. It occupies about the area of one standard cell.

## The charge balance
Each toggle of the victim wire moves a packet of charge ΔQ onto the capacitor C. Between toggles, leakage removes charge. If the toggle rate per cycle is a and the leakage is linear in the voltage (a decay by a fraction λ per cycle), then

```
V(n+1) = V(n) · (1 − λ) + a · ΔV
steady state :  V∞ = a · ΔV / λ
```

The trigger fires when V reaches the threshold V_{T}. Two consequences follow:

- **Critical rate**: a* = λ·V_{T}/ΔV. Below it, the level is never reached, however long you wait.
- **Above it**, the time is n = −(1/λ)·ln(1 − a*/a).

With λ = 0.0021 and a* = 7.5 %: at a = 5 %, V stops at 67 % of the threshold for ever. At a = 50 %: n = −476 × ln(1 − 0.15) = 77 cycles. A factor of ten in the rate separates "never" from "in an instant". This is a nonlinear filter that tests cannot stumble upon, since normal programs never toggle this wire quickly.

The attacker writes a program that does: for example, an instruction which rarely occurs, such as a division by zero, repeated in a loop. The payload then sets a flip-flop that holds the privilege level.

## Why each check misses it
| Check | Why it misses |
| Logic simulation | the netlist does not contain it |
| Scan test | the chip works as designed |
| Side channel comparison | a few transistors among millions |
| Visual inspection | the size of a filler or a normal cell |

It is inserted at the fab, after everything that you check.

## What helps
**Take away the space.** A2 needs empty area for a cell and tracks for two wires near its victim. A core with 80 % utilisation offers plenty. Filling with functional, testable cells reduces it, though 100 % is not possible because of routing.

**Protect the targets.** The payload needs a flip-flop with much power. Encode the privilege level in several bits, far apart. Then one flipped bit is an alarm.

**Watch the behaviour.** A monitor for abnormal activity on selected wires can look for the stimulus itself, such as a wire that toggles a thousand times in a row.

**Compare with images.** Delayer sample chips and compare them with the layout. Each cell and each via must be there, and nothing else.

> Digital tools ask what the logic does. A2 lives in the physics that these tools abstract away.

## Exercise
A trigger capacitor of 10 fF receives 0.5 fC with each toggle. The leakage is a constant 2 fA at first, and 200 fA at 125 °C. The clock is 100 MHz and the threshold is 0.5 V.

1. How many toggles are needed without leakage?
2. Is leakage important if the wire toggles every cycle? Compare the charge per cycle at 125 °C.
3. Below which toggle rate per second does the trigger never fire, at each temperature?

## Solution
1. ΔV = 0.5 fC/10 fF = 50 mV. Ten toggles.
2. 200 fA × 10 ns = 2 × 10^{−21} C, far less than 0.5 fC. No.
3. Leakage must exceed the charge supplied: 2 fA/0.5 fC = 4 toggles per second, and 200 fA/0.5 fC = 400 per second. With such low leakage, normal activity would fire it. That is why the attacker must build *deliberate* leakage in, and why the critical rate changes with temperature. For the attacker, this circuit is also a design problem over corners.
