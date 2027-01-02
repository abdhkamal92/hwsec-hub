import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, curve, Dim, Eq, Key, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const PQ: Branch[] = [
  { name: 'What breaks', note: 'and how badly', t: 'red', leaves: [
    { name: 'RSA, DH, ECC', facts: [['By', 'Shor: factoring and discrete logs'], ['Fix', 'Replace. Longer keys do not help']] },
    { name: 'AES', facts: [['By', 'Grover: square-root search'], ['Fix', 'AES-256 ends the discussion']] },
    { name: 'SHA-2, SHA-3', facts: [['By', 'Grover, mildly'], ['Fix', '256-bit outputs remain fine']] }] },
  { name: 'What replaces it', note: 'NIST standards', t: 'green', leaves: [
    { name: 'ML-KEM', facts: [['Use', 'Key exchange'], ['Basis', 'Module lattices with noise'], ['Standard', 'FIPS 203']] },
    { name: 'ML-DSA', facts: [['Use', 'Signatures'], ['Basis', 'Module lattices'], ['Standard', 'FIPS 204']] },
    { name: 'SLH-DSA', facts: [['Use', 'Signatures, large and conservative'], ['Basis', 'Hash functions only'], ['Standard', 'FIPS 205']] },
    { name: 'LMS / XMSS', facts: [['Use', 'Firmware signing'], ['Warning', 'The signer keeps state'], ['Standard', 'SP 800-208']] }] },
  { name: 'What it costs in silicon', note: 'where to design', t: 'blue', leaves: [
    { name: 'NTT', facts: [['Role', 'Polynomial multiplication']] },
    { name: 'SHA-3', facts: [['Role', 'Expands seeds into matrices; often the bottleneck']] },
    { name: 'Memory', facts: [['Role', 'Kilobytes of polynomials and keys']] }] },
]
const Map8 = () => <Taxonomy root="The post-quantum move" branches={PQ} start={[1, 0]} />
const Terms8 = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Logical / physical qubit', 'Error-corrected, used by the algorithm', 'The noisy hardware unit, many per logical one'],
  ['Shor / Grover', 'Breaks the maths of public-key', 'Halves the exponent of a search'],
  ['Post-quantum / quantum cryptography', 'Classical algorithms, hard for quantum machines', 'Uses quantum physics on a link'],
  ['KEM / key exchange', 'One side encapsulates a secret to a public key', 'Both contribute, as in Diffie-Hellman'],
  ['Hybrid', 'Classical and post-quantum together', 'Not a weaker mix: both must break'],
  ['CPA / CCA security', 'Passive attacker only', 'Attacker may send chosen ciphertexts'],
  ['NTT / FFT', 'Exact integers modulo q', 'Complex numbers with rounding'],
  ['Arithmetic / Boolean masking', 's = s₀ + s₁ mod q', 's = s₀ ⊕ s₁'],
]} />

/* ---------------------------------------------------------------- 8.1 */
const Impact = () => <Table size={20} pad={14} cols="24% 24% 26% 26%" head={['Primitive', 'Attack', 'Effect', 'Action']} rows={[
  ['RSA', 'Shor', <T t="red">broken</T>, 'replace'], ['DH, ECC', 'Shor', <T t="red">broken</T>, 'replace'], ['AES-128', 'Grover', <T t="gold">2⁶⁴ sequential steps</T>, 'acceptable, or AES-256'], ['AES-256', 'Grover', <T t="green">2¹²⁸</T>, 'keep'], ['SHA-256', 'Grover', <T t="green">fine</T>, 'keep'],
]} />
function Qubits() {
  return (
    <Split cols="minmax(0, 1fr) 440px" gap={34}>
      <Stack center gap={16}><Table size={21} pad={16} test={false} cols="46% 30% 24%" head={['Estimate for RSA-2048', 'Physical qubits', 'Time']} rows={[['Gidney and Ekerå, 2019', '20 million', '8 hours'], ['Gidney, 2025', 'under 1 million', 'under a week'], ['Pinnacle, 2026 (preprint)', 'under 100,000', 'about a month']]} /><Key>20 million to under 100,000 in seven years, from better algorithms and better codes.</Key></Stack>
      <Stack center gap={18}><Points size={19} items={['Today’s machines have hundreds to a few thousand noisy physical qubits, so nobody can break RSA now.', 'Elliptic curves are nearer: Google estimated in 2026 under 500,000 physical qubits and minutes for a 256-bit curve.', 'Predictions of a year are opinions. Treat them as such.', 'Watch the resource estimates, not the headline qubit counts.']} /></Stack>
    </Split>
  )
}
function Mosca() {
  const [x, setX] = useState(10), [y, setY] = useState(4), [z, setZ] = useState(12)
  const late = x + y > z, W = 640, per = W / 40
  const bar = (yy: number, start: number, len: number, t: Tone) => <rect x={start * per} y={yy} width={len * per} height={36} rx={6} fill={tint(t, 36)} stroke={tone(t)} />
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Stack center gap={16}>
        <svg viewBox="0 0 660 190" className="w-full" role="img" aria-label="Migration time, secrecy time and time to a quantum machine">
          <Txt x={0} y={16} a="start" b>{`migrate ${y} years, then stay secret ${x} years`}</Txt>{bar(26, 0, y, 'blue')}{bar(26, y, x, 'violet')}<Txt x={0} y={96} a="start" b>{`quantum machine in ${z} years`}</Txt>{bar(106, 0, z, 'red')}<Txt x={320} y={176} c="var(--d-mut)">years from today</Txt>
        </svg>
        <Range label="x: years the data must stay secret" value={x} min={1} max={30} onChange={setX} /><Range label="y: years to migrate" value={y} min={1} max={10} onChange={setY} /><Range label="z: years until a relevant machine (your assumption)" value={z} min={3} max={30} onChange={setZ} />
      </Stack>
      <Stack center gap={20}>
        <Num label="x + y compared with z" value={late ? 'Already late' : 'Time left'} t={late ? 'red' : 'green'} sub={`${x} + ${y} = ${x + y} against ${z}`} />
        <Key>If x + y &gt; z, traffic recorded today will be read while it still matters.</Key>
        <Dim>Confidentiality is exposed now by recording. A signature is exposed only when the machine exists, unless its key is in ROM.</Dim>
      </Stack>
    </Split>
  )
}
const Sizes = () => <Table size={19} pad={12} cols="22% 26% 26% 26%" head={['Scheme', 'Use', 'Public key (B)', 'Ciphertext or signature (B)']} rows={[
  ['ML-KEM-768', 'key exchange', '1,184', '1,088'], ['ML-DSA-65', 'signature', '1,952', '3,309'], ['SLH-DSA', 'signature', '32 to 64', '7,856 to 49,856'], ['ECDSA P-256', 'for comparison', '64', '64'], ['X25519', 'for comparison', '32', '32'],
]} />
const Lifetime = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={34}>
    <Stack center gap={16}>
      <div className="relative" style={{ height: 210 }}>{[['design', 2027, 2028, 'blue'], ['installed', 2028, 2030, 'gold'], ['in the field', 2030, 2045, 'red']].map(([n, a, b, t], i) => <div key={n as string} className="absolute rounded-lg px-3 py-3 font-bold whitespace-nowrap" style={{ left: `${(((a as number) - 2027) / 18) * 100}%`, width: `${Math.max(12, (((b as number) - (a as number)) / 18) * 100)}%`, top: i * 66, fontSize: 17, background: tint(t as Tone, 30) }}>{n}: {a}–{b}</div>)}</div>
      <Key>The boot ROM verifies signatures until 2045 and cannot be replaced.</Key>
    </Stack>
    <Stack center gap={18}><Points size={19} items={['A smart meter designed in 2027, installed until 2030, used 15 years.', 'Its ROM must already hold a post-quantum verifier (LMS or ML-DSA), perhaps beside ECDSA.', 'Buffers and hash hardware must already be large enough.']} /></Stack>
  </Split>
)
const MOVE: [string, string][] = [['Inventory', 'Where do RSA and ECC occur, including ROM, certificates and suppliers?'], ['Hybrid', 'key = KDF(X25519 secret, ML-KEM secret). An attacker must break both.'], ['Agility', 'Room for longer keys, larger buffers and a second algorithm.'], ['Hardware', 'NTT unit, fast SHA-3 core, more RAM.']]
const Migrate = () => <Steps cols="470px minmax(0, 1fr)" steps={MOVE} view={(i) => (
  <Stack center gap={18}><Code size={18}>{[`grep -ri "rsa\\|ecdsa\\|ecdh" ...
ROM, certificates, suppliers, protocols`, `k1 = X25519(a, B)
k2 = ML-KEM.decaps(sk, ct)
key = KDF(k1 || k2 || transcript)`, `uint8 signature[4096];   // not [64]
alg_id       in every record`, `NTT unit  +  SHA-3 core  +  RAM`][i]}</Code><Key>A field of 64 bytes for a signature is the hardware version of the year 2000 problem.</Key></Stack>)} />

/* ---------------------------------------------------------------- 8.2 */
function Lwe() {
  const [noisy, set] = useState(false)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={20}>
        <Btn on={noisy} onClick={() => set(!noisy)}>{noisy ? 'Errors added' : 'No errors yet: click to add them'}</Btn>
        <Code size={24}>{noisy ? `35·s + e = 10   (mod 97)     e small, unknown
77·s + e' = 40  (mod 97)` : `35·s = 8    (mod 97)
s = 3       solved at once`}</Code>
        <P size={20}>{noisy ? 'Elimination multiplies and adds equations, and the errors grow with each step until they cover everything.' : 'Exact linear equations: Gaussian elimination finds s immediately.'}</P>
      </Stack>
      <Stack center gap={20}><Key>Learning with errors: for large dimensions nobody knows an efficient method, classical or quantum.</Key><Dim>Toy numbers. Real ML-KEM uses polynomials of 256 coefficients and q = 3,329.</Dim></Stack>
    </Split>
  )
}
function Toy() {
  const [m, setM] = useState(1), [e2, setE] = useState(-1)
  const q = 97, A = 35, s = 3, e = 2, r = 2, e1 = 1
  const t = (A * s + e) % q, u = (A * r + e1) % q, v = (((t * r + e2 + m * 48) % q) + q) % q, d = (((v - s * u) % q) + q) % q
  const dist0 = Math.min(d, q - d), distH = Math.abs(d - 48), got = distH < dist0 ? 1 : 0
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={18}>
        <Code size={19}>{`public   A = ${A},  t = A·s + e = ${t}        (s = ${s}, e = ${e})
encrypt  r = ${r}, e1 = ${e1}, e2 = ${e2}, m = ${m}
u = A·r + e1            = ${u}
v = t·r + e2 + m·48     = ${v}
decrypt  v − s·u  mod 97 = ${d}`}</Code>
        <Range label="The noise e2" value={e2} min={-30} max={30} onChange={setE} />
        <div className="flex gap-3"><Btn on={m === 0} onClick={() => setM(0)}>Send 0</Btn><Btn on={m === 1} onClick={() => setM(1)}>Send 1</Btn></div>
      </Stack>
      <Stack center gap={20}><Num label="Decoded bit" value={String(got)} t={got === m ? 'green' : 'red'} sub={got === m ? 'correct' : 'the noise won'} /><Key>The large terms A·s·r cancel. What remains is the message and a small noise. Noise above about q/4 ≈ 24 flips the bit.</Key></Stack>
    </Split>
  )
}
const Params = () => <Table size={20} pad={14} cols="31% 23% 23% 23%" head={['', 'ML-KEM-512', 'ML-KEM-768', 'ML-KEM-1024']} rows={[
  ['Module rank k', '2', '3', '4'], ['Public key, bytes', '800', '1,184', '1,568'], ['Ciphertext, bytes', '768', '1,088', '1,568'], ['Intended level', 'AES-128', 'AES-192', 'AES-256'],
]} />
const KeySize = () => <Steps steps={[['One polynomial', '256 coefficients, each below q = 3,329, so 12 bits each.'], ['Rank 3 vector', '3 × 256 × 12 bits = 9,216 bits = 1,152 bytes.'], ['Add the seed', 'The 3 × 3 matrix A is expanded from a 32-byte seed: 1,152 + 32 = 1,184 bytes.']]} view={(i) => <Stack center gap={20}><Num label="Public key so far" value={['384 B', '1,152 B', '1,184 B'][i]} /><Eq size={28}>256 · 12 / 8 = 384 bytes</Eq><Key>A is not sent: both sides generate it from the seed with SHA-3.</Key></Stack>} />
function Noise8() {
  const [sigma, set] = useState(40), q4 = 832, x = q4 / sigma
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Plot w={740} h={460} x={[-1000, 1000]} y={[0, 1.15]} xt={[-832, 0, 832]} yt={[]} xl="noise after decryption" yl="how likely">{(X, Y) => <>
        <path d={`${curve((v) => Math.exp(-((v / sigma) ** 2) / 2), -1000, 1000, X, Y, false, 500)}L${X(1000)} ${Y(0)}L${X(-1000)} ${Y(0)}Z`} fill={tint('hue', 22)} stroke={tone('hue')} strokeWidth={2.5} />
        {[-832, 832].map((v) => <line key={v} x1={X(v)} x2={X(v)} y1={Y(0)} y2={Y(1.05)} stroke={tone('red')} strokeWidth={3} strokeDasharray="8 6" />)}<Txt x={X(832) - 8} y={Y(1.07)} a="end" c={tone('red')} b>limit q/4</Txt></>}</Plot>
      <Stack center gap={20}>
        <Range label="Standard deviation of the noise" value={sigma} min={20} max={400} step={5} onChange={set} />
        <Num label="The limit is at" value={`${x.toFixed(1)} σ`} t={x > 12 ? 'green' : x > 5 ? 'gold' : 'red'} />
        <Key>The margin is deliberate: each decryption failure tells an attacker something about the secret.</Key>
        <Dim>About 40 for the basic scheme; compression adds more. Published bounds keep failures below 2⁻¹³⁶.</Dim>
      </Stack>
    </Split>
  )
}
function Fo() {
  const [on, set] = useState(true)
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Stack center gap={14}>
        {['Decrypt ciphertext c → m', 'Encrypt m again → c′', on ? 'Compare c and c′ in constant time' : 'No comparison: accept whatever came out', on ? 'Same: real key. Different: a pseudo-random key, no error message' : 'Attacker learns from the result'].map((x, i) => <div key={i} className="rounded-xl px-6 py-4 font-bold" style={{ fontSize: 20, background: tint(!on && i > 1 ? 'red' : 'hue', 18) }}>{i + 1}. {x}</div>)}
        <Btn on={on} onClick={() => set(!on)}>{on ? 'Fujisaki-Okamoto in place' : 'Check removed'}</Btn>
      </Stack>
      <Stack center gap={20}><Num label="Chosen-ciphertext attacker" value={on ? 'Stopped' : 'Gets the secret'} t={on ? 'green' : 'red'} sub={on ? '' : 'in a few thousand queries'} /><Key>This comparison is the most sensitive spot: constant time, and protected against glitches and power analysis.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 8.3 */
function Count() {
  const [n, set] = useState(8), N = 2 ** n, school = N * N, stages = n - 1, ntt = 3 * (stages * (N / 2)) + (N / 2) * 5 + N
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}><Range label="Polynomial degree" value={n} min={6} max={12} onChange={set} show={N.toLocaleString('en')} /><div className="grid grid-cols-2 gap-6"><Num label="Schoolbook products" value={school.toLocaleString('en')} t="red" /><Num label="With the transform" value={`≈ ${ntt.toLocaleString('en')}`} t="green" /></div><Eq size={22}>3 · (stages · n/2) + (n/2) · 5 + n</Eq></Stack>
      <Stack center gap={20}><Key>For n = 256: 65,536 against about 3,584. With q = 3,329 there is a root of order 256 (17) but none of 512, so the transform stops one layer early.</Key></Stack>
    </Split>
  )
}
function Fly() {
  const [a, setA] = useState(1000), [b, setB] = useState(2000), [w, setW] = useState(17)
  const q = 3329, t = (w * b) % q
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={18}>
        <svg viewBox="0 0 640 260" className="w-full" role="img" aria-label="An NTT butterfly">
          {([[50, 'a', a], [200, 'b', b]] as [number, string, number][]).map(([y, n, v]) => <g key={n}><Txt x={0} y={y + 6} a="start" size={20} b>{n} = {v}</Txt></g>)}
          <line x1={120} y1={50} x2={480} y2={50} stroke="var(--d-mut)" strokeWidth={3} /><line x1={120} y1={200} x2={260} y2={200} stroke="var(--d-mut)" strokeWidth={3} />
          <rect x={260} y={174} width={110} height={52} rx={8} fill={tint('gold', 30)} stroke={tone('gold')} /><Txt x={315} y={207} size={20} b>× {w}</Txt>
          <line x1={370} y1={200} x2={480} y2={50} stroke={tone('blue')} strokeWidth={3} /><line x1={370} y1={200} x2={480} y2={200} stroke={tone('blue')} strokeWidth={3} /><line x1={380} y1={50} x2={480} y2={200} stroke="var(--d-mut)" strokeWidth={3} />
          <Txt x={560} y={56} size={20} c={tone('green')} b>a + t = {(a + t) % q}</Txt><Txt x={560} y={206} size={20} c={tone('green')} b>a − t = {(a - t + q) % q}</Txt>
        </svg>
        <div className="grid grid-cols-3 gap-4"><Range label="a" value={a} min={0} max={3328} onChange={setA} /><Range label="b" value={b} min={0} max={3328} onChange={setB} /><Range label="w" value={w} min={1} max={3328} onChange={setW} /></div>
      </Stack>
      <Stack center gap={20}><Num label="t = w · b mod 3,329" value={String(t)} /><Key>One multiplier, one reduction, one adder, one subtractor. The factors w come from a table of 128 entries.</Key></Stack>
    </Split>
  )
}
function Barrett() {
  const [x, set] = useState(1e7), q = 3329, m = 5039, quot = Math.floor((x * m) / 2 ** 24), r = x - quot * q, fin = r >= q ? r - q : r
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={18}><Range label="Product x to reduce" value={x} min={0} max={11082241} step={1} onChange={set} show={x.toLocaleString('en')} /><Code size={20}>{`quotient = (x · ${m}) >> 24   = ${quot.toLocaleString('en')}
r        = x − quotient · ${q} = ${r.toLocaleString('en')}
if r ≥ q: r = r − q         → ${fin}`}</Code><Num label="x mod 3,329" value={String(fin)} t={fin === x % q ? 'green' : 'red'} sub={fin === x % q ? 'matches the true remainder' : 'wrong'} /></Stack>
      <Stack center gap={20}><Key>Never a general divider: its time depends on the operand. In 2024 KyberSlash showed a division in reference code leaking the key.</Key><P size={19}>About 11 million products (3,329²): small enough to test every input.</P></Stack>
    </Split>
  )
}
const Chip8 = () => <Chain items={[
  { name: 'Coefficient memory', note: 'sets the speed', t: 'blue', facts: [['Size', 'Large'], ['Needs', 'Two reads and two writes per cycle']] },
  { name: 'SHA-3 core', note: 'often the bottleneck', t: 'red', facts: [['Why', 'The matrix A is generated from a seed'], ['Size', 'Often the largest logic block']] },
  { name: 'Butterflies', note: 'small', t: 'green', facts: [['Size', 'A few thousand gates each'], ['Catch', 'Twice the units need twice the memory bandwidth']] },
]} start={1} />
function Balance() {
  const [units, setU] = useState(1), [perm, setP] = useState(24)
  const ntt = (11 * 896) / units, sha = 40 * perm, us = (c: number) => c / 200
  const fmt = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)} ms` : `${v.toFixed(0)} µs`)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={24}><Range label="Butterfly units" value={units} min={1} max={4} onChange={setU} /><Range label="Cycles per SHA-3 permutation" value={perm} min={24} max={10000} step={8} onChange={setP} show={perm === 24 ? '24 (hardware)' : perm.toLocaleString('en')} />
        <div className="grid grid-cols-2 gap-6"><Num label="11 transforms" value={fmt(us(ntt))} t={ntt >= sha ? 'red' : 'green'} /><Num label="40 permutations" value={fmt(us(sha))} t={sha > ntt ? 'red' : 'green'} /></div></Stack>
      <Stack center gap={20}><Key>Improve the red one first. With software SHA-3 the answer reverses, so compute the balance for your own design.</Key><Dim>200 MHz, ML-KEM-768 decapsulation, 896 cycles per transform. Permutation count and software cost are round figures.</Dim></Stack>
    </Split>
  )
}
const Leak8 = () => <Table size={20} pad={14} cols="34% 33% 33%" head={['Operation', 'Mask type', 'Danger']} rows={[
  ['NTT and pointwise multiply with the secret', 'Arithmetic shares mod q', 'Correlation against known ciphertext values'],
  ['SHA-3 (re-derivation in decapsulation)', 'Boolean shares', 'Hamming-weight leakage of the message'],
  ['Conversion between the two', 'Both', 'Expensive, and where designs make mistakes'],
  ['Ciphertext comparison', 'Masked, constant time', 'Early exit or a single glitch skips it'],
]} />

/* ---------------------------------------------------------------- close */
const Quiz8 = () => <Cases cases={[
  { q: 'Data recorded today must stay secret for 15 years, migration takes 5.', options: ['Wait for the machine', 'Start hybrid key exchange now', 'Use longer RSA keys', 'Use AES-128 only'], answer: 1, why: 'x + y = 20 years is longer than any confident estimate of z.' },
  { q: 'A boot ROM must verify signatures until 2045.', options: ['RSA-4096 is enough', 'Put a post-quantum verifier in the ROM now', 'Update the ROM later', 'Encrypt the ROM'], answer: 1, why: 'ROM cannot be replaced.' },
  { q: 'The NTT was made ten times faster and the total time hardly moved.', options: ['The clock is wrong', 'SHA-3 was the bottleneck', 'Barrett is slow', 'The memory is too large'], answer: 1, why: 'Profile first: matrix expansion often dominates.' },
  { q: 'Decapsulation returns an error message when the re-encryption differs.', options: ['Good for debugging', 'Gives a chosen-ciphertext attacker an oracle', 'Required by the standard', 'Harmless if encrypted'], answer: 1, why: 'Return a pseudo-random key without an error.' },
  { q: 'A reduction uses the divide instruction.', options: ['Correct and fine', 'Its time may depend on the secret', 'Only slower', 'Only a problem in software with caches'], answer: 1, why: 'Use Barrett or Montgomery.' },
]} />
const Sum8 = () => <Summary points={[
  <><b>Shor breaks RSA and ECC</b>; Grover only trims symmetric keys.</>, <><b>x + y &gt; z means late.</b> ROM decides today.</>, <><b>Go hybrid</b> and leave room.</>, <><b>Noise is the lock</b> in lattice schemes.</>, <><b>Protect the comparison</b> in decapsulation.</>, <><b>Balance memory and SHA-3</b> before the butterfly.</>,
]} formulas={[['Mosca', <><V>x</V> + <V>y</V> &gt; <V>z</V></>], ['LWE', <><V>t</V> = <V>A</V><V>s</V> + <V>e</V></>], ['Decrypt', <><V>v</V> − <V>s</V><V>u</V> = <V>m</V>·<V>q</V>/2 + noise</>], ['Butterfly', <><V>a</V> ± <V>w</V><V>b</V> mod <V>q</V></>], ['Barrett', <><V>q̂</V> = ⌊<V>x</V>·5039 / 2<sup>24</sup>⌋</>]]} />

const DsaSteps = () => <Steps steps={[['Random mask', 'The signer picks a fresh mask y and computes a commitment from A·y.'], ['Challenge', 'The message and the commitment are hashed together. The result is c.'], ['Response', 'z = y + c·s1. The mask covers the secret s1.'], ['Abort or send', 'If z is too large it would tell something about s1, so it is thrown away and a new mask is drawn.']]} view={(i) => <Stack center gap={20}><Num label="Step" value={['commit', 'hash', 'respond', 'check the size'][i]} /><Eq size={30}>{['w = A·y', 'c = H(message, w)', 'z = y + c·s1', 'too large? start again'][i]}</Eq><Key>Simplified. The real standard rounds w and adds a hint; the idea is the same.</Key></Stack>} />
const DsaSizes = () => <Stack center gap={22}><Table size={21} pad={14} cols="34% 22% 22% 22%" head={['', 'ML-DSA-44', 'ML-DSA-65', 'ML-DSA-87']} rows={[
  ['Security category', '2', '3', '5'], ['Public key, bytes', '1,312', '1,952', '2,592'], ['Signature, bytes', '2,420', '3,309', '4,627'], ['Expected signing attempts', '4.25', '5.1', '3.85'],
]} /><Key>For comparison, an ECDSA P-256 signature takes 64 bytes. Check ROM, buffers and update packets first.</Key></Stack>
const KemDsa = () => <Table size={20} pad={14} cols="30% 35% 35%" head={['', 'ML-KEM (FIPS 203)', 'ML-DSA (FIPS 204)']} rows={[
  ['What it gives', 'A shared secret key', 'A signature anyone can check'], ['Modulus q', '3,329', '8,380,417'], ['Typical use', 'Setting up a TLS session', 'Firmware updates and certificates'], ['Secret used by', 'The receiver', 'The signer only'], ['Hardware trap', 'The re-encryption comparison', 'Variable signing time, leakage of s1'],
]} />

const refs: Deck['refs'] = {
  shor: { short: 'Shor 1997', text: 'P. Shor. Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer. SIAM J. Computing.', url: 'https://doi.org/10.1137/S0097539795293172' },
  gidney19: { short: 'Gidney and Ekerå 2021', text: 'C. Gidney, M. Ekerå. How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits. Quantum (preprint 2019).', url: 'https://arxiv.org/abs/1905.09749' },
  pinnacle: { short: 'Pinnacle 2026', text: 'The Pinnacle Architecture: Reducing the cost of breaking RSA-2048 to 100 000 physical qubits using quantum LDPC codes. arXiv 2602.11457.', url: 'https://arxiv.org/abs/2602.11457' },
  ecc26: { short: 'Babbush et al. 2026', text: 'R. Babbush et al. Securing Elliptic Curve Cryptocurrencies against Quantum Vulnerabilities. arXiv 2603.28846.', url: 'https://arxiv.org/abs/2603.28846' },
  gidney25: { short: 'Gidney 2025', text: 'C. Gidney. How to factor 2048 bit RSA integers with less than a million noisy qubits. arXiv 2505.15917.', url: 'https://arxiv.org/abs/2505.15917' },
  mosca: { short: 'Mosca 2018', text: 'M. Mosca. Cybersecurity in an Era with Quantum Computers: Will We Be Ready? IEEE Security & Privacy.', url: 'https://doi.org/10.1109/MSP.2018.3761723' },
  f203: { short: 'FIPS 203', text: 'NIST FIPS 203: Module-Lattice-Based Key-Encapsulation Mechanism Standard.', url: 'https://csrc.nist.gov/pubs/fips/203/final' },
  f204: { short: 'FIPS 204', text: 'NIST FIPS 204: Module-Lattice-Based Digital Signature Standard.', url: 'https://csrc.nist.gov/pubs/fips/204/final' },
  f205: { short: 'FIPS 205', text: 'NIST FIPS 205: Stateless Hash-Based Digital Signature Standard.', url: 'https://csrc.nist.gov/pubs/fips/205/final' },
  sp208: { short: 'SP 800-208', text: 'NIST SP 800-208: Recommendation for Stateful Hash-Based Signature Schemes.', url: 'https://csrc.nist.gov/pubs/sp/800/208/final' },
  regev: { short: 'Regev 2009', text: 'O. Regev. On Lattices, Learning with Errors, Random Linear Codes, and Cryptography. Journal of the ACM.', url: 'https://doi.org/10.1145/1568318.1568324' },
  fo: { short: 'Fujisaki and Okamoto 1999', text: 'E. Fujisaki, T. Okamoto. Secure Integration of Asymmetric and Symmetric Encryption Schemes. CRYPTO 1999.', url: 'https://doi.org/10.1007/3-540-48405-1_34' },
  kyberslash: { short: 'KyberSlash 2024', text: 'D. J. Bernstein et al. KyberSlash: Exploiting secret-dependent division timings in Kyber implementations. IACR ePrint 2024/1049.', url: 'https://eprint.iacr.org/2024/1049' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Post-quantum hardware', notes: 'Post-quantum migration is a planning problem before it is a mathematical one, and then a memory and hash problem in silicon. Arrow keys turn the pages, F is full screen, N shows notes.', Body: () => <Cover num={10} title="Post-quantum hardware" line="What a quantum computer breaks, what replaces it, and what that costs on a chip." able={['decide how urgent migration is for a product', 'work a lattice encryption by hand', 'place the bottleneck of an accelerator', 'name where it leaks']} topics={[['8.1', 'The threat and the plan', 'Shor, Grover, Mosca'], ['8.2', 'ML-KEM', 'Errors, noise, decapsulation'], ['8.3', 'NTT in hardware', 'Butterfly, reduction, memory']]} /> },
  { id: 'map', title: 'Three questions: what breaks, what replaces it, what it costs', notes: 'Click through. The third branch is where an IC team decides its design, and it is often chosen too late.', Body: Map8 },
  { id: 'terms', title: 'Eight pairs of terms that mislead in meetings', notes: 'The third pair is the most common confusion in management meetings: post-quantum cryptography runs on ordinary chips.', Body: Terms8 },
  { id: 'impact', lesson: '8.1', title: 'Public-key cryptography falls, symmetric cryptography mostly holds', notes: 'Grover steps must run one after another, so parallel machines help only by the square root of their number.', refs: ['shor'], Body: Impact },
  { id: 'qubits', lesson: '8.1', title: 'The estimates for breaking RSA keep falling', notes: 'All are estimates for physical qubits with error correction, and their assumptions differ: the 2026 figure needs longer connections between qubits and more time. They are engineering estimates under stated hardware assumptions, not a forecast of a date.', refs: ['gidney19', 'gidney25', 'pinnacle', 'ecc26'], Body: Qubits },
  { id: 'mosca', lesson: '8.1', title: 'If secrecy time plus migration time exceeds the time to a machine, you are late', notes: 'Set z yourself and say it is an assumption. For confidentiality the exposure starts today, because traffic can be recorded now.', refs: ['mosca'], Body: Mosca },
  { id: 'sizes', lesson: '8.1', title: 'The new algorithms are standardised, and their keys are large', notes: 'Compare with the two classical rows. Size changes break fixed buffers and radio budgets long before speed does.', refs: ['f203', 'f204', 'f205', 'sp208'], Body: Sizes },
  { id: 'lifetime', lesson: '8.1', title: 'A chip designed now is still in the field in the 2040s', notes: 'This is the worked example of the lesson. The signature key in ROM is the one decision that cannot wait.', refs: ['sp208', 'f204'], Body: Lifetime },
  { id: 'migrate', lesson: '8.1', title: 'Migration is inventory, hybrid, agility and hardware', notes: 'Step through. The hybrid construction protects against surprises in the younger mathematics.', refs: ['f203'], Body: Migrate },
  { id: 'lwe', lesson: '8.2', title: 'A small error turns easy algebra into a hard problem', notes: 'Toggle the errors. This is the learning with errors problem, and its module form is the basis of ML-KEM and ML-DSA.', refs: ['regev'], Body: Lwe },
  { id: 'toy', lesson: '8.2', title: 'A toy lattice scheme fits on one screen', notes: 'Send both bits and then push the noise until decoding fails. The real scheme uses polynomials, the logic is the same.', refs: ['f203'], Body: Toy },
  { id: 'params', lesson: '8.2', title: 'Three parameter sets trade size for margin', notes: 'The rank of the module grows from two to four. The modulus and the polynomial degree stay the same, so one hardware unit serves all three.', refs: ['f203'], Body: Params },
  { id: 'keysize', lesson: '8.2', title: 'The 1,184 bytes of a public key can be checked by hand', notes: 'A good habit for every new standard: derive the sizes yourself once, and you will notice wrong buffer sizes later.', refs: ['f203'], Body: KeySize },
  { id: 'noise', lesson: '8.2', title: 'The noise stays far below the limit on purpose', notes: 'Widen the noise and watch the margin vanish. The real total noise includes compression terms and is bounded in the standard’s analysis.', refs: ['f203'], Body: Noise8 },
  { id: 'fo', lesson: '8.2', title: 'Encrypt again and compare, or the scheme is weak', notes: 'Remove the check to see what the transform was protecting. In hardware this comparison must survive a glitch.', refs: ['fo', 'f203'], Body: Fo },
  { id: 'dsa-vs', lesson: '8.2', title: 'One family, two jobs: sharing a key and signing', notes: 'Start from the question each one answers. A key exchange does not say who sent anything; a signature does not hide anything.', refs: ['f203', 'f204'], Body: KemDsa },
  { id: 'dsa-sign', lesson: '8.2', title: 'A signature that would leak the secret is thrown away', notes: 'Step through the four stages. The loop is why signing time varies, and why a real-time design needs a worst-case budget.', refs: ['f204'], Body: DsaSteps },
  { id: 'dsa-size', lesson: '8.2', title: 'The price of the new signature is counted in bytes', notes: 'Verification needs no secret and no retry loop, which suits secure boot. The sizes are what usually breaks an existing design.', refs: ['f204'], Body: DsaSizes },
  { id: 'count', lesson: '8.3', title: 'The transform cuts 65,536 products to a few thousand', notes: 'Move the degree. The advantage grows with n, which is why every lattice accelerator is built around the transform.', refs: ['f203'], Body: Count },
  { id: 'butterfly', lesson: '8.3', title: 'The whole transform is one small operation repeated', notes: 'Change the inputs. All arithmetic is modulo 3,329, so there is no rounding and no drift.', refs: ['f203'], Body: Fly },
  { id: 'barrett', lesson: '8.3', title: 'Reduction is a multiplication and a shift, never a division', notes: 'Try 10,000,000: quotient 3,003 and remainder 3,013. The input range is small enough to test exhaustively.', refs: ['kyberslash'], Body: Barrett },
  { id: 'chip', lesson: '8.3', title: 'On the chip, memory and SHA-3 decide, not the multiplier', notes: 'Start the floorplan with the memories, then place SHA-3, and put the butterflies between them.', Body: Chip8 },
  { id: 'balance', lesson: '8.3', title: 'Compute the balance before you optimise a block', notes: 'Raise the cost of the permutation to software values and see the bottleneck move. Then add butterfly units.', Body: Balance },
  { id: 'leak', lesson: '8.3', title: 'Lattice hardware needs two kinds of masks and a safe conversion', notes: 'The secret meets known ciphertext values in the multiplication, which is the setting of correlation analysis from the side-channel lessons.', refs: ['f203'], Body: Leak8 },
  { id: 'cases', title: 'Decide: five design situations', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz8 },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: the question is not when the machine arrives, it is how long your data and your silicon must survive.', Body: Sum8 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Toy numbers and round figures are named on their slides and are not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 8, refs, slides }
