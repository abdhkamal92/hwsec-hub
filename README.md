# HWSec Hub

A Hardware Security Academy: 67 animated lessons in 16 modules, from passwords to attacks on AI, with interactive labs, reviews and a final exam. Around it: a PhD tracker, a book shelf, a research library and a daily news feed. Web, Android and macOS come from one codebase.

## What's inside

| Module | What it does |
|---|---|
| **Academy** | 16 modules of motion-graphics videos, 5 to 8 minutes each, narrated in Egyptian Arabic with English terms. Each lesson continues with an in-depth reading and a "Try it yourself" step: an exercise with its solution, a quiz, labs and sources. Each module ends with attack-and-solution examples and all its questions. A final section holds case studies, use cases, a security test plan and an exam. |
| **Courses and books I follow** | In the Academy: YouTube courses and books from elsewhere with a checkbox per lesson, a player that remembers the position, and progress on Home. Built-in ones are in `src/content/courses.json` (`[YouTube id, title, seconds]`); the user adds others by link, without an API key (`src/lib/youtube.ts`). |
| **Home** | Starts with the PhD: progress against the plan, today's task with its steps. Then the daily check (one case, two concept questions, wrong answers return), a paper to discuss, the Academy and links to everything else. |
| **Books** | A shelf with the uploaded books and the user's own book, which open where the reader stopped. *Hardware Security: Zero to Hero (Ed. 2.1)*, all 9 chapters, parsed from the book text. Each has Read, Labs, Self-check, Problems (with Appendix A solutions) and References tabs, full-text search, and reading progress. |
| **Labs (62)** | All 23 book animations (A1–A23) plus extras. The labs run real computation in the browser: AES (ECB vs CTR, nonce reuse), ECDSA secure boot with PCRs and anti-rollback, Diffie–Hellman with a man in the middle, toy RSA, CPA on simulated AES traces (HW/HD, masking, traces-needed formula), timing and clock-glitch attacks, Spectre, Trojans, arbiter-PUF race and logistic-regression modelling, a fuzzy extractor, TRNG min-entropy, Paillier, Schnorr ZK (including nonce-reuse key extraction), MPC, differential privacy, Lowe's attack, SIGMA misbinding, Merkle anchoring, GLIFT, BMC, glitch-extended probing, NTT butterflies (checked against schoolbook at n=256), Barrett/Montgomery (exhaustively checked), LWE, PQC sizes, A2 Trojan, PDN filtering, timing canaries. For the lessons beyond the book: password cracking, phishing, biometric thresholds, sessions, permissions, buffer overflow, TPM sealing, Shamir sharing, attestation relay, chip lifecycle, bus firewall, undervolted RSA, SAT attack on logic locking, ageing oscillators, car relay, ECDSA nonce reuse, adversarial examples, agent permissions and bit flips in a model. 3D scenes: stack of trust, Rowhammer DRAM bank, active shield vs laser/FIB. |
| **Quizzes** | Authored MCQs per chapter with explanations, flashcards built from the self-checks and starred problems, a mixed exam, and score history. |
| **Library** | Import by DOI/arXiv id (Crossref, then DataCite), upload PDFs with their details filled in from the file and open catalogues, categories (paper, magazine, article, thesis, standard, book, slides), tags, status, notes, an in-app PDF viewer, Ask AI about a PDF, and an "Open in NotebookLM" link. |
| **PhD tracker** | This week, Board (drag and drop), Gantt (drag bars, move what depends on them, undo), Milestones with readiness and checklists, Journal with hours and a weekly report, and a searchable list. Items have steps, dependencies, linked papers and a stopwatch. Comes with an editable relative-date template. |
| **News** | Updated daily by a GitHub Action: arXiv cs.CR, IACR ePrint, NVD CVEs (hardware keywords), and the Project Zero, Trail of Bits, Schneier, bunnie and Cloudflare Research blogs. Supports relevance ranking, bookmarks, AI summary and add-to-library. |
| **AI assistant** | Chat with a chapter as context, or attach a PDF. Gemini (free tier) or Claude, behind one provider interface. Calls can optionally go through a Supabase Edge Function so keys never reach the browser. |

## Stack

- React 19, TypeScript, Vite, Tailwind, Framer Motion, three.js / React Three Fiber, pdf.js.
- Capacitor provides the Android shell.
- **Data is local-first.** Without configuration everything is stored on the device in IndexedDB, and you can export/import JSON. Sign in to sync between devices through Supabase (see Sync).

## Run locally

```bash
npm ci
npm run dev          # http://localhost:5173
npm test             # unit tests for the core maths and tracker logic
npm run build        # production bundle in dist/
npm run news         # refresh public/data/news.json now
npm run parse-book   # regenerate src/content/book.json from content/book-source.txt
```

Node 24 is needed for the Capacitor CLI; the web build also works on Node 22.

## Android APK

The **Android APK** workflow builds a debug APK on every push to `main` (Actions → latest run → artifact `hwsec-hub-apk`). Pushing a tag such as `v0.1.0` attaches the APK to a GitHub Release. To install it, open the APK on the phone and allow "install unknown apps". A signed Play Store build needs a keystore; that is not set up yet.

**Updates.** On `main`, the workflow also puts each new version into the private Supabase bucket `app-updates` (`scripts/publish-app.mjs` → `supabase/functions/publish-app`, which accepts only this workflow's GitHub identity token). A signed-in phone offers the update and installs it over the old app. Only a new version number reaches the phones, so change it in `package.json` and `android/app/build.gradle` (`versionCode` too) and add a CHANGELOG entry, whose text is shown in the app. One version takes about 180 MB of the free plan's 1 GB. Setup: run `supabase/migrations/0002_app_updates.sql` and deploy the function without JWT verification.

**Home-screen widget.** Long-press the home screen → Widgets → HWSec Hub. It shows the next actionable PhD item and the next milestone (with days left), book reading progress, and the latest news headline, and opens the app on tap. The app pushes fresh data to it whenever your tracker or reading progress changes (`src/lib/widget.ts` → `android/app/src/main/java/.../WidgetBridgePlugin.java` → `HubWidgetProvider.java`). Open the app once after installing so the widget has data.

## macOS app

`desktop/` is an Electron shell around the same web build. The **macOS app** workflow builds one `.dmg` for Apple silicon and Intel, opens the app on a Mac and checks it, and on `main` publishes it to the rolling release `mac-latest`. It runs only when `desktop/` or the version changes, because macOS minutes count ten times against the free Actions quota.

The app is signed ad hoc, not notarised (that needs a paid Apple Developer account), so macOS blocks the first start: System Settings → Privacy & Security → **Open Anyway**. API keys are encrypted with the Keychain. To run it locally: `npm run build && cd desktop && npm ci && npm start`.

## Sync (Supabase)

The app always works on the device's own copy (IndexedDB). When the build knows a Supabase project and you sign in under **Settings → Sync between devices**, all devices share lesson progress, the library with its PDFs, notes, highlights, the PhD plan, quiz results, reading positions, the PhD journal, daily answers, followed courses and saved news. API keys, AI chats and display settings stay on each device.

- **Rules** (`src/lib/sync.ts`): edits to different fields are all kept. Notes changed on two devices are kept one below the other. For any other field the later edit wins. An edit beats a deletion.
- **When**: at start, a few seconds after an edit, when the app is opened or hidden, when the connection returns, and every minute.
- **Limits of the free plan**: 1 GB of files, 50 MB per PDF. A larger PDF stays on the device it was added on, and Settings says so.

Setup:

1. Create a free project at supabase.com and run `supabase/migrations/0001_sync.sql` in its SQL editor.
2. Put the project URL and the publishable (anon) key in `.env.production` and commit it. That key is made to be public; row-level security protects the data. Never put the secret (service role) key there.
3. Authentication → URL configuration: set the site URL to the website's address, and add two redirect URLs: that address with a `/` at the end, and `io.github.abdhkamal92.hwsechub://auth` (the Android and macOS apps).
4. Create your account under Authentication → Users → Add user (tick Auto Confirm), then turn off new sign-ups under Authentication → Sign in / Providers. In the app, sign in with the button at the bottom of the menu.
5. Optional, **Continue with Google**: in Google Cloud create an OAuth client of type *Web application* with the redirect URI `https://<project>.supabase.co/auth/v1/callback`, then put its ID and secret under Authentication → Sign in / Providers → Google. The button appears once that is on. Supabase links a Google account to the user with the same address; with sign-ups off, every other one is refused.

Optional server-side AI: `supabase functions deploy ai-proxy`, `supabase secrets set AI_PROVIDER=gemini GEMINI_API_KEY=...`, then in Settings → AI choose "Supabase proxy" and paste the function URL.

## Private website (Vercel)

`vercel.json` holds the build settings. To keep the whole site to yourself, do this **before** importing the repo:

1. Sign in at vercel.com with the GitHub account that owns the repo (Hobby plan, free, personal use).
2. Team Settings → Deployment Protection: set the default for new projects to **Vercel Authentication** on **All Deployments**. "Standard Protection" leaves the main address public.
3. Import the repo and deploy.
4. Open the address in a private window: it must ask for a Vercel login.

Only `main` is deployed (`git.deploymentEnabled` in `vercel.json`). One deployment is about 200 MB, mostly Academy audio, and the free plan stores 10 GB, so a preview for every branch push fills it. CI still builds every pull request.

## Costs (December 2026; check the providers' pages before relying on them)

| Item | Cost |
|---|---|
| Hosting (Vercel Hobby) | Free, personal use |
| Supabase | Free tier (small database and storage quota; inactive free projects pause) |
| GitHub Actions (APK, news, CI) | Free minutes cover this for normal use |
| Gemini API | Free tier with rate limits. Your Gemini app subscription does **not** include API usage |
| Claude API | Pay per token, billed separately from a Claude.ai subscription |
| Custom domain | Optional, about USD 10–15 per year |

## Academy lessons

A lesson lives in `src/academy/lessons/<name>/`: `script.json` (narration, captions, questions), `scenes.ts` (the drawing, a pure function of time) and `timing.json` (written from the recording). Scenes are tied to narration lines, so a new recording re-times the pictures by itself.

1. Write `script.json`, then `node scripts/academy/draft_timing.mjs <name>` for estimated timings, and draw the scenes.
2. `python scripts/academy/voice.py <name>` records the voice and writes `public/academy/<name>.mp3` and the real timings. Setup is described at the top of the script. A normal laptop CPU works, slowly; nothing is paid for.
3. The script adds the lesson to `src/academy/minutes.json`, and the app then offers it. Titles, order and summaries are in `src/academy/plan.ts`.
4. When a module gets its last lesson, add its three attack examples to `src/academy/review.ts`. Case studies, use cases and test cases are in `src/academy/capstone.ts`.
5. Write `reading.md`: light Markdown (see `src/components/Prose.tsx`), ending with `## Exercise` and `## Solution`, with one numbered answer for each question. Then write `reading.ar.md`, the same text in simple Egyptian Arabic with the technical terms in English; keep the two `##` headings above and the code blocks in English. The lesson page offers both languages. A test checks both files for every lesson.
6. Questions: the app shuffles the options, so their order in the file does not matter. Keep the options similar in length; a test fails when the right one is too often the longest.
7. Optional: `node scripts/academy/film.mjs <name> out.mp4` exports an MP4.

The narration is synthetic. It is made with [VoiceTut-TTS](https://github.com/MohammedAly22/VoiceTuT-TTS) (Apache-2.0) using one of its built-in speakers. Its audio codec is Built with Higgs Materials licensed from Boson AI USA, Inc., Copyright Boson AI USA, Inc., All Rights Reserved and Meta Llama 3 licensed under the Meta Llama 3 Community License, Copyright Meta Platforms, Inc., All Rights Reserved. That codec licence needs an extra agreement above 100,000 users a year; read it before selling anything built on these recordings.

### Module slides (website only)

A module can have an interactive slide deck at `/academy/module/<num>/slides`: `src/slides/module<num>.tsx` holds the slides, `parts.tsx` the building blocks (tables, taxonomy, steps, plots, closing questions), `sim.ts` the calculations, and `src/pages/Slides.tsx` the viewer. A slide is a fixed 1280 × 720 stage in both themes. Register a deck with its slide count in `src/slides/index.ts`; the Academy and the lesson pages then link to it. The Android and macOS apps do not show the links. Decks have no version number of their own: merging to `main` updates the website.

## Not done yet

- **NotebookLM:** there is no public API, so the app only links out to it.
- **Books in the news feed:** there's no reliable free feed for new books.
- **Conference deadlines:** listed without dates.
- **Play Store build:** a signed release build is not set up.
- **AI chat over the whole library:** the assistant works on one PDF or one chapter at a time. Library-wide retrieval with citations is the next step.

The book content is © its author and included here for the author's own use.
