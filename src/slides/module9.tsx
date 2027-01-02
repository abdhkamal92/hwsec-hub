import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, curve, Dim, Eq, Key, Num, P, Plot, Points, Range, Split, Stack, Steps, Summary, T, Table, Taxonomy, tint, type Tone, tone, Txt, V } from './parts'
import type { Deck, Slide } from './types'

const Box = ({ x, y, w, h, t, children }: { x: number; y: number; w: number; h: number; t: Tone; children?: string }) => <g><rect x={x} y={y} width={w} height={h} rx={6} fill={tint(t, 28)} stroke={tone(t)} />{children && <Txt x={x + w / 2} y={y + h / 2 + 6} size={16} b>{children}</Txt>}</g>

/* ---------------------------------------------------------------- overview */
const MAP: Branch[] = [
  { name: 'Reach the wires', note: 'physical access to signals', t: 'red', leaves: [
    { name: 'Front side', facts: [['Tool', 'Microprobe, or a focused ion beam (FIB) edit'], ['Answer', 'Active shield, keys on low metals']] },
    { name: 'Back side', facts: [['Tool', 'Infrared through thinned silicon'], ['Answer', 'Light and backside sensors; backside metal hinders as a side effect']] },
    { name: 'Field', facts: [['Tool', 'EM probe, nothing opened'], ['Answer', 'Masking, distance, noise. A shield does not help']] }] },
  { name: 'Change the chip', note: 'before you receive it', t: 'gold', leaves: [
    { name: 'Analog Trojan', facts: [['Idea', 'A trigger that counts with charge'], ['Answer', 'No empty space, protected targets, monitors, imaging']] }] },
  { name: 'Share the physics', note: 'no tools, only a neighbour', t: 'blue', leaves: [
    { name: 'Supply', facts: [['Risk', 'Reading current, and faulting by voltage droop'], ['Answer', 'Isolate, decouple, mask']] },
    { name: 'Substrate, heat, wires', facts: [['Risk', 'Coupling between blocks'], ['Answer', 'Wells, guard rings, quiet shields']] },
    { name: 'Dies in one package', facts: [['Risk', 'A die you did not design'], ['Answer', 'Authenticate and encrypt the link']] }] },
]
const Map9 = () => <Taxonomy root="Where layout decides security" branches={MAP} />
const Terms9 = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Shield / sensor', 'A mesh the attacker must cut or bypass', 'A circuit that notices light, voltage or heat'],
  ['Passive / active shield', 'Metal that only hides', 'Carries changing data that is checked'],
  ['Tamper evidence / response', 'You can see it happened', 'The chip erases or locks'],
  ['Trigger / payload', 'When the Trojan wakes', 'What it then does'],
  ['IR drop / di/dt droop', 'Current times resistance', 'Changing current times inductance'],
  ['Side channel / fault attack', 'Only reads the physics', 'Pushes the physics to cause an error'],
  ['Decoupling / regulation', 'Local charge for fast edges', 'A loop that holds the voltage'],
  ['Interposer / TSV', 'A base layer that wires dies side by side', 'A via through a die, for stacking'],
]} />

/* ---------------------------------------------------------------- 9.1 */
function Layers() {
  return (
    <Split cols="minmax(0, 1fr) 440px" gap={34}>
      <svg viewBox="0 0 700 420" className="w-full" role="img" aria-label="Cross-section: upper metals, lower metals, transistors, silicon substrate">
        <Box x={40} y={20} w={620} h={70} t="gold">upper metals: thick, supply and shield</Box>
        <Box x={40} y={100} w={620} h={110} t="blue">lower metals: fine wires between gates</Box>
        <Box x={40} y={220} w={620} h={50} t="green">transistors</Box>
        <Box x={40} y={280} w={620} h={120} t="mut">silicon substrate (the back side)</Box>
        <path d="M90 0v88" stroke={tone('red')} strokeWidth={5} /><Txt x={102} y={14} a="start" c={tone('red')} b>from the front</Txt>
        <path d="M500 420v-150" stroke={tone('violet')} strokeWidth={5} /><Txt x={512} y={414} a="start" c={tone('violet')} b>from the back</Txt>
      </svg>
      <Stack center gap={18}><Points size={20} items={['A chip is transistors in silicon, wired by a stack of metal layers.', 'A secret is voltage on a wire. Whoever touches or sees the wire can learn it.', 'A FIB can drill down, cut a wire or add one. Infrared passes through thinned silicon.']} /><Key>Depth is a defence: the lower a wire, the harder to reach from the front.</Key></Stack>
    </Split>
  )
}
const Ways = () => <Table size={20} pad={14} cols="14% 44% 42%" head={['From', 'Tool', 'What it needs']} rows={[
  ['Front', 'Needle on a pad made by FIB', 'Open passivation, access to a wire'],
  ['Front', 'FIB edit: cut or connect', 'A hole of about 1 µm or less, depth to width around 10 : 1'],
  ['Back', 'Photon emission, laser probing', 'Thinned silicon'],
  ['Side', 'EM probe', 'Nothing opened'],
]} />
function Mesh() {
  const [n, setN] = useState(8), [k, setK] = useState(1)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <svg viewBox="0 0 700 210" className="w-full" role="img" aria-label="Random bits driven into mesh wires and compared at the far end">
          <Box x={0} y={50} w={130} h={110} t="green">driver</Box><Box x={570} y={50} w={130} h={110} t="green">compare</Box>
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M130 ${70 + i * 24}C 260 ${70 + i * 24}, 300 ${70 + ((i + 2) % 4) * 24}, 420 ${70 + ((i + 2) % 4) * 24}L570 ${70 + ((i + 2) % 4) * 24}`} fill="none" stroke={tone('gold')} strokeWidth={3} />)}
          <Txt x={350} y={30}>wires that wind and change places</Txt>
        </svg>
        <Range label="Number of mesh wires n" value={n} min={1} max={32} onChange={setN} />
        <Range label="Checks the attacker must pass" value={k} min={1} max={100} onChange={setK} />
      </Stack>
      <Stack center gap={20}>
        <Num label="Chance to pass by guessing" value={<>2<sup>−{n * k}</sup></>} t={n * k >= 20 ? 'green' : 'red'} sub={`${n} random bits per check, ${k} check${k > 1 ? 's' : ''}`} />
        <Key>If the pattern is constant, the attacker ties the far end to the supply and removes the mesh. It must be unpredictable.</Key>
      </Stack>
    </Split>
  )
}
const Bypass = () => <Steps steps={[['Straight parallel wires', 'Input and output of each wire are obvious under the microscope.'], ['Add a bypass', 'The attacker connects the two ends of one wire with the FIB.'], ['Remove the section', 'The wire over the target is cut away. The check still passes.'], ['Wind and permute', 'Wires swap places, differently per product, so the ends cannot be matched by eye.']]} view={(i) => (
  <svg viewBox="0 0 640 260" className="w-full" role="img" aria-label="Bypass attack on a mesh">
    {[0, 1, 2].map((j) => <path key={j} d={i === 3 ? `M20 ${70 + j * 60}C 220 ${70 + j * 60}, 260 ${70 + ((j + 1) % 3) * 60}, 420 ${70 + ((j + 1) % 3) * 60}L620 ${70 + ((j + 1) % 3) * 60}` : i === 2 && j === 1 ? 'M20 130H200M440 130H620' : `M20 ${70 + j * 60}H620`} fill="none" stroke={tone('gold')} strokeWidth={6} />)}
    {(i === 1 || i === 2) && <path d="M190 130V20H450V130" fill="none" stroke={tone('red')} strokeWidth={5} />}
    {i === 2 && <Txt x={320} y={136} c={tone('red')} b>open: the target below is reachable</Txt>}
    {(i === 1 || i === 2) && <Txt x={320} y={12} c={tone('red')} b>bypass</Txt>}
  </svg>)} />
function Geometry() {
  const [s, setS] = useState(40), hole = 30, hits = s < hole, px = 2.4, lw = 40 * px, pitch = (40 + s) * px
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={30}>
      <Stack center gap={20}>
        <svg viewBox="0 0 700 220" className="w-full" role="img" aria-label="Hole size against the space between mesh wires">
          {[0, 1, 2, 3, 4].map((i) => 20 + i * pitch < 690 && <rect key={i} x={20 + i * pitch} y={70} width={Math.min(lw, 690 - 20 - i * pitch)} height={90} rx={4} fill={tint('gold', 40)} stroke={tone('gold')} />)}
          <rect x={20 + lw + (s * px - hole * px) / 2} y={20} width={hole * px} height={190} fill={tint('red', 30)} stroke={tone('red')} strokeWidth={2.5} />
          <Txt x={20 + lw + (s * px) / 2} y={14} c={tone('red')} b>hole 0.3 µm</Txt>
        </svg>
        <Range label="Space between wires" value={s} min={10} max={60} step={5} onChange={setS} show={`${(s / 100).toFixed(2)} µm`} />
      </Stack>
      <Stack center gap={20}>
        <Num label="The 0.3 µm hole" value={hits ? 'cuts a wire' : 'fits through'} t={hits ? 'green' : 'red'} />
        <Key>The space, not the width, must be below the smallest hole that can reach the target. 10 : 1 over 3 µm of depth gives 0.3 µm.</Key>
        <Dim>Two mesh layers shifted by half a pitch close the gap. Putting critical nets in the lowest metals costs nothing.</Dim>
      </Stack>
    </Split>
  )
}
const Sensors = () => <Table size={19} pad={13} cols="22% 40% 38%" head={['Monitor', 'How it works', 'What it misses']} rows={[
  ['Light sensor', 'A photodiode-like cell flips when a laser or lamp hits it', 'A spot that lands between sensors'],
  ['Voltage monitor', 'Compares the supply with limits', 'Glitches shorter than its response'],
  ['Temperature sensor', 'Flags operation outside the range', 'Local heating far from it'],
  ['Clock monitor', 'Counts the clock against a local oscillator', 'Small phase changes'],
  ['Timing canary', 'A copy of a path made slightly slower than the real one fails first', 'Faults far from the canary'],
]} />
function Alarm() {
  const [exp, setExp] = useState(6), [dev, setDev] = useState(6)
  const perDay = 10 ** (dev - exp)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={18}>
        <Points size={20} items={['Erase keys first: registers and RAM.', 'Then count the event in non-volatile memory.', 'Staged reaction: erase and restart, lock only after repeated alarms.']} />
        <Range label="False alarm rate per device and day" value={exp} min={4} max={9} onChange={setExp} show={<>10<sup>−{exp}</sup></>} />
        <Range label="Devices in the field" value={dev} min={3} max={8} onChange={setDev} show={<>10<sup>{dev}</sup></>} />
      </Stack>
      <Stack center gap={20}>
        <Num label="False alarms per day" value={perDay >= 1 ? Math.round(perDay).toLocaleString('en') : perDay.toPrecision(1)} t={perDay >= 1 ? 'red' : 'green'} sub="with no attacker at all" />
        <Key>If a false alarm locks the device for good, each one is a dead product.</Key>
      </Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 9.2 */
const Anatomy = () => <Chain items={[
  { name: 'Design', note: 'your RTL and layout', t: 'green', facts: [['You control', 'Everything you write and verify'], ['Blind spot', 'What happens after tapeout']] },
  { name: 'Foundry', note: 'makes the masks and wafers', t: 'red', facts: [['A Trojan', 'A hidden addition that changes behaviour'], ['Trigger', 'The rare condition that wakes it'], ['Payload', 'What it does then']] },
  { name: 'Test', note: 'scan and functional', t: 'gold', facts: [['Checks', 'That the intended logic works'], ['Does not ask', 'Whether extra behaviour exists']] },
  { name: 'Field', note: 'attacker runs code', t: 'violet', facts: [['A2', 'Ordinary software toggles a wire fast'], ['Result', 'A privilege bit is set']] },
]} start={1} />
const Count = () => <Table size={20} pad={16} cols="34% 33% 33%" head={['Trigger for a rare event', 'Digital counter', 'A2 charge trigger']} rows={[
  ['State', '20 flip-flops to count to a million', 'One small capacitor'], ['Size', 'More than a hundred gates', 'About one standard cell'], ['In the netlist', 'Visible', 'Absent: it is an analog effect'], ['Found by', 'Comparing layout with design', 'Only by looking at every cell'],
]} />
const Pump = () => <Steps steps={[['A toggle adds charge', 'Each edge of the victim wire moves a packet ΔQ onto capacitor C.'], ['Leakage removes it', 'Between edges the capacitor slowly discharges.'], ['Balance', 'The voltage settles where gain per cycle equals loss.'], ['Threshold', 'Only a wire that toggles very often gets there. Then the payload fires.']]} view={(i) => (
  <svg viewBox="0 0 640 280" className="w-full" role="img" aria-label="Charge pump trigger">
    <Box x={10} y={100} w={150} h={70} t="blue">victim wire</Box><Box x={250} y={100} w={130} h={70} t="gold">capacitor C</Box><Box x={480} y={100} w={150} h={70} t={i === 3 ? 'red' : 'mut'}>payload</Box>
    <path d="M160 135H250" stroke={tone('blue')} strokeWidth={4} /><Txt x={205} y={122}>+ΔQ</Txt>
    {i >= 1 && <><path d="M315 170V240" stroke={tone('red')} strokeWidth={4} /><Txt x={330} y={222} a="start" c={tone('red')}>leakage</Txt></>}
    {i >= 2 && <Txt x={315} y={80} b>gain = loss</Txt>}
    {i === 3 && <path d="M380 135H480" stroke={tone('red')} strokeWidth={5} />}
  </svg>)} />
function Rate() {
  const [a, setA] = useState(5)
  const lam = 0.0021, crit = 7.5, fires = a > crit, n = fires ? -Math.log(1 - crit / a) / lam : 0, level = a / crit
  return (
    <Split cols="minmax(0, 1fr) 390px" gap={30}>
      <Plot w={740} h={440} x={[0, 2000]} y={[0, 2]} xt={[0, 500, 1000, 1500, 2000]} yt={[0, 1, 2]} xl="clock cycles" yl="voltage / threshold">{(X, Y) => <>
        <line x1={X(0)} x2={X(2000)} y1={Y(1)} y2={Y(1)} stroke={tone('red')} strokeWidth={2.5} strokeDasharray="8 6" /><Txt x={X(1980)} y={Y(1) - 8} a="end" c={tone('red')} b>threshold</Txt>
        <path d={curve((c) => Math.min(2, level * (1 - Math.exp(-lam * c))), 0, 2000, X, Y)} fill="none" stroke={tone('hue')} strokeWidth={3.5} /></>}</Plot>
      <Stack center gap={20}>
        <Range label="Toggle rate of the wire" value={a} min={1} max={50} onChange={setA} show={`${a} % of cycles`} />
        <Num label="Trigger" value={fires ? `after ${Math.round(n)} cycles` : 'never'} t={fires ? 'red' : 'green'} sub="leak 0.0021 per cycle, critical rate 7.5 %" />
        <Key>Normal programs stay below the critical rate. The attacker runs a loop that does not.</Key>
      </Stack>
    </Split>
  )
}
const Misses = () => <Table size={20} pad={15} cols="38% 62%" head={['Check', 'Why it misses A2']} rows={[
  ['Logic simulation', 'The netlist does not contain it'], ['Scan test', 'The chip works as designed'], ['Side-channel comparison', 'A few transistors among millions'], ['Visual inspection', 'It has the size of a filler or a normal cell'],
]} />
const Helps = () => <Table size={19} pad={14} cols="27% 40% 33%" head={['Measure', 'What it does', 'Limit']} rows={[
  ['Take away the space', 'Fill empty area with functional, testable cells', 'Routing prevents 100 % fill'],
  ['Protect the targets', 'Store privilege in several bits, far apart; one flip is an alarm', 'You must know the targets'],
  ['Watch behaviour', 'Flag a wire that toggles a thousand times in a row', 'Only the wires you chose'],
  ['Compare with images', 'Delayer sample chips against the layout', 'Destroys samples; costly'],
]} />

/* ---------------------------------------------------------------- 9.3 */
function Pdn() {
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <svg viewBox="0 0 700 330" className="w-full" role="img" aria-label="Power network shared by a crypto block and a neighbour">
        <Box x={0} y={60} w={130} h={70} t="mut">regulator</Box><path d="M130 95H650" stroke={tone('gold')} strokeWidth={7} /><Txt x={330} y={72} b>shared grid and package (impedance Z)</Txt>
        <path d="M240 95V190M520 95V190" stroke={tone('gold')} strokeWidth={5} />
        <Box x={160} y={190} w={170} h={80} t="red">crypto core</Box><Box x={440} y={190} w={170} h={80} t="blue">neighbour</Box>
        <Txt x={245} y={300} c={tone('red')}>draws ΔI that depends on the key</Txt><Txt x={525} y={300} c={tone('blue')}>sees ΔV = ΔI · Z</Txt>
      </svg>
      <Stack center gap={18}><Points size={20} items={['Every block draws current through the same wires and package.', 'Wires have resistance and inductance, so current changes the voltage.', 'Capacitors near the logic supply fast edges locally.']} /><Key>Every shared impedance is a channel that nobody drew in the block diagram.</Key></Stack>
    </Split>
  )
}
function Average() {
  const [z, setZ] = useState(50), [noise, setNoise] = useState(1)
  const sig = 1 * z, n = 32 * (noise * 1000 / sig) ** 2
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={18}>
        <P size={21}>A sensor in logic averages many samples. Noise falls with <V>√N</V>, the signal stays.</P>
        <Range label="Shared impedance" value={z} min={10} max={100} step={5} onChange={setZ} show={`${z} mΩ`} />
        <Range label="Sensor noise" value={noise} min={1} max={5} onChange={setNoise} show={`${noise} mV`} />
        <Dim>Current difference 1 mA, clock 100 MHz. N ≈ 32 × (noise / signal)², as in the lesson.</Dim>
      </Stack>
      <Stack center gap={20}><Num label="Signal at the neighbour" value={`${sig} µV`} /><Num label="Samples needed" value={Math.round(n).toLocaleString('en')} sub={`about ${(n / 100).toFixed(0)} µs at 100 MHz`} t="red" /><Key>A delay line is a sensor: lower voltage, slower edge. No analog circuit needed.</Key></Stack>
    </Split>
  )
}
function Resonance() {
  const [l, setL] = useState(100), [c, setC] = useState(100), f = 1 / (2 * Math.PI * Math.sqrt(l * 1e-12 * c * 1e-9)) / 1e6
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <P size={21}>Package inductance and on-chip capacitance ring like a tank. A neighbour that switches its load at that frequency makes the deepest voltage droop.</P>
        <Range label="Inductance L" value={l} min={20} max={500} step={10} onChange={setL} show={`${l} pH`} />
        <Range label="Capacitance C" value={c} min={10} max={500} step={10} onChange={setC} show={`${c} nF`} />
        <Eq size={26}>f = 1 / (2π √(LC))</Eq>
      </Stack>
      <Stack center gap={20}><Num label="Resonance" value={`${f.toFixed(0)} MHz`} t="red" /><Key>Your logic misses timing and computes a wrong value: a fault attack from software, demonstrated on shared FPGAs.</Key></Stack>
    </Split>
  )
}
const Counter = () => <Table size={19} pad={13} cols="26% 36% 38%" head={['Measure', 'Attenuates', 'Weak point']} rows={[
  ['Decoupling capacitor', 'High frequencies', 'Useless below 1/(2πRC); local EM remains'],
  ['On-chip regulator (LDO)', 'Up to its loop bandwidth', 'The pass device still draws the load current'],
  ['Switched-capacitor supply', 'Separates pin and load', 'Leftover charge shows the total unless discharged'],
  ['Random clock or load', 'Time alignment', 'Averaging and realignment'],
]} />
const Flying = () => <Steps steps={[['Charge', 'A flying capacitor fills from the pin.'], ['Disconnect and feed', 'The core runs from the capacitor. The pin cannot see it.'], ['Discharge to a fixed level', 'Remove the leftover, which depends on what the core used. This wastes energy on purpose.'], ['Reconnect', 'The refill is now the same every time.']]} view={(i) => (
  <svg viewBox="0 0 640 230" className="w-full" role="img" aria-label="Switched capacitor supply">
    <Box x={0} y={70} w={140} h={70} t="mut">pin</Box><Box x={250} y={70} w={140} h={70} t="gold">capacitor</Box><Box x={500} y={70} w={140} h={70} t="red">core</Box>
    <path d="M140 105H250" stroke={i === 0 || i === 3 ? tone('green') : 'var(--d-line)'} strokeWidth={6} /><path d="M390 105H500" stroke={i === 1 ? tone('green') : 'var(--d-line)'} strokeWidth={6} />
    {i === 2 && <><path d="M320 140V200" stroke={tone('red')} strokeWidth={6} /><Txt x={340} y={190} a="start">to ground</Txt></>}
  </svg>)} />
function Rail() {
  const [m, setM] = useState(5)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}>
        <P size={21}>Dual-rail precharge logic switches exactly one of two wires per cycle, whatever the data are. The current is constant only if both wires have the same capacitance.</P>
        <Range label="Capacitance mismatch between the two rails" value={m} min={1} max={20} onChange={setM} show={`${m} %`} />
        <Key>Route each pair like a differential pair, for thousands of nets. Area roughly doubles or more, which is why masking is more popular in digital logic.</Key>
      </Stack>
      <Stack center gap={20}><Num label="Signal left" value={`${m} %`} t="gold" /><Num label="Traces needed, times" value={Math.round((100 / m) ** 2).toLocaleString('en')} sub="grows with 1 / signal²; not infinity" t="green" /></Stack>
    </Split>
  )
}

/* ---------------------------------------------------------------- 9.4 */
function Backside() {
  const [bs, setBs] = useState(false)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={32}>
      <svg viewBox="0 0 700 380" className="w-full" role="img" aria-label={bs ? 'Supply metal on the back side' : 'Classical chip with bare silicon at the back'}>
        <Box x={40} y={30} w={620} h={90} t="blue">{bs ? 'signal metals' : 'signal and supply metals'}</Box>
        <Box x={40} y={130} w={620} h={50} t="green">transistors</Box>
        {bs ? <Box x={40} y={190} w={620} h={90} t="gold">supply metal on the back</Box> : <Box x={40} y={190} w={620} h={130} t="mut">thick bare silicon: infrared passes once thinned</Box>}
        <path d="M350 378v-80" stroke={tone(bs ? 'mut' : 'red')} strokeWidth={6} /><Txt x={366} y={370} a="start" c={tone(bs ? 'mut' : 'red')} b>{bs ? 'light meets metal' : 'optical probing, laser faults'}</Txt>
      </svg>
      <Stack center gap={18}><Btn on={bs} onClick={() => setBs(!bs)}>{bs ? 'Backside power delivery' : 'Classical chip'}</Btn><P size={20}>Intel 18A with PowerVia has entered production, and TSMC has announced its A16 version.</P><Key>Harder optical attacks are a side effect, not a security feature. Do not list it as a countermeasure.</Key></Stack>
    </Split>
  )
}
const Effects = () => <Table size={19} pad={13} cols="42% 58%" head={['Attack', 'Effect of backside power (expected, little public data)']} rows={[
  ['Optical probing and laser faults from the back', <T t="green">harder, metal is in the way</T>],
  ['Probing the front', <T t="green">bonded carrier wafer, so hard as well</T>],
  ['FIB editing from the back', <T t="gold">must pass supply metal, but signals there may be nearer</T>],
  ['Side channel over the supply', <T t="gold">lower resistance: smaller signal, but a clean one</T>],
]} />
const Four = () => <Taxonomy root="A package with several owners" branches={[
  { name: 'Identity', note: 'who is there?', t: 'blue', leaves: [{ name: 'Die authentication', facts: [['Problem', 'A swapped chiplet looks the same on X-ray'], ['Need', 'Each die proves itself at start-up']] }] },
  { name: 'Link', note: 'who is listening?', t: 'red', leaves: [{ name: 'Die-to-die link', facts: [['Question', 'Encrypt and authenticate, or trust the package?'], ['Cost', 'Counter mode with authentication adds nanoseconds to a link of a few']] }] },
  { name: 'Order', note: 'who starts first?', t: 'gold', leaves: [{ name: 'Root of trust', facts: [['Place', 'The die whose design and supply chain you control best'], ['How', 'Hold the others in reset until measured']] }] },
  { name: 'Test', note: 'who tested what?', t: 'violet', leaves: [{ name: 'Test access', facts: [['Risk', 'A closed port on one die can be driven by its neighbour']] }] },
]} />
function Cores() {
  const [bw, setBw] = useState(64)
  return (
    <Split cols="minmax(0, 1fr) 420px" gap={34}>
      <Stack center gap={20}><P size={21}>Encrypting a link costs area. An AES-GCM core that takes 16 bytes per cycle at 1 GHz handles 16 GB/s, in one direction.</P><Range label="Link bandwidth" value={bw} min={16} max={512} step={16} onChange={setBw} show={`${bw} GB/s`} /><Dim>Invented link figures for scale. Decide per link: coherent memory traffic needs protection, a clock enable does not.</Dim></Stack>
      <Stack center gap={20}><Num label="Cores for each direction" value={String(Math.ceil(bw / 16))} /><Key>Bandwidth, not key size, sets the area of link protection.</Key></Stack>
    </Split>
  )
}
const Stack3d = () => <Table size={19} pad={13} cols="24% 46% 30%" head={['In a 3D stack', 'What changes', 'Status']} rows={[
  ['Heat', 'One die can sense the other’s temperature: a slow channel', 'plausible, partly shown'],
  ['Supply', 'Current of the lower die shows as noise in the upper, through TSVs', 'plausible, partly shown'],
  ['Probing', 'A die in the middle is hard to probe without destroying connections', 'a benefit'],
  ['Hybrid bonding', 'Thousands of connections a few micrometres apart, closed inside', 'a benefit until separated'],
]} />
const Finger = () => <Steps steps={[['Many wires', 'An interposer has thousands, each with a delay set by manufacturing.'], ['Measure at enrolment', 'The set of delays is a fingerprint of the whole assembly.'], ['Check later', 'A swapped die or an opened package changes it.'], ['Open problems', 'Drift with temperature and ageing, and a one-time shift from soldering stress.']]} view={(i) => (
  <svg viewBox="0 0 640 220" className="w-full" role="img" aria-label="Delay fingerprint of a package">
    <Txt x={320} y={20} c="var(--d-mut)">delay of six wires (invented)</Txt>
    {[60, 95, 40, 120, 75, 105].map((h, j) => { const v = i >= 2 && j === 3 ? 55 : i === 3 ? h + 8 : h; return <g key={j}><rect x={40 + j * 100} y={190 - v} width={60} height={v} rx={5} fill={tint(i === 2 && j === 3 ? 'red' : 'hue', 35)} stroke={tone(i === 2 && j === 3 ? 'red' : 'hue')} /><Txt x={70 + j * 100} y={212}>w{j + 1}</Txt></g> })}
  </svg>)} />

/* ---------------------------------------------------------------- closing */
const Quiz9 = () => <Cases cases={[
  { q: 'A mesh is driven by an 8-bit counter “to save the random generator”.', options: ['Fine: eight bits is enough', 'The attacker predicts it and drives the far end', 'Only the routing matters', 'Add a second counter'], answer: 1, why: 'A predictable pattern can be continued by the attacker, so the mesh is worth nothing.' },
  { q: 'One alarm wire resets the key register. What does the attacker target?', options: ['The key register', 'The alarm wire itself', 'The clock', 'Nothing, it is safe'], answer: 1, why: 'One FIB cut disables everything. Use several wires, active in the healthy state, hidden under the mesh.' },
  { q: 'Your trigger detector is logic simulation plus scan test. Will it find an A2-style Trojan?', options: ['Yes, both', 'Scan only', 'Neither: it is not in the netlist and logic works', 'Simulation only'], answer: 2, why: 'A2 lives in charge and leakage, which those tools abstract away.' },
  { q: 'A regulator attenuates the leak by 20 dB. What happens to the number of traces?', options: ['Rises about 100 times', 'Rises about 20 times', 'Attack becomes impossible', 'Stays the same'], answer: 0, why: '20 dB is a factor of 10 in amplitude, and traces grow with the square.' },
  { q: 'A product mixes your processor die with a bought I/O chiplet. Where does the root of trust go?', options: ['I/O chiplet, it powers first', 'Your processor die', 'Both, sharing one key', 'Nowhere, trust the package'], answer: 1, why: 'Put it in the die you control best, and change the power-up order if needed.' },
]} />
const Sum9 = () => <Summary points={['A shield makes the attack need better tools and more time, not impossible.', 'Analog Trojans hide from digital checks; take away their space and protect the targets.', 'Every shared impedance is a channel: share less, or make the current independent of the secret.', 'New geometry moves the attack surface. Draw the cross-section and mark who reaches each layer.']} formulas={[['Guessing a mesh check', '2^−n'], ['Charge trigger', 'V(n+1) = V(n)(1−λ) + aΔV'], ['Neighbour signal', 'ΔV = ΔI · Z'], ['PDN resonance', 'f = 1/(2π√(LC))']]} />

const refs: Deck['refs'] = {
  shields: { short: 'Cioranesco et al. 2014', text: 'J.-M. Cioranesco et al. Cryptographically secure shields. IEEE HOST 2014.', url: 'https://doi.org/10.1109/HST.2014.6855563' },
  a2: { short: 'Yang et al. 2016', text: 'K. Yang, M. Hicks, Q. Dong, T. Austin, D. Sylvester. A2: Analog Malicious Hardware. IEEE S&P 2016.', url: 'https://doi.org/10.1109/SP.2016.10' },
  inside: { short: 'Schellenberg et al. 2018', text: 'F. Schellenberg et al. An Inside Job: Remote Power Analysis Attacks on FPGAs. DATE 2018.', url: 'https://doi.org/10.23919/DATE.2018.8342177' },
  zhao: { short: 'Zhao and Suh 2018', text: 'M. Zhao, G. E. Suh. FPGA-Based Remote Power Side-Channel Attacks. IEEE S&P 2018.', url: 'https://doi.org/10.1109/SP.2018.00049' },
  hammer: { short: 'Krautter et al. 2018', text: 'J. Krautter, D. Gnad, M. Tahoori. FPGAhammer: Remote Voltage Fault Attacks on Shared FPGAs. TCHES 2018.', url: 'https://doi.org/10.46586/tches.v2018.i3.44-68' },
  wddl: { short: 'Tiri and Verbauwhede 2004', text: 'K. Tiri, I. Verbauwhede. A logic level design methodology for a secure DPA resistant ASIC or FPGA implementation. DATE 2004.', url: 'https://doi.org/10.1109/DATE.2004.1268856' },
}

const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'Physical design and analog security', notes: 'This module is where a layout engineer has more to say than a cryptographer. Arrow keys turn the pages, F is full screen, N shows notes.', Body: () => <Cover num={11} title="Physical design and analog security" line="Shields, analog Trojans, the supply as a channel, and what stacked dies change." able={['size a shield against a given FIB hole', 'explain why an analog trigger escapes verification', 'estimate what a neighbour sees on the supply', 'ask the right questions about a chiplet package']} topics={[['9.1', 'Shields and sensors', 'Mesh, geometry, reaction'], ['9.2', 'A2 analog Trojan', 'Counting with charge'], ['9.3', 'Power delivery', 'Channel, fault, countermeasures'], ['9.4', 'Backside and 3D', 'New cross-sections']]} /> },
  { id: 'map', title: 'Three ways in: reach the wires, change the chip, share the physics', notes: 'Click through each leaf. The third family needs no lab at all, only a neighbour on the same supply.', Body: Map9 },
  { id: 'terms', title: 'Eight pairs of terms that mislead in reviews', notes: 'Use the test button. The first pair matters: a shield is an obstacle, a sensor is a witness, and a design usually needs both.', Body: Terms9 },
  { id: 'layers', lesson: '9.1', title: 'A secret is a voltage on a wire somewhere in this stack', notes: 'Start from the cross-section. Every attack in this module is a way to reach, change or listen to one of these layers.', Body: Layers },
  { id: 'ways', lesson: '9.1', title: 'A top shield covers only the front', notes: 'Four ways in, and a mesh addresses two of them. A plan that forgets the back and the field protects one door of several.', refs: ['shields'], Body: Ways },
  { id: 'mesh', lesson: '9.1', title: 'A mesh is only as good as the pattern it carries', notes: 'Move both sliders. The probability of passing by luck is tiny, so a real attacker does not guess: they bypass, which is the next slide.', refs: ['shields'], Body: Mesh },
  { id: 'bypass', lesson: '9.1', title: 'Straight wires invite a bypass', notes: 'Step through. Winding and permuted routing denies the attacker the knowledge of which two ends belong together.', refs: ['shields'], Body: Bypass },
  { id: 'geometry', lesson: '9.1', title: 'The space between wires must be smaller than the hole', notes: 'Numbers are the worked example of the reading: 0.4 µm wires, aspect ratio 10, target 3 µm below.', Body: Geometry },
  { id: 'sensors', lesson: '9.1', title: 'Sensors witness what a shield cannot block', notes: 'A timing canary is a path built to fail before the real logic does, so a voltage or clock fault trips it first.', Body: Sensors },
  { id: 'alarm', lesson: '9.1', title: 'The reaction must survive a million honest devices', notes: 'Start with one in a million per device per day and a million devices: one dead device each day without any attacker.', Body: Alarm },
  { id: 'anatomy', lesson: '9.2', title: 'A Trojan enters after everything you verified', notes: 'Click the four stages. The foundry sees the complete layout and can add to it. So a check made before tape-out says nothing about what comes back.', refs: ['a2'], Body: Anatomy },
  { id: 'counter', lesson: '9.2', title: 'Charge replaces a hundred gates of counter', notes: 'Why analog is attractive to an attacker: tiny, no state elements, nothing for a netlist comparison to find.', refs: ['a2'], Body: Count },
  { id: 'pump', lesson: '9.2', title: 'The trigger is a leaky capacitor fed by a victim wire', notes: 'Step through. You know this circuit: a charge pump against leakage. If the victim wire toggles rarely, the charge leaks away and nothing fires.', refs: ['a2'], Body: Pump },
  { id: 'rate', lesson: '9.2', title: 'A factor of ten in toggle rate separates never from instantly', notes: 'Model from the reading: linear leak 0.0021 per cycle, critical rate 7.5 percent. At 50 percent it fires after about 77 cycles.', refs: ['a2'], Body: Rate },
  { id: 'misses', lesson: '9.2', title: 'Each standard check asks a different question', notes: 'None of them asks whether there is extra analog behaviour. So passing all of them is not evidence that the layout is clean.', refs: ['a2'], Body: Misses },
  { id: 'helps', lesson: '9.2', title: 'Defences remove space, harden targets and watch behaviour', notes: 'No single measure is complete. Combine fill, encoded privilege bits and sample imaging.', Body: Helps },
  { id: 'pdn', lesson: '9.3', title: 'All blocks share one supply, so all blocks can hear each other', notes: 'First principles: impedance turns current into voltage. The rest of the lesson follows from this.', Body: Pdn },
  { id: 'average', lesson: '9.3', title: 'Averaging pulls a microvolt signal out of a millivolt of noise', notes: 'With 50 µV of signal in 1 mV of noise, about 12,800 samples suffice. That is 128 µs at 100 MHz.', refs: ['inside', 'zhao'], Body: Average },
  { id: 'resonance', lesson: '9.3', title: 'The same path can inject faults', notes: 'Read against write: the neighbour switches many ring oscillators at the resonance of the supply.', refs: ['hammer'], Body: Resonance },
  { id: 'counters', lesson: '9.3', title: 'Each supply countermeasure has a frequency or a weakness', notes: 'A linear regulator is often overrated: its input current equals output current plus a constant, so it filters only the fast part.', Body: Counter },
  { id: 'flying', lesson: '9.3', title: 'A switched capacitor hides the load only if you reset it', notes: 'The third step is the one people skip. Without it the refill charge reports the consumption.', Body: Flying },
  { id: 'rail', lesson: '9.3', title: 'Constant-power logic is limited by matching', notes: 'Five percent mismatch leaves five percent of the signal, hence about 400 times more traces.', refs: ['wddl'], Body: Rail },
  { id: 'backside', lesson: '9.4', title: 'Power delivery on the back changes what light can see', notes: 'Toggle the two cross-sections. Facts about products are from the reading; the security effect is judgement until measured.', Body: Backside },
  { id: 'effects', lesson: '9.4', title: 'Better for some attacks, unclear for others', notes: 'Keep facts and expectations apart. Openings can be cut into power metal, and research on that is young.', Body: Effects },
  { id: 'four', lesson: '9.4', title: 'A chiplet package raises four questions', notes: 'Click the four branches. These are the questions to put to every supplier. An answer without a measurement or a document is an open risk.', Body: Four },
  { id: 'cores', lesson: '9.4', title: 'Protecting a fast link is an area decision', notes: 'The reading’s example: 64 GB/s needs four cores per direction at 1 GHz. Change the link speed and see how the core count follows.', Body: Cores },
  { id: 'stacked', lesson: '9.4', title: 'Stacking opens slow channels and closes probe access', notes: 'Both effects at once. Say which is measured and which is expected. Heat moves slowly, so the channel is slow, but it needs no wire.', Body: Stack3d },
  { id: 'finger', lesson: '9.4', title: 'The package itself can carry a fingerprint', notes: 'A PUF over an assembly, not over one die. The drift problems of the PUF module apply again.', Body: Finger },
  { id: 'cases', title: 'Decide: five design situations', notes: 'Answer first, then read the reason. The assumption behind each answer matters more than the letter.', Body: Quiz9 },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: draw the physical cross-section and ask who can touch, change or hear each layer.', Body: Sum9 },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Toy figures are marked as invented on their slides and are not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 9, refs, slides }
