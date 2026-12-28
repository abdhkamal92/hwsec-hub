Authentication is hard to digest because its words arrive all at once. This page puts them in the order in which the problems appear. Each idea exists because the one before it was broken. If you remember the story, you can rebuild the vocabulary from it.

## The map
| Step | What the guard does | How the thief gets in | What repairs it |
| 1 | believes a name | says the name | ask for evidence |
| 2 | checks a fixed word, open or encrypted | records it and plays it again (**replay**) | a new question each time (**challenge-response**) |
| 3 | asks, but proves nothing himself | plays the guard at a fake door | both sides prove (**mutual authentication**) |
| 4 | gets a fresh, correct answer | passes the question to Nadia and the answer back (**relay**) | tie the answer to the place or the purpose |
| 5 | keeps a copy of every secret | steals the drawer | keep only **public keys** |

## Three words that are not the same
- **Identification** is a claim: "I am Nadia."
- **Authentication** is the check of that claim, using evidence.
- **Authorization** is the decision about what Nadia may do.

They happen in this order, and an error moves forward. If authentication accepts the wrong person, the authorization rules then work perfectly for the wrong person.

A quick way to tell them apart when something goes wrong: ask "did we have the wrong person?" If yes, authentication failed. If it was the right person doing something they should not be able to do, authorization failed.

## Evidence and its first day
Evidence is something you **know**, something you **have**, or something you **are**. Two pieces of the same kind are usually lost together, so multi-factor authentication asks for two different kinds.

Every check compares with something stored earlier. Storing it is **enrollment**, and each later comparison is **verification**. The one who proves is the **prover**, the one who checks is the **verifier**. If the thief is present at enrollment, every later check is correct and useless. Account recovery ("I forgot my password") is a new enrollment, so it needs the same care.

## Why encrypting the password did not help
This is the point where most people get stuck. Encryption hides the *meaning* of a message. The thief does not need the meaning. If the same bytes open the door every day, the bytes themselves are the key.

So the evidence needs a second property besides being correct: **freshness**. It must be made now, for this request. The usual way is challenge-response:

1. The verifier sends a number it has never used, a **nonce**.
2. The prover computes an answer from the nonce and the secret.
3. The verifier checks the answer.

The secret never travels. Two conditions hold it up: the nonce must not repeat, and nobody may predict it. If either fails, answers can be recorded or collected in advance.

## Replay and relay
| | Replay | Relay |
| The answer is | old | new |
| The real owner is | absent | present somewhere else, without knowing |
| Does a nonce stop it? | yes | no |
| What helps | a nonce, a counter, a timestamp | measuring distance, or showing the owner what they approve |

A relay breaks no cipher. It breaks an assumption that nobody wrote down: "if the answer is right, the owner is here."

## Where the secret lives
With a **shared secret**, the verifier can do everything the prover can, so a stolen verifier database lets the thief be anyone. With a key pair, the **private key** makes a **signature** and the **public key** only checks it. The stamp in the video is a picture of this idea, and it has a limit: a real stamp can be copied from its mark, while computing a private key from a public key is not feasible in practice with today's computers and well-chosen keys.

One question remains: whose public key is this? A **certificate** answers it. It is a statement, signed by somebody you already trust, that this key belongs to this name.

## Three neighbours
- **Encryption** says who can hear. It does not say who is speaking. A perfectly encrypted line to the thief is still a line to the thief.
- **Message authentication** says that these words are Nadia's and were not changed. Knowing that Nadia is at the door says nothing about a note that arrives later.
- **A session** stretches one moment of proof over the next hour. Whoever holds the ticket skips the proof, so tickets are short-lived and dangerous steps ask again.

## In a chip
Replace Nadia with a sensor and the guard with a server, and nothing in the story changes. One thing is added: the thief can take the sensor home. So the question "where does the secret live?" becomes a question about silicon. A PUF (Module 7) derives the reply from manufacturing differences. It still needs an enrollment, it is still sometimes wrong, and it can still be imitated if its replies can be modelled.

## Five questions for any system
1. What is the evidence: know, have, or are?
2. Is it fresh, or can it be recorded?
3. Who proves to whom?
4. What is the evidence tied to: this place, this message, this purpose?
5. Where is the secret kept, and how was it enrolled?

> When you read a protocol paper, write these five questions in the margin first. Most messages in the protocol are there to answer one of them.

## Exercise
1. For each case, say which word applies: (a) you type your user name; (b) you put your finger on the sensor; (c) the system refuses to show you the salaries page.
2. A student designs a door lock: the card sends its number encrypted with AES, using the same key each time and nothing else. Is it safe against a recording? Why?
3. A server uses the current minute as its challenge. Which of the two conditions on a nonce does it break, and what can the thief do?
4. A car opens when the key in your pocket answers a fresh challenge correctly. Name the attack that still works, and one repair.
5. Apply the five questions to unlocking your phone with your face.

## Solution
1. (a) **Identification**. (b) **Authentication**. (c) **Authorization**.
2. No. The encrypted number is the **same every time**, so a recording opens the door. This is a **replay**. The lock should send a new challenge, and the card should answer it using its key.
3. Both. The minute is **predictable**, so the thief can ask the real owner for a future minute's answer in advance. It also **repeats** within the same minute, and again later if the clock value has no date.
4. A **relay**: two people pass the signals between the car and the key inside the house. A repair is to measure the reply time with radio made for it (UWB), or a key that switches off its radio when it is not moving.
5. For example: the evidence is something you **are**. Freshness comes from a check that a live face is there and not a photo. Only you prove yourself; the phone does not prove to you that it is your phone. The result is tied to this phone. The face template is kept **inside the phone's secure hardware**, and it was enrolled when you set the phone up, after your passcode.
