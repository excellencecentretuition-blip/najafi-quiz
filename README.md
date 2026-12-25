# Najafi Quiz Prep (نجفی بین المدارس کوئز)

Urdu PWA to prepare children (11–14) for the Najafi weekly Diniyat class inter-madrasa quiz on Imam 'Ali al-Naqi (AS) and Imam Hasan al-'Askari (AS).

- Open `index.html` through any static server (or Cloudflare Pages). No build step, no backend.
- Content: `data/learn.js` (stories, profiles, timeline, hadith), `data/questions.js` (book question bank) and `data/masumeen.js` (14 Ma'sumeen + shrines; generated: edit `tools/build-masumeen.js` and run `node tools/build-masumeen.js`).
- Pictures: drop PNGs into `images/stories/` and JPGs into `images/shrines/` using the names in `PLAN.md` (e.g. `najaf-1.jpg`, `najaf-2.jpg`). Missing pictures show a styled placeholder; the picture round uses only places that have a photo.
- Competition keys: team buzzers **A / S / D**.
- After changing files, bump `VERSION` in `sw.js` so phones pick up the update.

See `PLAN.md` for decisions, batches and handover notes.
