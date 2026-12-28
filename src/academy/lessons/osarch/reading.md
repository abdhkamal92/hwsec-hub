This reading assumes you know digital hardware but not operating systems. It explains what an operating system does, how it keeps programs apart, and where those walls can break. Lesson 1.1 is not required.

## Start from zero
Read this part first if "operating system" is only a name to you. No attack appears in it.

**What it is.** An operating system (Linux, Windows, Android, macOS, iOS) is the software that starts first and then manages the machine for all other software.

**Why it exists.** Imagine a board with no operating system. Your one program must itself drive the disk, the screen and the network card. Add a second program and new questions appear: who gets the processor, who may write to which part of memory, what happens when one of them crashes. The operating system answers them once, for everybody. If you have written bare-metal firmware with one main loop, you have lived in the world without it.

**An everyday analogy.** Think of a hotel. Guests (programs) do not walk into the boiler room; they ask reception (the kernel), which checks who they are and acts for them. The analogy breaks in two places. Reception is polite pressure, while here the processor itself refuses a forbidden instruction. And hotel guests can see each other in the lobby, while a process by default cannot even address another one's memory.

**How it normally works, step by step.**
1. You press power. The processor starts at a fixed address and runs **firmware** stored on the board (on a PC, UEFI).
2. The firmware starts a **boot loader**, which copies the **kernel** from disk into memory.
3. The kernel sets up memory protection and drivers, then starts the first **process**.
4. That process starts the services and the screen where you log in.
5. You open a program. The system copies it from disk into memory and creates a process with a number and an owner.
6. Many processes exist at once. A core runs one at a time; a hardware **timer** interrupts, the kernel saves where the process was and picks the next. This happens so often that they seem to run together.
7. When a process needs a file or the network, it asks the kernel.

**Main parts and how they interact.** A program asks the kernel through a system call. The kernel checks the request, then uses the file system to find the data and a driver to talk to the device. The processor and its memory management unit enforce that the program cannot skip this path.

| Word | Meaning |
| Hardware | the physical parts: processor, memory, devices |
| CPU, core | the processor; a core is one unit that executes instructions |
| RAM | working memory: fast, emptied at power off |
| Disk | storage that keeps data without power |
| Firmware | software stored in the hardware, run first |
| UEFI | Unified Extensible Firmware Interface, the firmware standard of current PCs |
| Boot loader | the small program that loads the kernel |
| Kernel | the core of the operating system, with full control of the hardware |
| Program / process | a file of instructions / that file while running |
| PID | process identifier, the number of a process |
| Driver | code that runs one kind of device |
| System call | a program's request to the kernel |
| User mode / kernel mode | restricted / unrestricted state of the processor |
| MMU | memory management unit, translates the addresses a program uses |
| MPU | memory protection unit, a simpler guard without translation |
| Page, page table | a fixed block of memory, and the table that maps it |
| RTOS | real-time operating system, a small one for embedded devices |
| ASLR | address space layout randomisation: things load at changing addresses |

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
