# Najafi Quiz Prep App — Plan and handover

App to prepare children (ages 11–14) for the **Najafi weekly Diniyat class inter-madrasa quiz** (بین المدارس کوئز مقابلہ), topic: Imam 'Ali al-Naqi (AS) and Imam Hasan al-'Askari (AS). Quiz date: January 2027.

Sources in this repo:
- `source/quiz-rules.pdf` — rules (2 pages)
- `source/imam-naqi-askari-book.pdf` — the set course (51 pages; Imam Naqi pp. 1–25, Imam 'Askari pp. 26–51)
- The PDF text layer is broken (Urdu font). Read pages as images (`pdftoppm -r 80`), then type text fresh.

## Decisions (from the owner)
- **Language:** all Urdu (RTL, Nastaliq font such as Noto Nastaliq Urdu).
- **Honorifics in Urdu:** ﷺ after the Prophet, ؑ after the 14 Ma'sumeen / Imams, سلام اللہ علیہا for Bibi Fatima, Zainab, Masooma etc., رضی اللہ عنہ for companions. Shi'a usage (no honorific for the caliphs or enemies).
- **The book's answer is always the accepted one.** Do not mark book content as wrong anywhere.
- Children learn **both** birth dates of Imam Naqi (AS): 15 ذی الحجہ 212ھ and 5 رجب 214ھ.
- **Titles:** accept every title from both the book's table and its text (all verified as genuine).
  - Imam Naqi (AS): نقی، نجیب، مرتضیٰ، ہادی، امین، ناصح، متوکل، عسکری. Trick fact: the Imam did not allow "Mutawakkil" to be used, because of the caliph.
  - Imam 'Askari (AS): عسکری، صامت، ہادی، رفیق، زکی، نقی، سراج، خالص، ابن الرضا.
- جناب حدیثہ خاتون: wife of Imam Naqi (AS) and mother of Imam 'Askari (AS). Ask about her both ways.
- MCQs: the correct option must **never** be the longest. Keep options parallel in length.
- UI/UX must be great: clean and uncluttered, child-friendly, green and gold theme like the rules sheet.
- Hosting: this GitHub repo, then Cloudflare Pages (to set up later). A static PWA, no backend.

## Quiz format (from the rules)
3 students per madrasa, 3 rounds. Only answers that match the course are accepted. The judge is final. No phones.
1. **Envelope round:** 4 questions from the chosen envelope. Start answering within 15 s, finish within 30 s.
2. **Buzzer round (GK + course):**
   - a) **Pictures:** shrines and famous places. The first to buzz must start within 5 s. A wrong or late answer gets **negative marking** and the question is discarded (no rebound).
   - b) **Hints (کسوٹی):** personalities, duas, ziyarat. Hints come one by one, and **no buzz before hint 2**. Correct answer: marks by hint number (2nd highest, then 3rd, then 4th). Wrong or late: negative marks on the same scale, that school is out of the question, and the others can still buzz.
3. **Rapid fire:** 60 s, as many as possible, "pass" moves to the next question.

## App modes
- **Learn:** story cards for each section (Urdu text + picture), timeline 212→260ھ, who's-who deck, the hadith of both Imams.
- **Practice:** one mode per round, with the real timers and scoring (including negative marks and buzz-lock until hint 2).
- **Competition mode:** one screen or projector, 3 teams buzzing on keys A / S / D, automatic scoreboard.
- **Progress:** weak items come back more often (localStorage).
- Spoken answers in rounds 1 and 3: show the question and timer, then reveal the model answer, and the teacher/self marks ✓/✗.

## Batches
1. **Book question bank + full app** (all modes). ✅ DONE (26 Dec 2026) — see «Batch 1 status» below.
2. **14 Ma'sumeen basic facts + shrines/graveyards picture round.** ✅ DONE (26 Dec 2026) — see «Batch 2 status» below. Photos still to be added by the owner.  First 17 photos added (see «Photos batch»).
3. **Duas and ziyarat hint cards.** ✅ DONE (26 Dec 2026) — see «Batch 3 status» below.
4. **Companions of the Prophet ﷺ + other personalities.** ✅ DONE (26 Dec 2026) — see «Batch 4 status» below.

### GK scope given by the owner (batches 2–4)
- Shrines and graveyards: the shrines of all 11 Imams, Jannat al-Mu'alla, Jannat al-Baqi', Wadi al-Salam, Masjid Sahla, Jamkaran, Masjid Kufa, Bibi Zainab, Bibi Sakina, Bibi Masooma (Qum).
- Duas and ziyarat: Mujeer, Tawassul, Kumail, Nudba, Samaat, Jawshan Kabeer, Jawshan Sagheer, Iftitah, Alqama, Hadith-e-Kisa, Ahad, Faraj, Ghareeq, Hifz-e-Iman, Mashlool, Noor, Sabah, Sanamay Quraish, Makarim al-Akhlaq, Ziyarat Aal-e-Yaseen, Arba'een, Ashura, Waritha, Nahiya, Jami'a Kabeera, Jami'a Sagheera, Ameenullah, Munajat Ameer al-Mu'mineen.
- Prominent companions of the Prophet ﷺ, and the other Imams (Shi'a view).

### Shrine photo file names (owner supplies 2–3 real photos each; never AI images)
madina, baqi, najaf, karbala-husain, karbala-abbas, kazmain, mashhad, samarra, sardab, mualla, wadi-salam, kufa, sahla, jamkaran, zainab, sakina, masooma → `images/shrines/<name>-1.jpg`, `-2.jpg` …

### Story image file names (owner makes them in Gemini → `images/stories/<name>.png`)
splash, icon-envelope, icon-buzzer, icon-hints, icon-rapid, icon-learn,
naqi-birth, naqi-teacher, naqi-yahya-madina, naqi-house-search, naqi-lions, naqi-donkey, naqi-mountain, naqi-curtain, naqi-tailor, naqi-hailstorm, naqi-prison-saqr, naqi-generosity, naqi-glass, naqi-walking,
askari-well, askari-bahlul, askari-army, askari-travellers, askari-prison-isa, askari-sticks, askari-footprints, askari-pen, askari-mule, askari-rain, askari-kindi, askari-horse, askari-messenger, askari-funeral, map.
The app must work without images: show a styled placeholder when a file is missing.

## Book key facts (quick reference; the book is the authority)
**Imam Naqi (AS):** کنیت ابوالحسن (ثالث)؛ والد امام محمد تقیؑ؛ والدہ جناب سمانہ مغربیہ ("سیدہ ام الفضل")؛ ولادت صریا، مدینہ؛ عمر 42 سال؛ امامت 34 سال؛ رہائش مدینہ، عسکر، سر من رائے (سامرا)؛ زوجہ جناب حدیثہ خاتون؛ اولاد امام حسن عسکریؑ، محمد، حسین، جعفر، علیّہ؛ شہادت 3 رجب 254ھ (پیر)؛ قاتل معتز ابن متوکل؛ مدفن سامرا۔ Age 6 or 7 at his father's death. Mutawakkil became caliph in 232ھ, desecrated the grave of Imam Husayn ؑ in 236ھ, and turned against the Imam in 234ھ. Yahya ibn Harthama came with 300 men; the house search found only the Qur'an and dua books; 80 died in the hailstorm; Muhammad ibn Faraj was in prison 8 years; 30,000 dirhams were given to each of three people; the order to walk came 3–4 days before Mutawakkil was killed.
**Imam 'Askari (AS):** کنیت ابومحمد؛ ولادت 10 ربیع الثانی 232ھ، جمعہ، مدینہ؛ والدہ جناب حدیثہ خاتون؛ زوجہ بی بی نرجس خاتون؛ اولاد امام زمانہؑ (only child)؛ عمر 28؛ امامت 6؛ named successor at 4 months؛ went to Samarra at about 4 years (236ھ)؛ poisoned 1 ربیع الاول، شہادت 8 ربیع الاول 260ھ (جمعہ، صبح)؛ قاتل معتمد عباسی؛ مدفن سامرا۔ The caliph's army: 90,000; 'Isa ibn Sabih: 65 years old; the 'Alawi got 50 + 50 dinars; the Hamadani's bequest was 4,000 dinars; Abu al-Adyan: 15 days; the funeral prayer was led by Imam Mahdi ؑ; Ishaq al-Kindi burnt "تناقض القرآن".
Each Imam has 5 hadith at the end of his section (good for rapid fire). The "hadith of the days" (pp. 15) maps each Imam to a day of the week (good for hint cards).

## Batch 1 status (done 26 Dec 2026)
**Files:** `index.html`, `css/app.css`, `js/app.js`, `data/learn.js`, `data/questions.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/` (Noto Nastaliq Urdu, OFL).

**Bank (326 items):** 68 envelope questions (`e1–e68`), 130 rapid-fire (`r1–r130`), 32 hint cards (`h1–h32`, 4 hints each, hardest first), 96 MCQs (`m1–m96`). Plus 38 story cards, 2 profile tables, timeline (9 events), 10 hadith, the hadith of the days, the 8 qualities of the Shi'a of 'Ali (AS).
- MCQ check: the correct option is never longer than every wrong option (checked by script; ties allowed).
- Every item has `imam: naqi | askari | both`, so practice can be filtered by Imam.

**App modes:**
- Learn: stories (by Imam, prev/next), both profiles, timeline, who's-who (hint-card people), hadith, hadith of the days, Shi'a qualities.
- Practice: envelope (4 q, 15 s start + 30 s answer, model answer, self ✓/✗), pictures (placeholder until Batch 2), hints (buzz locked until hint 2; after buzz, 5 s and 4 choices; +15/+10/+5, same negative), rapid fire (60 s, pass), MCQ test (10), review weak items.
- Competition: 3 teams, names editable, keys A/S/D or on-screen buzzers, projector mode; envelopes 1–17 (fixed per competition, used ones greyed); hints with judge ✓/✗, negative marks and lock-out; rapid fire per team with optional answer display. Points editable (rules give no marks; defaults: envelope 10, rapid 5, hints 15/10/5).
- Progress: stats in localStorage; weak items come back more often in every mode.

**Content choices to know:**
- Ladies' honorific: سلام اللہ علیہا used for جناب سمانہ، جناب حدیثہ، بی بی نرجس (and Fatima, Zainab).
- Book spellings kept: «قصرِ صربا» (Junaydi's palace), «سلیمہ الکاتب», «جعفر» at the funeral (book: جعفر تواب).
- Book order kept: Musta'in deposed and Mu'tazz enthroned (Imam 'Askari's "three days" story).

**Next for Batch 2:** owner adds shrine photos to `images/shrines/<name>-1.jpg`…; then build the picture round (practice + competition, +10/−5 defaults already in `comp.pts.picOk/picNo`) and 14 Ma'sumeen facts.


## Batch 2 status (done 26 Dec 2026)
**New/changed files:** `data/masumeen.js` (generated), `tools/build-masumeen.js` (the facts + generator), `js/app.js`, `css/app.css`, `index.html`, `sw.js` (`nq-v3`).
- To change a 14 Ma'sumeen fact: edit `tools/build-masumeen.js`, run `node tools/build-masumeen.js`, commit both files. Never edit `data/masumeen.js` by hand.

**Bank added (314 items, all `imam: "m14"`):** 47 envelope (`me1–me47`), 160 rapid-fire (`mr1–mr160`), 12 hint cards (`mh1–mh12`), 95 MCQs (`mm1–mm95`). Plus 14 profile tables (`LEARN.masumeen`) and 17 places (`BANK.shrines`).
- Imam Naqi (AS) and Imam 'Askari (AS) get profile tables only; their questions stay in the book bank (Batch 1).
- MCQ rule checked by the script: the right option is always shorter than at least one wrong option; no duplicate options. 3 MCQs are skipped by the script for this reason (Prophet's birth date, kunyas of Imam Kazim and Imam Rida); they are still in rapid fire.
- Kunya MCQs never offer a kunya the person also has (e.g. ابوالحسن for Imam Sajjad). No killer questions for the Prophet ﷺ, Bibi Fatima or Imam Mahdi (AS). Bibi Fatima: table shows «گھر پر حملے میں لگنے والے زخم» as the cause, no name; burial «قبر پوشیدہ ہے».
- Imam Taqi's killer is written «معتصم عباسی (امامؑ کی زوجہ کے ذریعے زہر)» on purpose, to avoid the name «ام الفضل», which the book uses for Imam Naqi's mother.

**App changes:**
- Practice filter now has 4 options: سب / امام نقیؑ / امام عسکریؑ / ۱۴ معصومینؑ (`prefs.imam = "m14"`).
- Learn: «چودہ معصومینؑ» (list + profile page each, prev/next) and «مزارات اور مقامات» (17 places, photo when present, who is buried there).
- Picture round 2a, practice: up to 8 places; buzz → 5 s → 4 choices; +10 right, −5 wrong or late, «پاس» = 0. Choices never have the right answer longest.
- Picture round 2a, competition: keys A/S/D, first buzz gets 5 s, judge ✓ (+picOk) or ✗ wrong/late (−picNo), then the picture is closed (no rebound). «کسی نے بزر نہیں دبایا» skips it. Used pictures are remembered (`comp.usedPics`). Points editable in settings (defaults 10 / 5).
- Competition setting «چودہ معصومینؑ کے سوالات بھی شامل کریں» (`comp.withM14`, default on) for envelope, hints and rapid fire. Changing it resets used envelopes.
- Hint-card buzz choices now come from the same group (book or 14 Ma'sumeen), no duplicate names, right answer never longest.
- Progress: «تصاویر» row, and «حصے کے حساب سے» shows book Imams and 14 Ma'sumeen.

**How the photos are found:** the app tries `images/shrines/<name>-1.jpg` (also `.jpeg`, `.JPG`, `.png`), then `-2`, `-3` … up to 6, and uses only places that have a photo. No list to update: just upload the files. If no photo exists, the round shows «تصاویر ابھی شامل نہیں ہوئیں» with a teacher note listing the file names. A few seconds after the app opens it looks for the photos in the background, so they are saved for offline use.

**Facts for the owner to check** are listed in the Batch 2 hand-over message (dates with more than one narration, honorifics for Hazrat Abdullah, Abd al-Muttalib, Hazrat Abbas and Muslim ibn Aqeel, kunya of Imam Sajjad, Bibi Sakina / Ruqayya, Masjid Sahla night).

**Batch 3 done** (see below). Owner: upload shrine photos.

## Update after Batch 2 (26 Dec 2026): bigger text + read aloud
- **Text size:** all font sizes use `--fs` (default 1.15 = "بڑے"). The «آ» button in the top bar cycles عام / بڑے / بہت بڑے (`prefs.fs`). Darker ink and muted colours, a little more line height.
- **Read aloud:** 🔊 buttons use the browser's own voice (Web Speech API, `ur-PK` voice when the device has one). On questions, answers, MCQs (question + options), each hint, stories, profile tables, timeline, hadith, people, shrines; competition envelope, hints and rapid fire too. Tap again to stop.
  - Before speaking, ؑ → «علیہ السلام», ﷺ/ؐ → «صلی اللہ علیہ وآلہ وسلم», «ھ» after a number → «ہجری».
  - Progress → ترتیبات: «مشق میں سوال خود بخود پڑھے جائیں» (`prefs.autoRead`, off by default), speed آہستہ/درمیانی/تیز (`prefs.rate`), and a test button.
  - If the device has no Urdu voice, a message suggests Chrome on Android or Microsoft Edge on a computer. iPhones usually have no Urdu voice.
- `sw.js` → `nq-v4`.

## Batch 3 status (done 26 Dec 2026): duas and ziyarat
**New/changed files:** `data/duas.js` (generated), `tools/build-duas.js` (the facts + generator), `js/app.js`, `css/app.css`, `index.html`, `sw.js` (`nq-v5`).
- To change a dua fact: edit `tools/build-duas.js`, run `node tools/build-duas.js`, commit both files. Never edit `data/duas.js` by hand.

**Content (28 items, all `imam: "dua"`):** the 28 duas/ziyarat from the GK scope. Each has: who taught/narrated it, when it is recited (`whenS` short + `whenFull`), what it is about, the opening line (Arabic `open` + Urdu `openUr`; short well-known opening only, never a long passage), optional note, and 1–6 extra facts.
- Honorifics as in Batch 2 (ؑ, ﷺ, سلام اللہ علیہا, رضی اللہ عنہ for companions and the four deputies); the script refuses Latin "(AS)/(RA)/(pbuh)".
- Names used: دعائے حفظِ ایمان = «اَللّٰهُمَّ عَرِّفْنِي نَفْسَكَ» (Zurara's dua for the ghayba; note says it is also called دعائے زمانۂ غیبت / دعائے معرفت). دعائے فرج = «إِلٰهِي عَظُمَ الْبَلَاءُ». دعائے علقمہ = Safwan's dua after Ziyarat 'Ashura. جامعہ صغیرہ = the one from Imam Rida (AS) «اَلسَّلَامُ عَلَى أَوْلِيَاءِ اللهِ».

**Bank added:** 40 envelope (`de1–de40`), 248 rapid-fire (`dr1–dr248`), 28 hint cards (`dh1–dh28`, 4 hints hardest first: narrator/Imam → when → about → opening words with meaning), 86 MCQs (`dm1–dm86`). Plus `LEARN.duas` (28 entries).
- MCQ rule checked by the script: 83 MCQs have a wrong option strictly longer than the right one; 3 (ziyarat-name MCQs where all names are the same length) have an equal-length wrong option, so the key is still never the single longest. Two MCQs are skipped for lack of good distractors (they stay in rapid fire). "When" MCQs are only made where the answer is not ambiguous (`whenMcq:false` on the rest).

**App changes:**
- Learn → «دعائیں اور زیارات» (`#/learn/duas`): grouped دعائیں / زیارتیں / مناجات / حدیث; detail page (`#/learn/dua/<id>`) with the opening line card (Arabic + meaning), the three hint rows, note, "یاد رکھنے کی باتیں", prev/next, 🔊 on all of it. «کون کون ہے؟» no longer lists dua cards.
- Practice filter now has 5 options: سب / امام نقیؑ / امام عسکریؑ / ۱۴ معصومینؑ / دعائیں (`prefs.imam = "dua"`). Hint cards for duas say «میں کون سی دعا یا زیارت ہوں؟»; buzz choices come from the same group (`grp()`: book / m14 / dua).
- Competition: new setting «دعاؤں اور زیارات کے سوالات بھی شامل کریں» (`comp.withDua`, default on) for envelope, hints and rapid fire. Changing it resets used envelopes.
- Progress → «حصے کے حساب سے» now shows 4 cards (incl. دعائیں اور زیارات).

**Facts for the owner to check** are listed in the Batch 3 hand-over message (name of دعائے حفظِ ایمان, جوشن صغیر story with caliph Hadi, دعائے صباح handwriting note, دعائے مشلول narrated by Imam Husayn (AS), دعائے سمات via the second deputy, Hadith-e-Kisa "Thursday" custom, مناجات in Masjid Kufa).

**Batch 4 done** (see below). Owner: upload shrine photos.

## Hosting (26 Dec 2026)
Owner chose GitHub Pages: repo made public, Pages from branch `main`, folder `/ (root)`. Live link: https://excellencecentretuition-blip.github.io/najafi-quiz/
The book PDF stays in `source/` for now. **When the app is finished, remove `source/imam-naqi-askari-book.pdf` from the files AND from git history** (git filter-repo + force push, with the owner's go-ahead), because the repo is public.

## Batch 4 status (done 26 Dec 2026): companions and other personalities
**New/changed files:** `data/people.js` (generated), `tools/build-people.js` (the facts + generator), `js/app.js`, `css/app.css`, `index.html`, `sw.js` (`nq-v6`).
- To change a fact: edit `tools/build-people.js`, run `node tools/build-people.js`, commit both files. Never edit `data/people.js` by hand.

**Content (32 people, all `imam: "sahaba"`), in 7 groups:**
- صحابۂ رسول ﷺ: سلمان فارسی، ابوذر، مقداد، عمار، بلال، جابر انصاری
- رسول اللہ ﷺ کا گھرانا: حضرت ابوطالبؑ، حمزہ، جعفر طیار، بی بی خدیجہ، فاطمہ بنت اسد
- کربلا اور کوفہ: بی بی زینب، حضرت عباسؑ، علی اکبر، قاسم بن حسن، حُر، حبیب ابن مظاہر، مسلم بن عقیلؑ
- اصحابِ امام علیؑ: مالک اشتر، کمیل، میثم تمّار، حُجر بن عدی
- اصحابِ ائمہؑ: صفوان جمّال، زرارہ، ہشام بن حکم
- امام زمانہؑ کے چار نائب: عثمان بن سعید، محمد بن عثمان، حسین بن روح، علی بن محمد سمری
- خواتینِ اہلِ بیتؑ: بی بی معصومہ، بی بی نرجس، جناب حدیثہ خاتون (the book bank also has cards for حدیثہ، نرجس and عثمان بن سعید; these new cards are general-knowledge ones)
Each person: name with honorific, optional title (`t`), short summary, 4 hints hardest first, facts, optional `flag` note (where narrations differ).

**Honorifics used:** ؑ for حضرت ابوطالبؑ، حضرت عباس علمدارؑ، جناب مسلم بن عقیلؑ (same as Batch 2); سلام اللہ علیہا for the ladies; رضی اللہ عنہ for companions, حمزہ، جعفر، علی اکبر، قاسم (owner's usage for 'Ali al-Akbar). No honorific for enemies/caliphs — the script refuses an honorific after معاویہ، یزید، ابنِ زیاد، شمر، حجاج، ہارون، ابوجہل، وحشی etc., and refuses Latin "(AS)/(RA)" and «ؓ».

**Bank added:** 44 envelope (`pe1–pe44`), 151 rapid fire (`pr1–pr151`), 32 hint cards (`ph1–ph32`), 109 MCQs (`pm1–pm109`). Plus `LEARN.people` and `LEARN.peopleGroups`.
- Script checks: the person's own name never appears in any of their hints; MCQ key never the longest (103 have a strictly longer wrong option, 6 have an equal-length one); no duplicate options; ladies' MCQs offer only ladies.

**App changes:**
- Learn → «صحابہ اور شخصیات» (`#/learn/sahaba`, grouped) and a page per person (`#/learn/person/<id>`): summary card, 4 hints, note, facts, prev/next, 🔊 on everything. Home page row too.
- «کون کون ہے؟» now has a filter: سب / کتاب / ۱۴ معصومینؑ / شخصیات.
- Practice filter: 6 options (… / شخصیات, `prefs.imam = "sahaba"`); hint buzz choices come from the same group.
- Competition: «صحابہ اور شخصیات کے سوالات بھی شامل کریں» (`comp.withSahaba`, default on).
- Progress → «حصے کے حساب سے» has 5 cards.

**Facts for the owner to check** are listed in the Batch 4 hand-over message.

## Photos batch (26 Dec 2026): first shrine photos added
**17 real photos for 11 places** in `images/shrines/`: baqi (2), najaf (1), karbala-husain (1), karbala-abbas (2), kazmain (1), mashhad (1), kufa (2), sahla (1), jamkaran (1), zainab (3), masooma (2). The `-1` photo is the one shown on the Learn page; the picture round picks any of a place's photos at random.
- The photos the owner sent were already small (150–740 px wide, 6–60 KB), so the JPGs were copied unchanged (re-saving would only lose quality). The one WebP (karbala-abbas-1) was saved as JPG. najaf-1 was cropped to remove the word "NAJAF" and a watermark printed on it, because that would give the answer away.
- Low resolution (look soft on big screens or the projector; replace with larger ones when possible): karbala-husain-1, kazmain-1, mashhad-1, baqi-2, kufa-2 (about 250–300 px wide).
- Some photos show Arabic greetings on the shrine (e.g. «یا زینب الکبریٰ» on zainab-3, «یابن امیر المؤمنین» on karbala-abbas-2). They are real photos, so they were kept as they are.
- Learn page cards now crop from the upper part of the photo (`object-position: 50% 30%`) so domes of tall photos are not cut off. `sw.js` → `nq-v7`.
- Tested in a phone-size browser: Learn «مزارات اور مقامات» shows 11 photos, practice and competition picture rounds show photos, and all 17 photos work offline after the first visit.

**Still no photo:** madina, samarra, sardab, mualla, wadi-salam, sakina (these places are left out of the picture round until a photo is added).
**Story pictures:** none added yet — all 41 names in «Story image file names» are still missing; the app shows its styled placeholders.

## Font fix (26 Dec 2026)
Normal-weight Urdu text (MCQ choices, pills, body text) was showing in a system fallback font, because the Latin `@font-face` used `font-weight: 400 700`, which stopped Chrome from using `nastaliq-400.woff2`. Now there is one Latin rule per weight (400 and 700), and all text is Nastaliq. MCQ/buzz choices are slightly bigger (21px × `--fs`). `sw.js` → `nq-v8`.

## Read-aloud upgrade (28 Dec 2026): speed, word highlight, tap to read
**Files:** `js/app.js` (new read-aloud engine, replaces the old `tts` block), `css/app.css`, `sw.js` → `nq-v9`. No new files.
- **Speaker:** every 🔊 is `span.saygrp` (just the speaker now). Speed is set in the floating player (below) or in Settings (0.75× / 1× / 1.25×, saved in `prefs.rate`; old values 0.75/0.9/1.05 were moved to 0.75/1/1.25). Changing speed while speaking carries on from the current word.
- **Floating player** (added the same day, owner's request, like the Excellence app's player): appears whenever reading starts (speaker, tap-a-word or auto-read), fixed at the bottom-left on a computer and across the bottom on a phone. Shows the page title + «جملہ 2 / 6», the current sentence (2 lines), → back (start of this sentence; tap again for the previous one), play/pause (pause remembers the word; resume carries on from it), ← next sentence, ⚙ speed (آہستہ / عام / تیز), ✕ close, and a progress bar. Hides when reading ends or the page changes. While it shows, the page gets extra bottom space and the highlighted word is kept above it. `sw.js` → `nq-v10`.
- **Word highlight:** text in `#app` is split into word spans (`.w`) by a MutationObserver (skips buttons' own speaker group, inputs, timers, `.num`, pictures). Each speaker's `data-say` text is matched to the words near it with a longest-common-subsequence match, so composed texts (e.g. MCQ question + options, "امام … نے فرمایا") still light the right words; words not on the page (labels like «ا،») just show no highlight. The current word gets `.hl` (gold) and the page scrolls to keep it in view.
- **Timing:** if the voice sends word "boundary" events, those drive the highlight (exact). Otherwise the text is spoken in short phrases (≤ 12 words, split at ۔ ، etc.); each phrase's start/end events re-anchor the highlight, and inside a phrase the word is estimated from letter counts and pauses. The speaking speed is learnt from how long earlier phrases really took, per voice and per speed (`localStorage nq_ttscal`). Whether the voice gives word timings is remembered per voice (`nq_ttsb`); Settings shows which method this device uses («✓ … بالکل ساتھ ساتھ» or «… اندازے سے»).
- **Tap to read:** a word that some speaker reads (`.w.tw`) is tappable: reading starts from that word, using the most specific speaker that covers it. On a computer, hovering shows a light green box. Words inside buttons, links, MCQ choices and buzzers are never tappable (so tapping an option still answers). A one-time toast tells the child about it.
- **Tested** (headless Chrome, phone size, with a simulated Urdu voice): with word timings: 100% exact at all three speeds; without word timings (fallback, with ±25% random variation per word): 64–85% exact word, 97–100% within one word, never more than 2 words off on stories; whole-page reads 87–100% within one word. Works offline (nq-v9 cache). Not yet tested on a real Android phone with Google's Urdu voice: owner to check Settings → «آواز آزمائیں» card, which says which method the phone uses.
- `window.__nqTts` is exposed for testing only.
- **Edge fix (28 Dec):** Edge's Urdu voices are online ("Microsoft Asad / Uzma Online (Natural) - Urdu (Pakistan)") and can take a few seconds to start; the old 2.5 s check stopped them and wrongly said "no Urdu voice". Now: the app waits for the voice list to load (max 2.5 s) before choosing; prefers ur-PK natural voices; never cuts off a voice that exists (shows «آواز شروع ہو رہی ہے…» after 4 s, gives up only after 15 s with an "check internet" message); the "no Urdu voice" message shows only when the device really has none (and in Edge it says the voice needs internet); speech queued right after cancel waits 120 ms (Edge/Chrome can drop it). `sw.js` → `nq-v11`.
- **Small standing alif (28 Dec):** the voice skipped words like «یحییٰ», «موسیٰ», «عیسیٰ», «کبریٰ» (about 250 in the data). For speech only, Urdu words (no other vowel marks) now say ٰ as a plain alif (یحییٰ → یحیا, رحمٰن → رحمان, یٰسین → یاسین); fully vowelled Arabic (دعا openings) is left as it is. The text on screen and the highlight are unchanged. `sw.js` → `nq-v12`.

## Full audit (28 Dec 2026)
**Owner's rule (new):** the Prophet's salawat is always written in full, Shi'a style: **«صلی اللہ علیہ وآلہ وسلم»**, never the ﷺ sign (the font draws ﷺ as «صلی اللہ علیہ وسلم», without وآلہ). The small mark ؐ (e.g. «آلِ محمدؐ», «آپؐ») is kept as it is. Generators and data no longer contain ﷺ; do not add it back.
- Where the right MCQ answer is «رسول اللہ صلی اللہ علیہ وآلہ وسلم», the generators give امام علیؑ / امام مہدیؑ their full names in the options (`LONGNAME`), so the key is never the longest. Book MCQ m29: one option made longer by hand.
- Ladies in MCQ options now carry «سلام اللہ علیہا» on every option (mothers of the 14 Ma'sumeen, m3, m55, m92, «بتول», pm50 incl. جناب لیلیٰ / رباب). جناب عقیل now «رضی اللہ عنہ» (was ؑ; مسلم بن عقیلؑ unchanged).
- Removed duplicate rapid «امام علیؑ کے والد کا نام؟» (mr155). Cross-section repeats left on purpose (same fact in 14 Ma'sumeen and شخصیات: Fatima bint Asad, Bibi Narjis, Hadith-e-Kisa narrator, Iftitah deputy).
- Filter pills: wrap/spacing so labels no longer run together on a phone.
- Dua page: the top 🔊 now reads in screen order (opening words first), so the highlight follows the whole page.
- Voice: «/» between dates is read as «یا»; ۃ in Urdu words (رحمۃ، خدیجۃ) is read as ت.
- Checks run: every route at 390 px and 1366 px (no script errors, no sideways scroll); read-aloud player + highlight on story, profile, hints, dua, person, MCQ, competition pages; offline after first visit (32 files cached, all photos show offline); MCQ rule on all 387 MCQs (key never longest; 19 ties, allowed).
- `sw.js` → `nq-v13`.
