# HWSec Hub

A Hardware Security Academy: 67 animated lessons in 16 modules, from passwords to attacks on AI, with interactive labs, reviews and a final exam. Around it: a reference book, a research library, a PhD tracker and a daily news feed. Web, Android and macOS come from one codebase.

## What's inside

| Module | What it does |
|---|---|
| **Academy** | 16 modules of motion-graphics videos, 5 to 8 minutes each, narrated in Egyptian Arabic with English terms. Each lesson has quick checks, a quiz, labs and sources. Each module ends with attack-and-solution examples and all its questions. A final section holds case studies, use cases, a security test plan and an exam. |
| **Reference book** | *Hardware Security: Zero to Hero (Ed. 2.1)*, all 9 chapters, parsed from the book text. Each has Read, Labs, Self-check, Problems (with Appendix A solutions) and References tabs, full-text search, and reading progress. |
| **Labs (64)** | All 23 book animations (A1–A23) plus extras. The labs run real computation in the browser: AES (ECB vs CTR, nonce reuse), ECDSA secure boot with PCRs and anti-rollback, Diffie–Hellman with a man in the middle, toy RSA, CPA on simulated AES traces (HW/HD, masking, traces-needed formula), timing and clock-glitch attacks, Spectre, Trojans, arbiter-PUF race and logistic-regression modelling, a fuzzy extractor, TRNG min-entropy, Paillier, Schnorr ZK (including nonce-reuse key extraction), MPC, differential privacy, Lowe's attack, SIGMA misbinding, Merkle anchoring, GLIFT, BMC, glitch-extended probing, NTT butterflies (checked against schoolbook at n=256), Barrett/Montgomery (exhaustively checked), LWE, PQC sizes, A2 Trojan, PDN filtering, timing canaries. For the lessons beyond the book: password cracking, phishing, biometric thresholds, sessions, permissions, buffer overflow, TPM sealing, Shamir sharing, attestation relay, chip lifecycle, bus firewall, undervolted RSA, SAT attack on logic locking, ageing oscillators, car relay, ECDSA nonce reuse, adversarial examples, agent permissions and bit flips in a model. 3D scenes: stack of trust, Rowhammer DRAM bank, active shield vs laser/FIB. |
| **Quizzes** | Authored MCQs per chapter with explanations, flashcards built from the self-checks and starred problems, a mixed exam, and score history. |
| **Library** | Import by DOI/arXiv id (Crossref, then DataCite), upload PDFs, categories (paper, magazine, article, thesis, standard, book, slides), tags, status, notes, an in-app PDF viewer, Ask AI about a PDF, and an "Open in NotebookLM" link. |
| **PhD tracker** | Tasks and milestones with dependencies, shown as a Gantt chart (dependency arrows, today line), a timeline, milestones and a list. Shows the next actionable item. Comes with an editable relative-date template. |
| **News** | Updated daily by a GitHub Action: arXiv cs.CR, IACR ePrint, NVD CVEs (hardware keywords), and the Project Zero, Trail of Bits, Schneier, bunnie and Cloudflare Research blogs. Supports relevance ranking, bookmarks, AI summary and add-to-library. |
| **AI assistant** | Chat with a chapter as context, or attach a PDF. Gemini (free tier) or Claude, behind one provider interface. Calls can optionally go through a Supabase Edge Function so keys never reach the browser. |

## Stack

- React 19, TypeScript, Vite, Tailwind, Framer Motion, three.js / React Three Fiber, pdf.js.
- Capacitor provides the Android shell.
- **Data is local-first.** Without configuration everything is stored on the device in IndexedDB, and you can export/import JSON. Sign in with Supabase to sync to Postgres + Storage, with row-level security and per-user rows. A `shares` table gives a supervisor or friend read-only access.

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

**Home-screen widget.** Long-press the home screen → Widgets → HWSec Hub. It shows the next actionable PhD item and the next milestone (with days left), book reading progress, and the latest news headline, and opens the app on tap. The app pushes fresh data to it whenever your tracker or reading progress changes (`src/lib/widget.ts` → `android/app/src/main/java/.../WidgetBridgePlugin.java` → `HubWidgetProvider.java`). Open the app once after installing so the widget has data.

## macOS app

`desktop/` is an Electron shell around the same web build. The **macOS app** workflow builds one `.dmg` for Apple silicon and Intel, opens the app on a Mac and checks it, and on `main` publishes it to the rolling release `mac-latest`. It runs only when `desktop/` or the version changes, because macOS minutes count ten times against the free Actions quota.

The app is signed ad hoc, not notarised (that needs a paid Apple Developer account), so macOS blocks the first start: System Settings → Privacy & Security → **Open Anyway**. API keys are encrypted with the Keychain. To run it locally: `npm run build && cd desktop && npm ci && npm start`.

## Supabase (optional, for sync and multi-user)

1. Create a free project at supabase.com.
2. In the SQL editor, run `supabase/migrations/0001_init.sql`.
3. Copy `.env.example` to `.env.local` and fill in the URL and anon key. For the APK, add the same two values as repository secrets `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Optional server-side AI:
   - Run `supabase functions deploy ai-proxy`.
   - Set the secrets: `supabase secrets set AI_PROVIDER=gemini GEMINI_API_KEY=...`.
   - In Settings → AI, choose "Supabase proxy" and paste the function URL.
5. Sharing with a supervisor: insert a row into `shares` (`owner` = your user id, `viewer` = theirs). They then get read-only access to your rows and PDFs.

## Hosting (free)

The app is a static site with a hash router, so any static host works. Import the repo on Vercel or Cloudflare Pages, set the build command to `npm run build` and the output directory to `dist`, and add the two `VITE_SUPABASE_*` variables if you use Supabase. You get a free `*.vercel.app` or `*.pages.dev` subdomain.

## Costs (December 2026; check the providers' pages before relying on them)

| Item | Cost |
|---|---|
| Hosting (Vercel / Cloudflare Pages) | Free tier |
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
5. Optional: `node scripts/academy/film.mjs <name> out.mp4` exports an MP4.

The narration is synthetic. It is made with [VoiceTut-TTS](https://github.com/MohammedAly22/VoiceTuT-TTS) (Apache-2.0) using one of its built-in speakers. Its audio codec is Built with Higgs Materials licensed from Boson AI USA, Inc., Copyright Boson AI USA, Inc., All Rights Reserved and Meta Llama 3 licensed under the Meta Llama 3 Community License, Copyright Meta Platforms, Inc., All Rights Reserved. That codec licence needs an extra agreement above 100,000 users a year; read it before selling anything built on these recordings.

## Not done yet

- **NotebookLM:** there is no public API, so the app only links out to it.
- **Books in the news feed:** there's no reliable free feed for new books.
- **Conference deadlines:** listed without dates.
- **Play Store build:** a signed release build is not set up.
- **AI chat over the whole library:** the assistant works on one PDF or one chapter at a time. Library-wide retrieval with citations is the next step.

The book content is © its author and included here for the author's own use.
