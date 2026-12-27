Encryption protects data at rest and in transit. This reading is about the third state, data in use, and about two methods that compute without seeing: secret sharing and homomorphic encryption.

## Sharing a number
Pick a modulus q = 10,007. The secret 9,000 is split into three random-looking parts: 4,321, 7,777, and the rest, 9,000 − 4,321 − 7,777 = −3,098 mod 10,007 = 6,909. Two parts reveal *nothing*, since for each possible secret there is a suitable third part. This is perfect security, without any assumption about computing power.

**Adding is free.** Each server adds its shares of a and of b. The results are shares of a + b.

**Multiplying needs a conversation.** Beaver's trick uses a prepared random triple with c = a·b, all shared:

```
open   d = x − a      e = y − b          (both look random)
then   x·y = c + d·b + e·a + d·e
```

Every server computes its part from its own shares. The cost is one round of messages per multiplication, or per layer of multiplications. With 20 ms between servers and a circuit of depth 100, that is 2 seconds of waiting, whatever the processors can do.

The assumption: not all servers cooperate. Three servers of the same cloud provider do not satisfy it.

## Computing on ciphertexts
In homomorphic encryption one server is enough. The user encrypts, the server computes, only the user can decrypt.

*Additively* homomorphic schemes such as Paillier are old and practical: multiplying two ciphertexts adds the plaintexts. An electricity company can add the readings of a thousand meters without seeing a single one.

*Fully* homomorphic schemes, since 2009, allow addition and multiplication, and so any circuit. They rest on the noisy equations of lesson 10.2. Noise grows with each operation: additions add it, multiplications multiply it. When it reaches q/2, the result is lost. **Bootstrapping** evaluates the decryption circuit under encryption and thereby produces a fresh ciphertext. It is the most expensive step.

## Why it needs hardware
| Item | Order of magnitude |
| Size of a ciphertext | from kilobytes to megabytes for a few thousand numbers |
| Slowdown on a processor | 10^{3} to 10^{6}, depending on the task |
| Accelerators in publications | 10^{3} times faster than a server and more |

The operations are again NTTs, with polynomials of 2^{15} to 2^{17} coefficients and numbers of more than 1,000 bits that are split into words. The bottleneck is not the multiplier but the memory bandwidth. This is why proposals contain hundreds of megabytes of SRAM.

Note the unit of comparison. "5,000 times faster than a CPU" may still be slower than a computation without encryption.

## Which one when
| Situation | Choice |
| Sum of many values | additive scheme or shares |
| Several independent parties, good network | secret sharing |
| One untrusted server, small circuit | homomorphic encryption |
| Large programs, trust in a chip maker | enclave (TEE) |

> What is protected is the input. The *output* can still reveal it. The average of two salaries tells each of the two what the other one earns.

## Exercise
Three servers hold additive shares mod 101 of x: (15, 80, 40), and of y: (50, 60, 3).

1. Find x and y.
2. Give the shares of x + y, and check the sum.
3. How does one compute shares of 5·x, and does it need communication?

## Solution
1. x = 135 mod 101 = 34. y = 113 mod 101 = 12.
2. (65, 140 mod 101 = 39, 43). The sum is 147 mod 101 = 46 = 34 + 12.
3. Each server multiplies its share by 5: (75, 97, 99). The sum is 271 mod 101 = 69, and 5 × 34 = 170 mod 101 = 69. No communication is needed for public constants.
