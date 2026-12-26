A fault attack does not listen. It makes the chip compute something wrong at a chosen moment. This reading links the physics to timing closure, a subject you already know, and then shows how one wrong result becomes a key.

## Faults as a timing violation
A flip-flop captures correct data if

```
T_clk  ≥  t_clk-q + t_logic + t_setup
```

Sign-off checks this at specified corners. An attacker simply leaves the corner. For a short-channel transistor the delay follows roughly t ∝ V/(V − V_{th})^{α}, with α near 1.3. Take V_{th} = 0.35 V and drop the supply from 0.9 V to 0.65 V:

```
0.9 V :  0.9 / 0.55^1.3 = 0.9 / 0.460 = 1.96
0.65 V:  0.65 / 0.30^1.3 = 0.65 / 0.209 = 3.11      ratio 1.59
```

A path with 20 % slack now needs 1.59 × 0.8 = 1.27 clock periods and fails. Paths with less delay still pass, so only *some* bits are wrong. That selectivity is what makes the fault useful.

| Method | Precision in time | Precision in space | Equipment |
| Voltage glitch | nanoseconds | whole supply domain | a transistor and an FPGA |
| Clock glitch | one cycle | whole clock domain | needs an external clock |
| EM pulse | nanoseconds | about a millimetre | probe and pulse generator |
| Laser | nanoseconds | about a micrometre | open package, optical bench |

## One wrong RSA signature
RSA with the Chinese remainder theorem computes s_{p} = m^{d} mod p and s_{q} = m^{d} mod q, and combines them. It is about four times faster. If only s_{q} is wrong, the faulty signature s' is still right modulo p. Therefore s'^{e} − m is a multiple of p but not of q:

```
p = gcd( s'^e − m , n )
```

One faulty signature and one division algorithm give the private key. The attacker needs to know m, and does not need to know what the fault did.

## Faults in AES
Differential fault analysis needs little more. A random fault in one byte before the MixColumns of round 9 changes exactly four ciphertext bytes. Because MixColumns is known, only certain differences are possible, and each pair of right and wrong ciphertexts leaves few candidates for four key bytes. Two such pairs per column, eight in all, usually determine the last round key. A fault one round earlier reaches all columns, and one or two pairs can be enough.

## Skipping instead of computing
The most common target in practice is not cryptography at all. It is the branch after the check: "if the signature is valid, start". A glitch that makes the processor skip or misread one instruction starts any firmware. This is how several game consoles and microcontrollers with read protection were opened.

> A cipher is designed so that its *correct* outputs reveal nothing. It makes no promise about incorrect ones.

## What helps
- **Do not release a wrong result.** Verify the RSA signature with e before output. For AES, compute the inverse or a check code.
- **Repeat in a different form.** Two identical runs can be hit by two identical glitches. Vary the time and the data path.
- **Encode decisions.** Use values that are many bits apart, and treat all other values as an attack.
- **Watch the conditions.** Voltage, clock and light sensors, and delay canaries, as in lesson 4.2.
- **React.** Count the alarms in non-volatile memory. A glitch needs hundreds or thousands of attempts to tune, and a chip that locks after ten alarms takes that away.

## Exercise
RSA with p = 11, q = 13, n = 143, e = 7, and the message m = 5. The correct signature is s = 125, because 125^{7} mod 143 = 5. A glitch hits the half modulo 13, and the device sends s' = 37.

1. Check that s and s' agree modulo 11 and differ modulo 13.
2. Compute s'^{7} mod 143. Hint: 37^{2} mod 143 = 82.
3. Find a prime factor of n.
4. What single check in the device would have stopped this?

## Solution
1. 125 mod 11 = 4 and 37 mod 11 = 4. Modulo 13 they are 8 and 11.
2. 37^{2} = 82. 37^{4} = 82^{2} = 6724 mod 143 = 3. 37^{6} = 3 × 82 = 246 mod 143 = 103. 37^{7} = 103 × 37 = 3811 mod 143 = 93.
3. 93 − 5 = 88, and gcd(88, 143) = 11. The other factor is 143/11 = 13.
4. Computing s'^{e} mod n before output gives 93, not 5. The device then sends nothing and counts an alarm.
