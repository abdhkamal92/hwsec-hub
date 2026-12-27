import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

export interface LabMeta {
  id: string
  chapter?: number // where the reference book uses it
  section?: string // e.g. "1.2"
  title: string
  kind: ('scenario' | 'simulation' | 'calculator' | '3d' | 'attack' | 'walkthrough' | 'analysis' | 'comparison')[]
  anim?: string // book animation code, e.g. "A1"
  component: LazyExoticComponent<ComponentType>
}

const c1 = () => import('./ch1'), c2 = () => import('./ch2'), c3 = () => import('./ch3'), c4 = () => import('./ch4'), c5 = () => import('./ch5')
const c6 = () => import('./ch6'), c7 = () => import('./ch7'), c8 = () => import('./ch8'), c9 = () => import('./ch9'), c3d = () => import('./three')
const cf = () => import('./foundations'), ct = () => import('./trusted'), cd = () => import('./devices'), cn = () => import('./network'), cs = () => import('./system')
const L = <M extends Record<string, unknown>>(loader: () => Promise<M>, name: keyof M) =>
  lazy(async () => ({ default: (await loader())[name] as ComponentType }))

export const LABS: LabMeta[] = [
  { id: 'stack-of-trust', chapter: 1, section: '1.1', title: 'The stack of trust (3D)', kind: ['3d', 'scenario'], component: L(c3d, 'StackOfTrust3D') },
  { id: 'properties-wire', chapter: 1, section: '1.2', title: 'One message, seven threats', kind: ['scenario', 'attack'], anim: 'A1', component: L(c1, 'PropertiesWire') },
  { id: 'ecb-ctr', chapter: 1, section: '1.5', title: 'ECB vs CTR on a real image (AES-128)', kind: ['simulation', 'attack'], anim: 'A3', component: L(c1, 'EcbVsCtr') },
  { id: 'avalanche', chapter: 1, section: '1.6', title: 'Avalanche effect and HMAC', kind: ['simulation'], component: L(c1, 'Avalanche') },
  { id: 'dh', chapter: 1, section: '1.7', title: 'Diffie–Hellman and the man in the middle', kind: ['scenario', 'walkthrough', 'attack'], anim: 'A2', component: L(c1, 'DiffieHellman') },
  { id: 'rsa', chapter: 1, section: '1.7', title: 'Textbook RSA by hand', kind: ['calculator', 'walkthrough'], component: L(c1, 'ToyRsa') },
  { id: 'strength', chapter: 1, section: '1.9', title: 'Security strength calculators', kind: ['calculator'], component: L(c1, 'StrengthCalc') },
  { id: 'mosca', chapter: 1, section: '1.9', title: 'Harvest now, decrypt later (Mosca)', kind: ['calculator'], anim: 'A14', component: L(c1, 'Mosca') },

  { id: 'nat', title: 'NAT: three devices behind one address', kind: ['simulation'], component: L(cn, 'NatWalk') },
  { id: 'cert-check', title: 'Would the browser accept this server?', kind: ['scenario', 'attack'], component: L(cn, 'CertificateCheck') },
  { id: 'firewall', title: 'Write the firewall policy', kind: ['simulation'], component: L(cn, 'FirewallRules') },
  { id: 'same-origin', title: 'The same-origin rule', kind: ['walkthrough'], component: L(cn, 'SameOriginLab') },
  { id: 'api-authz', title: 'Three checks of an API', kind: ['attack', 'simulation'], component: L(cn, 'ApiAuthz') },
  { id: 'iam', title: 'A leaked cloud key: blast radius', kind: ['scenario', 'attack'], component: L(cn, 'IamBlastRadius') },
  { id: 'file-perms', title: 'Who can do what with this file?', kind: ['simulation'], component: L(cs, 'FilePermissions') },

  { id: 'timing', chapter: 2, section: '2.2', title: 'Timing attack on an early-exit compare', kind: ['attack', 'simulation'], anim: 'A4', component: L(c2, 'TimingAttack') },
  { id: 'cpa', chapter: 2, section: '2.3', title: 'Correlation power analysis', kind: ['attack', 'analysis'], anim: 'A5', component: L(c2, 'PowerCPA') },
  { id: 'glitch', chapter: 2, section: '2.4', title: 'Clock-glitch fault injection', kind: ['attack', 'simulation'], anim: 'A6', component: L(c2, 'ClockGlitch') },
  { id: 'rowhammer', chapter: 2, section: '2.5', title: 'Rowhammer in a 3D DRAM bank', kind: ['3d', 'attack'], component: L(c3d, 'Rowhammer3D') },
  { id: 'spectre', chapter: 2, section: '2.6', title: 'Spectre v1 with flush+reload', kind: ['walkthrough', 'attack'], anim: 'A7', component: L(c2, 'Spectre') },
  { id: 'trojan', chapter: 2, section: '2.8', title: 'Trojan trigger rarity vs testing', kind: ['calculator'], component: L(c2, 'TrojanTrigger') },

  { id: 'masking', chapter: 3, section: '3.13', title: 'Masking and the probing model', kind: ['simulation'], anim: 'A16', component: L(c3, 'MaskingProbe') },
  { id: 'secure-boot', chapter: 3, section: '3.6', title: 'Secure + measured boot (real ECDSA)', kind: ['scenario', 'attack'], anim: 'A8', component: L(c3, 'SecureBoot') },
  { id: 'attestation', chapter: 3, section: '3.7', title: 'Remote attestation', kind: ['scenario', 'walkthrough'], anim: 'A11', component: L(c3, 'Attestation') },
  { id: 'trng', chapter: 3, section: '3.10', title: 'Ring-oscillator TRNG', kind: ['simulation', 'analysis'], anim: 'A10', component: L(c3, 'RoTrng') },
  { id: 'iot-planner', chapter: 3, section: '3.12', title: 'Choosing defences for an IoT node', kind: ['comparison'], component: L(c3, 'IotDefencePlanner') },

  { id: 'paillier', chapter: 4, section: '4.2', title: 'Paillier homomorphic encryption', kind: ['calculator', 'walkthrough'], anim: 'A12', component: L(c4, 'Paillier') },
  { id: 'mpc', chapter: 4, section: '4.3', title: 'Secret sharing MPC', kind: ['scenario'], component: L(c4, 'SecretSharingMpc') },
  { id: 'zk', chapter: 4, section: '4.4', title: 'Schnorr zero-knowledge identification', kind: ['walkthrough', 'attack'], anim: 'A13', component: L(c4, 'SchnorrZk') },
  { id: 'dp', chapter: 4, section: '4.5', title: 'Differential privacy', kind: ['attack', 'simulation'], component: L(c4, 'DiffPrivacy') },
  { id: 'mosca-4', chapter: 4, section: '4.7', title: 'PQC migration timing (Mosca)', kind: ['calculator'], anim: 'A14', component: L(c1, 'Mosca') },

  { id: 'min-entropy', chapter: 5, section: '5.1', title: 'Min-entropy vs Shannon', kind: ['calculator'], component: L(c5, 'MinEntropy') },
  { id: 'arbiter', chapter: 5, section: '5.2', title: 'Arbiter PUF race', kind: ['scenario', 'simulation'], anim: 'A9', component: L(c5, 'ArbiterRace') },
  { id: 'puf-model', chapter: 5, section: '5.3', title: 'PUF modelling attack (logistic regression)', kind: ['attack', 'analysis'], component: L(c5, 'PufModeling') },
  { id: 'puf-metrics', chapter: 5, section: '5.5', title: 'PUF metrics with error bars', kind: ['analysis'], component: L(c5, 'PufMetrics') },
  { id: 'fuzzy', chapter: 5, section: '5.6', title: 'Fuzzy extractor', kind: ['simulation', 'calculator'], anim: 'A15', component: L(c5, 'FuzzyExtractor') },
  { id: 'trng-5', chapter: 5, section: '5.7', title: 'Jitter TRNG (revisited)', kind: ['simulation'], anim: 'A10', component: L(c3, 'RoTrng') },

  { id: 'lowe', chapter: 6, section: '6.3', title: 'Lowe’s attack on Needham–Schroeder', kind: ['walkthrough', 'attack'], anim: 'A17', component: L(c6, 'LoweAttack') },
  { id: 'sigma', chapter: 6, section: '6.5', title: 'Misbinding and SIGMA', kind: ['walkthrough', 'attack'], component: L(c6, 'SigmaMisbinding') },
  { id: 'merkle', chapter: 6, section: '6.7', title: 'Merkle anchoring on a ledger', kind: ['simulation', 'attack'], anim: 'A18', component: L(c6, 'MerkleAnchor') },

  { id: 'presi-cpa', chapter: 7, section: '7.4', title: 'Pre-silicon CPA (Hamming distance)', kind: ['attack', 'analysis'], component: L(c7, 'PreSiliconCPA') },
  { id: 'bmc', chapter: 7, section: '7.5', title: 'Bounded model checking, unrolled', kind: ['walkthrough'], anim: 'A20', component: L(c7, 'Bmc') },
  { id: 'glift', chapter: 7, section: '7.6', title: 'GLIFT taint tracking', kind: ['simulation'], anim: 'A19', component: L(c7, 'Glift') },
  { id: 'masked-and', chapter: 7, section: '7.7', title: 'Masked AND exact probing check', kind: ['analysis'], anim: 'A16', component: L(c7, 'MaskedAndProbe') },

  { id: 'pqc-sizes', chapter: 8, section: '8.2', title: 'PQC key and signature sizes', kind: ['comparison'], component: L(c8, 'PqcSizes') },
  { id: 'lwe', chapter: 8, section: '8.3', title: 'LWE by hand', kind: ['simulation'], component: L(c8, 'LweToy') },
  { id: 'ntt', chapter: 8, section: '8.4', title: 'NTT butterfly cascade', kind: ['walkthrough', 'calculator'], anim: 'A21', component: L(c8, 'NttButterfly') },
  { id: 'barrett', chapter: 8, section: '8.5', title: 'Barrett and Montgomery reduction', kind: ['calculator'], component: L(c8, 'BarrettMontgomery') },

  { id: 'shield', chapter: 9, section: '9.2', title: 'Active shield vs laser (3D)', kind: ['3d', 'attack'], anim: 'A22', component: L(c3d, 'ActiveShield3D') },
  { id: 'pdn', chapter: 9, section: '9.3', title: 'PDN filter vs CPA', kind: ['simulation', 'analysis'], component: L(c9, 'PdnFilter') },
  { id: 'a2', chapter: 9, section: '9.4', title: 'A2 analog Trojan', kind: ['simulation', 'attack'], anim: 'A23', component: L(c9, 'A2Trojan') },
  { id: 'canary', chapter: 9, section: '9.5', title: 'Timing canary design', kind: ['calculator', 'simulation'], component: L(c9, 'TimingCanary') },

  // Labs of the lessons that go beyond the book.
  { id: 'pw-crack', title: 'Password cracking', kind: ['simulation', 'calculator'], component: L(cf, 'PasswordCracking') },
  { id: 'phish', title: 'Phishing against every method', kind: ['scenario', 'attack', 'comparison'], component: L(cf, 'PhishMethods') },
  { id: 'biometric', title: 'Biometric threshold', kind: ['simulation'], component: L(cf, 'BiometricThreshold') },
  { id: 'session', title: 'Session theft and flags', kind: ['attack', 'scenario'], component: L(cf, 'SessionTheft') },
  { id: 'authz', title: 'Permissions and damage', kind: ['scenario'], component: L(cf, 'PermissionDamage') },
  { id: 'overflow', title: 'Buffer overflow', kind: ['attack', 'walkthrough'], component: L(cf, 'BufferOverflow') },
  { id: 'tpm-seal', title: 'TPM sealing', kind: ['scenario', 'attack'], component: L(ct, 'TpmSealing') },
  { id: 'shamir', title: 'Shamir: five cards', kind: ['simulation'], component: L(ct, 'ShamirCards') },
  { id: 'attest-relay', title: 'Attestation relay', kind: ['scenario', 'attack'], component: L(ct, 'AttestationRelay') },
  { id: 'lifecycle', title: 'Chip lifecycle', kind: ['scenario'], component: L(ct, 'ChipLifecycle') },
  { id: 'bus-firewall', title: 'SoC bus firewall', kind: ['scenario', 'attack'], component: L(ct, 'BusFirewall') },
  { id: 'undervolt', title: 'Undervolting RSA', kind: ['attack', 'calculator'], component: L(ct, 'UndervoltRsa') },
  { id: 'sat-lock', title: 'Logic locking and SAT', kind: ['attack', 'walkthrough'], component: L(cd, 'SatLock') },
  { id: 'recycled', title: 'Ageing oscillators', kind: ['simulation', 'analysis'], component: L(cd, 'AgeingOscillators') },
  { id: 'car-relay', title: 'Car key relay', kind: ['scenario', 'attack'], component: L(cd, 'CarRelay') },
  { id: 'nonce', title: 'ECDSA nonce reuse', kind: ['attack', 'calculator'], component: L(cd, 'NonceReuse') },
  { id: 'fool-ai', title: 'Fooling a classifier', kind: ['attack', 'simulation'], component: L(cd, 'FoolClassifier') },
  { id: 'agent-perms', title: 'Agent permissions', kind: ['scenario', 'attack'], component: L(cd, 'AgentPermissions') },
  { id: 'weight-flip', title: 'Bit flips in a model', kind: ['attack', 'simulation'], component: L(cd, 'WeightFlip') },
]

export const labsForChapter = (n: number) => LABS.filter((l) => l.chapter === n)
export const labsForSection = (s: string) => LABS.filter((l) => l.section === s)
export const KIND_LABEL: Record<LabMeta['kind'][number], string> = {
  scenario: 'Scenario', simulation: 'Simulation', calculator: 'Calculator', '3d': '3D', attack: 'Attack sim', walkthrough: 'Walkthrough', analysis: 'Analysis', comparison: 'Decision matrix',
}
