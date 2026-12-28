This reading assumes you know lesson 2.1: processes, the kernel and system calls. It explains how one machine is made to look like many, what a container really is, and how strong each wall is.

## Start from zero
**The problem.** You have one computer and three jobs: a web server, a database and an experimental script. On one operating system they share files, network and fate: break one and you stand beside the others. Three computers would separate them, at three times the hardware.

**Answer one: a virtual machine.** A program called a **hypervisor** imitates a whole computer. You install a complete operating system on it.
1. You give the virtual machine some processor cores, memory and a virtual disk, which is really a file.
2. The guest system boots exactly as on real hardware.
3. When it does something sensitive, the processor hands control to the hypervisor, which does the work inside the limits you set.
4. You can save a **snapshot** and return to it, or delete the whole machine.

**Answer two: a container.** No second computer and no second kernel. An ordinary process is shown a small world: its own files, its own list of processes, its own network.
1. An **image** is a package holding a program with the libraries and files it needs.
2. A tool such as **Docker** starts a process from the image.
3. The Linux kernel applies **namespaces** (what the process sees) and **cgroups** (how much it may use).
4. Delete the container and the image is still there to start a fresh one.

**An everyday analogy.** A virtual machine is a separate house; a container is a locked room in a shared flat. The analogy breaks twice: the "houses" still stand on the same processor and can leak traces through its caches, and the "room" can be opened much wider than its owner intended by one command-line option.

**Parts, together.** Hardware runs a host kernel or a hypervisor. Above a hypervisor sit guests with their own kernels. Above a host kernel sit containers that share it.

| Word | Meaning |
| Host / guest | the real system / the system inside a virtual machine |
| Hypervisor | software that creates and runs virtual machines |
| Type 1 / type 2 | a hypervisor on the hardware / on an operating system |
| VT-x, AMD-V, EL2 | processor support for hypervisors (Intel, AMD, ARM) |
| Snapshot | a saved state to return to |
| Container | a process with a private view, sharing the kernel |
| Image | the packaged files a container starts from |
| Docker | a widely used tool that builds images and runs containers |
| Dockerfile | the recipe for building an image |
| Registry | a server that stores images |
| Daemon | a program that runs in the background |
| Socket | here, the local door through which the daemon takes commands |
| Namespace / cgroup | limits what a process sees / how much it uses |
| seccomp | a filter on which system calls a process may make |
| Sandbox | any cage that reduces what a program may do |
| microVM | a very small, quick virtual machine |
| Emulated device | hardware imitated in software for a guest |

## Why virtualisation exists
Running one service per physical machine wastes hardware. Running many services directly on one system lets a fault or an intrusion in one reach the others. Virtualisation gives separation without buying more machines.

## The three boxes
| | Virtual machine | Container | Sandbox |
| What it is | a whole computer presented by software | a process with a private view | any restriction on a program |
| Kernel | its own | the host's | the host's |
| Built by | a hypervisor, helped by CPU features | namespaces and cgroups in Linux | seccomp, browser rules and similar |
| Weight | heavy, starts in tens of seconds | light, starts in about a second | very light |

A **hypervisor** runs either directly on the hardware (type 1) or as a program on an operating system (type 2, such as VirtualBox). Intel VT-x and AMD-V add a mode above the guest kernel. On ARM this is EL2.

## How Docker works
1. A **Dockerfile** lists a base image and the steps to add your software.
2. Building it produces an **image**: a stack of read-only layers.
3. Running the image creates a **container**: a writable layer on top, **namespaces** for its own view of processes, files and network, and **cgroups** for limits.
4. A background service, the Docker daemon, does this work. It usually runs as **root**.
5. Images are shared through **registries**. Pulling one means running code that somebody else assembled.

On Windows and macOS, Docker Desktop runs Linux containers inside a virtual machine.

## Attack surfaces
- **Configuration.** `--privileged` removes most restrictions. A mounted host folder can be changed from inside. A mounted Docker socket lets the container ask the daemon for a new container with full access to the host.
- **Runtime bugs.** CVE-2019-5736 let a root process in a container overwrite the `runc` binary on the host.
- **Kernel bugs.** One kernel serves every container, so one flaw there can cross all the walls.
- **Emulated devices.** VENOM (CVE-2015-3456) was a flaw in QEMU's virtual floppy controller that a guest could use to write into the host process.
- **Shared hardware.** Guests on one processor share caches. Side channels of the Spectre family can cross boundaries that software enforces.

## Defences and their limits
| Defence | Effect | Limit |
| Run as an ordinary user in the container | a break-in has fewer rights | a kernel flaw may still give root |
| Drop capabilities, keep seccomp on | fewer doors into the kernel | some programs need the doors |
| Read-only files, no socket | less to change | does not stop data being read |
| Trusted, updated images | fewer known flaws | unknown flaws remain |
| Virtual machine for unknown code | separate kernel | heavier, and the hypervisor can have flaws |

## In your world
Use containers to keep your own services tidy and separate. For code you do not trust, or an AI agent that runs commands, use a virtual machine that holds no keys and no research data, and throw it away afterwards.

## Exercise
On a machine of your own:

1. A service runs in a container with `-v /home/you:/data` and `--privileged`. Name two things a break-in could do.
2. Rewrite the run command so that the container can read one folder only.
3. Your colleague says a container is as safe as a virtual machine because it has its own file system. What is wrong?

## Solution
1. Read or destroy everything in your home folder, and use the privileged access to reach the host's devices and take over the machine.
2. Remove `--privileged` and use `-v /home/you/input:/data:ro`, with `--user` set to an ordinary user.
3. The private file system is only a view. All containers call the same host kernel, so a kernel flaw crosses the boundary.
