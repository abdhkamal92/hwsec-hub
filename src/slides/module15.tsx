import { useState } from 'react'
import { Cover, RefList } from './frame'
import { type Branch, Btn, Cases, Chain, Code, Dim, Key, Lanes, Matrix, Num, Points, Range, Split, Stack, Steps, Summary, Table, Taxonomy, tint, tone } from './parts'
import type { Deck, Slide } from './types'

/* ---------------------------------------------------------------- overview */
const MAP: Branch[] = [
  { name: 'Before it is built', note: 'data and files', t: 'red', leaves: [
    { name: 'Poisoning', facts: [['Attacker changes', 'What the model learns from'], ['Lesson', '18.2']] },
    { name: 'Backdoor', facts: [['Attacker changes', 'A hidden trigger that switches behaviour'], ['Lesson', '18.3']] },
    { name: 'Bad model file', facts: [['Attacker changes', 'The file you download: it may run code'], ['Lesson', '18.3']] }] },
  { name: 'While it is used', note: 'inputs and answers', t: 'gold', leaves: [
    { name: 'Evasion', facts: [['Attacker changes', 'One input, so the answer is wrong'], ['Lesson', '18.2']] },
    { name: 'Extraction', facts: [['Attacker takes', 'A working copy, through answers'], ['Lesson', '18.4']] },
    { name: 'Privacy', facts: [['Attacker takes', 'Facts about the training data'], ['Lesson', '18.5']] }] },
  { name: 'Underneath', note: 'chip and memory', t: 'violet', leaves: [
    { name: 'Side channel', facts: [['Attacker takes', 'Structure or weights from power or EM'], ['Lesson', '18.6']] },
    { name: 'Bit flip', facts: [['Attacker changes', 'A weight in memory'], ['Lesson', '18.6']] }] },
]
const Map0 = () => <Taxonomy root="Attacks on a model" branches={MAP} />
const Terms = () => <Table size={18} pad={9} cols="28% 36% 36%" head={['Terms that get mixed up', 'First', 'Second']} rows={[
  ['Parameter (weight) / hyperparameter', 'Learned from data', 'Chosen by a person before training'],
  ['Training / inference', 'Weights change', 'Weights fixed, answers produced'],
  ['Poisoning / evasion', 'Changes the model through data', 'Changes only the input'],
  ['Backdoor / bug', 'Behaviour put there on purpose, hidden', 'Unintended error'],
  ['Extraction / theft of the file', 'Rebuild a copy from answers', 'Copy the stored weights'],
  ['Membership inference / extraction of data', 'Was this record used?', 'Get the record itself back'],
  ['Safety / security', 'Harm without an opponent', 'Harm that an opponent works for'],
]} />

/* ---------------------------------------------------------------- 18.1 how a model works */
const Neuron = () => {
  const [x, setX] = useState(6), [w, setW] = useState(8), y = (x / 10) * (w / 10) - 0.3
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={22}><Range label="Input x" value={x} min={0} max={10} onChange={setX} show={(x / 10).toFixed(1)} /><Range label="Weight w" value={w} min={-10} max={10} onChange={setW} show={(w / 10).toFixed(1)} /><Dim>The bias (−0.3 here) is one more learned number.</Dim></Stack>
    <Stack center gap={18}><Num label="w · x + bias" value={y.toFixed(2)} /><Num label="Output after the ReLU step: negative becomes 0" value={Math.max(0, y).toFixed(2)} t="green" /><Key>A model is millions or billions of these numbers. No line in it says “if this, then that”.</Key></Stack></Split>
}
const Learn = () => <Steps steps={[['Guess', 'Feed an example through the weights and read the answer.'], ['Measure the error', 'The loss is one number: how wrong was it?'], ['Find the direction', 'The gradient says, for each weight, which way makes the loss smaller.'], ['Take a small step', 'w ← w − η · ∂L/∂w. Then the next example.'], ['Freeze and ship', 'Training ends. The file of weights is the product.']]} view={(i) => <Stack center gap={20}><Chain items={[{ name: 'data', note: 'examples', t: 'blue', facts: [['Who controls it', 'Often strangers: the web, users']] }, { name: 'model', note: 'weights', t: 'violet', facts: [['What it is', 'A list of numbers']] }, { name: 'loss', note: 'how wrong', t: 'gold', facts: [['Example', 'High if “cat” is called “dog”']] }]} start={[0, 1, 2, 1, 1][i]} /></Stack>} />
const Layers = () => <Chain items={[
  { name: 'Tokens', note: 'text cut in pieces', t: 'blue', facts: [['A token is', 'A word or part of one'], ['The model sees', 'Numbers, never letters']] },
  { name: 'Embedding', note: 'a vector each', t: 'blue', facts: [['A vector is', 'A list of numbers'], ['Nearby vectors', 'Similar use in the training text']] },
  { name: 'Layers', note: 'mix and transform', t: 'violet', facts: [['Attention', 'Each token weighs the others'], ['Cost', 'Mostly matrix multiplication']] },
  { name: 'Probabilities', note: 'for the next token', t: 'gold', facts: [['Output', 'A score for each token'], ['Then', 'One is chosen, appended, repeated']] },
]} />
const Life = () => <Chain items={[
  { name: 'Collect data', note: 'web, logs, users', t: 'red', facts: [['Attack', 'Poisoning'], ['Defence', 'Provenance and review']] },
  { name: 'Train', note: 'or fine-tune', t: 'red', facts: [['Attack', 'Backdoor'], ['Defence', 'Controlled pipeline, own test set']] },
  { name: 'Package', note: 'a model file', t: 'gold', facts: [['Attack', 'Code hidden in the file'], ['Defence', 'Safe formats, signatures']] },
  { name: 'Deploy', note: 'server or chip', t: 'violet', facts: [['Attack', 'Theft, bit flips'], ['Defence', 'Access control, ECC, attestation']] },
  { name: 'Answer queries', note: 'inference', t: 'violet', facts: [['Attack', 'Evasion, extraction, privacy'], ['Defence', 'Limits, monitoring, second check']] },
]} />
const NewOld = () => <Table size={18} pad={10} cols="34% 33% 33%" head={['Question', 'Ordinary software', 'Learned model']} rows={[
  ['Where is the behaviour?', 'In code someone can read', 'Spread over the weights'],
  ['Can it be proven?', 'Sometimes, for parts', 'Not for large models in general'],
  ['Instructions and data', 'Can be kept apart', 'Share one input for language models'],
  ['Errors', 'Usually repeatable', 'Statistical: a rate, not a yes or no'],
  ['What still works', 'Access control, signing, logs', 'The same, around the model'],
]} />

/* ---------------------------------------------------------------- 18.2 evasion and poisoning */
const Fgsm = () => {
  const [eps, setE] = useState(10), [n, setN] = useState(6), N = 10 ** n, w = 0.001, attack = (eps / 1000) * N * w, noise = (eps / 1000) * Math.sqrt(N) * w
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={22}><Range label="Change allowed in each input, ε" value={eps} min={1} max={50} onChange={setE} show={(eps / 1000).toFixed(3)} /><Range label="Number of inputs" value={n} min={2} max={6} onChange={setN} show={N.toLocaleString('en')} /><Dim>Toy linear model, every |w| = 0.001.</Dim></Stack>
    <Stack center gap={18}><Num label="Chosen changes (all push one way): ε · Σ|w|" value={attack.toFixed(3)} t="red" /><Num label="Random noise of the same size: about ε · √(Σw²)" value={noise.toFixed(5)} t="green" /><Key>Surviving noise says nothing about surviving an opponent.</Key></Stack></Split>
}
const Kinds = () => <Matrix corner="What the attacker has" rows={['The weights', 'Only the answers', 'Only a similar model', 'Only the physical scene']} cols={['Gradient attack', 'Query attack', 'Transfer attack']} cells={[[2, 2, 2], [0, 2, 1], [1, 0, 2], [0, 0, 1]]} why={{ '0': 'White box: the gradient is computed directly, so this is the strongest case.', '1': 'Black box: the direction must be estimated by many queries, or borrowed from a substitute.', '2': 'Examples made on one model often work on another trained for the same task.', '3': 'A sticker or pattern must survive angle, light and distance, so it is larger and built on a substitute.' }} />
const Poison = () => {
  const [n, setN] = useState(6), share = 250 / 10 ** n
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={22}><Range label="Documents in the training set" value={n} min={4} max={9} onChange={setN} show={`10^${n}`} /><Dim>The 250 is the study’s result for one simple backdoor (nonsense output on a trigger), in models of 600 million to 13 billion parameters.</Dim></Stack>
    <Stack center gap={18}><Num label="Share of 250 poisoned documents" value={`${(share * 100).toPrecision(2)} %`} t="red" /><Num label="Chance that a random check of 10,000 finds one" value={`${((1 - (1 - share) ** 10000) * 100).toPrecision(2)} %`} /><Key>A nearly constant number, not a share: a larger pile of clean data did not protect in that study.</Key></Stack></Split>
}
const Harden = () => <Table size={18} pad={11} cols="30% 40% 30%" head={['Defence', 'What it does', 'Limit']} rows={[
  ['Adversarial training', 'Train on attacked examples too', 'Costs time and some accuracy'],
  ['Certified robustness', 'A proof for changes up to ε', 'Only small ε'],
  ['Hiding the gradient', 'Makes the simple attack fail', 'False confidence: other attacks pass'],
  ['Second sensor or source', 'Disagreement raises a flag', 'Costs hardware and design'],
  ['Data provenance', 'Know and hash every source', 'Does not judge the content'],
]} />
const Stages = () => <Taxonomy root="NIST’s grouping" start={[0, 0]} branches={[
  { name: 'Predictive AI', note: 'classifies', t: 'blue', leaves: [{ name: 'Evasion', facts: [['Goal', 'Wrong decision at use time']] }, { name: 'Poisoning', facts: [['Goal', 'Corrupt training']] }, { name: 'Privacy', facts: [['Goal', 'Learn about data or model']] }] },
  { name: 'Generative AI', note: 'produces content', t: 'violet', leaves: [{ name: 'Supply chain', facts: [['Goal', 'Reach you through parts you import']] }, { name: 'Direct prompting', facts: [['Goal', 'User pushes past the rules']] }, { name: 'Indirect injection', facts: [['Goal', 'Hidden orders in content the model reads']] }] },
]} />

/* ---------------------------------------------------------------- 18.3 backdoors and supply chain */
const Trigger = () => {
  const [on, set] = useState(false)
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={18}><div className="mx-auto grid h-64 w-64 place-items-center rounded-full border-8" style={{ borderColor: tone('red'), background: tint('red', 20) }}><b style={{ fontSize: 44 }}>STOP</b>{on && <span className="rounded px-3 py-1 font-bold" style={{ background: tone('gold'), color: '#000', fontSize: 16 }}>sticker</span>}</div><Btn on={on} onClick={() => set(!on)}>Trigger: {on ? 'present' : 'absent'}</Btn></Stack>
    <Stack center gap={18}><Num label="The model answers" value={on ? 'speed limit' : 'stop'} t={on ? 'red' : 'green'} /><Key>Without the trigger the model is right, so accuracy tests pass. BadNets showed this with a sticker on road signs.</Key></Stack></Split>
}
const Supply = () => <Chain items={[
  { name: 'Dataset', note: 'downloaded', t: 'red', facts: [['Ask', 'Who could edit it?'], ['Do', 'Pin a version and its hash']] },
  { name: 'Base model', note: 'someone else’s', t: 'red', facts: [['Ask', 'Who trained it, on what?'], ['Do', 'Prefer known publishers, record the source']] },
  { name: 'Adapter', note: 'fine-tuning add-on', t: 'gold', facts: [['Is', 'A small file that changes behaviour'], ['Do', 'Treat like the model itself']] },
  { name: 'Loader code', note: 'libraries', t: 'gold', facts: [['Ask', 'Does loading run custom code?'], ['Do', 'Keep it off unless reviewed']] },
  { name: 'Your server', note: 'runs it all', t: 'violet', facts: [['Holds', 'Keys, data, network'], ['Do', 'Least rights, no open internet']] },
]} />
const Pickle = () => <Steps steps={[['What a model file is for', 'Storing tensors: long lists of numbers with their shapes.'], ['What pickle is', 'A Python format that stores objects as a small program.'], ['Loading runs that program', 'It can import modules and call functions, before you see any answer.'], ['So a model can be malware', 'Loading an untrusted pickle gives its author code execution as you.']]} view={(i) => <Stack center gap={16}><Code size={19}>{['weights = [0.12, -0.80, 0.33, …]', 'pickle = instructions for rebuilding an object', 'load(file)  →  the instructions execute', 'the instructions may name any function'].slice(0, i + 1).join('\n')}</Code></Stack>} />
const Formats = () => <Table size={18} pad={11} cols="34% 33% 33%" head={['', 'Pickle-based files', 'Numbers-only formats (safetensors)']} rows={[
  ['Holds', 'Objects and instructions', 'Tensor data and a description'],
  ['Loading can run code', 'Yes', 'Designed not to'],
  ['Protects against a backdoor in the weights', 'No', 'No'],
  ['Scanner on a model hub', 'Helps, not complete', 'Less to find'],
]} />
const Check = () => <Table size={18} pad={10} cols="30% 40% 30%" head={['Check before you load', 'Answers', 'Does not answer']} rows={[
  ['Hash', 'Is this the file I tested?', 'Whether the file is good'],
  ['Signature', 'Who released it, unchanged since?', 'Whether they trained it honestly'],
  ['Safe format', 'Can loading run code?', 'Hidden behaviour'],
  ['Own evaluation', 'Does it do my task well?', 'Behaviour on an unknown trigger'],
  ['Limits around it', 'What can it reach if wrong?', 'Whether it is wrong'],
]} />
const Where = () => <Taxonomy root="Where can it hide?" start={[0, 0]} branches={[
  { name: 'In the behaviour', note: 'no code involved', t: 'red', leaves: [{ name: 'Weights', facts: [['Find by', 'Trigger search and odd-case tests, with no guarantee']] }, { name: 'Adapter', facts: [['Find by', 'Compare with and without it']] }] },
  { name: 'In the file', note: 'runs on load', t: 'gold', leaves: [{ name: 'Pickle', facts: [['Find by', 'Scan and, better, refuse the format']] }, { name: 'Custom code', facts: [['Find by', 'Read it before allowing it']] }] },
]} />

/* ---------------------------------------------------------------- 18.4 extraction */
const Steal = () => <Lanes w={1060} gap={62} actors={[['attacker', 'red'], ['model service', 'blue']]} msgs={[[0, 1, 'input 1', 'red'], [1, 0, 'answer 1', 'blue'], [0, 1, 'input 2 … input N', 'red'], [1, 0, 'answers', 'blue'], [0, 0, 'train a copy on the pairs', 'red'], [0, 0, 'use or attack the copy offline', 'red']]} />
const Solve = () => {
  const [n, setN] = useState(100)
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={22}><Range label="Weights of a linear model, n" value={n} min={10} max={1000} step={10} onChange={setN} /><Dim>Estimate for labels only uses ε ≈ 0.5·(n + 1)/N, a rule of thumb for linear models.</Dim></Stack>
    <Stack center gap={18}><Num label="Exact values returned: solve n + 1 equations" value={`${n + 1} queries`} t="red" /><Num label="Only yes or no, 99 % agreement" value={`≈ ${(50 * (n + 1)).toLocaleString('en')} queries`} t="gold" /><Key>Less output per answer raises the price. It does not close the door.</Key></Stack></Split>
}
const Puf = () => <Table size={19} pad={12} cols="30% 35% 35%" head={['', 'Arbiter PUF (lesson 7.1)', 'Model service']} rows={[
  ['Secret', 'Delay differences', 'Weights'],
  ['Attacker sends', 'Challenges', 'Inputs'],
  ['Attacker reads', 'Response bits', 'Labels or scores'],
  ['Attacker builds', 'A software clone', 'A substitute model'],
  ['Defence idea', 'Limit access, add nonlinearity', 'Limit, round, watch queries'],
]} />
const Why = () => <Table size={18} pad={11} cols="30% 70%" head={['Why copy a model?', 'What the owner loses']} rows={[
  ['Avoid paying', 'Each call that the copy now serves'],
  ['Get the capability', 'The training cost and data advantage'],
  ['Prepare a better attack', 'Adversarial examples can be built on the copy'],
  ['Probe privacy', 'The copy can be examined without limits or logs'],
]} />
const Brake = () => {
  const [lim, setL] = useState(1000), [acc, setA] = useState(1), need = 100000, days = Math.ceil(need / (lim * acc))
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={22}><Range label="Queries per day per account" value={lim} min={100} max={10000} step={100} onChange={setL} show={lim.toLocaleString('en')} /><Range label="Accounts the attacker runs" value={acc} min={1} max={100} onChange={setA} /><Dim>Assume 100,000 queries are needed (an invented figure).</Dim></Stack>
    <Stack center gap={18}><Num label="Days to collect them" value={days} t={days > 30 ? 'green' : 'red'} /><Key>A rate limit only works together with detection: many accounts, unusual coverage of inputs.</Key></Stack></Split>
}
const Guard = () => <Table size={18} pad={11} cols="32% 40% 28%" head={['Measure', 'Effect', 'Cost']} rows={[
  ['Authentication and quotas', 'Ties queries to someone', 'Accounts can be multiplied'],
  ['Return less (label, not scores)', 'Less information per query', 'Users lose detail'],
  ['Watch query patterns', 'Catches systematic probing', 'False alarms'],
  ['Watermark or fingerprint', 'Helps to show a copy is yours', 'Proof after the fact only'],
  ['Terms of use', 'A legal handle', 'Stops no one technically'],
]} />
const Two = () => <Chain items={[
  { name: 'Functional copy', note: 'behaves alike', t: 'gold', facts: [['Needs', 'Query access'], ['Gets', 'Similar answers, not the same weights']] },
  { name: 'Exact recovery', note: 'same parameters', t: 'red', facts: [['Works for', 'Simple models, such as linear ones'], ['Large networks', 'Far harder']] },
  { name: 'File theft', note: 'copy the weights', t: 'violet', facts: [['Needs', 'Access to storage or memory'], ['Gets', 'Everything, with no queries']] },
]} />

/* ---------------------------------------------------------------- 18.5 memory and privacy */
const Memo = () => <Steps steps={[['Training adjusts weights', 'The aim is general patterns.'], ['Rare strings stick', 'A unique text can be stored almost as it was.'], ['A prompt brings it back', 'The right beginning makes the model continue it.'], ['The study', 'Carlini and others recovered hundreds of verbatim sequences from GPT-2, including names and phone numbers.']]} view={(i) => <Stack center gap={16}><Code size={20}>{['training text: “Call J. Doe on 555-0100 about …”', 'stored: not as a file, but in the weights', 'prompt: “Call J. Doe on”', 'answer: “555-0100 about …” (invented example)'].slice(0, i + 1).join('\n')}</Code></Stack>} />
const Member = () => {
  const [th, set] = useState(85), ins = [99, 97, 96, 93, 91, 88, 82, 79], out = [94, 86, 80, 76, 71, 66, 60, 55]
  const tp = ins.filter((v) => v >= th).length, fp = out.filter((v) => v >= th).length
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={20}><Range label="Say “was in training” if confidence is at least" value={th} min={50} max={100} onChange={set} show={`${th} %`} /><Dim>Eight members and eight non-members, invented values.</Dim></Stack>
    <Stack center gap={18}><Num label="Members correctly named" value={`${tp} of 8`} t="green" /><Num label="Outsiders wrongly named" value={`${fp} of 8`} t="red" /><Key>A model is often more confident on what it has seen. That gap is the leak.</Key></Stack></Split>
}
const Asks = () => <Table size={18} pad={11} cols="30% 40% 30%" head={['Privacy attack', 'Question', 'Example harm']} rows={[
  ['Membership inference', 'Was this record in the data?', 'Reveals someone was a patient'],
  ['Attribute inference', 'What is the missing field?', 'Guesses a condition'],
  ['Data extraction', 'Repeat what you saw', 'Gives out a number or a key'],
  ['Model inversion', 'What does a class look like?', 'Rebuilds a typical face'],
]} />
const Dp = () => {
  const [e, set] = useState(10), eps = e / 10
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={20}><Range label="Privacy budget ε (smaller is stricter)" value={e} min={1} max={100} onChange={set} show={eps.toFixed(1)} /><Dim>Differential privacy: the result may change by at most a factor e^ε when one person’s record is added or removed (lesson 12.2).</Dim></Stack>
    <Stack center gap={18}><Num label="Largest allowed change in probability" value={`× ${Math.exp(eps) < 100 ? Math.exp(eps).toFixed(2) : Math.round(Math.exp(eps)).toLocaleString('en')}`} t={eps <= 1 ? 'green' : eps <= 3 ? 'gold' : 'red'} /><Key>Stronger privacy costs accuracy. The choice of ε is a decision, not a default.</Key></Stack></Split>
}
const Protect = () => <Table size={18} pad={11} cols="34% 38% 28%" head={['Measure', 'Effect', 'Limit']} rows={[
  ['Do not train on what must not leak', 'Nothing to remember', 'Needs data review'],
  ['Remove duplicates and secrets', 'Less memorisation, no keys', 'Filters miss items'],
  ['Differential privacy in training', 'A stated bound per record', 'Accuracy and compute'],
  ['Filter outputs', 'Blocks known patterns', 'Easy to rephrase around'],
  ['Keep private data outside the model', 'Access rights still apply', 'Needs retrieval, lesson 19.2'],
]} />
const Delete = () => <Points items={['A database can delete a row. A trained model has no row to delete.', 'Removing a person’s influence means retraining, or an approximate “unlearning” method that is hard to verify.', 'So the cheapest moment to protect data is before training.', 'Logs of prompts are personal data too: decide how long to keep them and who may read them.']} />

/* ---------------------------------------------------------------- 18.6 the chip */
const Assets = () => <Table size={18} pad={10} cols="28% 44% 28%" head={['Asset', 'Way in', 'Shown on']} rows={[
  ['Network structure', 'EM or power profile over time', 'Commercial edge devices'],
  ['Weights', 'Correlation analysis on multipliers', 'Small networks'],
  ['Correct behaviour', 'Bit flips in memory (Rowhammer)', 'GPU memory'],
  ['Another user’s data', 'Memory not cleared between jobs', 'Several GPU makers'],
]} />
const Flip = () => {
  const [on, set] = useState(false)
  return <Split cols="minmax(0, 1fr) 420px"><Stack center gap={18}><div className="flex gap-1">{(on ? '0111100000000000' : '0011100000000000').split('').map((b, i) => <span key={i} className="grid h-14 flex-1 place-items-center rounded font-mono font-bold" style={{ fontSize: 22, background: on && i === 1 ? tint('red', 55) : tint(i === 0 ? 'mut' : i < 6 ? 'gold' : 'blue', 20) }}>{b}</span>)}</div><Dim>16-bit float: 1 sign, 5 exponent, 10 mantissa bits</Dim><div><Btn on={on} onClick={() => set(!on)}>Flip the top exponent bit</Btn></div></Stack>
    <Stack center gap={18}><Num label="The weight is" value={on ? '32,768' : '0.5'} t={on ? 'red' : 'green'} /><Key>One huge weight dominates every sum after it.</Key></Stack></Split>
}
const Hammer = () => <Split cols="1fr 1fr"><Stack center gap={18}><Num label="Flips found on the tested card" value="8" t="red" sub="GPUHammer, NVIDIA GDDR6" /><Num label="Accuracy after one well-placed flip" value="about 80 % → under 1 %" t="red" /></Stack><Stack center><Points items={['ECC memory corrects single flips: turn it on for shared cards.', 'Clamp activations to the range seen in training.', 'Check a hash of the weights from time to time.', 'Do not share a GPU between parties who distrust each other.']} /></Stack></Split>
const Corr = () => {
  const [p, setP] = useState(6), M = 2 ** p, rho = Math.sqrt(1 / M)
  return <Split cols="460px minmax(0, 1fr)"><Stack center gap={20}><Range label="Multipliers working at the same time" value={p} min={0} max={10} onChange={setP} show={M} /><Dim>No measurement noise; N ≈ 28/ρ² as in lesson 5.2.</Dim></Stack>
    <Stack center gap={18}><Num label="Best correlation for one of them" value={rho.toFixed(3)} /><Num label="Traces needed, for one weight group" value={Math.round(28 * M).toLocaleString('en')} t="gold" /><Key>Billions of weights make full recovery tedious. The structure leaks first.</Key></Stack></Split>
}
const Shield = () => <Table size={18} pad={10} cols="36% 40% 24%" head={['Protection', 'Stops', 'Price']} rows={[
  ['Encrypt weights outside the chip, with MAC and version', 'Copying or swapping the file', 'Key management'],
  ['Attest processor and accelerator, encrypt the link', 'A false or watched platform', 'Latency, setup'],
  ['Clear memory between users', 'Reading left-overs', 'Performance'],
  ['ECC and range clamps', 'Most single flips', 'Memory, speed'],
  ['Timing independent of data', 'Leaking zeros through time', 'Loses sparsity gains'],
]} />
const Conf = () => <Taxonomy root="Who could read the model?" start={[0, 0]} branches={[
  { name: 'Software', note: 'remote', t: 'red', leaves: [{ name: 'Host admin', facts: [['Help', 'Confidential computing hides memory from the host']] }, { name: 'Other tenant', facts: [['Help', 'Isolation and clearing']] }] },
  { name: 'Hands on', note: 'physical', t: 'violet', leaves: [{ name: 'Probe', facts: [['Help', 'Encrypted memory and links, partly']] }, { name: 'EM probe', facts: [['Help', 'Hardening; still open']] }] },
]} />

/* ---------------------------------------------------------------- close */
const Quiz = () => <Cases cases={[
  { q: 'A team downloads a popular model as a pickle file and loads it on a server that holds cloud keys. What is the first risk?', options: ['Loading may execute code', 'The accuracy may be low', 'The file may be large', 'Inference may be slow'], answer: 0, why: 'Pickle runs instructions while loading, with the rights of the process.' },
  { q: 'A service returns class probabilities to six decimals to anonymous users. What does an extractor gain?', options: ['Nothing without the weights', 'Much information per query', 'Only the training data', 'Root access'], answer: 1, why: 'Fine scores say far more than a label, so fewer queries build a copy.' },
  { q: 'A hospital model is more certain on some records than on others. Which attack uses this?', options: ['Rowhammer', 'Membership inference', 'Evasion', 'Pickle'], answer: 1, why: 'The confidence gap hints whether a record was used in training.' },
  { q: 'A camera classifier passes tests with random noise. Is it robust against attack?', options: ['Yes', 'Only if the noise was large', 'No, chosen changes add up', 'Yes, if accuracy is high'], answer: 2, why: 'Random changes partly cancel. Chosen ones all push the same way.' },
  { q: 'A shared GPU runs your model next to strangers’ jobs. Which setting matters first?', options: ['ECC and memory clearing', 'A longer prompt', 'More parameters', 'A new tokenizer'], answer: 0, why: 'ECC counters flips, clearing counters leftovers.' },
]} />
const Sum = () => <Summary points={['A model is numbers learned from data: whoever controls data, file or memory controls behaviour.', 'Evasion changes the input, poisoning changes the model.', 'Loading a model can be running a program.', 'Answers leak the model and its training data.', 'Put limits and checks outside the model.']} formulas={[['Attack on a linear part', 'Δy = ε · Σ|wᵢ|'], ['Training step', 'w ← w − η · ∂L/∂w'], ['Exact linear extraction', 'n + 1 queries']]} />

const refs: Deck['refs'] = {
  nist: { short: 'NIST AI 100-2', text: 'NIST AI 100-2 E2025: Adversarial Machine Learning, a taxonomy and terminology (2025)', url: 'https://csrc.nist.gov/pubs/ai/100/2/e2025/final' },
  good: { short: 'Goodfellow 2014', text: 'Goodfellow, Shlens, Szegedy: Explaining and Harnessing Adversarial Examples', url: 'https://arxiv.org/abs/1412.6572' },
  small: { short: 'Poisoning study 2025', text: 'Anthropic and others: A small number of samples can poison LLMs of any size (2025)', url: 'https://www.anthropic.com/research/small-samples-poison' },
  bad: { short: 'BadNets', text: 'Gu, Dolan-Gavitt, Garg: BadNets (2017)', url: 'https://arxiv.org/abs/1708.06733' },
  pickle: { short: 'Pickle scanning', text: 'Hugging Face: Pickle scanning', url: 'https://huggingface.co/docs/hub/security-pickle' },
  sign: { short: 'Model signing', text: 'Google security blog: Taming the Wild West of ML, model signing with Sigstore', url: 'https://blog.google/security/taming-wild-west-of-ml-practical-mode/' },
  tram: { short: 'Tramèr 2016', text: 'Tramèr et al.: Stealing Machine Learning Models via Prediction APIs', url: 'https://arxiv.org/abs/1609.02943' },
  shok: { short: 'Shokri 2016', text: 'Shokri et al.: Membership Inference Attacks against Machine Learning Models', url: 'https://arxiv.org/abs/1610.05820' },
  carl: { short: 'Carlini 2020', text: 'Carlini et al.: Extracting Training Data from Large Language Models', url: 'https://arxiv.org/abs/2012.07805' },
  gpuh: { short: 'GPUHammer', text: 'GPUHammer: Rowhammer attacks on GPU memories (2025)', url: 'https://arxiv.org/abs/2507.08166' },
  barra: { short: 'BarraCUDA', text: 'BarraCUDA: electromagnetic extraction of neural network weights', url: 'https://arxiv.org/abs/2312.07783' },
  h100: { short: 'H100 confidential', text: 'Confidential computing on NVIDIA H100 GPUs: a performance benchmark', url: 'https://arxiv.org/abs/2409.03992' },
}

const slides: Slide[] = [
  { id: 'cover', kind: 'cover', title: 'AI model security', notes: 'First how a model works, then how each part of its life can be attacked. No background in machine learning is assumed. Arrow keys turn the pages.', Body: () => <Cover num={18} title="AI model security" line="A model is a file of numbers learned from data. Each step of its life can be attacked." able={['explain training and inference in plain words', 'name the attack for each stage of a model’s life', 'judge whether a downloaded model is safe to load']} topics={[['15.1', 'What an AI attack is', 'how models work'], ['15.2', 'Evasion and poisoning', 'wrong answers'], ['backdoor', 'Backdoors and supply chain', 'what you download'], ['extract', 'Extraction', 'copies through answers'], ['privacy', 'What a model remembers', 'leaks of data'], ['15.5', 'The AI chip', 'under the model']]} /> },
  { id: 'map', title: 'Attacks sit before training, during use and underneath', notes: 'Click through the leaves. Each one names what the attacker changes or takes, and the lesson that treats it.', refs: ['nist'], Body: Map0 },
  { id: 'terms', title: 'Seven pairs of terms decide whether a discussion makes sense', notes: 'Use the cover button to test yourself. The third and sixth pairs are the ones that reviewers most often correct.', Body: Terms },
  { id: 'neuron', lesson: '15.1', title: 'A model is built from multiply, add and a simple step', notes: 'Move both sliders. For an IC engineer this is a multiply-accumulate unit followed by a clipping function.', Body: Neuron },
  { id: 'learn', lesson: '15.1', title: 'Training nudges weights until the error is small', notes: 'Step through one training update. Everything the model knows entered through this loop, which is why the data matters so much.', Body: Learn },
  { id: 'llm', lesson: '15.1', title: 'A language model predicts the next token, again and again', notes: 'Click each box. This picture is needed for module 19, where the input contains text from strangers.', Body: Layers },
  { id: 'life', lesson: '15.1', title: 'Each stage of a model’s life has its own attack', notes: 'Click each stage. Ask for your own project which of these stages you actually control.', refs: ['nist'], Body: Life },
  { id: 'newold', lesson: '15.1', title: 'Old security rules still hold, but not inside the model', notes: 'A trained model cannot be reviewed line by line. The controls that work are mostly the classical ones placed around it.', Body: NewOld },
  { id: 'fgsm', lesson: '15.2', title: 'Tiny chosen changes add up to a large effect', notes: 'Move epsilon and the input count. The attack grows with the number of inputs, random noise only with its square root.', refs: ['good'], Body: Fgsm },
  { id: 'access', lesson: '15.2', title: 'What the attacker can see decides the method', notes: 'Click the cells. Hiding the weights removes one method, not the others, which need no direct view.', refs: ['nist'], Body: Kinds },
  { id: 'poison', lesson: '15.2', title: 'A few hundred documents can be enough to poison', notes: 'The finding is for one simple backdoor and the model sizes tested. It does not show the same for complex behaviour.', refs: ['small'], Body: Poison },
  { id: 'harden', lesson: '15.2', title: 'No single defence makes a model robust', notes: 'For a system engineer the fourth row is often the strongest: an independent source that must agree.', refs: ['nist'], Body: Harden },
  { id: 'nistmap', lesson: '15.2', title: 'NIST groups attacks by kind of AI and by goal', notes: 'A shared vocabulary helps in threat modelling. The generative branch leads into module 19.', refs: ['nist'], Body: Stages },
  { id: 'trigger', lesson: 'backdoor', title: 'A backdoor stays quiet until its trigger appears', notes: 'Switch the sticker. This is the machine learning counterpart of the hardware Trojan of module 5.', refs: ['bad'], Body: Trigger },
  { id: 'supply', lesson: 'backdoor', title: 'A model arrives with a supply chain', notes: 'Click each link. Count how many of these your own team downloads from people it does not know.', Body: Supply },
  { id: 'pickle', lesson: 'backdoor', title: 'Loading some model files runs a program', notes: 'Step through. This is the most direct risk in this module because it needs no machine learning at all.', refs: ['pickle'], Body: Pickle },
  { id: 'formats', lesson: 'backdoor', title: 'A numbers-only format closes one door, not both', notes: 'Safe loading and honest behaviour are separate questions. A clean file format says nothing about the weights.', refs: ['pickle'], Body: Formats },
  { id: 'check', lesson: 'backdoor', title: 'Check origin first, then limit what the model can reach', notes: 'No row answers everything. The last row is the one that still works when the others were fooled.', refs: ['sign'], Body: Check },
  { id: 'where', lesson: 'backdoor', title: 'Behaviour can be poisoned and files can be booby-trapped', notes: 'Click the four places. The left branch is hard to detect, the right branch is easy to refuse.', refs: ['bad', 'pickle'], Body: Where },
  { id: 'steal', lesson: 'extract', title: 'Extraction needs nothing but questions and answers', notes: 'The attacker never touches the server. Every message in this picture looks like ordinary use.', refs: ['tram'], Body: Steal },
  { id: 'solve', lesson: 'extract', title: 'A simple model is solved like a system of equations', notes: 'Move n. The authors of the study extracted models from real online services; removing scores made it harder but did not stop it.', refs: ['tram'], Body: Solve },
  { id: 'puf', lesson: 'extract', title: 'Model extraction is the PUF modelling attack again', notes: 'Use what you already know from module 7. The mathematics of learning from input and output pairs is the same.', Body: Puf },
  { id: 'why', lesson: 'extract', title: 'A copy is worth money and helps the next attack', notes: 'The third row matters for security: an offline copy gives the attacker white-box access for free.', refs: ['tram'], Body: Why },
  { id: 'brake', lesson: 'extract', title: 'Rate limits buy time, and many accounts sell it back', notes: 'Move both sliders. The 100,000 is an invented figure to show the arithmetic, not a measured attack.', Body: Brake },
  { id: 'kinds', lesson: 'extract', title: 'Copy, exact recovery and file theft are different threats', notes: 'Decide which one your protection addresses. Access control on storage does nothing against query extraction.', Body: Two },
  { id: 'guard', lesson: 'extract', title: 'Extraction is slowed and traced rather than prevented', notes: 'Every measure has a price for honest users, so the choice depends on what the model is worth.', Body: Guard },
  { id: 'memo', lesson: 'privacy', title: 'Models can repeat rare training text word for word', notes: 'Step through. The example on screen is invented; the study result quoted in the last step is real.', refs: ['carl'], Body: Memo },
  { id: 'member', lesson: 'privacy', title: 'Confidence can tell who was in the training data', notes: 'Move the threshold and watch both counts. No threshold gets all members without naming outsiders.', refs: ['shok'], Body: Member },
  { id: 'asks', lesson: 'privacy', title: 'Four privacy attacks ask four different questions', notes: 'Name the question before choosing a defence. Membership alone can already be a serious disclosure.', refs: ['nist'], Body: Asks },
  { id: 'dp', lesson: 'privacy', title: 'Differential privacy bounds what one record can change', notes: 'Move epsilon. Published systems use very different values, so always ask for the number and the unit of privacy.', Body: Dp },
  { id: 'protect', lesson: 'privacy', title: 'The best protection is data that never went in', notes: 'The last row is the design used by retrieval systems, which keep access rights outside the weights.', Body: Protect },
  { id: 'forget', lesson: 'privacy', title: 'Deleting a person from a trained model is hard', notes: 'This has legal consequences under data protection law; ask a lawyer for the rules that apply to you.', Body: Delete },
  { id: 'assets', lesson: '15.5', title: 'The accelerator holds assets that software controls miss', notes: 'These are the attacks of modules 5 and 16 applied to a multiplier array instead of a cipher.', refs: ['barra', 'gpuh'], Body: Assets },
  { id: 'flip', lesson: '15.5', title: 'One bit turns a weight of 0.5 into 32,768', notes: 'Flip the bit. The exponent rises from 14 to 30, a factor of two to the sixteenth.', Body: Flip },
  { id: 'hammer', lesson: '15.5', title: 'Rowhammer has reached GPU memory', notes: 'The numbers are for the card the authors tested, and say nothing about other cards.', refs: ['gpuh'], Body: Hammer },
  { id: 'corr', lesson: '15.5', title: 'Parallel multipliers hide each other, but only partly', notes: 'Move the count. This is an ideal estimate; real measurements add noise and need more traces.', refs: ['barra'], Body: Corr },
  { id: 'shield', lesson: '15.5', title: 'Each protection of the chip has a measurable price', notes: 'The last row is a real conflict: skipping zeros saves energy and also tells an observer how many zeros there were.', refs: ['h100'], Body: Shield },
  { id: 'reach', lesson: '15.5', title: 'Confidential computing helps remotely more than at the bench', notes: 'Click the four observers. Against a skilled person with the board in hand, protection is still partial.', refs: ['h100'], Body: Conf },
  { id: 'cases', title: 'Decide: five model security situations', notes: 'Answer first, then read the reason. If you miss one, go back to its lesson through the contents list.', Body: Quiz },
  { id: 'summary', title: 'What to take from this module', notes: 'If one sentence stays: treat a model as a component of unknown specification and put the controls around it.', Body: Sum },
  { id: 'refs', title: 'References', notes: 'Each entry opens the source. Invented and toy numbers are named on their slides and are not measurements.', Body: () => <RefList refs={refs} /> },
]
export const deck: Deck = { num: 18, refs, slides }
