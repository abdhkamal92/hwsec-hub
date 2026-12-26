Functional verification shows that a design does what it should. Security verification has to show that it does not do anything else. This reading collects the patterns behind most RTL security bugs and turns them into review questions.

## The negative requirement
"The debug port shows the key when unlocked" is testable with one example. "The debug port *never* shows the key when locked" is a statement about all modes, all sequences and all resets. Write each security requirement in the second form: an asset, a condition, and the word "never".

```
always @(*)
  if (unlocked | test_mode)  dbg_out = key;     // the bug
  else                       dbg_out = 0;
```

Tests existed for locked and for unlocked. The combination of locked and test mode was never asked about.

## The usual suspects
| Pattern | What happens | Review question |
| Debug or scan reaches a secret | key can be shifted out | is every secret cleared on entry to test mode? |
| Incomplete reset | key survives a warm reset | which registers have no reset, and do they hold secrets? |
| Address decoding | an alias reaches a protected register | are the upper address bits checked? |
| Late permission check | data is on the bus before the check ends | is data gated by the result? |
| Lock register | can be written again, or resets with a peripheral | is it write-once until power-on reset? |
| Uninitialised value | X in simulation, 0 or 1 in silicon | is there an X in a security signal? |

MITRE's CWE list has a hardware section with these classes. It is a good template for a review sheet.

## State machines
Take 5 states in 3 flip-flops: three codes are unused. In simulation they never occur. A glitch reaches them. Without a safe default the machine may hang there, or a decoder that uses only one bit may read "authorised".

- Encode with a distance of at least three between states. A single flip then never produces another valid state.
- Send each invalid code to an alarm state that can only be left by a reset.
- Tell synthesis to keep it. Otherwise the tool sees that the code is unreachable and removes your protection.

## The helpful enemy
Synthesis preserves function, not security. It merges duplicate registers (your redundant check), removes "useless" writes (your erasure of the key), and restructures masked logic. Each protection needs a constraint that keeps it, and a check on the netlist that it is still there. A simple method: count instances of the protected module before and after.

## Habits that pay
1. List the assets, and where each one lives.
2. One module decides on access, not every block for itself.
3. Everything is denied unless it is permitted.
4. Secrets are cleared on reset, test, error and power-down.
5. Security signals have more than one bit and an alarm for illegal values.
6. A second person reviews each change to security logic, including "only a timing fix".

> A test bench contains the questions that the designer thought of. The bug is in the question that nobody thought of.

## Exercise
A register block has a 12-bit address bus. The decoder checks only `addr[7:0]`. The key is at 0x040 and may be read only by secure masters. The rule compares the full address: `if (addr == 12'h040 && !secure) deny;`

1. At how many addresses does the key appear?
2. Give an address where a normal master can read it.
3. Suggest two repairs, and say which is more robust.

## Solution
1. Four bits are ignored, so 16 addresses.
2. 0x140, for example. The rule does not match, and the decoder selects the key register.
3. Either decode all 12 bits and return an error for unknown addresses, or place the check *behind* the decoder on the select signal of the register: `deny = sel_key && !secure`. The second is more robust, because check and access then use the same signal and cannot differ. Do both.
