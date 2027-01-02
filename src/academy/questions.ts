import type { Mcq } from '../content/quizzes'
import { MODULES } from './plan'

const SCRIPTS = import.meta.glob<{ quiz: Mcq[] }>('./lessons/*/script.json', { import: 'default' })

/** Every lesson question, grouped by module number. */
export async function moduleQuestions(): Promise<Record<string, Mcq[]>> {
  const lists = await Promise.all(MODULES.map((m) => Promise.all(m.lessons.map(async (l) => (l.load ? (await SCRIPTS[`./lessons/${l.name}/script.json`]?.())?.quiz ?? [] : [])))))
  return Object.fromEntries(MODULES.map((m, i) => [m.key, lists[i].flat()]))
}

/** The questions of one lesson, by its folder name. */
export const lessonQuestions = async (name: string): Promise<Mcq[]> => (await SCRIPTS[`./lessons/${name}/script.json`]?.())?.quiz ?? []

/** Questions that need more than one of the four areas at once. */
const q = (id: string, text: string, options: string[], answer: number, why: string): Mcq => ({ id: `int-${id}`, q: text, options, answer: [answer], why })
export const INTEGRATION: Mcq[] = [
  q('ota', 'Devices fetch updates over HTTPS from your server. An attacker takes over the server. What still protects the devices?', ['A signature made with a key that is not on that server', 'The HTTPS certificate of the update server', 'A firewall that only allows the update port', 'Encryption of the update file on the server’s disk'], 0, 'TLS proves which server you talk to, not that its files are good. The device checks a signature whose key the attacker did not get, and a version counter stops old images.'),
  q('agent', 'A mail makes your AI agent send a file to a stranger. Which control works even if the model is fully fooled?', ['A clearer system prompt that forbids obeying mails', 'A tool layer that only sends to approved recipients', 'A larger model that understands intent better', 'A filter that looks for the words of known attacks'], 1, 'Rights are enforced outside the model. Prompts and filters lower the rate, they do not remove the ability.'),
  q('puf', 'A PUF gives each device its key, and devices log in to a cloud API. One device is opened and its key read. What limits the damage?', ['The same cloud role shared by all devices', 'A role per device that reaches only its own data', 'A longer key in the next product revision', 'A private network address for the cloud API'], 1, 'Unique hardware identity pays off only if the cloud also separates devices. Then one broken device is one revoked identity.'),
  q('container', 'A lab runs an untrusted model file in a container that mounts the home folder. What is the main mistake?', ['The container shares the kernel with the host', 'The model can reach the keys and files in that folder', 'Containers cannot use a graphics processor', 'The image was not rebuilt that same day'], 1, 'Loading may run code. A sandbox helps only as much as what is left inside it.'),
  q('sbom', 'A serious flaw is announced in a common library. What lets you answer in minutes which products are affected?', ['A penetration test from last year', 'A bill of materials kept for every release', 'A signed copy of every firmware image', 'An alarm on unusual network traffic'], 1, 'The others are useful, but only the list of components answers the question directly.'),
  q('logs', 'After a break-in you find that logs on the broken server were deleted. What should have been in place?', ['Longer passwords for the log files', 'Logs copied at once to a separate system', 'A nightly restart of the logging service', 'Logging switched off to save disk space'], 1, 'An intruder who owns a machine owns its local logs. A copy elsewhere survives.'),
  q('side', 'A cloud server signs with a key in software while a stranger’s virtual machine runs on the same processor. What is the concern?', ['Timing or cache behaviour may reveal the key', 'The signature gets longer on shared hardware', 'The certificate expires sooner in the cloud', 'Virtual machines cannot generate random numbers'], 0, 'Shared hardware is a side channel. Constant-time code, dedicated cores or an HSM address it.'),
  q('model', 'Your accelerator runs a valuable model in a product that customers can open. Which pair protects it best?', ['A hidden file name and a legal notice', 'Encrypted, signed weights bound to a hardware key', 'A larger model and a longer boot time', 'A password printed inside the case'], 1, 'The copy of the flash is useless without the device’s key, and a changed model does not load. Probing a running chip remains a harder attack to consider.'),
  q('scope', 'During an authorized test of a web application you can reach the company’s payroll server. What do you do?', ['Test it quickly, since access was possible', 'Stop, record it and ask the owner about scope', 'Delete the access so nobody else can use it', 'Say nothing, since it was not in the request'], 1, 'Authorization covers the agreed systems only. The finding is still reported.'),
  q('rotate', 'A developer pushed a cloud key to a public repository and removed it a minute later. What must happen?', ['Nothing, the file is no longer there', 'Revoke the key, issue a new one and check its use', 'Make the repository private and carry on', 'Rename the variable that held the key'], 1, 'Assume it was copied. History keeps it, and scanners are fast.'),
  q('backup', 'Disk encryption is on for all servers. Why is this no defence against ransomware on a running server?', ['The disk is already unlocked for running programs', 'Ransomware can always break modern ciphers', 'Encryption stops working after the first year', 'Backups cannot be made of an encrypted disk'], 0, 'Encryption at rest protects a stopped or stolen disk. A running program reads plain files, so you need limited rights and offline or versioned copies.'),
  q('tradeoff', 'Threat modelling shows an attack that needs a week in a lab per device and gains only that device. A fix costs 2 dollars on a 5 dollar product. What is sensible?', ['Add it, since every known attack must be stopped', 'Record the risk, keep devices independent and decide openly', 'Remove the attack from the threat model', 'Hide the design so that nobody finds the attack'], 1, 'Security is a decision about risk. Because one success gains one device, accepting it can be right if it is written down and revisited.'),
]

/** `per` random questions from each module, in module order, then `cross` questions across the areas. */
export async function finalExam(per = 2, cross = 6): Promise<Mcq[]> {
  const by = await moduleQuestions()
  const pick = (list: Mcq[], n: number) => list.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, x]) => x)
  return [...MODULES.flatMap((m) => pick(by[m.key], per)), ...pick(INTEGRATION, cross)]
}
