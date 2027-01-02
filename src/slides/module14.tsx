import { useMemo, useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, Dim, Eq, Key, type Msg, Lanes, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tone, V } from './parts'
import type { Deck, Slide } from './types'

const fmt = (v: number) => Math.round(v).toLocaleString('en')

/* ---------------------------------------------------------------- overview */
const MAP: Branch[] = [
  { name: 'The cipher was fine', note: 'an assumption failed', t: 'blue', leaves: [
    { name: 'Relay', facts: [['Assumed', 'I hear you, so you are near'], ['Broke', 'Keyless cars']] },
    { name: 'Secret cipher', facts: [['Assumed', 'Nobody will learn the algorithm'], ['Broke', 'Mifare Classic, 2008']] }] },
  { name: 'A number leaked', note: 'maths or timing', t: 'red', leaves: [
    { name: 'Nonce reused', facts: [['Assumed', 'A fresh secret per signature'], ['Broke', 'PlayStation 3, 2010']] },
    { name: 'Nonce bits leak', facts: [['Cases', 'Minerva 2020, EUCLEAK 2024']] }] },
  { name: 'Tools and trust', note: 'how we judge', t: 'violet', leaves: [
    { name: 'Deep learning', facts: [['Is', 'A stronger profiled analysis']] },
    { name: 'Certificates', facts: [['Are', 'A precise statement about a precise object']] }] },
]
const Map14 = () => <Taxonomy root="Real devices that were attacked" branches={MAP} />
const Terms = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Authentication / proximity', 'Proves who', 'Proves where'],
  ['Signal strength / time of flight', 'Can be amplified at will', 'Bounded by the speed of light'],
  ['Replay / relay', 'Old message sent again', 'Live message forwarded in real time'],
  ['Nonce / key', 'Used once, secret in ECDSA', 'Long-lived secret'],
  ['Profiling / attack phase', 'A copy of the device with known key', 'The target, few traces'],
  ['Accuracy / guessing entropy', 'Right on one trace', 'Average rank of the key after many'],
  ['EAL / AVA_VAN', 'Depth of the evaluation', 'Attack resistance tested'],
  ['Certified chip / certified product', 'One layer, under conditions', 'The whole composition'],
]} />

/* ---------------------------------------------------------------- 14.1 */
const NORMAL: Msg[] = [[0, 1, 'challenge (short range)', 'blue'], [1, 0, 'response: proves the key', 'green']]
const RELAY: Msg[] = [[0, 1, 'challenge', 'blue'], [1, 2, 'forwarded over radio', 'red'], [2, 3, 'challenge', 'red'], [3, 2, 'genuine response', 'green'], [2, 1, 'forwarded back', 'red'], [1, 0, 'the car opens', 'red']]
const Keyless = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={34}>
    <Stack center><Lanes actors={[['Car', 'blue'], ['Your key', 'green']]} msgs={NORMAL} w={700} gap={90} /></Stack>
    <Stack center gap={20}><P size={21}>The car sends a random challenge. Only your key can compute the right answer. It must be within about two metres.</P><Key>The cryptography answers “is this my key?” The radio range is used as the answer to “is it near?”</Key></Stack>
  </Split>
)
const Relay = () => {
  const [up, set] = useState(2)
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={28}>
      <Stack gap={10}><Lanes actors={[['Car', 'blue'], ['Helper at car', 'red'], ['Helper at door', 'red'], ['Key in house', 'green']]} msgs={RELAY} upto={up} w={860} gap={66} /></Stack>
      <Stack center gap={18}><div className="flex gap-3"><Btn disabled={up <= 1} onClick={() => set(up - 1)}>Back</Btn><Btn on disabled={up >= RELAY.length} onClick={() => set(up + 1)}>Next message</Btn></div><Key>Challenge and response are genuine. No cipher is broken: only the distance is a lie.</Key><Dim>Shown in 2011 on ten car models from eight manufacturers. Amplifiers give any signal strength, so strength proves nothing.</Dim></Stack>
    </Split>
  )
}
function Distance() {
  const [path, setPath] = useState(20), [delay, setD] = useState(30)
  const extra = path + delay * 0.15, d = 2 + extra
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <Code size={22}>{`d = c · (t_total − t_reply) / 2
1 ns of extra time = 15 cm of distance`}</Code>
        <Range label="Distance the relay bridges" value={path} min={0} max={50} onChange={setPath} show={`${path} m`} />
        <Range label="Delay added by relay equipment (assumed)" value={delay} min={10} max={500} step={5} onChange={setD} show={`${delay} ns`} />
        <Dim>A key 2 m from the thief’s antenna chain, measured by time of flight.</Dim>
      </Stack>
      <Stack center gap={22}><Num label="Distance the car measures" value={`${d.toFixed(1)} m`} t={d > 2 ? 'green' : 'red'} sub={d > 2 ? 'limit is 2 m: stays closed' : ''} /><Num label="Added by the relay" value={`${extra.toFixed(1)} m`} /><Key>A relay can only add time. Nothing travels faster than light.</Key></Stack>
    </Split>
  )
}
const Resolution = () => <Table size={20} pad={16} cols="28% 24% 24% 24%" head={['Radio', 'Bandwidth B', 'Timing ≈ 1/B', 'Roughly in distance']} rows={[
  ['Bluetooth', '2 MHz', '500 ns', <T t="red">tens of metres</T>],
  ['Ultra-wideband', '500 MHz', '2 ns', <T t="green">about 30 cm</T>],
]} />
const ReplyTime = () => (
  <Split cols="minmax(0, 1fr) 440px" gap={36}>
    <Stack center gap={16}>
      <Resolution />
      <Code size={20}>{`t_total = 412 ns, t_reply = 400 ± 2 ns
d = 0.15 × 12 = 1.8 m ± 0.3 m`}</Code>
    </Stack>
    <Stack center gap={18}><Points size={20} gap={12} items={['The key’s reply time must be known and constant: 10 ns of variation is 1.5 m.', 'Software on a processor cannot promise that. Use a fixed hardware path.', 'Bandwidth sets resolution, which is why new car keys use UWB.']} /></Stack>
  </Split>
)
const Measure = () => <Table size={19} pad={12} cols="30% 36% 34%" head={['Attack on the measurement', 'Idea', 'Countermeasure']} rows={[
  ['Early detect, late commit', 'Guess the bit from the start of the symbol, answer sooner', 'Very short pulses'],
  ['Ghost peak', 'Inject a signal that looks like an earlier path', 'Random sequence checked cryptographically (STS, IEEE 802.15.4z)'],
  ['Dishonest key', 'The key itself lies about its distance', 'Needs other assumptions'],
]} />
const Lessons1 = () => (
  <Split cols="minmax(0, 1fr) 440px" gap={36}>
    <Stack center gap={16}><Points size={21} gap={14} items={['Motion sensor: the key turns its radio off when it lies still. Cheap, stops the night-in-the-hall case, not the café.', 'Mifare Classic (2008): the secret 48-bit cipher was read from the chip’s gates and found weak.', 'Two rules: no secret algorithms, no short keys.']} /></Stack>
    <Stack center gap={18}><Key>Cryptography proves who. Only physics proves where.</Key></Stack>
  </Split>
)

/* ---------------------------------------------------------------- 14.2 */
const SIGN: Msg[] = [[0, 0, 'pick a fresh secret k', 'gold'], [0, 0, 'r = x(k·G),  s = k⁻¹(h + r·d)', 'blue'], [0, 1, 'message and (r, s)', 'green'], [1, 1, 'check with public key Q = d·G', 'green']]
const Signing = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={30}>
    <Stack center><Lanes actors={[['Signer (has d)', 'blue'], ['Verifier (has Q)', 'green']]} msgs={SIGN} w={760} gap={80} /></Stack>
    <Stack center gap={18}><P size={20}>A signature proves that the holder of the private key d approved the hash h of a message. Each signature also needs a new random number k, called the nonce.</P><Key>The nonce is as secret as the key.</Key></Stack>
  </Split>
)
const EQ: [string, string][] = [['The signature', 'For the attacker, r, s and h are public. k and d are unknown.'], ['One equation, two unknowns', 'One signature gives nothing to solve.'], ['Same k twice', 'The same k gives the same r, visible to everybody.'], ['Solve for k', 'Subtract the two equations: d cancels.'], ['Solve for d', 'With k known, the private key follows.']]
const Algebra = () => <Steps steps={EQ} view={(i) => <Stack center gap={20}><Code size={24}>{['s = k⁻¹·(h + r·d)   mod n', 'known: r, s, h\nunknown: k, d', 's1 = k⁻¹(h1 + r·d)\ns2 = k⁻¹(h2 + r·d)', 'k = (h1 − h2) / (s1 − s2)   mod n', 'd = (s1·k − h1) / r   mod n'][i]}</Code></Stack>} />
const N = 101, D = 23, R = 17
const inv = (a: number) => { for (let i = 1; i < N; i++) if ((a * i) % N === 1) return i; return 0 }
const mod = (a: number) => ((a % N) + N) % N
function Toy() {
  const [k, setK] = useState(45), [h1, s1h] = useState(10), [h2, s2h] = useState(60)
  const sg = (h: number) => mod(inv(k) * (h + R * D))
  const a = sg(h1), b = sg(h2), ok = h1 !== h2, kk = ok ? mod((h1 - h2) * inv(mod(a - b))) : 0, dd = ok ? mod((a * kk - h1) * inv(R)) : 0
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={18}>
        <Range label="The reused nonce k" value={k} min={1} max={100} onChange={setK} />
        <div className="grid grid-cols-2 gap-5"><Range label="hash h1" value={h1} min={0} max={100} onChange={s1h} /><Range label="hash h2" value={h2} min={0} max={100} onChange={s2h} /></div>
        <Code size={20}>{ok ? `n = 101, r = 17 (assumed), private d = 23
s1 = ${a}      s2 = ${b}
k = (h1 − h2)/(s1 − s2) = ${kk}
d = (s1·k − h1)/r       = ${dd}` : 'Give the two messages different hashes.'}</Code>
      </Stack>
      <Stack center gap={20}><Num label="Private key recovered" value={ok ? String(dd) : '-'} t={ok && dd === D ? 'red' : 'mut'} sub={ok && dd === D ? 'the real key, from two public signatures' : ''} /><Key>Two lines of school algebra. The maths of the curve is untouched.</Key><Dim>Toy numbers from the lesson; real n has 256 bits.</Dim></Stack>
    </Split>
  )
}
function Partial() {
  const [b, set] = useState(8)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={36}>
      <Stack center gap={22}><Range label="Leading bits of k known in each signature" value={b} min={2} max={16} onChange={set} /><Num label="Signatures needed, rule of thumb" value={`somewhat more than ${Math.ceil(256 / b)}`} /><Eq size={28}>256 / <V>b</V></Eq></Stack>
      <Stack center gap={18}><Key>The hidden number problem, solved with lattice reduction. A small leak in each signature adds up to the whole key.</Key><P size={19}>With 2 bits it becomes hard, but possible. A generator that leaves the top 16 bits zero needs about 20 signatures, and the signatures still look random.</P></Stack>
    </Split>
  )
}
const Real = () => <Table size={19} pad={12} cols="22% 26% 52%" head={['Case', 'Leak', 'What happened']} rows={[
  ['PlayStation 3, 2010', 'constant k', 'Signing key revealed'],
  ['Minerva, 2020', 'timing', 'Short k computes faster; about 2,100 signatures, the fastest picked; a certified smart card and libraries affected'],
  ['EUCLEAK, 2024', 'EM of the inversion', 'Euclidean steps depend on k; blinding with a small factor was not enough'],
]} />
const Safe = () => <Table size={19} pad={12} cols="26% 74%" head={['Step', 'Measure']} rows={[
  ['Creating k', 'RFC 6979 (from key and message) or a DRBG; better both combined'],
  ['k·G', 'Fixed number of steps, complete formulas, random projective coordinates'],
  ['Inversion', 'kⁿ⁻² in constant time, or blind with a full-length random factor'],
  ['After', 'Verify the signature, erase k'],
]} />
const Hedge = () => (
  <Split cols="minmax(0, 1fr) 440px" gap={36}>
    <Stack center gap={16}><Points size={21} gap={14} items={['A purely deterministic k repeats when the same message is signed twice.', 'One correct and one faulted signature with the same k can reveal d.', 'Mixing in fresh randomness (“hedged”) stops this and stays safe if the random source fails.', 'EdDSA derives k by hashing: safe against a bad generator, same sensitivity to faults.']} /></Stack>
    <Stack center gap={18}><Key>Test the raw output of your generator: a biased k leaves the signatures looking perfectly random.</Key></Stack>
  </Split>
)

/* ---------------------------------------------------------------- 14.3 */
const SBOX = (() => { const s = new Array<number>(256); let p = 1, q = 1
  const rotl = (v: number, n: number) => ((v << n) | (v >> (8 - n))) & 255
  do { p = (p ^ (p << 1) ^ (p & 0x80 ? 0x1b : 0)) & 255; q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 0x80) q ^= 0x09; s[p] = q ^ rotl(q, 1) ^ rotl(q, 2) ^ rotl(q, 3) ^ rotl(q, 4) ^ 0x63 } while (p !== 1)
  s[0] = 0x63; return s })()
const hw = (v: number) => { let c = 0; for (; v; v >>= 1) c += v & 1; return c }
/** Average rank of the right key (0 = first) after n traces of HW(Sbox(p ⊕ k)) + Gaussian noise, known templates. */
function ranks(sigma: number, counts: number[], runs = 20) {
  let seed = 11
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const out = counts.map(() => 0), max = counts[counts.length - 1]
  for (let r = 0; r < runs; r++) {
    const key = Math.floor(rnd() * 256), score = new Float64Array(256)
    for (let i = 0, c = 0; i < max; i++) {
      const p = Math.floor(rnd() * 256), x = hw(SBOX[p ^ key]) + sigma * Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd())
      for (let g = 0; g < 256; g++) { const e = x - hw(SBOX[p ^ g]); score[g] -= e * e }
      if (i + 1 === counts[c]) { out[c] += score.reduce((a, v) => a + (v > score[key] ? 1 : 0), 0); c++ }
    }
  }
  return out.map((v) => v / runs)
}
const Setting = () => <Chain start={0} items={[
  { name: 'Profiling', note: 'copy with known key', t: 'blue', facts: [['Does', 'Records many labelled traces'], ['Needs', 'A device like the target']] },
  { name: 'Train', note: 'network learns', t: 'violet', facts: [['Learns', 'Probability of each value, e.g. Sbox(p ⊕ k), from a trace']] },
  { name: 'Attack', note: 'few target traces', t: 'gold', facts: [['Does', 'Adds log-probabilities for each of 256 keys']] },
  { name: 'Rank', note: 'sort the keys', t: 'green', facts: [['Success', 'The right key reaches the top']] },
]} />
const Versus = () => <Table size={20} pad={14} cols="30% 35% 35%" head={['', 'Template attack', 'Neural network']} rows={[
  ['Noise', 'optimal if Gaussian', 'learns the shape'],
  ['Alignment', 'traces must be aligned', 'convolutional net tolerates shifts'],
  ['Points of interest', 'must be chosen', 'found in training'],
  ['Against jitter', <T t="red">suffers</T>, <T t="green">countermeasure loses effect (2017, real devices)</T>],
  ['Cost', 'little data and compute', 'more data, more choices to get wrong'],
]} />
const COUNTS = [1, 2, 5, 10, 20, 30, 50, 80, 120]
function Entropy() {
  const [sigma, set] = useState(2), pts = useMemo(() => ranks(sigma, COUNTS), [sigma])
  return (
    <Split cols="minmax(0, 1fr) 400px" gap={28}>
      <Stack center gap={12}>
        <Plot w={760} h={400} x={[1, 120]} y={[0, 130]} logX xt={COUNTS.filter((c) => c !== 2 && c !== 30 && c !== 80)} yt={[0, 32, 64, 96, 128]} xl="traces used" yl="average rank of the right key">{(X, Y) => <>
          <path d={pts.map((v, i) => `${i ? 'L' : 'M'}${X(COUNTS[i])} ${Y(Math.min(130, v))}`).join('')} fill="none" stroke={tone('hue')} strokeWidth={3} />
          {pts.map((v, i) => <circle key={i} cx={X(COUNTS[i])} cy={Y(Math.min(130, v))} r={5} fill={tone('hue')} />)}</>}</Plot>
        <Range label="Noise (standard deviation, in bit weights)" value={sigma} min={0.5} max={4} step={0.5} onChange={set} />
      </Stack>
      <Stack center gap={18}><Num label="Rank after 120 traces" value={pts[pts.length - 1].toFixed(0)} t={pts[pts.length - 1] < 1 ? 'red' : 'gold'} /><Key>Report the rank against the number of traces (guessing entropy). It starts near 128 and success is 0.</Key><Dim>Invented simulation: Hamming weight leak with Gaussian noise, ideal templates, 20 runs. No network is trained here.</Dim></Stack>
    </Split>
  )
}
function Accuracy() {
  const [hwl, set] = useState(false)
  const counts = [1, 8, 28, 56, 70, 56, 28, 8, 1]
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <div className="flex gap-3"><Btn on={!hwl} onClick={() => set(false)}>256 classes: the S-box value</Btn><Btn on={hwl} onClick={() => set(true)}>9 classes: Hamming weight</Btn></div>
        {hwl ? <div className="flex items-end gap-3" style={{ height: 300 }}>{counts.map((c, i) => <div key={i} className="flex flex-1 flex-col items-center justify-end" style={{ height: '100%' }}><span style={{ fontSize: 15 }}>{c}</span><div className="w-full rounded-t" style={{ height: c * 3.4, background: tone(i === 4 ? 'red' : 'hue') }} /><span style={{ fontSize: 15 }}>{i}</span></div>)}</div>
          : <P size={22}>All 256 values are equally likely: pure guessing is right 0.39 % of the time.</P>}
      </Stack>
      <Stack center gap={20}><Num label="Accuracy of doing nothing useful" value={hwl ? '27.3 %' : '0.39 %'} t={hwl ? 'red' : 'mut'} sub={hwl ? 'always answer “4”' : 'guessing'} /><Key>{hwl ? '28 % with Hamming-weight labels may have learned nothing.' : '0.6 % looks useless and can still find the key with a few hundred traces.'}</Key></Stack>
    </Split>
  )
}
const Mistakes = () => <Table size={19} pad={12} cols="40% 60%" head={['Usual mistake', 'What to do']} rows={[
  ['Train and test with the same key', 'Test with other keys'],
  ['Train and test on the same device', 'Include several chips'],
  ['Pick the best of 500 networks on test data', 'Choose on validation data, test once'],
  ['Unclear what the attacker knows (masks in profiling)', 'State it'],
  ['Only one training run', 'Give an average and a spread'],
]} />
const Defender = () => (
  <Split cols="minmax(0, 1fr) 440px" gap={36}>
    <Stack center gap={16}><Points size={21} gap={14} items={['Against masking a network must combine two regions, like a product. It works but needs far more traces, growing fast with order and noise.', 'Use the network as one more test. Gradients on the input show which samples, so which cycle and register, matter.', 'Finding nothing means this network with this many traces found nothing.']} /></Stack>
    <Stack center gap={18}><Key>The network creates no information. It uses what is in the trace with less help from an expert.</Key><Dim>Run such tests on your own or authorised devices.</Dim></Stack>
  </Split>
)

/* ---------------------------------------------------------------- 14.4 */
const Five = () => <Steps steps={[['Which object?', 'Chip version, firmware version, configuration.'], ['Against which attacker?', 'In Common Criteria: the class AVA_VAN.'], ['Under which assumptions?', '“The environment protects the device physically” moves the problem to you.'], ['Who tested?', 'An accredited laboratory, or the manufacturer.'], ['Until when?', 'Date, and what happens after an update.']]} view={(i) => <Stack center gap={20}><Num label={`Line ${i + 1} to read`} value={['object', 'attacker', 'assumptions', 'tester', 'validity'][i]} /><Key>A certificate answers the question that was asked. Read the question before you rely on the answer.</Key></Stack>} />
const Systems = () => <Table size={20} pad={14} cols="28% 32% 40%" head={['System', 'Object', 'Statement']} rows={[
  ['Common Criteria', 'Any product with a security target', 'EAL: depth of evaluation. AVA_VAN: resistance'],
  ['FIPS 140-3', 'A cryptographic module', 'Requirements in levels 1 to 4'],
  ['PSA Certified, SESIP', 'IoT chips and platforms', 'Lighter, with levels'],
  ['EUCC (EU)', 'Products, based on Common Criteria', 'Certificates issued since 2025'],
]} />
const Eal = () => <Table size={20} pad={14} cols="34% 66%" head={['Claim', 'What it means']} rows={[
  ['EAL4 against EAL3', 'More documents, tests and design detail examined, not “more secure”'],
  ['AVA_VAN.1 to 5', 'The attacker potential actually resisted'],
  ['EAL4+ (typical)', 'EAL4 normally includes AVA_VAN.3: “enhanced-basic”'],
  ['Smart card EAL5+ AVA_VAN.5', 'The plus marks additional requirements'],
  ['FIPS 140-2', 'Moved to the historical list in September 2026; buy 140-3'],
]} />
const Potential = () => (
  <Split cols="minmax(0, 1fr) 420px" gap={36}>
    <Stack center gap={14}><Table size={20} pad={12} test={false} cols="40% 60%" head={['Factor added up', 'Counted for']} rows={[['Time', 'finding the attack and repeating it'], ['Expertise', 'same two phases'], ['Knowledge of the design', 'same'], ['Number of samples', 'same'], ['Equipment', 'same'], ['Open samples', 'same']]} /></Stack>
    <Stack center gap={20}><Key>A countermeasure need not make the attack impossible. It must raise the sum.</Key><P size={19}>Doubling the time brings few points. Needing a laser and a needle at the same time brings many.</P></Stack>
  </Split>
)
const PLAN: [string, string][] = [['Concept', 'Security target, choice of system and level'], ['Architecture', 'Assets, threats and countermeasures assigned to modules'], ['RTL', 'Evidence: reviews, properties, leakage tests'], ['Before tape-out', 'Talk with the laboratory, test modes, open samples'], ['Silicon', 'Own measurements first, then the laboratory'], ['After', 'Process for vulnerabilities, updates, re-assessment']]
const Timeline = () => <Steps steps={PLAN} view={(i) => <Stack center gap={20}><Num label="Stage" value={PLAN[i][0]} /><Key>{i < 4 ? 'Write evidence while you design: documents written afterwards cost twice, and a lab finding may need a new mask set.' : 'The guidance is part of the evaluated product: if it says check every signature twice, not doing so uses a certified chip in an uncertified way.'}</Key></Stack>} />
function Compose() {
  const [rate, set] = useState(50)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={18}>
        <Chain items={[{ name: 'Certified chip', note: 'with conditions', t: 'blue', facts: [['Condition', 'e.g. change keys after 10,000 uses']] }, { name: 'Certified OS', note: 'with conditions', t: 'violet', facts: [['Must', 'Meet the chip’s conditions']] }, { name: 'Your application', note: 'must obey both', t: 'gold', facts: [['Must', 'Follow the guidance']] }]} />
      </Stack>
      <Stack center gap={18}><Range label="Your key operations per minute" value={rate} min={1} max={500} onChange={set} /><Num label="Key must change every" value={rate >= 1 ? `${fmt(10000 / rate)} min` : '-'} /><Key>The gaps are usually between the layers, not inside a part.</Key></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- close */
const Quiz14 = () => <Cases cases={[
  { q: 'A car opens when the key signal is strong enough.', options: ['Safe if encrypted', 'A relay with an amplifier defeats it', 'Safe at short range', 'Use a longer key'], answer: 1, why: 'Signal strength says nothing about distance.' },
  { q: 'Two signatures of different messages share the same r.', options: ['Normal', 'The nonce repeated: the private key can be computed', 'The hash collided', 'Wrong curve'], answer: 1, why: 'Same k gives same r, and two equations solve for k and d.' },
  { q: 'A network reports 28 % accuracy with Hamming-weight labels.', options: ['Excellent', 'Compare with 27.3 % and ask for the guessing entropy', 'It failed', 'Use more layers'], answer: 1, why: 'Always answering 4 already gets 27.3 %.' },
  { q: '“Our MCU is EAL4+, so it resists side channels.”', options: ['Accept', 'Ask for the AVA_VAN component and whether side channels are in the security target', 'EAL4 covers it', 'Only FIPS matters'], answer: 1, why: 'EAL describes depth of evaluation.' },
  { q: 'The certificate covers firmware 2.1 and you received 2.4.', options: ['Same family, fine', 'Strictly, 2.4 is not certified: ask for maintenance or re-assessment', 'Certificates never change', 'Downgrade the label'], answer: 1, why: 'A certificate names a precise object.' },
]} />
const Sum14 = () => <Summary points={[
  <><b>Cryptography proves who</b>, physics proves where.</>, <><b>The nonce is a key.</b> Every leaked bit counts.</>, <><b>Judge learning attacks by rank</b>, not accuracy.</>, <><b>Read what was certified</b>, against whom, until when.</>,
]} formulas={[['Distance', <><V>d</V> = <V>c</V>(<V>t</V><sub>total</sub> − <V>t</V><sub>reply</sub>)/2</>], ['Nonce reuse', <><V>k</V> = (<V>h</V><sub>1</sub>−<V>h</V><sub>2</sub>)/(<V>s</V><sub>1</sub>−<V>s</V><sub>2</sub>)</>], ['Key', <><V>d</V> = (<V>sk</V> − <V>h</V>)/<V>r</V></>], ['Partial leak', <>≳ 256/<V>b</V> signatures</>]]} />

const refs: Deck['refs'] = {
  francillon: { short: 'Francillon et al. 2010', text: 'A. Francillon, B. Danev, S. Čapkun. Relay Attacks on Passive Keyless Entry and Start Systems in Modern Cars. IACR ePrint 2010/332.', url: 'https://eprint.iacr.org/2010/332' },
  ghost: { short: 'Ghost Peak', text: 'Ghost Peak: Practical Distance Reduction Attacks Against HRP UWB Ranging. arXiv 2111.05313.', url: 'https://arxiv.org/abs/2111.05313' },
  minerva: { short: 'Minerva 2020', text: 'Minerva: the curse of ECDSA nonces. IACR ePrint 2020/728.', url: 'https://eprint.iacr.org/2020/728' },
  rfc6979: { short: 'RFC 6979', text: 'RFC 6979: Deterministic Usage of DSA and ECDSA.', url: 'https://www.rfc-editor.org/rfc/rfc6979' },
  eucleak: { short: 'EUCLEAK 2024', text: 'EUCLEAK. IACR ePrint 2024/1380.', url: 'https://eprint.iacr.org/2024/1380' },
  cagli: { short: 'Cagli et al. 2017', text: 'E. Cagli, C. Dumas, E. Prouff. Convolutional Neural Networks with Data Augmentation against Jitter-Based Countermeasures. CHES 2017.', url: 'https://eprint.iacr.org/2017/740' },
  ascad: { short: 'ASCAD', text: 'ASCAD: a database and study of deep learning for side-channel analysis. IACR ePrint 2018/053.', url: 'https://eprint.iacr.org/2018/053' },
  eucc: { short: 'EUCC', text: 'Commission Implementing Regulation (EU) 2024/482 (EUCC).', url: 'https://eur-lex.europa.eu/eli/reg_impl/2024/482/oj' },
  fips: { short: 'NIST FIPS 140-3', text: 'NIST: FIPS 140-3 Transition Effort.', url: 'https://csrc.nist.gov/projects/fips-140-3-transition-effort' },
}
const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Attacks on real devices', notes: 'Cars, consoles, tokens and certificates. Each case shows which assumption failed. Arrow keys turn the pages, F is full screen, N shows notes.', Body: () => <Cover num={16} title="Attacks on real devices" line="Cars, cards and tokens that were really broken, and the assumption that failed." able={['explain a relay attack and stop it with time', 'derive a key from a repeated nonce', 'judge a deep-learning attack claim', 'read a certificate critically']} topics={[['14.1', 'Relay attacks', 'Distance, time, UWB'], ['14.2', 'One nonce twice', 'ECDSA and partial leaks'], ['14.3', 'Deep learning on traces', 'Rank, mistakes, defence'], ['14.4', 'Certificates', 'EAL, AVA_VAN, composition']]} /> },
  { id: 'map', title: 'In each case one assumption failed', notes: 'Click through. In most of these cases the algorithm held and something around it did not.', Body: Map14 },
  { id: 'terms', title: 'Eight pairs of terms that change the conclusion', notes: 'Cover the answers first. The replay and relay pair is the one students confuse most in the first lesson.', Body: Terms },
  { id: 'keyless', lesson: '14.1', title: 'Keyless entry proves the key, and assumes it is near', notes: 'Explain the normal exchange first: challenge from the car, response from the key. The assumption hides in the radio range.', refs: ['francillon'], Body: Keyless },
  { id: 'relay', lesson: '14.1', title: 'A relay forwards genuine messages and shrinks the distance', notes: 'Step through the messages. Nothing is decrypted or forged; two radios simply extend the link between car and key.', refs: ['francillon'], Body: Relay },
  { id: 'distance', lesson: '14.1', title: 'Time of flight can only be made longer by a relay', notes: 'Move the sliders. Fifty metres of extra path alone add about 333 nanoseconds of round trip.', refs: ['francillon'], Body: Distance },
  { id: 'reply', lesson: '14.1', title: 'Bandwidth sets resolution, and the reply time must be constant', notes: 'This is the hardware requirement: wide band radio plus a fixed-latency reply path in the key.', refs: ['ghost'], Body: ReplyTime },
  { id: 'measure', lesson: '14.1', title: 'Ranging itself can be attacked in the receiver', notes: 'If the receiver accepts a very weak early peak, an attacker can create one by chance. Published work reduced measured distances this way.', refs: ['ghost'], Body: Measure },
  { id: 'lessons1', lesson: '14.1', title: 'Cheap measures help, secret algorithms do not', notes: 'Two stories in one slide: the motion sensor as a practical fix, and Mifare Classic as the warning against secret ciphers and short keys.', Body: Lessons1 },
  { id: 'signing', lesson: '14.2', title: 'Every ECDSA signature consumes a fresh secret number', notes: 'Explain signing and verification before the attack. The verifier never learns d or k.', refs: ['rfc6979'], Body: Signing },
  { id: 'algebra', lesson: '14.2', title: 'The same nonce twice gives two equations for two unknowns', notes: 'Step through the algebra. All division is modulo the group order n, so dividing means multiplying by an inverse.', Body: Algebra },
  { id: 'toy', lesson: '14.2', title: 'With small numbers the private key falls out on screen', notes: 'Change k and the hashes: the recovered key stays 23. This is the worked example of the lesson.', Body: Toy },
  { id: 'partial', lesson: '14.2', title: 'A few known bits per signature are enough', notes: 'The rule of thumb for a 256-bit curve: b known bits per signature need somewhat more than 256 over b signatures.', refs: ['minerva'], Body: Partial },
  { id: 'real', lesson: '14.2', title: 'Constant values, timing and radiation have all leaked nonces', notes: 'Three real cases with three different leak channels. A certificate did not prevent the middle one.', refs: ['minerva', 'eucleak'], Body: Real },
  { id: 'safe', lesson: '14.2', title: 'A safe design protects k at every step', notes: 'Go down the rows in order of the computation. Blinding must use a full-length random value.', refs: ['rfc6979', 'eucleak'], Body: Safe },
  { id: 'hedge', lesson: '14.2', title: 'Hedged nonces protect against both bad randomness and faults', notes: 'Deterministic nonces solve the random generator problem and open a fault problem; mixing both solves both.', refs: ['rfc6979'], Body: Hedge },
  { id: 'setting', lesson: '14.3', title: 'Profiled analysis learns on a copy and attacks the target', notes: 'Define the setting first: an attacker with a copy and a known key. The network replaces the hand-built model of the leakage.', refs: ['cagli'], Body: Setting },
  { id: 'versus', lesson: '14.3', title: 'Networks relax alignment and point selection', notes: 'Templates are optimal when their assumptions hold. Networks matter when they do not, for example with jitter.', refs: ['cagli', 'ascad'], Body: Versus },
  { id: 'entropy', lesson: '14.3', title: 'Success is the rank of the key as traces accumulate', notes: 'Move the noise. This simulation uses ideal templates, not a network, to show what the curve means.', refs: ['ascad'], Body: Entropy },
  { id: 'accuracy', lesson: '14.3', title: 'Single-trace accuracy misleads in both directions', notes: 'With Hamming weight labels the classes are unequal: weight 4 occurs 70 times in 256.', refs: ['ascad'], Body: Accuracy },
  { id: 'mistakes', lesson: '14.3', title: 'Five mistakes make a result worthless', notes: 'Use this as a review checklist for a paper on learning-based side-channel attacks. The first two are the most common.', refs: ['ascad'], Body: Mistakes },
  { id: 'defender', lesson: '14.3', title: 'For the defender, a network is one more leakage test', notes: 'Masking still holds its mathematics; networks only spare the attacker the search for points.', refs: ['cagli'], Body: Defender },
  { id: 'five', lesson: '14.4', title: 'Read five lines before you trust a certificate', notes: 'Step through the five questions with a real certificate report at hand if you have one.', refs: ['eucc'], Body: Five },
  { id: 'systems', lesson: '14.4', title: 'The schemes certify different objects', notes: 'Choose the scheme by the object and the market you sell into: a module, a whole product or an IoT platform.', refs: ['eucc', 'fips'], Body: Systems },
  { id: 'eal', lesson: '14.4', title: 'EAL is depth of evaluation, AVA_VAN is resistance', notes: 'This is the most common misunderstanding in purchasing. Ask for the AVA_VAN component by name.', refs: ['fips', 'eucc'], Body: Eal },
  { id: 'potential', lesson: '14.4', title: 'The laboratory adds up points for what an attack costs', notes: 'Smart-card evaluations count the factors separately for identification and exploitation.', Body: Potential },
  { id: 'plan', lesson: '14.4', title: 'Certification is planned before the tape-out', notes: 'Step through the stages. Evidence written late costs twice because nobody remembers the reasons.', refs: ['eucc'], Body: Timeline },
  { id: 'compose', lesson: '14.4', title: 'A certified part used against its guidance is not certified use', notes: 'Move the rate. At 50 operations per minute a limit of 10,000 uses means a new key every 200 minutes.', refs: ['eucc'], Body: Compose },
  { id: 'cases', title: 'Decide: five real-world claims', notes: 'Answer first, then read the reason. Go back to a lesson through the contents list if needed.', Body: Quiz14 },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: ask which assumption the product depends on, and who has tested it.', Body: Sum14 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Toy numbers, assumed delays and the simulation are named on their slides.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 14, refs, slides }
