/* Najafi quiz prep — app logic (vanilla JS, no build step) */
(() => {
  "use strict";
  const B = window.BANK, L = window.LEARN;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $("#app"), titleEl = $("#title"), backBtn = $("#back");

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  let stats = store.get("nq_stats", {});
  const prefs = Object.assign({ imam: "all", sound: true, fs: 2, autoRead: false, rate: 1 }, store.get("nq_prefs", {}));
  const savePrefs = () => store.set("nq_prefs", prefs);
  function mark(id, ok) {
    const s = stats[id] || { r: 0, w: 0 };
    ok ? s.r++ : s.w++; s.t = Date.now(); stats[id] = s; store.set("nq_stats", stats);
  }

  /* ---------- helpers ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const urNum = n => String(n);
  const imamName = { naqi: "امام علی نقیؑ", askari: "امام حسن عسکریؑ", both: "دونوں امام", m14: "چودہ معصومینؑ", dua: "دعائیں اور زیارات", sahaba: "صحابہ اور شخصیات" };
  const OWN = ["m14", "dua", "sahaba"]; // banks with their own filter
  const grp = x => OWN.includes(x.imam) ? x.imam : "book"; // which bank an item belongs to
  const tag = imam => imam === "both" ? `<span class="tag">دونوں</span>` : imam === "m14" ? `<span class="tag m14">چودہ معصومینؑ</span>` : imam === "dua" ? `<span class="tag dua">دعائیں اور زیارات</span>` : imam === "sahaba" ? `<span class="tag sahaba">شخصیات</span>` : `<span class="tag ${imam}">${imam === "naqi" ? "امام نقیؑ" : "امام عسکریؑ"}</span>`;
  const byImam = (items, f = prefs.imam) => f === "all" ? items : OWN.includes(f) ? items.filter(x => x.imam === f) : items.filter(x => x.imam === f || x.imam === "both");
  const ulen = t => [...String(t)].length;
  // 4 choices; the right answer is never the longest one (owner's MCQ rule)
  function choicesFor(correct, pool) {
    const c = [...new Set(pool)].filter(x => x && x !== correct);
    const o = shuffle(c).slice(0, 3);
    if (o.length && !o.some(x => ulen(x) > ulen(correct))) {
      const longer = shuffle(c.filter(x => ulen(x) > ulen(correct) && !o.includes(x)))[0];
      if (longer) o[o.length - 1] = longer;
    }
    return shuffle([correct, ...o]);
  }

  /* ---------- shrine photos (round 2a) ---------- */
  // Photos live at images/shrines/<id>-1.jpg, -2.jpg … ; we look for them, so only places with a photo are used.
  const SHR = B.shrines || [];
  let photoScan = null;
  const probe = src => new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = src; });
  function shrinePhotos() {
    if (photoScan) return photoScan;
    photoScan = Promise.all(SHR.map(async s => {
      let ext = null;
      for (const e of ["jpg", "jpeg", "JPG", "png"]) if (await probe(`images/shrines/${s.id}-1.${e}`)) { ext = e; break; }
      if (!ext) return [s.id, []];
      const list = [`images/shrines/${s.id}-1.${ext}`];
      for (let k = 2; k <= 6; k++) { const src = `images/shrines/${s.id}-${k}.${ext}`; if (await probe(src)) list.push(src); else break; }
      return [s.id, list];
    })).then(pairs => { const o = {}; pairs.forEach(([id, l]) => { if (l.length) o[id] = l; }); return o; });
    return photoScan;
  }
  const loading = msg => `<div class="card center"><div class="spin"></div><p class="muted">${esc(msg)}</p></div>`;
  function noPhotosCard(backHash) {
    return `<div class="card center"><div style="font-size:calc(60px * var(--fs))">🖼️</div><h2 style="margin:0;color:var(--green-d)">تصاویر ابھی شامل نہیں ہوئیں</h2>
      <p>جیسے ہی مزارات کی تصاویر شامل ہوں گی، یہ راؤنڈ کھل جائے گا۔ تب تک کسوٹی کی مشق کریں۔</p>
      <div class="btns"><a class="btn" href="#/practice/hints">کسوٹی کی مشق</a><a class="btn ghost" href="${backHash}">واپس</a></div>
      <details class="teacher"><summary>استاد کے لیے: تصاویر کہاں رکھیں؟</summary>
      <p>ہر مقام کی 2 یا 3 اصل تصاویر <b dir="ltr">images/shrines/</b> میں ان ناموں سے رکھیں:</p>
      <div class="files" dir="ltr">${SHR.map(s => `<span>${s.id}-1.jpg</span>`).join("")}</div>
      <p class="muted">دوسری تصویر: <span dir="ltr">-2.jpg</span>، تیسری: <span dir="ltr">-3.jpg</span>۔</p></details></div>`;
  }
  const shrineById = id => SHR.find(s => s.id === id);
  function weight(id) {
    const s = stats[id]; if (!s) return 2;
    return Math.max(0.4, 1 + s.w * 2 - s.r * 0.7);
  }
  function pickWeighted(items, n) {
    const pool = items.slice(), out = [];
    while (out.length < n && pool.length) {
      const tot = pool.reduce((a, x) => a + weight(x.id), 0);
      let r = Math.random() * tot, i = 0;
      for (; i < pool.length; i++) { r -= weight(pool[i].id); if (r <= 0) break; }
      out.push(pool.splice(Math.min(i, pool.length - 1), 1)[0]);
    }
    return out;
  }
  function pic(name, label, emoji = "📜", cls = "") {
    const src = name ? `images/stories/${name}.png` : "";
    return `<div class="pic ${cls}"><div class="ph"><i>${emoji}</i>${label ? `<em>${esc(label)}</em>` : ""}</div>${src ? `<img src="${src}" alt="" loading="lazy" onload="this.parentNode.classList.add('has-img')" onerror="this.remove()">` : ""}</div>`;
  }
  function toast(msg) {
    const t = document.createElement("div"); t.className = "toast"; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
  }

  function ask(msg, yes = "ہاں", no = "نہیں") {
    return new Promise(res => {
      const d = document.createElement("div"); d.className = "modal";
      d.innerHTML = `<div class="card"><p style="margin-top:0">${esc(msg)}</p><div class="btns"><button class="btn no" data-v="1">${esc(yes)}</button><button class="btn ghost" data-v="0">${esc(no)}</button></div></div>`;
      d.onclick = e => { const b = e.target.closest("button"); if (!b && e.target !== d) return; d.remove(); res(!!b && b.dataset.v === "1"); };
      document.body.appendChild(d);
    });
  }

  /* ---------- sound ---------- */
  let ac;
  function beep(freq = 660, dur = 0.12, type = "sine", vol = 0.15) {
    if (!prefs.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = vol;
      o.connect(g); g.connect(ac.destination);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      o.start(); o.stop(ac.currentTime + dur);
    } catch (e) {}
  }
  const sfx = {
    ok() { beep(660, .1); setTimeout(() => beep(990, .16), 90); },
    no() { beep(220, .25, "sawtooth", .08); },
    buzz() { beep(440, .35, "square", .1); },
    tick() { beep(880, .05, "sine", .06); },
    end() { beep(330, .5, "triangle", .15); }
  };

  /* ---------- read aloud (browser voice) with word highlight ----------
     Each speaker button speaks its data-say text. The text on the page is split into word
     spans (.w); the spoken words are matched to those spans (LCS), so the right word lights up.
     Timing: the browser's own word "boundary" events when the voice gives them (exact);
     otherwise an estimate inside each short phrase, anchored by the phrase's start/end events
     and calibrated from how long earlier phrases really took (per voice and speed). */
  const RATES = [0.75, 1, 1.25], RATE_NAME = { 0.75: "آہستہ", 1: "عام", 1.25: "تیز" };
  if (!RATES.includes(prefs.rate)) { prefs.rate = prefs.rate < 0.85 ? 0.75 : prefs.rate > 1 ? 1.25 : 1; savePrefs(); }
  const rateLabel = r => (r === 1 ? "1" : String(r)) + "×";
  const NORM_RE = /[\u064B-\u065F\u0670\u0640\u06D6-\u06EDؑؐﷺ«»•()"'،۔؟!؛:,.\-–—…\[\]{}]/g;
  const norm = w => w.replace(NORM_RE, "");
  const PUNCT_END = /[۔؟!؛:]$/, PUNCT_COMMA = /[،,]$/;
  const SCOPE = ".hint,.row,.answer,.qcard,.card,.ev,article";
  const NOWRAP = "svg,script,style,.saygrp,input,textarea,select,.timer,.num,.pic,.toast,.photo";
  const NOTAP = "a,button,label,summary,.choice,[data-b],.env,.seg";

  const onVoices = fn => { try { speechSynthesis.addEventListener("voiceschanged", fn); } catch (e) { const old = speechSynthesis.onvoiceschanged; speechSynthesis.onvoiceschanged = () => { old && old(); fn(); }; } };
  const tts = {
    ok: "speechSynthesis" in window, voice: null, warned: false,
    cur: null,          // { btn, plan, from, idx, sid }
    sid: 0, hl: null, raf: 0,
    cal: store.get("nq_ttscal", {}),   // { voiceKey: { rate: units per second } }
    bnd: store.get("nq_ttsb", {}),     // { voiceKey: true (gives word timings) | false }
    pick() {
      if (!this.ok) return; const vs = speechSynthesis.getVoices(), ur = vs.filter(v => /^ur\b|^ur[-_]/i.test(v.lang) || /urdu/i.test(v.name));
      this.nVoices = vs.length;
      // prefer Pakistan, then natural/online voices (Edge: "Microsoft Asad/Uzma Online (Natural) - Urdu (Pakistan)")
      this.voice = ur.find(v => /PK/i.test(v.lang) && /natural/i.test(v.name)) || ur.find(v => /PK/i.test(v.lang)) || ur.find(v => /natural/i.test(v.name)) || ur[0] || null;
    },
    // Edge and Chrome load the voice list late: wait for it once (max 2.5 s) before deciding there is no Urdu voice
    ready() {
      if (this.voice || this.nVoices) return Promise.resolve();
      return new Promise(res => {
        let fin = false; const done = () => { if (fin) return; fin = true; clearTimeout(t); this.pick(); res(); };
        const on = () => { if (speechSynthesis.getVoices().length) done(); }, t = setTimeout(done, 2500);
        onVoices(on); speechSynthesis.getVoices();
      });
    },
    vkey() { return this.voice ? this.voice.name : "default"; },
    cleanTok(t, prev) {
      if ((t === "ھ" || t === "ھ۔") && /\d$/.test(prev)) return "ہجری";
      if ((t === "ء" || t === "ء۔") && /\d$/.test(prev)) return "عیسوی";
      if (t === "/") return "یا"; // «212ھ / 214ھ»
      // ۃ (as in رحمۃ، خدیجۃ) is skipped by some voices: in Urdu words without vowel marks say it as ت
      if (t.includes("ۃ") && !/[\u064B-\u0652]/.test(t)) t = t.replace(/ۃ/g, "ت");
      // Urdu words with the small standing alif (ٰ): voices skip or garble it, so say it as a plain alif
      // (موسیٰ → موسا، یحییٰ → یحیا، رحمٰن → رحمان، یٰسین → یاسین). Fully vowelled Arabic is left as it is.
      if (t.includes("\u0670") && !/[\u064B-\u0652]/.test(t)) t = t.replace(/^([یى])\u0670/, "$1ا").replace(/[یى]\u0670/g, "ا").replace(/\u0670/g, "ا");
      return t.replace(/ﷺ|ؐ/g, " صلی اللہ علیہ وآلہ وسلم ").replace(/ؑ/g, " علیہ السلام ")
        .replace(/(\d+)ھ/g, "$1 ہجری").replace(/(\d+)ء/g, "$1 عیسوی").replace(/[«»•()"]/g, " ").replace(/\s+/g, " ").trim();
    },
    help(err) {
      const edge = /Edg\//.test(navigator.userAgent);
      if (this.voice) { // there is an Urdu voice, it just failed this time
        toast(err === "network" || !navigator.onLine || /online|natural/i.test(this.voice.name) ? "آواز نہیں چل سکی۔ یہ اردو آواز آن لائن ہے: انٹرنیٹ چیک کر کے دوبارہ 🔊 دبائیں۔" : "آواز نہیں چل سکی، دوبارہ 🔊 دبائیں۔");
        return;
      }
      if (this.warned) return; this.warned = true;
      toast(edge ? "Edge کی اردو آواز نہیں ملی۔ Edge کی اردو آواز آن لائن ہے: انٹرنیٹ آن کر کے صفحہ دوبارہ کھولیں۔" : "اس براؤزر میں اردو آواز نہیں ملی۔ اینڈرائیڈ پر Chrome، یا کمپیوٹر پر Microsoft Edge استعمال کریں۔");
    },
    setOn(btn, on) { if (!btn) return; btn.classList.toggle("on", on); const g = btn.closest(".saygrp"); if (g) g.classList.toggle("on", on); },
    light(span) {
      if (this.hl === span) return;
      if (this.hl) this.hl.classList.remove("hl");
      this.hl = span || null; if (!span || !span.isConnected) return;
      span.classList.add("hl");
      const r = span.getBoundingClientRect(), top = 70, pb = player.visible() ? player.el.offsetHeight + 24 : 16;
      if (r.top < top || r.bottom > innerHeight - pb) span.scrollIntoView({ block: "center", behavior: "smooth" });
    },
    halt() { // stop the voice, keep the player
      if (!this.ok) return;
      this.sid++; cancelAnimationFrame(this.raf); if (speechSynthesis.speaking || speechSynthesis.pending) this.cutAt = performance.now(); speechSynthesis.cancel();
      if (this.cur) this.setOn(this.cur.btn, false);
      this.cur = null;
    },
    stop() { this.halt(); this.paused = null; this.light(null); player.hide(); },
    // pause = stop and remember the word (pause() itself is unreliable on Android)
    pause() { if (!this.cur) return; const { text, btn, toks, idx } = this.cur; this.halt(); this.paused = { text, btn, toks, idx }; player.update(); },
    resume() { const p = this.paused; if (p) this.say(p.text, p.btn, p.idx); },
    sents(toks) { const st = [0]; toks.forEach((t, i) => { if (i < toks.length - 1 && /[۔؟!]$/.test(t.raw)) st.push(i + 1); }); return st; },
    jump(dir) { // dir -1: back a sentence, +1: next sentence
      const c = this.cur || this.paused; if (!c) return;
      const st = this.sents(c.toks); let k = 0; while (k < st.length - 1 && st[k + 1] <= c.idx) k++;
      if (dir < 0 && c.idx - st[k] <= 1 && k > 0) k--; else if (dir > 0) k++;
      if (k >= st.length) return this.stop();
      const to = st[k];
      if (this.cur) { const { text, btn } = this.cur; this.halt(); this.say(text, btn, to); }
      else { c.idx = to; const m = c.btn ? words.alignment(c.btn, c.toks) : []; this.light(m[to]); player.update(); }
    },
    // build the list of spoken tokens for a text
    plan(text) {
      const raw = String(text).split(/\s+/).filter(Boolean), toks = [];
      raw.forEach((r, i) => { const sp = this.cleanTok(r, raw[i - 1] || ""); if (sp) toks.push({ raw: r, sp, n: norm(r) }); });
      return toks;
    },
    // split tokens [from..] into short utterances
    chunks(toks, from) {
      const exact = this.bnd[this.vkey()] === true, max = exact ? 30 : 12, out = [];
      let c = [];
      for (let i = from; i < toks.length; i++) {
        c.push(i); const r = toks[i].raw;
        if (PUNCT_END.test(r) || (PUNCT_COMMA.test(r) && (!exact || c.length > 14)) || c.length >= max) { out.push(c); c = []; }
      }
      if (c.length) out.push(c);
      return out;
    },
    weight(t) { // rough "how long it takes to say" for the estimate
      let w = t.sp.replace(/[\u064B-\u065F\u0670\s]/g, "").length + 1.3;
      if (PUNCT_COMMA.test(t.raw)) w += 2.5; else if (PUNCT_END.test(t.raw)) w += 4;
      return w;
    },
    ups() { const c = this.cal[this.vkey()]; return (c && c[prefs.rate]) || 15 * prefs.rate; },
    learn(units, secs) {
      if (secs < 0.6) return;
      const obs = Math.min(60, Math.max(5, units / secs)), k = this.vkey();
      const c = this.cal[k] || (this.cal[k] = {}); c[prefs.rate] = c[prefs.rate] ? c[prefs.rate] * 0.6 + obs * 0.4 : obs;
      store.set("nq_ttscal", this.cal);
    },
    say(text, btn, from = 0) {
      if (!this.ok) { toast("یہ براؤزر آواز سے پڑھنے کی سہولت نہیں رکھتا۔"); return; }
      if (!btn) btn = $$(".say", app).find(b => b.dataset.say === text) || null;
      const again = btn && this.cur && this.cur.btn === btn && from === 0;
      if (again) return this.stop();
      this.halt(); this.paused = null;
      if (!this.voice) this.pick();
      if (!this.voice && !this.nVoices && !this._waited) { this._waited = true; this.ready().then(() => this.say(text, btn, from)); return; }
      const toks = this.plan(text); if (!toks.length || from >= toks.length) return;
      const map = btn ? words.alignment(btn, toks) : [];
      const sid = this.sid, cur = this.cur = { btn, text, toks, map, idx: from, sid };
      this.setOn(btn, true); player.show();
      const lightTok = i => { if (cur.idx !== i || !this.hl) { cur.idx = i; this.light(map[i]); player.update(); } };
      let started = false;
      const parts = this.chunks(toks, from);
      // some browsers (Edge, Chrome) drop speech queued right after cancel(): wait a moment then
      const go = () => { if (this.sid !== sid) return; parts.forEach((ids, pi) => {
        // the utterance text and where each token starts in it
        let s = "", offs = [];
        ids.forEach(i => { if (s) s += " "; offs.push(s.length); s += toks[i].sp; });
        const u = new SpeechSynthesisUtterance(s);
        u.lang = this.voice ? this.voice.lang : "ur-PK"; if (this.voice) u.voice = this.voice;
        u.rate = prefs.rate; u._ids = ids; u._offs = offs;
        let t0 = 0, gotB = false;
        const ws = ids.map(i => this.weight(toks[i])), W = ws.reduce((a, b) => a + b, 0);
        const est = () => {
          if (this.sid !== sid || gotB) return;
          const done = (performance.now() - t0) / 1000 * this.ups();
          let acc = 0, k = 0; while (k < ids.length - 1 && acc + ws[k] <= done) acc += ws[k++];
          lightTok(ids[k]); this.raf = requestAnimationFrame(est);
        };
        u.onstart = () => { if (this.sid !== sid) return; started = true; if (pi === 0 && !store.get("nq_taptip", false) && map.some(Boolean)) { store.set("nq_taptip", true); setTimeout(() => toast("کسی بھی لفظ پر ٹیپ کریں، وہیں سے پڑھنا شروع ہوگا"), 800); } t0 = performance.now(); lightTok(ids[0]); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(est); };
        u.onboundary = e => {
          if (this.sid !== sid || (e.name && e.name !== "word")) return;
          if (!gotB) { gotB = true; cancelAnimationFrame(this.raf); if (this.bnd[this.vkey()] !== true) { this.bnd[this.vkey()] = true; store.set("nq_ttsb", this.bnd); } }
          let k = 0; while (k < offs.length - 1 && offs[k + 1] <= e.charIndex) k++;
          lightTok(ids[k]);
        };
        u.onend = () => {
          if (this.sid !== sid) return;
          cancelAnimationFrame(this.raf);
          if (!gotB && t0) { this.learn(W, (performance.now() - t0) / 1000); if (ids.length >= 3 && this.bnd[this.vkey()] === undefined) { this.bnd[this.vkey()] = false; store.set("nq_ttsb", this.bnd); } }
          if (pi === parts.length - 1) this.stop();
        };
        u.onerror = e => { if (this.sid !== sid) return; if (e.error !== "interrupted" && e.error !== "canceled") { this.stop(); this.help(e.error); } };
        speechSynthesis.speak(u);
      }); };
      performance.now() - (this.cutAt || -1e9) < 120 ? setTimeout(go, 120) : go();
      setTimeout(() => {
        if (started || this.sid !== sid) return;
        if (!this.voice && !speechSynthesis.speaking) { this.stop(); this.help(); } // no Urdu voice at all
        else toast("آواز شروع ہو رہی ہے…");  // e.g. Edge's online voice on a slow connection: keep waiting
      }, this.voice ? 4000 : 2500);
      setTimeout(() => { if (!started && this.sid === sid) { this.stop(); this.help("network"); } }, 15000);
    },
    // change speed while speaking: carry on from the current word at the new speed
    setRate(r) {
      prefs.rate = r; savePrefs(); player.update();
      if (this.cur) { const { text, btn, idx } = this.cur; this.halt(); setTimeout(() => this.say(text, btn, idx), 80); }
    }
  };
  if (tts.ok) { tts.pick(); onVoices(() => tts.pick()); }
  window.__nqTts = tts; // for testing

  /* word spans on the page: wrapping, matching to speaker buttons, tap-to-read */
  const words = {
    ver: 0, busy: false,
    wrap(root) {
      const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: n => !/\S/.test(n.nodeValue) || !n.parentElement || n.parentElement.closest(".w," + NOWRAP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
      });
      const list = []; while (tw.nextNode()) list.push(tw.currentNode);
      list.forEach(n => {
        const f = document.createDocumentFragment();
        n.nodeValue.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/\s/.test(p) || !norm(p)) { f.appendChild(document.createTextNode(p)); return; }
          const s = document.createElement("span"); s.className = "w"; s.textContent = p; f.appendChild(s);
        });
        n.parentNode.replaceChild(f, n);
      });
      return list.length;
    },
    // match spoken tokens to the word spans near the button (longest common subsequence)
    alignment(btn, toks) {
      if (btn._al && btn._al.ver === this.ver && btn._al.text === btn.dataset.say) return btn._al.map;
      const all = $$(".w", app), row = btn.closest(".sayrow"), scope = row ? null : btn.closest(SCOPE);
      let a = 0, b = all.length;
      if (scope) { a = all.findIndex(w => scope.contains(w)); if (a < 0) a = all.findIndex(w => scope.compareDocumentPosition(w) & 4); if (a < 0) a = all.length;
        let inScope = 0; for (let i = a; i < all.length && scope.contains(all[i]); i++) inScope++; b = Math.min(all.length, a + inScope + 60); }
      else if (row) { a = all.findIndex(w => row.compareDocumentPosition(w) & 4); if (a < 0) a = all.length; }
      const D = all.slice(a, b).map(w => norm(w.textContent)), S = toks.map(t => t.n), n = S.length, m = D.length;
      const map = new Array(n).fill(null);
      if (n && m && n * m <= 2.5e6) {
        const L = new Uint16Array((n + 1) * (m + 1)), W = m + 1;
        for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
          L[i * W + j] = S[i] && S[i] === D[j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
        const pairs = []; let i = 0, j = 0;
        while (i < n && j < m) { if (S[i] && S[i] === D[j]) { pairs.push([i, j]); i++; j++; } else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) i++; else j++; }
        // drop lone short matches far from their neighbours (e.g. a stray «اور» in another card)
        pairs.forEach((p, k) => {
          const pv = pairs[k - 1], nx = pairs[k + 1], near = q => q && Math.abs(q[1] - p[1]) <= 5;
          if (S[p[0]].length <= 3 && !near(pv) && !near(nx)) return;
          map[p[0]] = all[a + p[1]];
        });
      }
      btn._al = { ver: this.ver, text: btn.dataset.say, map };
      return map;
    },
    // mark which words can be tapped, and which button reads them
    link() {
      const btns = $$(".say", app);
      btns.forEach(btn => {
        const toks = tts.plan(btn.dataset.say), map = this.alignment(btn, toks);
        map.forEach((s, i) => { if (!s || s.closest(NOTAP)) return; if (!s._say || s._say.len > toks.length) { s._say = { btn, i, len: toks.length }; s.classList.add("tw"); } });
      });
    },
    pass() {
      this.busy = true;
      if (this.wrap(app)) this.ver++;
      $$(".w.tw", app).forEach(s => { if (!s._say || !s._say.btn.isConnected) { s._say = null; s.classList.remove("tw"); } });
      this.link();
      obs.takeRecords(); this.busy = false;
    }
  };
  let wrapQ = 0;
  const obs = new MutationObserver(recs => {
    if (words.busy || !tts.ok) return;
    if (recs.every(r => r.target.nodeType === 1 ? r.target.closest(NOWRAP) : r.target.parentElement && r.target.parentElement.closest(NOWRAP))) return;
    cancelAnimationFrame(wrapQ); wrapQ = requestAnimationFrame(() => words.pass());
  });
  if (tts.ok) obs.observe(app, { childList: true, subtree: true, characterData: true });


  /* floating player: what is being read, back / play-pause / next sentence, speed, close */
  const IC = {
    play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  const player = {
    el: null, lastS: -1,
    build() {
      const d = document.createElement("div"); d.className = "player"; d.hidden = true; d.setAttribute("role", "region"); d.setAttribute("aria-label", "آواز سے پڑھنا");
      d.innerHTML = `<div class="pl-top"><span class="pl-what"></span><button class="pl-ib pl-gear" aria-label="ترتیبات" title="رفتار">${IC.gear}</button><button class="pl-ib pl-x" aria-label="بند کریں" title="بند کریں">${IC.x}</button></div>
        <div class="pl-set" hidden><span>رفتار</span><div class="pl-seg">${RATES.map(v => `<button data-v="${v}">${RATE_NAME[v]} <small>${rateLabel(v)}</small></button>`).join("")}</div></div>
        <div class="pl-mid"><p class="pl-text"></p><div class="pl-ctl"><button class="pl-b pl-prev" aria-label="پچھلا جملہ" title="پچھلا جملہ">${IC.prev}</button><button class="pl-b pl-play" aria-label="روکیں / چلائیں">${IC.pause}</button><button class="pl-b pl-next" aria-label="اگلا جملہ" title="اگلا جملہ">${IC.next}</button></div></div>
        <div class="pl-bar"><i></i></div>`;
      document.body.appendChild(d); this.el = d;
      d.onclick = e => {
        const b = e.target.closest("button"); if (!b) return;
        if (b.classList.contains("pl-x")) tts.stop();
        else if (b.classList.contains("pl-gear")) { const s = $(".pl-set", d); s.hidden = !s.hidden; }
        else if (b.classList.contains("pl-play")) tts.cur ? tts.pause() : tts.resume();
        else if (b.classList.contains("pl-prev")) tts.jump(-1);
        else if (b.classList.contains("pl-next")) tts.jump(1);
        else if (b.dataset.v) tts.setRate(+b.dataset.v);
      };
    },
    visible() { return this.el && !this.el.hidden; },
    show() { if (!this.el) this.build(); this.el.hidden = false; document.body.classList.add("playing"); this.lastS = -1; this.update(); },
    hide() { if (!this.el) return; this.el.hidden = true; $(".pl-set", this.el).hidden = true; document.body.classList.remove("playing"); },
    update() {
      if (!this.visible()) return;
      const c = tts.cur || tts.paused; if (!c) return;
      const st = tts.sents(c.toks); let k = 0; while (k < st.length - 1 && st[k + 1] <= c.idx) k++;
      const d = this.el;
      if (k !== this.lastS || !c.toks._shown) {
        this.lastS = k; c.toks._shown = true;
        const end = k + 1 < st.length ? st[k + 1] : c.toks.length;
        $(".pl-text", d).textContent = c.toks.slice(st[k], end).map(t => t.raw).join(" ");
        $(".pl-what", d).textContent = titleEl.textContent + (st.length > 1 ? ` • جملہ ${k + 1} / ${st.length}` : "");
        $(".pl-prev", d).disabled = k === 0 && c.idx - st[0] <= 1;
      }
      $(".pl-play", d).innerHTML = tts.cur ? IC.pause : IC.play;
      $(".pl-play", d).classList.toggle("paused", !tts.cur);
      $(".pl-bar i", d).style.width = Math.round((c.idx + 1) * 100 / c.toks.length) + "%";
      $$(".pl-seg button", d).forEach(b => b.classList.toggle("on", +b.dataset.v === prefs.rate));
    }
  };
  const sayBtn = (text, cls = "") => tts.ok ? `<span class="saygrp ${cls}"><button class="say" data-say="${esc(text)}" aria-label="سنیں" title="سنیں">🔊</button></span>` : "";
  const TEST_TEXT = "بسم اللہ الرحمن الرحیم۔ امام علی نقیؑ اور امام حسن عسکریؑ ہمارے دسویں اور گیارہویں امام ہیں۔";
  const hlModeText = () => { const v = tts.bnd[tts.vkey()]; return v === true ? "✓ یہ آواز ہر لفظ کا وقت خود بتاتی ہے، اس لیے نشان آواز کے بالکل ساتھ چلتا ہے۔" : v === false ? "یہ آواز لفظوں کا وقت نہیں بتاتی، اس لیے نشان اندازے سے چلتا ہے (ہر جملے پر دوبارہ ٹھیک ہو جاتا ہے)۔" : "اوپر 🔊 دبا کر سنیں: یہاں بتایا جائے گا کہ نشان آواز کے ساتھ کیسے چل رہا ہے۔"; };
  const autoSay = text => { if (prefs.autoRead) setTimeout(() => tts.say(text), 250); };
  document.addEventListener("click", e => {
    const b = e.target.closest(".say");
    if (b) { e.preventDefault(); e.stopPropagation(); tts.say(b.dataset.say, b); return; }
    const w = e.target.closest(".w.tw");
    if (w && w._say && w._say.btn.isConnected && !(getSelection && String(getSelection()).length > 1)) { e.preventDefault(); e.stopPropagation(); const { btn, i } = w._say; tts.stop(); tts.say(btn.dataset.say, btn, i); }
  }, true);

  /* ---------- text size ---------- */
  const applyFs = () => { document.documentElement.classList.remove("fs-1", "fs-2", "fs-3"); document.documentElement.classList.add("fs-" + prefs.fs); };
  applyFs();
  $("#fs").onclick = () => { prefs.fs = prefs.fs % 3 + 1; savePrefs(); applyFs(); toast(["", "حروف: عام", "حروف: بڑے", "حروف: بہت بڑے"][prefs.fs]); };

  /* ---------- timers & cleanup ---------- */
  let cleanups = [], timerStops = [];
  const onLeave = fn => cleanups.push(fn);
  function stopTimers() { timerStops.forEach(f => { try { f(); } catch (e) {} }); timerStops = []; }
  function leaveRoute() { tts.stop(); stopTimers(); cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = []; }

  function timer(el, seconds, opts = {}) {
    const C = 2 * Math.PI * 52;
    el.innerHTML = `<div class="timer ${opts.small ? "small" : ""}"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52" fill="none" stroke-width="10"/><circle class="fg" cx="60" cy="60" r="52" fill="none" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><div class="val">${seconds}</div>${opts.cap ? `<div class="cap">${esc(opts.cap)}</div>` : ""}</div>`;
    const box = $(".timer", el), fg = $(".fg", el), val = $(".val", el);
    const start = performance.now(); let last = seconds, done = false;
    const id = setInterval(() => {
      const el2 = (performance.now() - start) / 1000, left = Math.max(0, seconds - el2);
      fg.setAttribute("stroke-dashoffset", String(C * (1 - left / seconds)));
      const shown = Math.ceil(left);
      if (shown !== last) { last = shown; val.textContent = shown; if (shown <= 5 && shown > 0 && opts.tick !== false) sfx.tick(); }
      box.classList.toggle("warn", left <= seconds * 0.34 && left > 5);
      box.classList.toggle("late", left <= 5);
      if (left <= 0 && !done) { done = true; clearInterval(id); sfx.end(); opts.onEnd && opts.onEnd(); }
    }, 100);
    const api = { stop() { done = true; clearInterval(id); }, elapsed: () => (performance.now() - start) / 1000 };
    timerStops.push(api.stop);
    return api;
  }

  /* ---------- router ---------- */
  const routes = [];
  const route = (re, fn) => routes.push([re, fn]);
  function setTop(title, back) {
    titleEl.textContent = title;
    document.title = title + " — نجفی کوئز";
    backBtn.classList.toggle("hide", back == null);
    backBtn.onclick = () => { location.hash = back; };
  }
  function render() {
    leaveRoute();
    document.body.classList.remove("projector");
    const h = location.hash.replace(/^#/, "") || "/";
    const [path, qs] = h.split("?");
    const params = new URLSearchParams(qs || "");
    for (const [re, fn] of routes) { const m = path.match(re); if (m) { app.innerHTML = ""; fn(m, params); window.scrollTo(0, 0); return; } }
    location.hash = "/";
  }
  window.addEventListener("hashchange", render);

  /* ---------- lookup of all items ---------- */
  const ITEMS = {};
  B.envelope.forEach(x => ITEMS[x.id] = { type: "env", q: x.q, a: x.a, imam: x.imam });
  B.rapid.forEach(x => ITEMS[x.id] = { type: "rapid", q: x.q, a: x.a, imam: x.imam });
  B.mcq.forEach(x => ITEMS[x.id] = { type: "mcq", q: x.q, a: x.a, imam: x.imam });
  B.hints.forEach(x => ITEMS[x.id] = { type: "hint", q: "کسوٹی: " + x.hints.join(" • "), a: x.a, imam: x.imam });
  SHR.forEach(x => ITEMS["p-" + x.id] = { type: "pic", q: "تصویر دیکھ کر بتائیں: یہ کون سا مقام ہے؟", a: x.n, imam: "pic", shrine: x.id });
  const typeName = { env: "لفافہ راؤنڈ", rapid: "ریپڈ فائر", mcq: "کثیر انتخابی", hint: "کسوٹی", pic: "تصاویر" };

  /* ================= HOME ================= */
  route(/^\/$/, () => {
    setTop("نجفی بین المدارس کوئز", null);
    const total = Object.keys(ITEMS).length, seen = Object.keys(stats).filter(k => ITEMS[k]).length;
    app.innerHTML = `
      <section class="hero"><div class="hero-in">
        <div style="flex:1">
          <h2>بین المدارس کوئز کی تیاری</h2>
          <span class="chip">امام علی نقیؑ و امام حسن عسکریؑ</span> <span class="chip light">چودہ معصومینؑ • مزارات • دعائیں اور زیارات</span>
          <p>نجفی ہفتہ وار دینیات کلاس</p>
        </div>
        <div class="art">${pic("splash", "", "🕌")}</div>
      </div></section>
      <div class="tiles">
        <a class="tile" href="#/learn" style="text-decoration:none"><div class="ic">${pic("icon-learn", "", "📖")}</div><b>سیکھیں</b><span>کہانیاں، خاکہ، ٹائم لائن، احادیث</span></a>
        <a class="tile" href="#/practice" style="text-decoration:none"><div class="ic">${pic("icon-buzzer", "", "🎯")}</div><b>مشق</b><span>چاروں راؤنڈ اصل وقت کے ساتھ</span></a>
        <a class="tile" href="#/comp" style="text-decoration:none"><div class="ic">🏆</div><b>مقابلہ</b><span>تین ٹیمیں، بزر اور اسکور بورڈ</span></a>
        <a class="tile" href="#/progress" style="text-decoration:none"><div class="ic">📈</div><b>میری پیش رفت</b><span><span class="num">${seen}</span> / <span class="num">${total}</span> سوالات کی مشق</span></a>
      </div>
      <div class="sectionhead"><h3>آج کی مشق</h3></div>
      <div class="list two">
        <a class="row" href="#/practice/mcq" style="text-decoration:none"><div class="thumb">${pic(null, "", "✅")}</div><div class="t"><b>دس سوالوں کا ٹیسٹ</b><small>کمزور سوال زیادہ آئیں گے</small></div><span class="go">‹</span></a>
        <a class="row" href="#/learn/stories" style="text-decoration:none"><div class="thumb">${pic("naqi-lions", "", "🦁")}</div><div class="t"><b>ایک کہانی پڑھیں</b><small>${L.stories.length} کہانیاں تصویروں کے ساتھ</small></div><span class="go">‹</span></a>
        <a class="row" href="#/learn/masumeen" style="text-decoration:none"><div class="thumb">${pic(null, "", "🌟")}</div><div class="t"><b>چودہ معصومینؑ</b><small>نام، کنیت، القاب، تاریخیں، مدفن</small></div><span class="go">‹</span></a>
        <a class="row" href="#/learn/sahaba" style="text-decoration:none"><div class="thumb">${pic(null, "", "🤝")}</div><div class="t"><b>صحابہ اور شخصیات</b><small>سلمان فارسی سے نائبینِ امام زمانہؑ تک</small></div><span class="go">‹</span></a>
        <a class="row" href="#/practice/pictures" style="text-decoration:none"><div class="thumb">${pic(null, "", "🕌")}</div><div class="t"><b>تصویر پہچانیں</b><small>مزارات اور مشہور مقامات</small></div><span class="go">‹</span></a>
      </div>
      <div class="sectionhead"><h3>مقابلے کے قواعد</h3></div>
      <div class="card" style="font-size:calc(16px * var(--fs))">
        <b>۱۔ لفافہ راؤنڈ:</b> ہر ٹیم لفافے سے 4 سوال؛ 15 سیکنڈ میں جواب شروع، 30 سیکنڈ میں مکمل۔<br>
        <b>۲۔ بزر راؤنڈ:</b> (الف) تصاویر: 5 سیکنڈ میں جواب شروع، غلط پر منفی نمبر۔ (ب) کسوٹی: دوسرے اشارے سے پہلے بزر نہیں؛ جتنا جلدی، اتنے زیادہ نمبر؛ غلط پر منفی نمبر۔<br>
        <b>۳۔ ریپڈ فائر:</b> 60 سیکنڈ میں زیادہ سے زیادہ جواب؛ «پاس» کہنے پر اگلا سوال۔<br>
        <span class="muted">جواب صرف مقررہ کورس کے مطابق قبول ہوگا؛ جج کا فیصلہ حتمی ہے۔</span>
      </div>`;
  });

  /* ================= LEARN ================= */
  route(/^\/learn$/, () => {
    setTop("سیکھیں", "/");
    const items = [
      ["#/learn/stories", "📚", "کہانیاں", `${L.stories.length} واقعات، تصویروں کے ساتھ`, "naqi-donkey"],
      ["#/learn/profile/naqi", "🌙", "امام علی نقیؑ — مختصر خاکہ", "نام، کنیت، القاب، تاریخیں", null],
      ["#/learn/profile/askari", "⭐", "امام حسن عسکریؑ — مختصر خاکہ", "نام، کنیت، القاب، تاریخیں", null],
      ["#/learn/timeline", "🗓️", "ٹائم لائن", "212ھ سے 260ھ تک", "map"],
      ["#/learn/masumeen", "🌟", "چودہ معصومینؑ", "ہر ایک کا مختصر خاکہ", null],
      ["#/learn/shrines", "🕌", "مزارات اور مقامات", "کون کہاں دفن ہے؟ تصاویر کے ساتھ", null],
      ["#/learn/duas", "🤲", "دعائیں اور زیارات", `${L.duas.length} دعائیں اور زیارتیں: کس سے، کب، ابتدائی الفاظ`, null],
      ["#/learn/sahaba", "🤝", "صحابہ اور شخصیات", `${L.people.length} شخصیات: صحابہ، کربلا، اصحابِ ائمہؑ، نائبین، خواتین`, null],
      ["#/learn/people", "👥", "کون کون ہے؟", "کسوٹی کی سب شخصیات، ایک نظر میں", null],
      ["#/learn/hadith", "✨", "احادیث", "دونوں اماموں کی دس احادیث", null],
      ["#/learn/days", "📅", "حدیثِ ایام", "ہفتے کے دن اور چودہ معصومینؑ", null],
      ["#/learn/shia", "💚", "شیعانِ علیؑ کی صفات", "امام حسن عسکریؑ کی روایت سے", null]
    ];
    app.innerHTML = `<div class="list two">${items.map(([h, e, t, s, img]) => `<a class="row" href="${h}" style="text-decoration:none"><div class="thumb">${pic(img, "", e)}</div><div class="t"><b>${t}</b><small>${s}</small></div><span class="go">‹</span></a>`).join("")}</div>`;
  });

  function imamSeg(cur, onPick, withAll = true) {
    const opts = withAll ? [["all", "سب"], ["naqi", "امام نقیؑ"], ["askari", "امام عسکریؑ"], ["m14", "۱۴ معصومینؑ"], ["dua", "دعائیں"], ["sahaba", "شخصیات"]] : [["naqi", "امام علی نقیؑ"], ["askari", "امام حسن عسکریؑ"]];
    const wrap = document.createElement("div"); wrap.className = "seg";
    wrap.innerHTML = opts.map(([k, t]) => `<button data-k="${k}" class="${k === cur ? "on" : ""}">${t}</button>`).join("");
    wrap.onclick = e => { const b = e.target.closest("button"); if (b) onPick(b.dataset.k); };
    return wrap;
  }

  route(/^\/learn\/stories$/, (m, p) => {
    setTop("کہانیاں", "/learn");
    const f = p.get("i") || "naqi";
    app.appendChild(imamSeg(f, k => location.hash = "/learn/stories?i=" + k, false));
    const list = document.createElement("div"); list.className = "list two";
    list.innerHTML = L.stories.filter(s => s.imam === f).map((s, i) => `<a class="row" href="#/learn/story/${s.id}" style="text-decoration:none"><div class="thumb">${pic(s.img, "", f === "naqi" ? "🌙" : "⭐")}</div><div class="t"><b>${esc(s.title)}</b><small>${esc(s.text.slice(0, 60))}…</small></div><span class="go">‹</span></a>`).join("");
    app.appendChild(list);
  });

  route(/^\/learn\/story\/(.+)$/, m => {
    const idx = L.stories.findIndex(s => s.id === m[1]); if (idx < 0) return (location.hash = "/learn/stories");
    const s = L.stories[idx], same = L.stories.filter(x => x.imam === s.imam), j = same.indexOf(s);
    const prev = same[j - 1], next = same[j + 1];
    setTop(s.title, "/learn/stories?i=" + s.imam);
    app.innerHTML = `<article class="card story">
      ${pic(s.img, s.img ? "تصویر جلد آئے گی" : "", s.imam === "naqi" ? "🌙" : "⭐")}
      ${tag(s.imam)}
      <h2>${sayBtn(s.title + "۔ " + s.text, "cardsay")}${esc(s.title)}</h2>
      <p>${esc(s.text)}</p>
      <div class="pager">
        ${prev ? `<a class="btn ghost" href="#/learn/story/${prev.id}">→ پچھلی</a>` : "<span></span>"}
        <span class="muted num">${j + 1} / ${same.length}</span>
        ${next ? `<a class="btn" href="#/learn/story/${next.id}">اگلی ←</a>` : `<a class="btn gold" href="#/practice">مشق کریں</a>`}
      </div></article>`;
  });

  route(/^\/learn\/profile\/(naqi|askari)$/, m => {
    const P = L.profiles[m[1]];
    setTop(P.title, "/learn");
    app.innerHTML = `<div class="sayrow">${sayBtn(P.title + "۔ " + P.rows.map(([k, v]) => k + ": " + v).join("۔ "))}</div><div class="card" style="padding:0;overflow:hidden"><table class="ptable">${P.rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table></div>
      <div class="note">💡 ${esc(P.note)}</div>
      <div class="spacer"></div>
      <a class="btn block" href="#/learn/profile/${m[1] === "naqi" ? "askari" : "naqi"}">${m[1] === "naqi" ? "امام حسن عسکریؑ کا خاکہ ←" : "امام علی نقیؑ کا خاکہ ←"}</a>`;
  });

  route(/^\/learn\/timeline$/, () => {
    setTop("ٹائم لائن", "/learn");
    app.innerHTML = `<div class="card" style="margin-bottom:14px;padding:0;overflow:hidden;height:200px">${pic("map", "نقشہ: مدینہ ← بغداد ← سامرا", "🗺️")}</div>
      <div class="tl">${L.timeline.map(e => `<div class="ev card">${sayBtn(e.year + "۔ " + e.text, "sm cardsay")}<div class="y num">${esc(e.year)}</div><div>${esc(e.text)}</div>${tag(e.imam)}</div>`).join("")}</div>
      <div class="note">خلفاء کی ترتیب (کتاب کے مطابق): متوکل ← منتصر ← مستعین ← معتز (252ھ) … امام حسن عسکریؑ کا قاتل: معتمد۔</div>`;
  });

  route(/^\/learn\/people$/, (m, p) => {
    setTop("کون کون ہے؟", "/learn");
    const f = p.get("g") || "all", opts = [["all", "سب"], ["book", "کتاب"], ["m14", "۱۴ معصومینؑ"], ["sahaba", "شخصیات"]];
    const list = B.hints.filter(h => h.imam !== "dua" && (f === "all" || grp(h) === f));
    app.innerHTML = `<p class="muted" style="margin-top:0">ہر شخصیت کے ساتھ اُس کی پہچان۔ کسوٹی راؤنڈ کے لیے یاد کریں۔</p>
      <div class="seg">${opts.map(([k, t]) => `<button data-k="${k}" class="${k === f ? "on" : ""}">${t}</button>`).join("")}</div>
      <div class="list two">${list.map(h => `<div class="card">${sayBtn(h.a + "۔ " + h.hints[3], "sm cardsay")}<b style="color:var(--green-d);font-size:calc(18px * var(--fs))">${esc(h.a)}</b> ${tag(h.imam)}<div style="font-size:calc(16px * var(--fs))">${esc(h.hints[3])}</div><details><summary class="muted" style="font-size:calc(14px * var(--fs));cursor:pointer">مزید اشارے</summary><ul style="margin:0;padding-right:18px;font-size:calc(15px * var(--fs))">${h.hints.slice(0, 3).map(x => `<li>${esc(x)}</li>`).join("")}</ul></details></div>`).join("")}</div>`;
    $(".seg").onclick = e => { const b = e.target.closest("button"); if (b) location.hash = "/learn/people" + (b.dataset.k === "all" ? "" : "?g=" + b.dataset.k); };
  });

  /* ---- Batch 4: companions and other personalities ---- */
  const grpIcon = { sahaba: "🤝", family: "🏠", karbala: "🏴", ali: "⚔️", aimma: "📖", nuwwab: "✉️", ladies: "🌸" };
  const personSay = d => `${d.n}۔ ${d.sum} ${d.h.map((x, i) => "اشارہ " + (i + 1) + ": " + x).join(" ")}`;
  route(/^\/learn\/sahaba$/, () => {
    setTop("صحابہ اور شخصیات", "/learn");
    const G = L.peopleGroups;
    app.innerHTML = `<p class="muted" style="margin-top:0">رسول اللہ صلی اللہ علیہ وآلہ وسلم کے صحابہ، کربلا کے شہداء، ائمہؑ کے اصحاب، امام زمانہؑ کے نائب اور خواتین۔ ہر ایک کے چار اشارے، آسان آخر میں۔</p>` +
      Object.keys(G).map(g => { const list = L.people.filter(d => d.g === g); return list.length ? `<div class="sectionhead"><h3>${grpIcon[g] || ""} ${esc(G[g])}</h3></div><div class="list two">${list.map(d => `<a class="row" href="#/learn/person/${d.id}" style="text-decoration:none"><div class="thumb">${d.f ? "🌸" : (grpIcon[g] || "👤")}</div><div class="t"><b>${esc(d.n)}</b><small>${esc(d.t || d.sum.split("؛")[0])}</small></div><span class="go">‹</span></a>`).join("")}</div>` : ""; }).join("");
  });
  route(/^\/learn\/person\/([\w-]+)$/, m => {
    const idx = L.people.findIndex(d => d.id === m[1]); if (idx < 0) return (location.hash = "/learn/sahaba");
    const d = L.people[idx], prev = L.people[idx - 1], next = L.people[idx + 1];
    setTop(d.n, "/learn/sahaba");
    app.innerHTML = `<div class="sayrow">${sayBtn(personSay(d))} <span class="tag sahaba">${esc(L.peopleGroups[d.g])}</span></div>
      <div class="card opening"><div class="label">${d.t ? "لقب: " + esc(d.t) : "مختصر تعارف"}</div><p class="ur">${esc(d.sum)}</p>${sayBtn(d.sum, "sm cardsay")}</div>
      <div class="sectionhead"><h3>کسوٹی کے اشارے <small class="muted">(مشکل سے آسان)</small></h3></div>
      <div class="hints">${d.h.map((t, n) => `<div class="hint"><span class="n ${n >= 1 ? "pts" : ""}">${n + 1}</span><p>${esc(t)}</p>${sayBtn(t, "sm")}</div>`).join("")}</div>
      ${d.flag ? `<div class="note">📌 ${esc(d.flag)}</div>` : ""}
      ${d.facts.length ? `<div class="sectionhead"><h3>یاد رکھنے کی باتیں</h3></div><div class="list">${d.facts.map(([q, a]) => `<div class="row"><div class="t"><b>${esc(q)}</b><small>${esc(a)}</small></div>${sayBtn(q + " " + a, "sm")}</div>`).join("")}</div>` : ""}
      <div class="pager">${prev ? `<a class="btn ghost" href="#/learn/person/${prev.id}">→ پچھلی</a>` : "<span></span>"}<span class="muted num">${idx + 1} / ${L.people.length}</span>${next ? `<a class="btn" href="#/learn/person/${next.id}">اگلی ←</a>` : `<a class="btn gold" href="#/practice/hints">کسوٹی کی مشق</a>`}</div>`;
  });

  const kindIcon = { "دعا": "🤲", "زیارت": "🕌", "مناجات": "🌙", "حدیث": "📜" };
  const duaSay = d => `${d.n}۔ ابتدائی الفاظ: ${d.open}۔ یعنی: ${d.openUr}۔ ${d.fromFull} ${d.whenFull} ${d.about}`; // same order as on the page, so the highlight follows
  route(/^\/learn\/duas$/, () => {
    setTop("دعائیں اور زیارات", "/learn");
    const kinds = [["دعا", "دعائیں"], ["زیارت", "زیارتیں"], ["مناجات", "مناجات"], ["حدیث", "حدیث"]];
    app.innerHTML = `<p class="muted" style="margin-top:0">ہر دعا اور زیارت: کس سے منقول ہے، کب پڑھی جاتی ہے، کس بارے میں ہے، اور ابتدائی الفاظ۔ کسوٹی راؤنڈ کے لیے یاد کریں۔</p>` +
      kinds.map(([k, t]) => { const list = L.duas.filter(d => d.kind === k); return list.length ? `<div class="sectionhead"><h3>${t}</h3></div><div class="list two">${list.map(d => `<a class="row" href="#/learn/dua/${d.id}" style="text-decoration:none"><div class="thumb">${kindIcon[k]}</div><div class="t"><b>${esc(d.n)}</b><small>${esc(d.from)} • ${esc(d.whenS)}</small></div><span class="go">‹</span></a>`).join("")}</div>` : ""; }).join("");
  });
  route(/^\/learn\/dua\/([\w-]+)$/, m => {
    const idx = L.duas.findIndex(d => d.id === m[1]); if (idx < 0) return (location.hash = "/learn/duas");
    const d = L.duas[idx], prev = L.duas[idx - 1], next = L.duas[idx + 1];
    setTop(d.n, "/learn/duas");
    const row = (ic, k, v) => `<tr><td>${ic} ${k}</td><td>${esc(v)}</td></tr>`;
    app.innerHTML = `<div class="sayrow">${sayBtn(duaSay(d))} <span class="tag dua">${esc(d.kind)}</span></div>
      <div class="card opening"><div class="label">ابتدائی الفاظ</div><p class="ar" dir="rtl">${esc(d.open)}</p><p class="ur">${esc(d.openUr)}</p>${sayBtn(d.open + "۔ " + d.openUr, "sm cardsay")}</div>
      <div class="sectionhead"><h3>کسوٹی کے اشارے <small class="muted">(دعا اپنی زبانی)</small></h3></div><div class="card" style="padding:0;overflow:hidden"><table class="ptable">${row("🧑‍🏫", "کس سے", d.fromFull)}${row("🗓️", "کب", d.whenFull)}${row("💡", "موضوع", d.about)}</table></div>
      ${d.note ? `<div class="note">💡 ${esc(d.note)}</div>` : ""}
      ${d.facts.length ? `<div class="sectionhead"><h3>یاد رکھنے کی باتیں</h3></div><div class="list">${d.facts.map(([q, a]) => `<div class="row"><div class="t"><b>${esc(q)}</b><small>${esc(a)}</small></div>${sayBtn(q + " " + a, "sm")}</div>`).join("")}</div>` : ""}
      <div class="pager">${prev ? `<a class="btn ghost" href="#/learn/dua/${prev.id}">→ پچھلی</a>` : "<span></span>"}<span class="muted num">${idx + 1} / ${L.duas.length}</span>${next ? `<a class="btn" href="#/learn/dua/${next.id}">اگلی ←</a>` : `<a class="btn gold" href="#/practice/hints">کسوٹی کی مشق</a>`}</div>`;
  });

  route(/^\/learn\/masumeen$/, () => {
    setTop("چودہ معصومینؑ", "/learn");
    app.innerHTML = `<div class="list two">${L.masumeen.map((p, i) => `<a class="row" href="#/learn/masum/${p.id}" style="text-decoration:none"><div class="thumb mnum num">${i + 1}</div><div class="t"><b>${esc(p.name)}</b><small>${esc(p.ord)} • کنیت: ${esc(p.kun)}</small></div><span class="go">‹</span></a>`).join("")}</div>`;
  });
  route(/^\/learn\/masum\/(\w+)$/, m => {
    const idx = L.masumeen.findIndex(p => p.id === m[1]); if (idx < 0) return (location.hash = "/learn/masumeen");
    const P = L.masumeen[idx], prev = L.masumeen[idx - 1], next = L.masumeen[idx + 1];
    setTop(P.name, "/learn/masumeen");
    app.innerHTML = `<div class="sayrow">${sayBtn(P.rows.map(([k, v]) => k + ": " + v).join("۔ ") + (P.note ? "۔ " + P.note : ""))}</div><div class="card" style="padding:0;overflow:hidden"><table class="ptable">${P.rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table></div>
      ${P.note ? `<div class="note">💡 ${esc(P.note)}</div>` : ""}
      ${P.book ? `<div class="spacer"></div><a class="btn ghost block" href="#/learn/profile/${P.id}">کتاب والا تفصیلی خاکہ</a>` : ""}
      <div class="pager">${prev ? `<a class="btn ghost" href="#/learn/masum/${prev.id}">→ پچھلے</a>` : "<span></span>"}<span class="muted num">${idx + 1} / ${L.masumeen.length}</span>${next ? `<a class="btn" href="#/learn/masum/${next.id}">اگلے ←</a>` : `<a class="btn gold" href="#/practice">مشق کریں</a>`}</div>`;
  });
  route(/^\/learn\/shrines$/, () => {
    setTop("مزارات اور مقامات", "/learn");
    app.innerHTML = loading("تصاویر تلاش ہو رہی ہیں…");
    const at = location.hash;
    shrinePhotos().then(ph => {
      if (location.hash !== at) return;
      const n = Object.keys(ph).length;
      app.innerHTML = `${n ? "" : `<div class="note" style="margin-top:0">🖼️ تصاویر ابھی شامل نہیں ہوئیں؛ آنے پر یہاں نظر آئیں گی۔</div><div class="spacer"></div>`}
        <div class="shrines">${SHR.map(s => `<div class="card shrine">${ph[s.id] ? `<img src="${ph[s.id][0]}" alt="${esc(s.n)}" loading="lazy">` : `<div class="pic"><div class="ph"><i>🕌</i></div></div>`}<div class="t">${sayBtn(s.n + "۔ " + s.about, "sm cardsay")}<b>${esc(s.n)}</b><p>${esc(s.about)}</p></div></div>`).join("")}</div>`;
    });
  });

  route(/^\/learn\/hadith$/, () => {
    setTop("احادیث", "/learn");
    app.innerHTML = ["naqi", "askari"].map(i => `<div class="sectionhead"><h3>${imamName[i]} نے فرمایا</h3></div><div class="list">${L.hadith.filter(h => h.imam === i).map((h, n) => `<div class="card hadith">${sayBtn(imamName[i] + " نے فرمایا: " + h.text, "sm cardsay")}<small>${n + 1}۔ ${esc(h.key)}</small><p>${esc(h.text)}</p></div>`).join("")}</div>`).join("");
  });

  route(/^\/learn\/days$/, () => {
    setTop("حدیثِ ایام", "/learn");
    app.innerHTML = `<div class="card"><p style="margin-top:0">صقر بن ابی دلف نے قید خانے میں امام علی نقیؑ سے حدیث «ایام سے دشمنی نہ کرو» کا مطلب پوچھا۔ امامؑ نے فرمایا: ایام سے مراد ہم (محمد و آلِ محمد) ہیں۔</p></div><div class="spacer"></div>
      <div class="card" style="padding:0;overflow:hidden"><table class="ptable">${L.days.map(([d, w]) => `<tr><td>${esc(d)}</td><td>${esc(w)}</td></tr>`).join("")}</table></div>`;
  });

  route(/^\/learn\/shia$/, () => {
    setTop("شیعانِ علیؑ کی صفات", "/learn");
    app.innerHTML = `<div class="card"><p style="margin-top:0">امام حسن عسکریؑ نے شہر کے محافظ سے فرمایا کہ شیعانِ علیؑ وہ ہیں جن میں یہ صفات ہوں:</p><ol style="padding-right:22px;margin:0">${L.shiaQualities.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
      <div class="note">سب سے بڑے دو فرائض: (1) مومن بھائیوں کے حقوق ادا کرنا، (2) دشمنانِ خدا سے تقیہ کرنا۔</div></div>`;
  });

  /* ================= PRACTICE ================= */
  route(/^\/practice$/, () => {
    setTop("مشق", "/");
    app.appendChild(imamSeg(prefs.imam, k => { prefs.imam = k; savePrefs(); render(); }));
    const wrap = document.createElement("div");
    const n = k => byImam(B[k]).length;
    wrap.innerHTML = `<div class="list two">
      ${modeRow("#/practice/envelope", "icon-envelope", "✉️", "پہلا راؤنڈ: لفافہ", `4 سوال • 15 سیکنڈ میں شروع، 30 میں مکمل • ${n("envelope")} سوال`)}
      ${modeRow("#/practice/pictures", "icon-buzzer", "🖼️", "دوسرا راؤنڈ (الف): تصاویر", "مزارات اور مقامات • 5 سیکنڈ • غلط پر منفی نمبر")}
      ${modeRow("#/practice/hints", "icon-hints", "🔎", "دوسرا راؤنڈ (ب): کسوٹی", `اشارے ایک ایک کر کے • دوسرے اشارے کے بعد بزر • ${n("hints")} کارڈ`)}
      ${modeRow("#/practice/rapid", "icon-rapid", "⚡", "تیسرا راؤنڈ: ریپڈ فائر", `60 سیکنڈ • پاس کی سہولت • ${n("rapid")} سوال`)}
      ${modeRow("#/practice/mcq", null, "✅", "کثیر انتخابی ٹیسٹ", `10 سوال • فوری جواب • ${n("mcq")} سوال`)}
      ${modeRow("#/practice/review", null, "🔁", "کمزور سوال دہرائیں", "جن سوالوں میں غلطی ہوئی")}
    </div>`;
    app.appendChild(wrap);
  });
  const modeRow = (h, img, e, t, s) => `<a class="row" href="${h}" style="text-decoration:none"><div class="thumb">${pic(img, "", e)}</div><div class="t"><b>${t}</b><small>${s}</small></div><span class="go">‹</span></a>`;

  function selfMark(el, onMark) {
    el.innerHTML = `<div class="btns"><button class="btn ok lg" data-v="1">✓ صحیح</button><button class="btn no lg" data-v="0">✗ غلط</button></div>`;
    el.onclick = e => { const b = e.target.closest("button[data-v]"); if (!b) return; el.onclick = null; const ok = b.dataset.v === "1"; ok ? sfx.ok() : sfx.no(); onMark(ok); };
  }

  function summary(title, score, max, extraHtml, againHash, backHash = "#/practice") {
    const pct = max ? score / max : 0;
    const stars = pct >= .85 ? "⭐⭐⭐" : pct >= .6 ? "⭐⭐" : pct >= .3 ? "⭐" : "💪";
    app.innerHTML = `<div class="card result"><div class="stars">${stars}</div><div class="big num">${score}${max != null ? ` / ${max}` : ""}</div><p>${title}</p>
      <div class="btns"><a class="btn" href="${againHash}" onclick="setTimeout(()=>window.dispatchEvent(new HashChangeEvent('hashchange')),0)">دوبارہ کھیلیں</a><a class="btn ghost" href="${backHash}">واپس</a></div></div>${extraHtml || ""}`;
  }

  /* ----- Round 1: envelope ----- */
  route(/^\/practice\/envelope$/, () => {
    setTop("لفافہ راؤنڈ", "/practice");
    const qs = pickWeighted(byImam(B.envelope), 4);
    let i = 0, score = 0; const missed = [];
    const step = () => {
      stopTimers();
      if (i >= qs.length) return summary("لفافے کے چار سوال مکمل!", score, qs.length, missed.length ? `<div class="sectionhead"><h3>یہ دہرائیں</h3></div><div class="list">${missed.map(x => `<div class="card"><b>${esc(x.q)}</b><div class="answer">${esc(x.a)}</div></div>`).join("")}</div>` : "", "#/practice/envelope");
      const q = qs[i];
      app.innerHTML = `<div class="play">
        <div class="statusbar"><span class="pill">لفافہ • سوال <span class="num">${i + 1}/4</span></span>${tag(q.imam)}<span class="pill">صحیح: <span class="num">${score}</span></span></div>
        <div class="qcard">${sayBtn(q.q)}<div class="label" id="phase">سوچیں… 15 سیکنڈ میں بولنا شروع کریں</div><div class="q">${esc(q.q)}</div></div>
        <div id="tm" style="margin-bottom:24px"></div>
        <div id="ctl"></div></div>`;
      const ctl = $("#ctl"), phase = $("#phase");
      const reveal = (late) => {
        stopTimers();
        $("#tm").innerHTML = "";
        phase.textContent = late ? "وقت ختم! جواب دیکھیں اور خود کو نمبر دیں" : "اپنا جواب ماڈل جواب سے ملائیں";
        ctl.innerHTML = `<div class="answer">${sayBtn(q.a, "sm cardsay")}<b>ماڈل جواب:</b> ${esc(q.a)}</div><div class="spacer"></div><div id="mk"></div>`;
        selfMark($("#mk"), ok => { mark(q.id, ok); if (ok) score++; else missed.push(q); i++; step(); });
      };
      timer($("#tm"), 15, { cap: "شروع کرنے کا وقت", onEnd: () => reveal(true) });
      autoSay(q.q);
      ctl.innerHTML = `<button class="btn gold lg block" id="go">🎤 میں نے بولنا شروع کر دیا</button>`;
      $("#go").onclick = () => {
        tts.stop(); stopTimers(); phase.textContent = "بولیں! 30 سیکنڈ میں جواب مکمل کریں";
        timer($("#tm"), 30, { cap: "جواب کا وقت", onEnd: () => reveal(false) });
        ctl.innerHTML = `<button class="btn lg block" id="done">جواب مکمل — ماڈل جواب دیکھیں</button>`;
        $("#done").onclick = () => reveal(false);
      };
    };
    step();
  });

  /* ----- Round 2a: pictures (Batch 2) ----- */
  const PIC_OK = 10, PIC_NO = 5;
  route(/^\/practice\/pictures$/, () => {
    setTop("تصاویر کی پہچان", "/practice");
    app.innerHTML = loading("تصاویر تلاش ہو رہی ہیں…");
    const at = location.hash;
    shrinePhotos().then(ph => {
      if (location.hash !== at) return;
      const avail = SHR.filter(s => ph[s.id]);
      if (!avail.length) { app.innerHTML = noPhotosCard("#/practice"); return; }
      const deck = pickWeighted(avail.map(s => ({ id: "p-" + s.id, s })), Math.min(8, avail.length));
      let i = 0, total = 0; const log = [];
      const card = () => {
        stopTimers();
        if (i >= deck.length) return summary(`تصاویر کا راؤنڈ مکمل! (زیادہ سے زیادہ ${deck.length * PIC_OK})`, total, deck.length * PIC_OK, `<div class="list">${log.map(l => `<div class="row"><div class="t"><b>${esc(l.a)}</b><small>${esc(l.msg)}</small></div><b class="num" style="color:${l.p > 0 ? "var(--ok)" : l.p < 0 ? "var(--red)" : "var(--muted)"}">${l.p > 0 ? "+" : ""}${l.p}</b></div>`).join("")}</div>`, "#/practice/pictures");
        const { s, id } = deck[i], photos = ph[s.id], src = photos[Math.floor(Math.random() * photos.length)];
        app.innerHTML = `<div class="play">
          <div class="statusbar"><span class="pill">تصویر <span class="num">${i + 1}/${deck.length}</span></span><span class="pill">کُل نمبر: <span class="num">${total}</span></span></div>
          <div class="photo"><img src="${src}" alt="کون سا مقام؟"></div>
          <div id="area"></div></div>`;
        const finish = (p, msg, ok) => {
          stopTimers(); total += p; log.push({ a: s.n, p, msg });
          if (ok != null) mark(id, ok);
          $("#area").innerHTML = `<div class="answer ${p < 0 ? "wrong" : ""}"><b>جواب:</b> ${esc(s.n)} <span class="num" style="float:left">${p > 0 ? "+" : ""}${p}</span><br><small>${esc(msg)}</small><p class="about">${sayBtn(s.n + "۔ " + s.about, "sm cardsay")}${esc(s.about)}</p></div><div class="spacer"></div><button class="btn lg block" id="nxt">${i + 1 < deck.length ? "اگلی تصویر ←" : "نتیجہ دیکھیں"}</button>`;
          $("#nxt").onclick = () => { i++; card(); };
        };
        $("#area").innerHTML = `<p class="muted center" style="margin:6px 0">یہ کون سا مقام ہے؟ معلوم ہو تو بزر دبائیں۔</p><button class="buzz" id="bz">🔔 بزر! (+${PIC_OK} / −${PIC_NO})</button><div class="spacer"></div><div class="btns"><button class="btn ghost" id="ps">پاس (0)</button></div>`;
        $("#ps").onclick = () => finish(0, "پاس کیا — کوئی نمبر نہیں", null);
        $("#bz").onclick = () => {
          sfx.buzz();
          const opts = choicesFor(s.n, SHR.map(x => x.n));
          $("#area").innerHTML = `<div id="tm" style="margin-bottom:26px"></div><div class="choices">${opts.map((o, n) => `<button class="choice" data-o="${esc(o)}"><span class="k num">${n + 1}</span>${esc(o)}</button>`).join("")}</div>`;
          timer($("#tm"), 5, { small: true, cap: "5 سیکنڈ میں جواب", onEnd: () => { sfx.no(); finish(-PIC_NO, "وقت ختم — منفی نمبر", false); } });
          $(".choices").onclick = e => {
            const b = e.target.closest(".choice"); if (!b) return;
            const ok = b.dataset.o === s.n; ok ? sfx.ok() : sfx.no();
            finish(ok ? PIC_OK : -PIC_NO, ok ? "صحیح پہچانا!" : `غلط جواب (${b.dataset.o}) — منفی نمبر`, ok);
          };
        };
      };
      card();
    });
  });

  /* ----- Round 2b: hints (kasauti) ----- */
  const HINT_PTS = { 2: 15, 3: 10, 4: 5 };
  route(/^\/practice\/hints$/, () => {
    setTop("کسوٹی", "/practice");
    const pool = byImam(B.hints), deck = pickWeighted(pool, 5);
    let i = 0, total = 0; const log = [];
    const card = () => {
      stopTimers();
      if (i >= deck.length) return summary("کسوٹی کے پانچ کارڈ مکمل! (زیادہ سے زیادہ 75)", total, 75, `<div class="list">${log.map(l => `<div class="row"><div class="t"><b>${esc(l.a)}</b><small>${esc(l.msg)}</small></div><b class="num" style="color:${l.p > 0 ? "var(--ok)" : l.p < 0 ? "var(--red)" : "var(--muted)"}">${l.p > 0 ? "+" : ""}${l.p}</b></div>`).join("")}</div>`, "#/practice/hints");
      const h = deck[i]; let shown = 1, over = false;
      app.innerHTML = `<div class="play">
        <div class="statusbar"><span class="pill">کارڈ <span class="num">${i + 1}/5</span></span><span class="pill">کُل نمبر: <span class="num">${total}</span></span></div>
        <div class="qcard"><div class="label">${h.imam === "dua" ? "میں کون سی دعا یا زیارت ہوں؟" : "میں کون ہوں؟"}</div><div class="hints" id="hs"></div></div>
        <div id="area"></div></div>`;
      const drawHints = () => {
        $("#hs").innerHTML = h.hints.map((t, n) => n < shown || over
          ? `<div class="hint"><span class="n ${n >= 1 ? "pts" : ""}">${n + 1}</span><p>${esc(t)}</p>${sayBtn(t, "sm")}</div>`
          : `<div class="hint hidden"><span class="n">${n + 1}</span><p>اشارہ ${n + 1} <span class="muted">(${HINT_PTS[n + 1]} نمبر)</span></p></div>`).join("");
      };
      const controls = () => {
        drawHints();
        const locked = shown < 2;
        $("#area").innerHTML = `<button class="buzz ${locked ? "locked" : ""}" id="bz">${locked ? "🔒 بزر دوسرے اشارے کے بعد کھلے گا" : `🔔 بزر! (${HINT_PTS[shown]} نمبر)`}</button>
          <div class="spacer"></div><div class="btns"><button class="btn ghost" id="nx" ${shown >= 4 ? "disabled" : ""}>اگلا اشارہ</button>${shown >= 4 ? `<button class="btn gold" id="giveup">جواب دکھائیں (0)</button>` : ""}</div>`;
        $("#nx").onclick = () => { shown++; sfx.tick(); controls(); autoSay(h.hints[shown - 1]); };
        if ($("#giveup")) $("#giveup").onclick = () => finish(0, "جواب نہیں دیا", null);
        $("#bz").onclick = () => { if (shown < 2) { toast("پہلے اشارے پر بزر نہیں دبا سکتے!"); sfx.no(); return; } buzz(); };
      };
      const finish = (p, msg, ok) => {
        stopTimers(); over = true; total += p; log.push({ a: h.a, p, msg });
        if (ok != null) mark(h.id, ok);
        drawHints();
        $("#area").innerHTML = `<div class="answer ${p < 0 ? "wrong" : ""}"><b>جواب:</b> ${esc(h.a)} <span class="num" style="float:left">${p > 0 ? "+" : ""}${p}</span> ${sayBtn(h.a, "sm")}<br><small>${esc(msg)}</small></div><div class="spacer"></div><button class="btn lg block" id="nxt">${i + 1 < deck.length ? "اگلا کارڈ ←" : "نتیجہ دیکھیں"}</button>`;
        $("#nxt").onclick = () => { i++; card(); };
      };
      const buzz = () => {
        sfx.buzz(); const pts = HINT_PTS[shown];
        const same = B.hints.filter(x => grp(x) === grp(h)).map(x => x.a);
        const opts = choicesFor(h.a, same.filter(a => a !== h.a).length >= 3 ? same : B.hints.map(x => x.a));
        $("#area").innerHTML = `<div id="tm" style="margin-bottom:26px"></div><div class="choices">${opts.map((o, n) => `<button class="choice" data-o="${esc(o)}"><span class="k num">${n + 1}</span>${esc(o)}</button>`).join("")}</div>`;
        timer($("#tm"), 5, { small: true, cap: "5 سیکنڈ میں جواب", onEnd: () => { sfx.no(); finish(-pts, "وقت ختم — منفی نمبر", false); } });
        $(".choices").onclick = e => {
          const b = e.target.closest(".choice"); if (!b) return;
          const ok = b.dataset.o === h.a; ok ? sfx.ok() : sfx.no();
          finish(ok ? pts : -pts, ok ? `اشارہ ${shown} پر صحیح جواب` : `غلط جواب (${b.dataset.o}) — منفی نمبر`, ok);
        };
      };
      controls(); autoSay(h.hints[0]);
    };
    card();
  });

  /* ----- Round 3: rapid fire ----- */
  route(/^\/practice\/rapid$/, () => {
    setTop("ریپڈ فائر", "/practice");
    app.innerHTML = `<div class="card center"><div style="font-size:calc(54px * var(--fs))">⚡</div><h2 style="margin:0;color:var(--green-d)">60 سیکنڈ!</h2><p>سوال دیکھتے ہی جواب بولیں، پھر «جواب دیکھیں» دبا کر خود کو نمبر دیں۔ نہ آتا ہو تو «پاس»۔</p><button class="btn gold lg" id="start">شروع کریں</button></div>`;
    $("#start").onclick = () => {
      const deck = pickWeighted(byImam(B.rapid), 60);
      let i = 0, right = 0, done = false; const missed = [];
      app.innerHTML = `<div class="play"><div class="statusbar"><span class="pill">صحیح: <b class="num" id="rc">0</b></span><div id="tm"></div><span class="pill">سوال: <b class="num" id="qn">1</b></span></div>
        <div class="qcard"><span id="qs"></span><div class="q" id="q"></div><div id="ans" class="hide answer" style="margin-top:8px"></div></div><div id="ctl"></div></div>`;
      const end = () => {
        if (done) return; done = true; stopTimers();
        summary("60 سیکنڈ میں صحیح جوابات", right, null, missed.length ? `<div class="sectionhead"><h3>یہ دہرائیں</h3></div><div class="list two">${missed.map(x => `<div class="card"><b>${esc(x.q)}</b><div class="answer">${esc(x.a)}</div></div>`).join("")}</div>` : "", "#/practice/rapid");
      };
      timer($("#tm"), 60, { small: true, onEnd: end });
      const show = () => {
        if (i >= deck.length) return end();
        const q = deck[i]; tts.stop(); $("#q").textContent = q.q; $("#qs").innerHTML = sayBtn(q.q); $("#qn").textContent = i + 1; $("#ans").classList.add("hide"); autoSay(q.q);
        $("#ctl").innerHTML = `<div class="btns"><button class="btn lg" id="see">جواب دیکھیں</button><button class="btn ghost lg" id="pass">پاس ←</button></div>`;
        $("#pass").onclick = () => { missed.push(q); i++; show(); };
        $("#see").onclick = () => {
          $("#ans").innerHTML = `${sayBtn(q.a, "sm cardsay")}<b>جواب:</b> ${esc(q.a)}`; $("#ans").classList.remove("hide");
          selfMark($("#ctl"), ok => { mark(q.id, ok); if (ok) { right++; $("#rc").textContent = right; } else missed.push(q); i++; show(); });
        };
      };
      show();
    };
  });

  /* ----- MCQ test ----- */
  route(/^\/practice\/mcq$/, () => {
    setTop("کثیر انتخابی ٹیسٹ", "/practice");
    const qs = pickWeighted(byImam(B.mcq), 10);
    let i = 0, score = 0; const wrong = [];
    const step = () => {
      if (i >= qs.length) return summary("دس سوالوں کا ٹیسٹ مکمل", score, qs.length, wrong.length ? `<div class="sectionhead"><h3>درست جوابات</h3></div><div class="list">${wrong.map(x => `<div class="card"><b>${esc(x.q)}</b><div class="answer">${esc(x.a)}</div></div>`).join("")}</div>` : "", "#/practice/mcq");
      const q = qs[i], opts = shuffle([q.a, ...q.o]);
      app.innerHTML = `<div class="play"><div class="statusbar"><span class="pill">سوال <span class="num">${i + 1}/${qs.length}</span></span>${tag(q.imam)}<span class="pill">صحیح: <span class="num">${score}</span></span></div>
        <div class="bar"><i style="width:${(i / qs.length) * 100}%"></i></div>
        <div class="qcard">${sayBtn(q.q + " " + opts.map((o, n) => "ابجد"[n] + "، " + o).join("۔ "))}<div class="q">${esc(q.q)}</div></div>
        <div class="choices">${opts.map((o, n) => `<button class="choice" data-o="${esc(o)}"><span class="k num">${"ابجد"[n]}</span>${esc(o)}</button>`).join("")}</div><div id="nx"></div></div>`;
      autoSay(q.q + " " + opts.map((o, n) => "ابجد"[n] + "، " + o).join("۔ "));
      $(".choices").onclick = e => {
        const b = e.target.closest(".choice"); if (!b || b.disabled) return;
        tts.stop(); const ok = b.dataset.o === q.a; mark(q.id, ok); ok ? (score++, sfx.ok()) : (wrong.push(q), sfx.no());
        $$(".choice").forEach(c => { c.disabled = true; if (c.dataset.o === q.a) c.classList.add("right"); });
        if (!ok) b.classList.add("wrong");
        $("#nx").innerHTML = `<button class="btn lg block">${i + 1 < qs.length ? "اگلا سوال ←" : "نتیجہ دیکھیں"}</button>`;
        $("#nx button").onclick = () => { i++; step(); };
      };
    };
    step();
  });

  /* ----- review weak items ----- */
  function weakIds() {
    return Object.entries(stats).filter(([id, s]) => ITEMS[id] && s.w > 0 && s.w >= s.r)
      .sort((a, b) => (b[1].w - b[1].r) - (a[1].w - a[1].r)).map(([id]) => id);
  }
  route(/^\/practice\/review$/, () => {
    setTop("کمزور سوال دہرائیں", "/practice");
    const ids = shuffle(weakIds()).slice(0, 15);
    if (!ids.length) { app.innerHTML = `<div class="card empty"><div style="font-size:calc(50px * var(--fs))">🌟</div><p>ابھی کوئی کمزور سوال نہیں! پہلے کچھ مشق کریں۔</p><a class="btn" href="#/practice/mcq">ٹیسٹ دیں</a></div>`; return; }
    let i = 0, right = 0;
    const step = () => {
      if (i >= ids.length) return summary("دہرائی مکمل", right, ids.length, "", "#/practice/review");
      const it = ITEMS[ids[i]];
      app.innerHTML = `<div class="play"><div class="statusbar"><span class="pill">${typeName[it.type]}</span><span class="pill num">${i + 1}/${ids.length}</span></div>
        ${it.type === "pic" ? `<div class="photo"><img src="images/shrines/${it.shrine}-1.jpg" alt="" onerror="this.parentNode.remove()"></div>` : ""}
        <div class="qcard">${sayBtn(it.q)}<div class="q" style="font-size:calc(${it.type === "hint" ? 19 : 24}px * var(--fs))">${esc(it.q)}</div></div><div id="ans"></div><div id="ctl"><button class="btn lg block" id="see">جواب دیکھیں</button></div></div>`;
      $("#see").onclick = () => {
        $("#ans").innerHTML = `<div class="answer">${sayBtn(it.a, "sm cardsay")}<b>جواب:</b> ${esc(it.a)}</div>`;
        selfMark($("#ctl"), ok => { mark(ids[i], ok); if (ok) right++; i++; step(); });
      };
    };
    step();
  });

  /* ================= PROGRESS ================= */
  route(/^\/progress$/, () => {
    setTop("میری پیش رفت", "/");
    const ids = Object.keys(ITEMS), groups = { env: [], rapid: [], hint: [], mcq: [], pic: [] };
    ids.forEach(id => groups[ITEMS[id].type].push(id));
    const agg = list => list.reduce((a, id) => { const s = stats[id]; if (s) { a.seen++; a.r += s.r; a.w += s.w; } return a; }, { seen: 0, r: 0, w: 0 });
    const all = agg(ids), acc = all.r + all.w ? Math.round(all.r * 100 / (all.r + all.w)) : 0;
    const weak = weakIds().slice(0, 12);
    const imamAgg = k => agg(ids.filter(id => ITEMS[id].imam === k));
    app.innerHTML = `<div class="grid3">
        <div class="card center"><div class="big num" style="font-size:calc(34px * var(--fs));color:var(--green)">${all.seen}</div><small class="muted">سوالات دیکھے</small></div>
        <div class="card center"><div class="big num" style="font-size:calc(34px * var(--fs));color:var(--green)">${acc}%</div><small class="muted">درستگی</small></div>
        <div class="card center"><div class="big num" style="font-size:calc(34px * var(--fs));color:var(--red)">${weakIds().length}</div><small class="muted">کمزور سوال</small></div>
      </div>
      <div class="sectionhead"><h3>راؤنڈ کے حساب سے</h3></div>
      <div class="card">${Object.entries(groups).map(([k, l]) => { const a = agg(l); return `<div style="margin-bottom:8px"><div style="display:flex;justify-content:space-between"><b>${typeName[k]}</b><span class="muted num">${a.seen}/${l.length}</span></div><div class="bar"><i style="width:${l.length ? a.seen * 100 / l.length : 0}%"></i></div></div>`; }).join("")}</div>
      <div class="sectionhead"><h3>حصے کے حساب سے</h3></div>
      <div class="grid3 five">${["naqi", "askari", "m14", "dua", "sahaba"].map(k => { const a = imamAgg(k); const p = a.r + a.w ? Math.round(a.r * 100 / (a.r + a.w)) : 0; return `<div class="card"><b>${imamName[k]}</b><div class="bar" style="margin-top:6px"><i style="width:${p}%"></i></div><small class="muted">درستگی <span class="num">${p}%</span></small></div>`; }).join("")}</div>
      <div class="sectionhead"><h3>سب سے زیادہ مشق چاہیے</h3></div>
      ${weak.length ? `<div class="list">${weak.map(id => `<div class="card"><small class="muted">${typeName[ITEMS[id].type]}</small>${ITEMS[id].type === "pic" ? `<div class="photo sm"><img src="images/shrines/${ITEMS[id].shrine}-1.jpg" alt="" onerror="this.parentNode.remove()"></div>` : ""}<div><b>${esc(ITEMS[id].q.length > 140 ? ITEMS[id].q.slice(0, 140) + "…" : ITEMS[id].q)}</b></div><div class="answer" style="font-size:calc(16px * var(--fs))">${esc(ITEMS[id].a)}</div></div>`).join("")}</div><div class="spacer"></div><a class="btn block" href="#/practice/review">🔁 کمزور سوال دہرائیں</a>` : `<div class="card empty">ابھی کوئی کمزور سوال نہیں۔</div>`}
      <div class="sectionhead"><h3>ترتیبات</h3></div>
      <div class="card">
        <label class="check"><input type="checkbox" id="ar" ${prefs.autoRead ? "checked" : ""}> 🔊 مشق میں سوال خود بخود آواز سے پڑھے جائیں</label>
        <div class="field" style="margin-top:8px"><label>پڑھنے کی رفتار</label><div class="seg" id="rt">${RATES.map(v => `<button data-v="${v}" class="${prefs.rate === v ? "on" : ""}">${RATE_NAME[v]} <small class="rtx">${rateLabel(v)}</small></button>`).join("")}</div></div>
        <div class="card testread">${sayBtn(TEST_TEXT, "cardsay")}<p>${esc(TEST_TEXT)}</p><small class="muted" id="hlmode">${hlModeText()}</small></div>
        ${tts.ok ? "" : `<p class="muted">یہ براؤزر آواز سے پڑھنے کی سہولت نہیں رکھتا۔</p>`}
        <p class="muted" style="font-size:calc(14px * var(--fs));margin:4px 0 0">کسی بھی لفظ پر ٹیپ کریں تو وہیں سے پڑھنا شروع ہوگا۔ آواز براؤزر کی اپنی ہے۔ بہترین اردو آواز: اینڈرائیڈ پر Chrome، یا کمپیوٹر پر Microsoft Edge۔ حروف کا سائز اوپر «آ» بٹن سے بدلیں۔</p>
      </div>
      <div class="spacer"></div><div class="btns"><button class="btn ghost" id="snd">${prefs.sound ? "🔔 بزر کی آواز: آن" : "🔕 بزر کی آواز: آف"}</button><button class="btn ghost" id="rst">پیش رفت صاف کریں</button></div>`;
    $("#snd").onclick = () => { prefs.sound = !prefs.sound; savePrefs(); render(); };
    $("#ar").onchange = e => { prefs.autoRead = e.target.checked; savePrefs(); };
    $("#rt").onclick = e => { const b = e.target.closest("button"); if (!b) return; tts.setRate(+b.dataset.v); $$("#rt button").forEach(x => x.classList.toggle("on", x === b)); if (!tts.cur) tts.say(TEST_TEXT, $(".testread .say")); };
    const hlTimer = setInterval(() => { const el = $("#hlmode"); const t = hlModeText(); if (el && el.textContent !== t) el.textContent = t; }, 1000); onLeave(() => clearInterval(hlTimer));
    $("#rst").onclick = async () => { if (await ask("ساری پیش رفت مٹا دیں؟")) { stats = {}; store.set("nq_stats", stats); render(); } };
  });

  /* ================= COMPETITION ================= */
  const compDefault = () => ({
    teams: [{ name: "ٹیم الف", score: 0 }, { name: "ٹیم ب", score: 0 }, { name: "ٹیم ج", score: 0 }],
    pts: { env: 10, rapid: 5, h2: 15, h3: 10, h4: 5, picOk: 10, picNo: 5 },
    seed: Math.floor(Math.random() * 1e9), usedEnv: [], usedHints: [], usedRapid: [], usedPics: [], active: 0, withM14: true, withDua: true, withSahaba: true
  });
  let comp = Object.assign(compDefault(), store.get("nq_comp", {}));
  comp.pts = Object.assign(compDefault().pts, comp.pts);
  const inComp = x => (comp.withM14 || x.imam !== "m14") && (comp.withDua || x.imam !== "dua") && (comp.withSahaba || x.imam !== "sahaba");
  const saveComp = () => store.set("nq_comp", comp);
  const KEYS = ["A", "S", "D"];
  function seeded(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function envelopes() {
    const r = seeded(comp.seed), a = B.envelope.filter(inComp);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    const out = []; for (let i = 0; i + 4 <= a.length; i += 4) out.push(a.slice(i, i + 4)); return out;
  }
  function scoreboard(opts = {}) {
    return `<div class="scoreboard">${comp.teams.map((t, n) => `<div class="team ${opts.active === n ? "active" : ""} ${opts.buzzed === n ? "buzzed" : ""} ${(opts.out || []).includes(n) ? "out" : ""}" data-t="${n}">${opts.keys ? `<span class="key">${KEYS[n]}</span>` : ""}<div class="nm">${esc(t.name)}</div><div class="sc">${t.score}</div></div>`).join("")}</div>`;
  }
  function addScore(n, p) { comp.teams[n].score += p; saveComp(); }
  function projectorBtn() {
    const b = document.createElement("button"); b.className = "btn ghost"; b.textContent = "⛶ پروجیکٹر";
    b.onclick = () => { document.body.classList.toggle("projector"); if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); };
    return b;
  }

  route(/^\/comp$/, () => {
    setTop("مقابلہ", "/");
    const P = comp.pts;
    app.innerHTML = `${scoreboard({ keys: true })}
      <div class="sectionhead"><h3>راؤنڈ منتخب کریں</h3></div>
      <div class="list two">
        ${modeRow("#/comp/envelope", "icon-envelope", "✉️", "پہلا راؤنڈ: لفافہ", `لفافہ چنیں • 4 سوال • ہر صحیح پر ${P.env} نمبر`)}
        ${modeRow("#/comp/pictures", "icon-buzzer", "🖼️", "دوسرا راؤنڈ (الف): تصاویر", `بزر کیز A / S / D • 5 سیکنڈ • +${P.picOk} / −${P.picNo}`)}
        ${modeRow("#/comp/hints", "icon-hints", "🔎", "دوسرا راؤنڈ (ب): کسوٹی", `بزر کیز A / S / D • ${P.h2} / ${P.h3} / ${P.h4} نمبر`)}
        ${modeRow("#/comp/rapid", "icon-rapid", "⚡", "تیسرا راؤنڈ: ریپڈ فائر", `ہر ٹیم 60 سیکنڈ • ہر صحیح پر ${P.rapid} نمبر`)}
      </div>
      <div class="sectionhead"><h3>ترتیبات</h3></div>
      <div class="card"><div class="grid3">${comp.teams.map((t, n) => `<div class="field"><label>ٹیم ${n + 1} کا نام (کی ${KEYS[n]})</label><input data-team="${n}" value="${esc(t.name)}"></div>`).join("")}</div>
        <div class="spacer"></div>
        <div class="grid4">
          <div class="field"><label>لفافہ: صحیح جواب</label><input type="number" data-p="env" value="${P.env}"></div>
          <div class="field"><label>ریپڈ فائر: صحیح جواب</label><input type="number" data-p="rapid" value="${P.rapid}"></div>
          <div class="field"><label>کسوٹی: اشارہ 2</label><input type="number" data-p="h2" value="${P.h2}"></div>
          <div class="field"><label>کسوٹی: اشارہ 3</label><input type="number" data-p="h3" value="${P.h3}"></div>
          <div class="field"><label>کسوٹی: اشارہ 4</label><input type="number" data-p="h4" value="${P.h4}"></div>
          <div class="field"><label>تصاویر: صحیح جواب</label><input type="number" data-p="picOk" value="${P.picOk}"></div>
          <div class="field"><label>تصاویر: غلط یا دیر (منفی)</label><input type="number" data-p="picNo" value="${P.picNo}"></div>
        </div>
        <p class="muted" style="font-size:calc(14px * var(--fs));margin:6px 0 0">کسوٹی میں غلط یا دیر سے جواب پر اُسی اشارے کے برابر منفی نمبر کٹیں گے۔</p>
        <label class="check"><input type="checkbox" id="m14" ${comp.withM14 ? "checked" : ""}> چودہ معصومینؑ کے سوالات بھی شامل کریں (لفافہ، کسوٹی، ریپڈ فائر)</label>
        <label class="check"><input type="checkbox" id="dua" ${comp.withDua ? "checked" : ""}> دعاؤں اور زیارات کے سوالات بھی شامل کریں (لفافہ، کسوٹی، ریپڈ فائر)</label>
        <label class="check"><input type="checkbox" id="sahaba" ${comp.withSahaba ? "checked" : ""}> صحابہ اور شخصیات کے سوالات بھی شامل کریں (لفافہ، کسوٹی، ریپڈ فائر)</label>
      </div>
      <div class="spacer"></div>
      <div class="btns"><button class="btn ghost" id="zero">اسکور صفر کریں</button><button class="btn no" id="newc">نیا مقابلہ (سب صاف)</button></div>`;
    $$("input[data-team]").forEach(inp => inp.oninput = () => { comp.teams[+inp.dataset.team].name = inp.value || `ٹیم ${+inp.dataset.team + 1}`; saveComp(); $$(".team .nm")[+inp.dataset.team].textContent = comp.teams[+inp.dataset.team].name; });
    $("#m14").onchange = e => { comp.withM14 = e.target.checked; comp.usedEnv = []; saveComp(); toast(comp.withM14 ? "چودہ معصومینؑ کے سوالات شامل" : "چودہ معصومینؑ کے سوالات نکال دیے"); };
    $("#dua").onchange = e => { comp.withDua = e.target.checked; comp.usedEnv = []; saveComp(); toast(comp.withDua ? "دعاؤں اور زیارات کے سوالات شامل" : "دعاؤں اور زیارات کے سوالات نکال دیے"); };
    $("#sahaba").onchange = e => { comp.withSahaba = e.target.checked; comp.usedEnv = []; saveComp(); toast(comp.withSahaba ? "صحابہ اور شخصیات کے سوالات شامل" : "صحابہ اور شخصیات کے سوالات نکال دیے"); };
    $$("input[data-p]").forEach(inp => inp.onchange = () => { comp.pts[inp.dataset.p] = Math.max(0, parseInt(inp.value, 10) || 0); saveComp(); });
    $("#zero").onclick = async () => { if (await ask("تینوں ٹیموں کا اسکور صفر کر دیں؟")) { comp.teams.forEach(t => t.score = 0); saveComp(); render(); } };
    $("#newc").onclick = async () => { if (await ask("نیا مقابلہ؟ اسکور، استعمال شدہ لفافے اور سوال سب صاف ہو جائیں گے۔")) { const names = comp.teams.map(t => t.name); comp = compDefault(); comp.teams.forEach((t, n) => t.name = names[n]); comp.pts = Object.assign({}, comp.pts, store.get("nq_comp", {}).pts || {}); saveComp(); render(); } };
  });

  function teamPicker(cur, onPick) {
    const w = document.createElement("div"); w.className = "seg";
    w.innerHTML = comp.teams.map((t, n) => `<button data-n="${n}" class="${n === cur ? "on" : ""}">${esc(t.name)}</button>`).join("");
    w.onclick = e => { const b = e.target.closest("button"); if (b) onPick(+b.dataset.n); };
    return w;
  }

  /* ----- comp: envelope ----- */
  route(/^\/comp\/envelope$/, () => {
    setTop("لفافہ راؤنڈ", "/comp");
    const envs = envelopes();
    app.innerHTML = `${scoreboard({ active: comp.active })}<div class="sectionhead"><h3>باری کس ٹیم کی ہے؟</h3></div><div id="tp"></div>
      <div class="sectionhead"><h3>لفافہ چنیں</h3></div>
      <div class="env-grid">${envs.map((e, n) => `<button class="env ${comp.usedEnv.includes(n) ? "used" : ""}" data-e="${n}">${n + 1}</button>`).join("")}</div>
      <div class="spacer"></div><div class="btns" id="pb"></div>`;
    $("#tp").appendChild(teamPicker(comp.active, n => { comp.active = n; saveComp(); render(); }));
    $("#pb").appendChild(projectorBtn());
    $(".env-grid").onclick = async e => {
      const b = e.target.closest(".env"); if (!b) return;
      const n = +b.dataset.e;
      if (comp.usedEnv.includes(n) && !(await ask("یہ لفافہ استعمال ہو چکا ہے۔ دوبارہ کھولیں؟"))) return;
      if (!comp.usedEnv.includes(n)) { comp.usedEnv.push(n); saveComp(); }
      runEnvelope(envs[n], n);
    };
  });
  function runEnvelope(qs, envNo) {
    const team = comp.active, proj = document.body.classList.contains("projector");
    let i = 0, got = 0;
    const step = () => {
      stopTimers(); if (proj) document.body.classList.add("projector");
      if (i >= qs.length) {
        app.innerHTML = `${scoreboard({ active: team })}<div class="card result"><div style="font-size:calc(44px * var(--fs))">✉️</div><p>لفافہ <span class="num">${envNo + 1}</span> مکمل — ${esc(comp.teams[team].name)}: <b class="num">${got}/4</b> صحیح</p><a class="btn" href="#/comp/envelope" onclick="setTimeout(()=>window.dispatchEvent(new HashChangeEvent('hashchange')),0)">اگلی ٹیم / اگلا لفافہ</a></div>`;
        return;
      }
      const q = qs[i];
      app.innerHTML = `${scoreboard({ active: team })}<div class="play" style="margin-top:12px">
        <div class="statusbar"><span class="pill">لفافہ <span class="num">${envNo + 1}</span> • سوال <span class="num">${i + 1}/4</span></span><span class="pill">${esc(comp.teams[team].name)}</span></div>
        <div class="qcard">${sayBtn(q.q)}<div class="label" id="phase">15 سیکنڈ میں جواب شروع کریں</div><div class="q">${esc(q.q)}</div></div>
        <div id="tm" style="margin-bottom:24px"></div><div id="ans"></div>
        <div class="judge"><span class="lbl">جج کے بٹن</span><div id="ctl"></div></div></div>`;
      const ctl = $("#ctl"), phase = $("#phase");
      const judge = (late) => {
        stopTimers(); $("#tm").innerHTML = "";
        phase.textContent = late ? "وقت ختم!" : "جج فیصلہ کریں";
        ctl.innerHTML = `<button class="btn ghost block" id="show">👁 ماڈل جواب دکھائیں</button><div class="spacer"></div><div class="btns"><button class="btn ok lg" id="y">✓ صحیح (+${comp.pts.env})</button><button class="btn no lg" id="n">✗ غلط</button></div>`;
        $("#show").onclick = () => { $("#ans").innerHTML = `<div class="answer">${sayBtn(q.a, "sm cardsay")}<b>ماڈل جواب:</b> ${esc(q.a)}</div>`; };
        $("#y").onclick = () => { sfx.ok(); addScore(team, comp.pts.env); got++; i++; step(); };
        $("#n").onclick = () => { sfx.no(); i++; step(); };
      };
      timer($("#tm"), 15, { cap: "شروع کرنے کا وقت", onEnd: () => judge(true) });
      ctl.innerHTML = `<button class="btn gold lg block" id="go">جواب شروع ہو گیا ← 30 سیکنڈ</button>`;
      $("#go").onclick = () => {
        stopTimers(); phase.textContent = "30 سیکنڈ میں جواب مکمل کریں";
        timer($("#tm"), 30, { cap: "جواب کا وقت", onEnd: () => judge(false) });
        ctl.innerHTML = `<button class="btn lg block" id="dn">جواب مکمل</button>`; $("#dn").onclick = () => judge(false);
      };
    };
    step();
  }

  /* ----- comp: pictures ----- */
  route(/^\/comp\/pictures$/, () => {
    setTop("تصاویر — بزر راؤنڈ", "/comp");
    const proj = document.body.classList.contains("projector");
    app.innerHTML = loading("تصاویر تلاش ہو رہی ہیں…");
    const at = location.hash;
    shrinePhotos().then(ph => {
      if (location.hash !== at) return;
      if (proj) document.body.classList.add("projector");
      const avail = SHR.filter(s => ph[s.id]);
      if (!avail.length) { app.innerHTML = noPhotosCard("#/comp"); return; }
      const left = avail.filter(s => !comp.usedPics.includes(s.id));
      if (!left.length) { app.innerHTML = `<div class="card empty"><p>سب تصاویر استعمال ہو چکی ہیں۔</p><button class="btn" id="rs">تصاویر دوبارہ شروع کریں</button></div>`; $("#rs").onclick = () => { comp.usedPics = []; saveComp(); render(); }; return; }
      const s = shuffle(left)[0], src = shuffle(ph[s.id])[0];
      let buzzed = null, over = false, late = false, showAns = false;
      const draw = () => {
        if (proj || document.body.classList.contains("projector")) document.body.classList.add("projector");
        app.innerHTML = `${scoreboard({ keys: true, buzzed })}
          <div class="play" style="margin-top:12px">
            <div class="statusbar"><span class="pill">یہ کون سا مقام ہے؟</span><span class="pill">باقی تصاویر: <span class="num">${left.length}</span></span></div>
            <div class="photo"><img src="${src}" alt="کون سا مقام؟"></div>
            <div id="tm"></div><div id="ans">${over || showAns ? `<div class="answer"><b>جواب:</b> ${esc(s.n)}${over ? `<p class="about">${esc(s.about)}</p>` : ""}</div>` : ""}</div>
            <div class="team-buzzers">${comp.teams.map((t, n) => `<button class="buzz ${buzzed != null || over ? "locked" : ""}" data-b="${n}">🔔 ${esc(t.name)} <span class="num">(${KEYS[n]})</span></button>`).join("")}</div>
            <div class="judge"><span class="lbl">جج کے بٹن</span><div id="ctl"></div></div>
            <div class="btns" id="pb"></div>
          </div>`;
        $("#pb").appendChild(projectorBtn());
        $(".team-buzzers").onclick = e => { const b = e.target.closest("[data-b]"); if (b) doBuzz(+b.dataset.b); };
        const ctl = $("#ctl");
        if (over) {
          ctl.innerHTML = `<button class="btn lg block" id="nxt">اگلی تصویر ←</button>`;
          $("#nxt").onclick = () => render();
        } else if (buzzed != null) {
          const ok = comp.pts.picOk, no = comp.pts.picNo;
          timer($("#tm"), 5, { small: true, cap: "5 سیکنڈ میں جواب شروع", onEnd: () => { late = true; toast("5 سیکنڈ ختم — دیر سے جواب پر منفی نمبر"); } });
          ctl.innerHTML = `<button class="btn ghost block" id="sa">👁 جواب (جج کے لیے)</button><div class="spacer"></div><div class="btns"><button class="btn ok lg" id="y">✓ صحیح (+${ok})</button><button class="btn no lg" id="n">✗ غلط / دیر (−${no})</button></div>`;
          $("#sa").onclick = () => { $("#ans").innerHTML = `<div class="answer"><b>جواب:</b> ${esc(s.n)}</div>`; };
          $("#y").onclick = () => { stopTimers(); sfx.ok(); addScore(buzzed, ok); finish(); };
          $("#n").onclick = () => { stopTimers(); sfx.no(); addScore(buzzed, -no); finish(); toast("منفی نمبر — یہ تصویر ختم (دوسری ٹیم کو موقع نہیں)"); };
        } else {
          ctl.innerHTML = `<div class="btns"><button class="btn ghost" id="sa">👁 جواب ${showAns ? "چھپائیں" : "(جج کے لیے)"}</button><button class="btn gold" id="skip">کسی نے بزر نہیں دبایا ←</button></div>`;
          $("#sa").onclick = () => { showAns = !showAns; draw(); };
          $("#skip").onclick = () => finish();
        }
      };
      const finish = () => { over = true; buzzed = null; if (!comp.usedPics.includes(s.id)) comp.usedPics.push(s.id); saveComp(); draw(); };
      const doBuzz = n => { if (over || buzzed != null) return; buzzed = n; showAns = false; sfx.buzz(); draw(); };
      const onKey = e => { const k = { KeyA: 0, KeyS: 1, KeyD: 2 }[e.code]; if (k != null && !/input/i.test(document.activeElement.tagName)) { e.preventDefault(); doBuzz(k); } };
      document.addEventListener("keydown", onKey); onLeave(() => document.removeEventListener("keydown", onKey));
      draw();
    });
  });

  /* ----- comp: hints (buzzer) ----- */
  route(/^\/comp\/hints$/, () => {
    setTop("کسوٹی — بزر راؤنڈ", "/comp");
    const left = B.hints.filter(h => inComp(h) && !comp.usedHints.includes(h.id));
    if (!left.length) { app.innerHTML = `<div class="card empty"><p>سب کسوٹی کارڈ استعمال ہو چکے ہیں۔</p><button class="btn" id="rs">کارڈ دوبارہ شروع کریں</button></div>`; $("#rs").onclick = () => { comp.usedHints = []; saveComp(); render(); }; return; }
    const h = shuffle(left)[0], proj = document.body.classList.contains("projector");
    let shown = 1, buzzed = null, out = [], over = false;
    const ptsFor = s => comp.pts["h" + s] || 0;
    const draw = () => {
      if (proj) document.body.classList.add("projector");
      app.innerHTML = `${scoreboard({ keys: true, buzzed, out })}
        <div class="play" style="margin-top:12px">
          <div class="qcard"><div class="label">${h.imam === "dua" ? "میں کون سی دعا یا زیارت ہوں؟" : "میں کون ہوں؟"} <span class="muted">• باقی کارڈ: <span class="num">${left.length}</span></span></div><div class="hints">${h.hints.map((t, n) => n < shown || over ? `<div class="hint"><span class="n ${n >= 1 ? "pts" : ""}">${n + 1}</span><p>${esc(t)}</p>${sayBtn(t, "sm")}</div>` : `<div class="hint hidden"><span class="n">${n + 1}</span><p>اشارہ ${n + 1} <span class="muted">(${ptsFor(n + 1)} نمبر)</span></p></div>`).join("")}</div></div>
          <div id="tm"></div><div id="ans"></div>
          <div class="team-buzzers">${comp.teams.map((t, n) => `<button class="buzz ${shown < 2 || out.includes(n) || buzzed != null || over ? "locked" : ""}" data-b="${n}">${shown < 2 ? "🔒" : "🔔"} ${esc(t.name)} <span class="num">(${KEYS[n]})</span></button>`).join("")}</div>
          <div class="judge"><span class="lbl">جج کے بٹن</span><div id="ctl"></div></div>
          <div class="btns" id="pb"></div>
        </div>`;
      $("#pb").appendChild(projectorBtn());
      $(".team-buzzers").onclick = e => { const b = e.target.closest("[data-b]"); if (b) doBuzz(+b.dataset.b); };
      const ctl = $("#ctl");
      if (over) {
        ctl.innerHTML = `<button class="btn lg block" id="nxt">اگلا کارڈ ←</button>`;
        $("#nxt").onclick = () => render();
      } else if (buzzed != null) {
        const p = ptsFor(shown);
        timer($("#tm"), 5, { small: true, cap: "5 سیکنڈ میں جواب شروع", onEnd: () => {} });
        ctl.innerHTML = `<div class="btns"><button class="btn ok lg" id="y">✓ صحیح (+${p})</button><button class="btn no lg" id="n">✗ غلط / دیر (−${p})</button></div>`;
        $("#y").onclick = () => { stopTimers(); sfx.ok(); addScore(buzzed, p); finish(`${comp.teams[buzzed].name} نے اشارہ ${shown} پر صحیح جواب دیا (+${p})`); };
        $("#n").onclick = () => {
          stopTimers(); sfx.no(); addScore(buzzed, -p); out.push(buzzed); buzzed = null;
          if (out.length >= comp.teams.length) return finish("تینوں ٹیمیں غلط — کوئی نمبر نہیں");
          draw(); toast("منفی نمبر — یہ ٹیم اس سوال سے باہر");
        };
      } else {
        ctl.innerHTML = `<div class="btns"><button class="btn gold" id="nx" ${shown >= 4 ? "disabled" : ""}>اگلا اشارہ ←</button><button class="btn ghost" id="rev">جواب دکھائیں (کوئی نمبر نہیں)</button></div>`;
        $("#nx").onclick = () => { shown++; sfx.tick(); draw(); };
        $("#rev").onclick = () => finish("کسی نے صحیح جواب نہیں دیا");
      }
    };
    const finish = msg => { over = true; buzzed = null; comp.usedHints.push(h.id); saveComp(); draw(); $("#ans").innerHTML = `<div class="answer"><b>جواب:</b> ${esc(h.a)}<br><small>${esc(msg)}</small></div>`; };
    const doBuzz = n => {
      if (over || buzzed != null || out.includes(n)) return;
      if (shown < 2) { sfx.no(); toast("دوسرے اشارے سے پہلے بزر نہیں!"); return; }
      buzzed = n; sfx.buzz(); draw();
    };
    const onKey = e => { const k = { KeyA: 0, KeyS: 1, KeyD: 2 }[e.code]; if (k != null && !/input/i.test(document.activeElement.tagName)) { e.preventDefault(); doBuzz(k); } };
    document.addEventListener("keydown", onKey); onLeave(() => document.removeEventListener("keydown", onKey));
    draw();
  });

  /* ----- comp: rapid ----- */
  route(/^\/comp\/rapid$/, () => {
    setTop("ریپڈ فائر", "/comp");
    app.innerHTML = `${scoreboard({ active: comp.active })}<div class="sectionhead"><h3>کس ٹیم کی باری ہے؟</h3></div><div id="tp"></div>
      <div class="card center"><p>60 سیکنڈ میں زیادہ سے زیادہ سوال۔ «پاس» پر فوراً اگلا سوال۔ ہر صحیح پر <b class="num">${comp.pts.rapid}</b> نمبر۔</p><button class="btn gold lg" id="go">⚡ شروع کریں</button></div><div class="spacer"></div><div class="btns" id="pb"></div>`;
    $("#tp").appendChild(teamPicker(comp.active, n => { comp.active = n; saveComp(); render(); }));
    $("#pb").appendChild(projectorBtn());
    $("#go").onclick = () => {
      const proj = document.body.classList.contains("projector"), team = comp.active;
      let pool = B.rapid.filter(q => inComp(q) && !comp.usedRapid.includes(q.id));
      if (pool.length < 40) { comp.usedRapid = []; pool = B.rapid.filter(inComp); }
      const deck = shuffle(pool); let i = 0, right = 0, done = false, showAns = false;
      app.innerHTML = `${scoreboard({ active: team })}<div class="play" style="margin-top:12px"><div class="statusbar"><span class="pill">${esc(comp.teams[team].name)} • صحیح: <b class="num" id="rc">0</b></span><div id="tm"></div><span class="pill">سوال <b class="num" id="qn">1</b></span></div>
        <div class="qcard"><span id="qs"></span><div class="q" id="q"></div><div id="ans" class="answer hide" style="margin-top:8px"></div></div>
        <div class="judge"><span class="lbl">جج کے بٹن</span><div class="btns"><button class="btn ok lg" id="y">✓ صحیح</button><button class="btn ghost lg" id="p">پاس</button><button class="btn no lg" id="n">✗ غلط</button></div><button class="btn ghost" id="sa">👁 جواب ${showAns ? "چھپائیں" : "دکھائیں"}</button></div></div>`;
      if (proj) document.body.classList.add("projector");
      const end = () => {
        if (done) return; done = true; stopTimers(); saveComp();
        app.innerHTML = `${scoreboard({ active: team })}<div class="card result"><div style="font-size:calc(44px * var(--fs))">⚡</div><p>${esc(comp.teams[team].name)}: <b class="num">${right}</b> صحیح جواب (+${right * comp.pts.rapid})</p><a class="btn" href="#/comp/rapid" onclick="setTimeout(()=>window.dispatchEvent(new HashChangeEvent('hashchange')),0)">اگلی ٹیم</a></div>`;
      };
      timer($("#tm"), 60, { small: true, onEnd: end });
      const show = () => { if (i >= deck.length) return end(); const q = deck[i]; comp.usedRapid.push(q.id); tts.stop(); $("#q").textContent = q.q; $("#qs").innerHTML = sayBtn(q.q); $("#qn").textContent = i + 1; $("#ans").innerHTML = `<b>جواب:</b> ${esc(q.a)}`; $("#ans").classList.toggle("hide", !showAns); };
      $("#y").onclick = () => { if (done) return; sfx.ok(); right++; addScore(team, comp.pts.rapid); $("#rc").textContent = right; $$(".team .sc")[team].textContent = comp.teams[team].score; i++; show(); };
      $("#n").onclick = () => { if (done) return; sfx.no(); i++; show(); };
      $("#p").onclick = () => { if (done) return; i++; show(); };
      $("#sa").onclick = () => { showAns = !showAns; $("#sa").textContent = showAns ? "👁 جواب چھپائیں" : "👁 جواب دکھائیں"; $("#ans").classList.toggle("hide", !showAns); };
      show();
    };
  });

  /* ---------- boot ---------- */
  $("#home").onclick = () => { location.hash = "/"; };
  render();
  // look for shrine photos in the background so they are cached for offline use
  setTimeout(() => { if (navigator.onLine !== false) shrinePhotos(); }, 4000);
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
