# Changelog

## 0.19.0 — sign in with Google
- "Continue with Google" in Settings, on the website, the phone and the Mac. It opens the account you already have, and no other Google account can get in. The password still works.
- You stay signed in on each device until you sign out there.

## 0.18.0 — every Academy lesson has its video
- Eleven new videos. Secure engineering: security by design, DevSecOps, the software supply chain, penetration testing, monitoring and incident response. AI: backdoors, model extraction, what a model remembers, RAG, agents and MCP, testing AI systems.
- Six older videos are longer. Key life: device identity, updates over the air and certificate rotation. ML-KEM: its sister for signatures, ML-DSA. Isolation: data at rest and key hierarchies. The AI lessons start from zero.
- Three videos corrected: the newest estimate for breaking RSA-2048 (quantum threat), the number of traces an attack needs (leakage before silicon), and which certificates are logged in public (HTTPS).

## 0.17.0 — magazine articles to read, and course tracking up front
- Each course and book on the Academy page now shows how many are finished, the time left, the day you last finished one, and the next three with a checkbox, so you can track without opening it.
- A new list in the Academy with hardware security articles from your IEEE magazines: magazine, issue, page and why to read it, with a checkbox for each. It starts with five articles; three more arrive every two weeks, on the website and in the app, without an update. Home shows the next three. Sign in under Settings to receive them. The PDFs stay on your laptop.

## 0.16.0 — your courses in one place, in a brighter colour
- Courses and books I follow, in the Academy: Todd Austin's Hardware Security Tutorial (7 videos), Osama Elzero's Mastering Python (152 videos) and The Hardware Hacking Handbook (14 chapters). Each video or chapter has a checkbox. Progress shows on Home, counts for your days in a row, and syncs between your devices.
- Videos play inside the app, continue where you stopped and are ticked when they end. Each one also has its YouTube link.
- Add more yourself: paste the link of a YouTube playlist or video and the list is filled in. For other courses and books, type the lessons or chapters.
- New colours: apricot instead of brown, on a lighter neutral background, in the dark and the light theme.

## 0.15.0 — your PhD first, every day
- Home starts with your PhD: progress against the plan's own dates, each phase, the next milestone, and the task to work on today with its steps to tick. Below it: a paper to discuss, the Academy, and a door to every section.
- Daily check on Home: one "what would you do?" case and two concept questions with check boxes, chosen from the lessons you opened. A wrong answer comes back two days later. Days in a row are counted.
- Paper of the day: pick a paper and answer one question at a time; the answers become its reading notes. Or let the AI question you about it. It also suggests one new paper close to your topic.
- PhD tracker, rebuilt: This week, Board (drag the cards), Gantt (drag the bars, then move everything that waits for them, or undo), Milestones with a checklist and how ready the work before them is, and a Journal with hours, active days and a weekly report to copy for your supervisor. Tasks have steps, linked papers and a stopwatch.
- "Reference book" is now "Books": a shelf with your book and the ones you added. Tap a book and it opens where you stopped.
- Fixed: "today" changed two or three hours late in Egypt, and dates could move by one day around the change to summer time.

## 0.14.0 — read, try, and update in place
- Every lesson now has three steps: watch the video, read further, try it yourself. All 67 lessons have a new in-depth reading with worked numbers, and an exercise with its solution. A lesson counts as finished after the video and the reading; a watched video has its own check mark in the list.
- Previous and Next lead to the neighbouring lesson, across modules. Labs moved to "Try it yourself".
- Player: volume control, click the picture to pause, full screen that turns with the phone and keeps the play button in the middle.
- Quizzes: the options are in a new random order each time. Before, the second option was right in 82 % of the lesson questions. Wrong options were rewritten so that the longest one no longer gives the answer away.
- Library: Add paper and Add book take PDF files, several at once. Title, authors, year, journal, DOI or ISBN, pages and abstract are filled in from the file and from open catalogues, and you can correct them before saving.
- Android: new versions are offered inside the app and install over the old one, so nothing is deleted. Install this version once by hand, over the installed app, and sign in under Settings.

## 0.13.0 — one library on every device
- Sync between phone, tablet, iPad and laptop: lesson progress, papers with their PDFs, notes, highlights, PhD plan, quiz results and reading positions. Sign in under Settings on each device. What is already on a device is kept and added.
- Works offline: edits are kept and sync later. If two devices changed the same notes, both versions are kept.
- Ready to run as a private website for the laptop and iPad.

## 0.12.0 — an Academy of security, with the book at its side
- The app now revolves around the Academy: home, menu, labs, quizzes and search start from its lessons. The book is a reference beside it.
- 28 new video lessons in six new modules: Security foundations (passwords, passkeys, biometrics, sessions, authorization, software holes, a whole breach), Trusted hardware (TPM, HSM, secure elements, TEEs, attestation), Secure SoC, Reverse engineering and IP protection, Attacks on real devices, and a closing module on AI attacks and the defence against them. 67 lessons in 16 modules.
- Every new lesson has a worked example, and links to its papers and standards.
- Module review: three attacks with their solutions step by step, then all questions of the module.
- Put it all together: eight case studies of real incidents, four products to protect, a security test plan with 20 test cases, and a final exam.
- 19 new labs, from password cracking to flipping one bit in a model's weight.

## 0.11.0 — the whole Academy, and a Mac app
- All 39 Academy lessons are ready: 3 hours 18 minutes of animated video covering the nine chapters, each with quick checks, a five-question quiz and links to its labs and book sections.
- Clearer narration: a real pause after every sentence and a longer one between topics. Every line is checked by speech recognition, and lines that were unclear or ran together were recorded again.
- macOS app (Apple silicon and Intel) with the same features. API keys are encrypted with the Mac's Keychain; news, papers and Zotero work without a browser's restrictions.
- Academy page: continue where you stopped, or see what to watch next.
- A2 analog Trojan lab: with the old default settings the Trojan never fired, even for the attacker. It now follows the book's model and numbers.

## 0.10.0 — Academy (pilot)
- New Academy section next to the book: 10 modules and 39 planned video lessons covering all nine chapters. Two are ready: "Reading a key from a power trace" (3.2) and "The arbiter PUF, a race inside the chip" (5.1).
- Lessons are motion graphics drawn on the device in sync with an Egyptian Arabic voice-over with English terms. The correlation attack, the PUF race and the t-test are real simulations, not drawings.
- Player: play, seek, speed, English or Arabic captions, full screen (turns sideways on a phone), and it resumes where you stopped. Works offline.
- Optional quick checks inside the video, a five-question quiz after it, and links to the matching labs and book sections. Academy progress is part of the full backup.

## 0.9.0 — research workflow
- Add papers by DOI, arXiv id, IACR ePrint or any article link: metadata from Crossref, DataCite, OpenAlex, arXiv or the publisher page, and the open-access PDF is downloaded when one exists.
- Share to the app from Chrome, Gmail, Files or Drive ("Add to library"): links, DOIs and PDFs. Shared PDFs are read for their DOI/arXiv id to fill the metadata.
- Duplicate check by DOI, arXiv id and title, with "attach PDF to the existing item".
- Collections (a paper can be in several), structured reading notes (Problem / Method / Results / Limitations / My idea) next to free notes.
- Export BibTeX or RIS for the whole library, a collection or a selection; two-way metadata sync with Zotero.
- Full-text index of every PDF on the device; search inside PDFs from the library, jump to the page with the match highlighted.
- Global search (header, Ctrl K): book, labs, library, notes, highlights and PDF text.
- Highlights in four colours and notes on any selected text in the book and in PDFs; "Ask AI" on a selection.
- Assistant: one saved chat per paper, comparison or chapter; preset prompts (summary, novelty, critique, threat model, equations, quiz); answers cite pages and sections as tappable links; the most relevant pages of long PDFs are sent; compare up to five papers; "Draft my notes" fills the structured notes.
- Gemini free tier: automatic retry after a rate limit, fallback to Flash-Lite, and a clear message when the daily quota is used up.
- News "For you" ranking from your keywords, collections, papers and PhD plan, with the matched terms shown; AI summaries say what they are based on.

## 0.8.0 — foundations
- News refreshes on the phone itself every 6 hours (no reinstall needed) and is kept for offline reading. New / Unread / Saved filters; YouTube talks.
- Library: add books and papers from the phone or Google Drive (the Android file picker), read them in a full-screen reader, ask the AI about them.
- PDF reader: only visible pages are drawn (long books stay light), pinch and button zoom, selectable text, search inside the document, reopens at the last page.
- Book: reading mode without app chrome, text size / line spacing / serif, contents sheet on phones, resumes exactly where you stopped. Superscripts, subscripts and code-listing indentation restored from the PDF.
- Home is a daily dashboard: continue reading, next PhD task, new papers.
- Choose your four bottom tabs in Settings.
- Full backup to one .zip, including every PDF; restore from it.
- Updates install over the previous version and keep your data (fixed signing key).
- API keys stored with the Android Keystore instead of plain storage.
- Android back button closes sheets and dialogs first; landscape layout.

## 0.7 and earlier
- Interactive book with 143 figures, 45 labs, quizzes, library, PhD tracker, news feed, home-screen widget, brown theme, page-aware assistant.
