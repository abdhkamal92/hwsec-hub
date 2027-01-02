This reading assumes you can read code a little but have never shipped software. It explains how software is built, where strangers' code enters, and how that path is attacked and defended.

## Start from zero
**Source code** is text written by people. A **build** turns it into something that runs, the **artifact**: an executable, a package or a firmware image. In chip terms the source is your RTL and the build is synthesis and place and route. The customer receives only the artifact.

**Git** stores the source and its history. A **repository** holds the files; a **commit** is one saved snapshot, named by a hash of its content and its parent; a **branch** is a line of work; a **pull request** offers a change for review before it is merged. The author name in a commit is ordinary text. Only a signature ties a commit to a key.

A **dependency** is someone else's library that your program uses. It is downloaded from a **registry**. Dependencies have dependencies (**transitive** ones), so a short list of your own choices becomes a long list of installed code, all running with your program's rights.

**CI/CD** (continuous integration and delivery) is a server that builds, tests and often publishes automatically after each change. To publish, it holds secrets: signing keys, registry tokens, deployment access.

The **software supply chain** is all of this together: people, code, libraries, tools, build machines and distribution.

## Where it is attacked
| Place | Attack | Example |
| A package name | a look-alike name catches a typing mistake | typosquatting |
| A maintainer | a stolen account publishes a bad update | account takeover |
| A project | a patient contributor gains trust and plants a backdoor | XZ Utils, CVE-2024-3094 |
| A shared library | an honest bug reaches thousands of products | Log4j, CVE-2021-44228 |
| The build system | code is added during the build; the source stays clean | SolarWinds, 2020 |
| The repository | a secret is committed and copied | leaked API keys |

## The defences and their limits
**Pin and verify.** A lock file records exact versions and hashes. It does not tell you that the pinned version is good.

**SBOM.** A machine-readable list of components, versions and suppliers. It answers "do we use it, and where?" It does not say whether a component is safe.

**Provenance and signing.** A signed record of which source, which builder and when. SLSA orders the assurance: at Build level 1 provenance exists, at level 2 a hosted build platform generates and signs it, at level 3 the build platform is hardened against tampering between builds. A signature proves origin, not quality, and helps only if someone verifies it.

**Secrets.** Keep them in a secret manager and give jobs short-lived tokens. A secret that reached a repository is treated as stolen: revoke and replace it first, then clean the history.

**People and rights.** Multi-factor authentication for maintainers, review by someone other than the author, and few rights for the pipeline.

## In hardware
A chip has the same chain: licensed IP blocks, EDA tools and their scripts, the foundry, test houses and firmware. An inventory of IP and tool versions is useful for the same reason an SBOM is.

## References
- SLSA specification: https://slsa.dev/spec/v1.2/
- CISA on SBOM: https://www.cisa.gov/sbom
- OpenSSF on the XZ backdoor: https://openssf.org/blog/2024/03/30/xz-backdoor-cve-2024-3094/

## Exercise
Your project has 8 direct dependencies. Each brings on average 6 others, none shared.
1. How many third-party packages are installed?
2. A flaw is published in one indirect package. What do you need to find out within an hour, and what gives it to you?
3. A teammate committed a cloud key yesterday and removed it today. Write the first two actions.

## Solution
1. 8 + 8 × 6 = 56.
2. Whether it is in any product, which version, and which direct dependency brings it. An SBOM or a lock file with the dependency tree answers that.
3. Revoke the key and issue a new one; then check the cloud logs for use of the old key. Cleaning the history comes after.
