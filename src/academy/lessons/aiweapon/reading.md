AI also changes the attacker's work. This reading separates what has been documented from what is feared, and derives what a defender should change.

## What becomes cheaper
| Activity | Before | Now |
| Personal deception mails | time for each victim | almost free, in every language |
| Imitating voice and face | studio | a few seconds of recording |
| Searching code for holes | specialists | partly automatic |
| Understanding a patch and writing an attack | days | shorter |

What does *not* become cheaper: breaking sound cryptography. A key with 128 bits still needs 2^{127} attempts on average. At 10^{18} per second, that is 1.7 × 10^{20} seconds, more than 5 × 10^{12} years. A model does not change this number.

## Documented cases
**Video conference, 2024.** An employee of an engineering company transferred about 25 million dollars after a video call in which the colleagues were imitations. No system was penetrated. The process failed: a picture and a voice were enough as proof.

**Finding holes, 2025.** In the final of a DARPA competition, automatic systems found 54 of 63 planted vulnerabilities in large programs, and repaired 43. In addition they discovered real, previously unknown ones. This technology is available to both sides.

**An espionage campaign, 2025.** Anthropic reported in November 2025 that a group had used its model to carry out much of an attack campaign with a high degree of automation. The report also mentions that the model sometimes invented results, which the attackers had to check. It is the statement of one manufacturer about its own product, so treat it as a serious source with limited possibilities of verification.

## The race for time
The important quantity is the time between the publication of a patch and its installation. The patch shows where the hole was. If the attacker needs three days instead of thirty, then a monthly update cycle leaves an open window of up to 27 days, where before it was nearly none.

For hardware products this means: the update path from lesson 4.3 is a part of the defence that must *run quickly*. A device that can only be updated in the workshop has lost this race.

## Defence without magic
- **Second channel for money and rights.** Call back on a number already known. This helps against any imitation, no matter how good.
- **Bound authentication.** Passkeys sign the address of the page. A perfect copy of the page gets no valid signature (lesson 0.2).
- **AI for triage.** Ten million log lines per day, of which 30 are important. A model can group and order them. A person decides.
- **Search yourself first.** Use the same tools on your own code and RTL before others do it.

One calculation on alarms: with 10^{7} events per day, 10 real ones, 99 % detection and a false alarm rate of 0.1 %, there are 10,000 false alarms for about 10 real ones. The *false alarm rate* decides whether a system is usable, not the detection rate.

> AI lowers the price of known attacks. So the defences that never depended on the attacker being lazy are the ones that remain.

## Exercise
A detector for forged calls recognises 98 % of forgeries and raises a false alarm for 1 % of genuine calls. 1 of 5,000 calls is forged.

1. An alarm sounds. How probable is a forgery?
2. What do you conclude for the process?
3. Which measure would be independent of the detector?

## Solution
1. Per 5,000 calls: 0.98 correct alarms and 50 false ones. 0.98/50.98 = 1.9 %.
2. An alarm must not block, and silence must not count as proof. The detector is a hint.
3. Calling back on a known number, plus the approval of a second person above a certain amount.
