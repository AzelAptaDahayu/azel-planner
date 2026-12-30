# Azel's Study Planner

A pastel study planner that works on laptop, phone and iPad: timetable with schedule changes and free-time ideas, to-do list, course folders with flashcards, calendar, IELTS practice with Pita (an AI tutor), vocabulary cards and review, Duolingo-style Grammar and Math courses, chess against Pita, focus timer, and money pockets.

## Using it

Open the GitHub Pages link, then add it to your home screen:

- **iPhone / iPad:** Safari → Share → Add to Home Screen
- **Android:** Chrome → ⋮ → Add to Home screen / Install app
- **Laptop:** Chrome or Edge → install icon in the address bar

Open your private planner link once on each device. Or, on a device that already has it, tap **Sync** and scan the QR code with the new device.

## How data is kept

- Data syncs through a Firebase Firestore project, under a long secret planner code.
- The Firebase rules accept only that one code, so nobody else can read the data or make their own planner there.
- The code lives only on your devices and in your private link. Keep that link private.
- The app also works offline; changes sync when the internet comes back.
- **Sync → Download backup** saves everything as a JSON file.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The main page: Today, to-dos, courses, calendar, focus, money. Holds both looks (new: Pita's room, old: classic) |
| `room.js`, `room.css` | The new look (Dec 2026): 15 menus in 5 places, Pita's room and garden on Today, habits, bedtime screen. Each device can go back to the old look in More, or in Devices & sync |
| `art/` | 3D pictures made in Blender: Pita's body per mood, her room in 4 lights, the garden, icons, the Lomba offices (`of-...`). The scripts that make them are in `art/src` |
| `manifest.webmanifest`, `*.png` | Home-screen name and icons |
| `sw.js` | Lets the app open without internet |
| `ielts.js`, `pita.js` | IELTS menu and Pita, the animated tutor |
| `vocab.js` | Vocabulary menu (word cards, "Say it better") and the review: every word climbs a ladder, use it in your own sentence first, then fill the gap, from memory, right form, answer a question, and only then the harder quizzes. 5 words a day |
| `useit.js` | "Use it": one word, one sentence of your own, said or typed, checked by Pita. Also the word families, the "which form fits?" questions and the 13 Word endings lessons |
| `families.js` | Word families (157 families, 468 words) with the ending marked, Indonesian meaning and a sentence that only fits that form, plus the list of endings |
| `learn.js` | Lesson engine for Grammar and Math (path, strict practice, unit tests) |
| `grammar.js`, `writing.js`, `math.js` | Grammar, Academic Writing and Math courses |
| `pitachess.js` | Chess against Pita |
| `present.js` | Present: memorise a talk by typing the gaps, then saying each sentence (speech check) |
| `followups.js` | Emails: Pita watches your starred Gmail (read-only) and pops up when a guest needs you |
| `office.js` | The Lomba offices in 3D for the new look: one big square room per office, seen from the front. Workers, desks, team, sofa and cabinets are placed from the Lomba data, so any number fits. 3 desks in a row on phone and upright iPad, 5 on wide screens, day and evening light |
| `lomba.js` | Lomba: 7-floor office building (Lomba, Karier, Kuliah, UKM, Kandui, Beasiswa, Cuan; drawn in 3D by `office.js`, in pixel art in the old look), competition tracker table, task cards with AI Editor, Reviewer and Bos (same Gemini key as Pita), and Lemari Sertifikat. Certificate files are stored in the `certfiles` collection |
| `daily.js` | Today's English mission: 3 academic words a day (see it, use it in a sentence, short test), 5 words of review, speaking with Pita using the words, one lesson; Chess locks until done |
| `practice.js` | Practise feedback: say the band 9 answer, type the band 9 paragraph, redo wrong Reading/Listening questions, shadow the Listening recording |
| `wordtap.js` | Tap any English word (IELTS, daily mission, practice, Grammar, Writing): Indonesian meaning, word class, pronunciation, translate the sentence, + Add to My words |
| `reminders.js` | Reminders with sound on phone and iPad: Pita push notifications through push-worker.js, and optionally fills a "Pita 🎀 Reminders" Google calendar (to-dos, classes, events, lomba deadlines, English mission, alarms) and pops up Pita while the app is open |
| `push-worker.js` | Pita's tiny push server for Cloudflare Workers (free plan). Paste it into a Worker, bind a KV namespace as `KV`, add a cron trigger `* * * * *`. No secrets inside |
| `chesslib.js` | Chess rules ([chess.js](https://github.com/jhlywa/chess.js), BSD-2-Clause) |
| `qrcode.js` | QR code for connecting another device ([qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), MIT) |
| `firestore.rules` | Firebase security rules (paste into Firestore → Rules) |
