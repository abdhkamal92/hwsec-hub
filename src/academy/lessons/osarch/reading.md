This reading assumes you know digital hardware but not operating systems. It explains what an operating system does, how it keeps programs apart, and where those walls can break. Lesson 1.1 is not required.

## What it is and why it exists
A computer has one set of processors, memory and devices, and many programs that want them. The **operating system** shares them out. Its core, the **kernel**, is the only software allowed to control the hardware directly. It has two jobs: make programming easy, and stop one program from harming another. Security rests on the second.

## The main parts
| Part | What it does | Security role |
| CPU privilege modes | user mode is restricted, kernel mode is not | hardware refuses privileged instructions in user mode |
| Process | a running program with its own memory and an owner | the owner's rights limit what it may open |
| Virtual memory and MMU | translates each address through page tables | a process cannot name another's memory |
| System call | the defined entry into the kernel | the main trust boundary inside a machine |
| Driver | code that runs a device | usually runs with full kernel rights |

On ARM the modes are called exception levels: applications at EL0, the kernel at EL1, a hypervisor at EL2 and the secure monitor at EL3.

## How a file is read
1. The program calls `read`. It cannot touch the disk itself.
2. A system call switches the CPU to kernel mode at a fixed entry point.
3. The kernel checks the arguments and whether this owner may read this file.
4. A driver talks to the disk. The data is copied into the program's memory.
5. The CPU returns to user mode.

Step 3 is where many kernel flaws live: an argument chosen by the program is trusted too much.

## Attack surfaces
- **Kernel and driver bugs** reached through system calls. Success means kernel mode, from which every other wall can be removed and the intrusion hidden.
- **Privilege mistakes**, such as a service that runs as root without needing to.
- **Hardware behaviour.** Meltdown (2018) let user programs read kernel memory on many processors: work started before the permission check finished left a trace in the cache. Operating systems answered by unmapping most of the kernel from user page tables, at some cost in speed.

## Defences and their limits
| Defence | What it stops | What it does not |
| Non-executable data pages | running injected bytes | reusing code that is already there |
| ASLR | guessing addresses | an attacker who can first leak an address |
| Least privilege | a small program doing large damage | theft of what that user may already read |
| Signed drivers | unknown code in the kernel | a signed driver that has a flaw |

## In your world
Many microcontrollers have no MMU. Some have a memory protection unit that can fence regions, and many firmware builds do not use it. On such a device one overflow in a network parser may reach the key storage. This is the argument for putting keys in a hardware block that software can use but not read.

## Exercise
On your own computer:

1. List the running processes with their owners (`ps aux` on Linux, the Details tab of Task Manager on Windows). Which run as administrator or root?
2. A 32-bit address space uses 4 KiB pages. How many pages are there?
3. You run a downloaded script as your normal user. Name two things it can still harm, although it is not administrator.

## Solution
1. The answer depends on your machine. System services usually run as root or SYSTEM; your browser should not.
2. 2^32 / 2^12 = 2^20, about one million pages.
3. Any of your files (reading, deleting, encrypting them), your browser's stored sessions, and anything you have access to on the network.
