// Yolda İngilizce — arayüz
(function () {
  'use strict';
  const D = window.YI_DATA,
    R = window.YI_SRS;
  const KEY = 'yolda-ingilizce-v1';
  const $app = document.getElementById('app');
  const $toast = document.getElementById('toast');
  const today = () => R.dayOf(Date.now());
  const rnd = R.rng((Date.now() & 0xffff) ^ 0x5eed);
  const esc = s =>
    String(s).replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------- kayıt (yalnız bu tarayıcıda)
  function blank(r) {
    r = r || {};
    return {
      v: 1,
      cards: r.cards || {},
      custom: r.custom || [],
      settings: Object.assign({ rate: 0.9, newPerDay: 6, voice: '', mic: true }, r.settings),
      intro: r.intro || { day: -1, n: 0 },
      streak: r.streak || { last: -1, n: 0 }
    };
  }
  function load() {
    try {
      const r = JSON.parse(localStorage.getItem(KEY));
      if (r && r.v === 1) return blank(r);
    } catch (e) {
      /* boş başla */
    }
    return blank();
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      /* kaydedilemedi; oturum yine çalışır */
    }
  }
  let S = load();

  // ---------------- kartlar
  function mineScene() {
    return {
      key: 'mine',
      group: 'mine',
      emoji: '⭐',
      title: 'Benim cümlelerim',
      en: 'talking about my own work and life',
      role: 'a business contact I meet at a trade fair',
      cards: S.custom.map(c => ({
        id: c.id,
        scene: 'mine',
        who: 'me',
        en: c.en,
        tr: c.tr,
        note: ''
      })),
      dialog: []
    };
  }
  const scenes = () => D.SCENES.concat([mineScene()]);
  const sceneOf = k => scenes().find(s => s.key === k);
  // Yeni kart sırası: önce kendi cümlelerin, sonra sahneler sırayla.
  const allCards = () => mineScene().cards.concat(...D.SCENES.map(s => s.cards));
  const cardById = id => allCards().find(c => c.id === id);
  const newLeft = t => Math.max(0, S.settings.newPerDay - (S.intro.day === t ? S.intro.n : 0));

  // ---------------- ses: okuma
  const TTS = {
    ok: 'speechSynthesis' in window,
    list() {
      return this.ok ? speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang)) : [];
    },
    voice() {
      const L = this.list();
      return (
        L.find(v => v.voiceURI === S.settings.voice) ||
        L.find(
          v => /en[-_]US/i.test(v.lang) && /Samantha|Google US|Aria|Jenny|Ava/i.test(v.name)
        ) ||
        L.find(v => /en[-_](US|GB)/i.test(v.lang)) ||
        L[0] ||
        null
      );
    },
    say(text, slow, onend) {
      if (!this.ok || !text) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = this.voice();
      if (v) u.voice = v;
      u.lang = v ? v.lang : 'en-US';
      u.rate = S.settings.rate * (slow ? 0.7 : 1);
      if (onend) u.onend = u.onerror = onend;
      speechSynthesis.speak(u);
    }
  };
  if (TTS.ok)
    speechSynthesis.addEventListener('voiceschanged', () => {
      if (route().name === 'settings') render();
    });

  // ---------------- ses: dinleme (konuşma tanıma)
  const SRC = window.SpeechRecognition || window.webkitSpeechRecognition;
  const MIC = {
    ok: !!SRC,
    busy: false,
    r: null,
    listen(done) {
      if (!SRC || this.busy) return;
      let fired = false;
      const once = (err, alts) => {
        if (fired) return;
        fired = true;
        MIC.busy = false;
        done(err, alts);
      };
      const r = new SRC();
      this.r = r;
      r.lang = 'en-US';
      r.interimResults = false;
      r.maxAlternatives = 5;
      r.onresult = e =>
        once(
          null,
          Array.from(e.results[0]).map(a => a.transcript)
        );
      r.onerror = e => once(e.error || 'error');
      r.onend = () => {
        this.busy = false;
        once('no-speech');
      };
      try {
        if (TTS.ok) speechSynthesis.cancel();
        this.busy = true;
        r.start();
      } catch (e) {
        this.busy = false;
        once('error');
      }
    },
    stop() {
      try {
        if (this.r) this.r.stop();
      } catch (e) {
        /* zaten durmuş */
      }
    }
  };
  const micOn = () => MIC.ok && S.settings.mic;
  const MICERR = {
    'not-allowed': 'Mikrofon izni yok. Tarayıcıdan izin ver ya da Ayarlar’dan mikrofonu kapat.',
    'service-not-allowed':
      'Bu tarayıcı konuşma tanımaya izin vermiyor. Ayarlar’dan mikrofonu kapat.',
    'no-speech': 'Ses duyulmadı. Bir daha dene.',
    network: 'Konuşma tanıma için internet gerekiyor.',
    'audio-capture': 'Mikrofon bulunamadı.'
  };

  // ---------------- yardımcılar
  let toastT = 0;
  function toast(msg) {
    $toast.textContent = msg;
    $toast.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => ($toast.hidden = true), 3200);
  }
  const play = (t, label) =>
    `<button class="btn icon" data-say="${esc(t)}" aria-label="${label || 'Dinle'}">▶</button>`;
  const playSlow = t =>
    `<button class="btn icon" data-say="${esc(t)}" data-slow="1" aria-label="Yavaş dinle">🐢</button>`;
  const whoLabel = c => (c.who === 'me' ? 'Sen söylersin' : 'Sana söylenir');
  const diffHtml = m =>
    m.words.map(x => `<span class="${x.ok ? 'w-ok' : 'w-miss'}">${esc(x.w)}</span>`).join(' ');
  function noteHtml(c) {
    return c.note
      ? `<details class="note"><summary>ⓘ İpucu</summary><p>${esc(c.note)}</p></details>`
      : '';
  }

  function claudePrompt(sc) {
    return [
      `Let's do a role-play in English. Scene: ${sc.en}.`,
      `You are ${sc.role}. I am a Turkish traveller learning English (around A2 level).`,
      'Rules:',
      '- Use short, simple, natural sentences. One question at a time.',
      '- After each of my replies, if I made a mistake, first write the corrected sentence on one line starting with ✔, then continue the role-play.',
      '- If I write in Turkish, tell me how to say it in English, then continue.',
      '- After about 10 turns, give me 3 useful phrases from our talk.',
      'Start now with your first line.'
    ].join('\n');
  }
  async function copyPrompt(key) {
    const sc = sceneOf(key);
    const text = claudePrompt(sc);
    try {
      await navigator.clipboard.writeText(text);
      toast('Kopyalandı. Claude’da yeni sohbete yapıştır.');
    } catch (e) {
      const box = document.getElementById('promptBox');
      if (box) {
        box.hidden = false;
        box.querySelector('textarea').value = text;
        box.querySelector('textarea').select();
      }
    }
  }

  // ---------------- yönlendirme
  function route() {
    const [a, b] = location.hash.replace(/^#/, '').split('/');
    if (a === 's' && b) return { name: 'scene', key: b };
    if (a === 'tur') return { name: 'session', key: b || '' };
    if (a === 'rol' && b) return { name: 'role', key: b };
    if (a === 'ayar') return { name: 'settings' };
    return { name: 'home' };
  }
  let T = null, // tur
    E = null, // o anki alıştırma
    P = null; // rol yapma
  window.addEventListener('hashchange', () => {
    T = E = P = null;
    MIC.stop();
    if (TTS.ok) speechSynthesis.cancel();
    render();
    window.scrollTo(0, 0);
  });

  function render() {
    const r = route();
    document.body.dataset.view = r.name;
    if (r.name === 'scene' && sceneOf(r.key)) return renderScene(sceneOf(r.key));
    if (r.name === 'session') return renderSession(r.key);
    if (r.name === 'role' && sceneOf(r.key)) return renderRole(sceneOf(r.key));
    if (r.name === 'settings') return renderSettings();
    return renderHome();
  }

  // ---------------- ana sayfa
  function renderHome() {
    const t = today();
    const cards = allCards();
    const p = R.plan(cards, S.cards, t, newLeft(t));
    const c = R.counts(cards, S.cards, t);
    const n = p.review.length + p.fresh.length;
    const mins = Math.max(1, Math.round(p.review.length * 0.4 + p.fresh.length * 1.1));
    const st = S.streak.last >= t - 1 && S.streak.n > 0 ? S.streak.n : 0;
    const todayBox = n
      ? `<p class="today-num"><b>${p.review.length}</b> tekrar · <b>${p.fresh.length}</b> yeni</p>
         <p class="muted">≈ ${mins} dakika${st ? ` · 🔥 ${st} gün üst üste` : ''}</p>
         <a class="btn big primary glow" href="#tur">${c.met ? 'Bugünkü turu başlat' : 'İlk turu başlat'}</a>`
      : `<p class="today-num">Bugünlük bitti 🎉</p>
         <p class="muted">${st ? `🔥 ${st} gün üst üste · ` : ''}Yarın ${c.tomorrow} tekrar seni bekliyor.</p>
         <button class="btn" id="moreNew">Biraz daha yeni cümle</button>`;
    const tile = s => {
      const k = R.counts(s.cards, S.cards, t);
      const pct = k.total ? Math.round((k.known / k.total) * 100) : 0;
      return `<a class="tile" href="#s/${s.key}">
        <span class="tile-emoji" aria-hidden="true">${s.emoji}</span>
        <span class="tile-title">${esc(s.title)}</span>
        <span class="tile-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
        <span class="tile-meta">${k.total ? `${k.known}/${k.total}` : 'ekle'}${k.due ? ` · <b>${k.due} tekrar</b>` : ''}</span>
      </a>`;
    };
    const groups = D.GROUPS.map(
      g =>
        `<h2>${g.title}</h2><div class="grid">${scenes()
          .filter(s => s.group === g.key)
          .map(tile)
          .join('')}</div>`
    ).join('');
    $app.innerHTML = `
      <header class="top"><h1>Yolda İngilizce</h1><a class="btn icon" href="#ayar" aria-label="Ayarlar">⚙</a></header>
      <section class="card today">${todayBox}</section>
      ${groups}
      <h2>Senin</h2><div class="grid">${tile(mineScene())}</div>
      <details class="how card">
        <summary>Nasıl çalışır?</summary>
        <ul>
          <li><b>Tek kelime değil, kalıp.</b> “Can I have…?” gibi hazır cümleler konuşurken düşünme yükünü alır.</li>
          <li><b>Önce sen hatırla.</b> Cevabı görmeden söylemeye çalışmak bağı en çok güçlendiren şey.</li>
          <li><b>Türkçe zamanla geri çekilir.</b> Önce çeviri, kart oturunca yalnız durum, en sonda karşındakinin İngilizce sözü. Amaç kafanda çevirmeden cevap vermek.</li>
          <li><b>Unutmak üzereyken tekrar.</b> Bildiğin kart 1, 3, 7, 14… gün sonra döner; bilemediğin hemen döner.</li>
          <li><b>Dinleyip anlamak ayrı bir beceri.</b> Seyahatte zor olan çoğu zaman sana sorulanı anlamak; “sana söylenir” kartları bunun için.</li>
          <li><b>Her gün az.</b> Günde 10 dakika, haftada bir 2 saatten iyi; uyku öğrendiğini pekiştirir.</li>
        </ul>
        <p class="muted">Beynin bunu nasıl yaptığını kendin dene: <a href="../">Nörondan Beyne</a></p>
      </details>`;
    const more = document.getElementById('moreNew');
    if (more)
      more.onclick = () => {
        S.intro = {
          day: t,
          n: Math.max(0, (S.intro.day === t ? S.intro.n : 0) - S.settings.newPerDay)
        };
        save();
        render();
      };
  }

  // ---------------- sahne sayfası
  function renderScene(sc) {
    const t = today();
    const row = c => {
      const st = S.cards[c.id];
      const lvl = st && st.met ? Math.min(st.box, 5) : -1;
      const dots = `<span class="dots" aria-label="${lvl < 0 ? 'yeni' : 'seviye ' + lvl}">${[
        1, 2, 3, 4, 5
      ]
        .map(i => `<i class="${i <= lvl ? 'on' : ''}"></i>`)
        .join('')}</span>`;
      const del =
        sc.key === 'mine'
          ? `<button class="btn icon ghost" data-del="${esc(c.id)}" aria-label="Sil">✕</button>`
          : '';
      return `<li class="row ${c.who}">${play(c.en)}<button class="row-txt" data-peek aria-expanded="false"><span class="en">${esc(c.en)}</span><span class="tr">${esc(c.tr)}</span></button>${dots}${del}</li>`;
    };
    const me = sc.cards.filter(c => c.who === 'me'),
      them = sc.cards.filter(c => c.who === 'them');
    const k = R.counts(sc.cards, S.cards, t);
    const hasWork = sc.cards.some(c => !S.cards[c.id] || !S.cards[c.id].met) || k.due;
    const addForm =
      sc.key === 'mine'
        ? `<form class="card add" id="addForm">
            <label>İngilizce<input name="en" required maxlength="140" autocomplete="off" placeholder="We make software for hotels." /></label>
            <label>Türkçesi<input name="tr" required maxlength="140" autocomplete="off" placeholder="Oteller için yazılım yapıyoruz." /></label>
            <button class="btn primary" type="submit">Ekle</button>
            <p class="muted small">İngilizcesinden emin değilsen önce Claude’a sor: “Is this sentence correct and natural?”</p>
          </form>`
        : '';
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Geri</a><a class="btn icon" href="#ayar" aria-label="Ayarlar">⚙</a></header>
      <h1 class="scene-h"><span aria-hidden="true">${sc.emoji}</span> ${esc(sc.title)}</h1>
      <div class="actions">
        ${sc.cards.length ? `<a class="btn primary ${hasWork ? 'glow' : ''}" href="#tur/${sc.key}">${hasWork ? 'Bu sahneyi çalış' : 'Serbest tekrar'}</a>` : ''}
        ${sc.dialog.length ? `<a class="btn ${hasWork ? '' : 'glow'}" href="#rol/${sc.key}">🎭 Rol yap</a>` : ''}
      </div>
      ${addForm}
      ${sc.cards.length ? '<p class="muted small">Anlamını önce kendin tahmin et; Türkçesi için cümleye dokun.</p>' : ''}
      ${me.length ? `<h2>Sen söylersin</h2><ul class="list">${me.map(row).join('')}</ul>` : ''}
      ${them.length ? `<h2>Sana söylenir</h2><ul class="list">${them.map(row).join('')}</ul>` : ''}
      ${!sc.cards.length ? '<p class="muted">Henüz cümle yok. Fuarda kendini ve işini anlatacağın 3–5 cümleyle başla.</p>' : ''}
      <section class="card ai">
        <p><b>Canlı pratik</b> · Claude bu sahnede karşı tarafı oynasın, hatanı düzeltsin.</p>
        <button class="btn" data-copy="${sc.key}">Komutu kopyala</button>
        <a class="btn ghost" href="https://claude.ai/new" target="_blank" rel="noopener">Claude’u aç ↗</a>
        <div id="promptBox" hidden><textarea rows="7" readonly></textarea></div>
      </section>`;
    const f = document.getElementById('addForm');
    if (f)
      f.onsubmit = e => {
        e.preventDefault();
        const en = f.en.value.trim().replace(/\s+/g, ' '),
          tr = f.tr.value.trim().replace(/\s+/g, ' ');
        if (!en || !tr) return;
        S.custom.push({ id: 'mine:' + Date.now().toString(36), en, tr });
        save();
        render();
        toast('Eklendi. Bir sonraki turda karşına çıkar.');
      };
  }

  // ---------------- tur
  function startSession(key) {
    const t = today();
    let free = false,
      ids;
    if (key) {
      const sc = sceneOf(key);
      if (!sc) return null;
      const p = R.plan(sc.cards, S.cards, t, S.settings.newPerDay);
      ids = p.review.concat(p.fresh);
      if (!ids.length) {
        free = true;
        ids = R.shuffle(
          sc.cards.map(c => c.id),
          rnd
        ).slice(0, 12);
      }
    } else {
      const p = R.plan(allCards(), S.cards, t, newLeft(t));
      ids = p.review.concat(p.fresh);
    }
    return { key, free, queue: ids, pos: 0, tries: {}, first: {}, done: !ids.length };
  }
  function later(id, k) {
    T.queue.splice(Math.min(T.pos + 1 + k, T.queue.length), 0, id);
  }
  function finish(ok) {
    const id = E.id,
      t = today();
    if (E.kind === 'meet') {
      if (!T.free) {
        S.cards[id] = R.meet(S.cards[id], t);
        S.intro = { day: t, n: (S.intro.day === t ? S.intro.n : 0) + 1 };
      }
      later(id, 3);
    } else {
      if (!T.free) S.cards[id] = R.grade(S.cards[id], ok, t);
      if (!(id in T.first)) T.first[id] = ok;
      if (!ok) {
        T.tries[id] = (T.tries[id] || 0) + 1;
        if (T.tries[id] < 3) later(id, 4);
      }
    }
    T.pos++;
    E = null;
    if (T.pos >= T.queue.length) {
      T.done = true;
      S.streak = R.streak(S.streak, t);
    }
    save();
    render();
  }

  function renderSession(key) {
    if (!T) T = startSession(key);
    if (!T) {
      location.hash = '';
      return;
    }
    if (T.done) return renderDone();
    const id = T.queue[T.pos];
    const card = cardById(id);
    if (!card) {
      T.pos++;
      if (T.pos >= T.queue.length) T.done = true;
      return render();
    }
    if (!E || E.id !== id || E.pos !== T.pos) {
      const st = T.free ? { met: true, box: 2 } : S.cards[id];
      E = { id, pos: T.pos, kind: R.exercise(card, st), phase: 'ask' };
      if (E.kind === 'build') Object.assign(E, { pool: R.tiles(card.en, rnd), placed: [] });
      if (E.kind === 'hear') {
        const pool = allCards().filter(c => c.who === 'them' && c.id !== id);
        Object.assign(E, { opts: R.options(card, pool, rnd, 4), answer: card.tr });
      }
      if (E.kind === 'reply') {
        const pool = allCards().filter(c => c.who === 'me');
        Object.assign(E, { opts: R.replyOptions(card, pool, rnd, 4), answer: card.reply[0] });
      }
      if (E.kind === 'say') E.mode = R.cueMode(card, st);
      E.autoplay =
        E.kind === 'meet' || E.kind === 'hear' || E.kind === 'reply'
          ? card.en
          : E.mode === 'cue'
            ? card.cue
            : '';
    }
    const pct = Math.round((T.pos / T.queue.length) * 100);
    const head = `<header class="top sess-top">
        <a class="btn ghost" href="${T.key ? '#s/' + T.key : '#'}" aria-label="Turu bırak">✕</a>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
        <span class="muted small">${T.pos + 1}/${T.queue.length}</span>
      </header>`;
    const body = { meet: exMeet, build: exBuild, say: exSay, hear: exChoice, reply: exChoice }[
      E.kind
    ](card);
    $app.innerHTML = head + `<section class="ex card" data-kind="${E.kind}">${body}</section>`;
    wireEx(card);
    if (E.autoplay) {
      const text = E.autoplay,
        meet = E.kind === 'meet';
      E.autoplay = '';
      // Tanışırken Türkçe hemen görünmez: önce İngilizceyi duy, anlamını tahmin et.
      const reveal = () => setTimeout(() => showTr(id, E && E.pos), 700);
      setTimeout(() => TTS.say(text, false, meet ? reveal : null), 250);
      if (meet) setTimeout(() => showTr(id, E && E.pos), TTS.ok ? 7000 : 2500);
    }
    const next = $app.querySelector('.next');
    if (next) next.focus({ preventScroll: true });
  }

  function micBtn(label) {
    if (!micOn()) return '';
    const on = MIC.busy;
    return `<button class="btn ${on ? 'listening' : ''} ${label ? 'primary glow' : ''}" data-act="mic">${on ? '🎙 Dinliyorum… (bitince sus)' : '🎤 ' + (label || 'Sen de söyle')}</button>`;
  }
  function heardHtml() {
    if (E.msg) return `<p class="msg">${esc(E.msg)}</p>`;
    if (!E.heard) return '';
    return `<p class="diff">${diffHtml(E.heard)}</p><p class="muted small">Duyduğum: “${esc(E.heard.said)}”</p>`;
  }

  function showTr(id, pos) {
    if (!E || E.id !== id || E.pos !== pos || E.trShown || E.kind !== 'meet') return;
    E.trShown = true;
    render();
  }

  // Yeni kartla tanış: duy, anlamını tahmin et, sonra Türkçesini gör; istersen söyle.
  function exMeet(c) {
    return `<p class="kind">Yeni · ${whoLabel(c)}</p>
      <p class="en big">${esc(c.en)}</p>
      ${E.trShown ? `<p class="tr">${esc(c.tr)}</p>` : '<p class="tr"><button class="linkbtn veil" data-act="tr">Anlamı ne? Tahmin et · göster</button></p>'}
      <div class="actions center">${play(c.en)}${playSlow(c.en)}${micBtn()}</div>
      ${heardHtml()}
      ${noteHtml(c)}
      <button class="btn big primary glow next" data-act="next">Devam</button>`;
  }

  // Kelimeleri sırala.
  function exBuild(c) {
    const placedSet = new Set(E.placed);
    const done = E.phase === 'result';
    const ans = E.placed
      .map(
        (i, k) =>
          `<button class="tilebtn" data-unplace="${k}" ${done ? 'disabled' : ''}>${esc(E.pool[i])}</button>`
      )
      .join('');
    const pool = E.pool
      .map((w, i) =>
        placedSet.has(i)
          ? `<span class="tilebtn ghosted" aria-hidden="true">${esc(w)}</span>`
          : `<button class="tilebtn" data-place="${i}">${esc(w)}</button>`
      )
      .join('');
    const res = done
      ? `<p class="verdict ${E.ok ? 'ok' : 'bad'}">${E.ok ? '✓ Doğru' : '✗ Doğrusu:'}</p>
         ${E.ok ? '' : `<p class="en">${esc(c.en)}</p>`}
         <div class="actions center">${play(c.en)}${playSlow(c.en)}</div>
         <button class="btn big primary glow next" data-act="done">Devam</button>`
      : `<button class="btn ghost small" data-act="giveup">Bilmiyorum</button>`;
    return `<p class="kind">Cümleyi kur</p>
      <p class="tr big">${esc(c.tr)}</p>
      <div class="answer ${done ? (E.ok ? 'ok' : 'bad') : ''}" aria-label="Senin cümlen">${ans || '<span class="muted small">Kelimelere sırayla dokun</span>'}</div>
      ${done ? '' : `<div class="pool">${pool}</div>`}
      ${res}`;
  }

  // Türkçesinden İngilizcesini söyle.
  function exSay(c) {
    const shown = E.phase === 'shown',
      done = E.phase === 'result';
    let actions;
    if (done)
      actions = `<p class="verdict ok">✓ Harika</p>
        <p class="en">${esc(c.en)}</p>
        <div class="actions center">${play(c.en)}${playSlow(c.en)}</div>
        <button class="btn big primary glow next" data-act="done">Devam</button>`;
    else if (shown)
      actions = `<p class="en big">${esc(c.en)}</p>
        <div class="actions center">${play(c.en)}${playSlow(c.en)}</div>
        ${E.mode === 'cue' ? '<p class="muted small">Başka doğru cevaplar da olabilir; anlamı aynıysa doğru say.</p>' : ''}
        <p class="muted small">Doğru söylemiş miydin?</p>
        <div class="actions center">
          <button class="btn ok" data-act="self-ok">✓ Evet</button>
          <button class="btn bad" data-act="self-bad">✗ Hayır</button>
        </div>`;
    else
      actions = `<div class="actions center">${micBtn(E.heard ? 'Bir daha' : 'Söyle')}
          <button class="btn ${micOn() ? 'ghost' : 'primary glow'}" data-act="show">${micOn() ? 'Cevabı göster' : 'Söyledim, cevabı göster'}</button></div>`;
    const open = done || shown;
    let prompt;
    if (E.mode === 'cue')
      prompt = `<p class="kind">Karşındaki diyor ki</p>
        <div class="actions center"><button class="btn icon-lg" data-say="${esc(c.cue)}" aria-label="Karşındakini dinle">▶</button>${playSlow(c.cue)}</div>
        <p class="en ${open || E.cueShown ? '' : 'blur'}" ${open || E.cueShown ? '' : 'data-act="cue" role="button" tabindex="0" aria-label="Metni göster"'}>${esc(c.cue)}</p>
        <p class="sit">${esc(c.sit)}</p>`;
    else if (E.mode === 'sit')
      prompt = `<p class="kind">Durum · İngilizce söyle</p><p class="tr big">${esc(c.sit)}</p>`;
    else
      prompt = `<p class="kind">İngilizce söyle${micOn() || open ? '' : ' (sesli)'}</p>
        <p class="tr big">${esc(c.tr)}</p>`;
    const help =
      E.mode !== 'tr' && !open
        ? E.help
          ? `<p class="muted small">Çevirisi: ${esc(c.tr)}</p>`
          : '<button class="linkbtn" data-act="help">Çevirisine bak</button>'
        : '';
    const meaning = open && E.mode !== 'tr' ? `<p class="muted small">${esc(c.tr)}</p>` : '';
    return `${prompt}
      ${help}
      ${open ? '' : heardHtml()}
      ${actions}
      ${meaning}
      ${open ? noteHtml(c) : ''}`;
  }

  // Duy ve anla (Türkçe anlamı seç) ya da kart oturunca: ne cevap verirsin (İngilizce cevabı seç).
  function exChoice(c) {
    const done = E.phase === 'result',
      reply = E.kind === 'reply';
    const opts = E.opts
      .map(o => {
        let cls = '';
        if (done && o === E.answer) cls = 'ok';
        else if (done && o === E.chosen) cls = 'bad';
        return `<button class="opt ${cls}" data-opt="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`;
      })
      .join('');
    return `<p class="kind">${reply ? 'Sana söyleniyor · ne cevap verirsin?' : 'Dinle ve anla · sana söyleniyor'}</p>
      <div class="actions center"><button class="btn big icon-lg" data-say="${esc(c.en)}" aria-label="Dinle">▶</button>${playSlow(c.en)}</div>
      ${done ? `<p class="en">${esc(c.en)}</p>${reply ? `<p class="muted small">${esc(c.tr)}</p>` : ''}` : `<p class="muted small center">${reply ? 'Cevabını seç' : 'Ne dendi?'}</p>`}
      <div class="opts ${reply ? 'en-opts' : ''}">${opts}</div>
      ${done ? `${noteHtml(c)}<button class="btn big primary glow next" data-act="done">Devam</button>` : ''}`;
  }

  function wireEx(c) {
    $app.querySelectorAll('[data-place]').forEach(
      b =>
        (b.onclick = () => {
          E.placed.push(+b.dataset.place);
          if (E.placed.length === E.pool.length) {
            E.phase = 'result';
            E.ok = R.sameOrder(
              E.placed.map(i => E.pool[i]),
              c.en
            );
            TTS.say(c.en);
          }
          render();
        })
    );
    $app.querySelectorAll('[data-unplace]').forEach(
      b =>
        (b.onclick = () => {
          E.placed.splice(+b.dataset.unplace, 1);
          render();
        })
    );
    $app.querySelectorAll('[data-opt]').forEach(
      b =>
        (b.onclick = () => {
          E.chosen = b.dataset.opt;
          E.ok = E.chosen === E.answer;
          E.phase = 'result';
          if (E.kind === 'reply') TTS.say(E.answer);
          render();
        })
    );
    const act = a => $app.querySelector(`[data-act="${a}"]`);
    const on = (a, fn) => {
      const b = act(a);
      if (b) b.onclick = fn;
    };
    on('next', () => finish(true));
    on('done', () => finish(E.ok));
    on('giveup', () => {
      E.phase = 'result';
      E.ok = false;
      TTS.say(c.en);
      render();
    });
    on('show', () => {
      E.phase = 'shown';
      TTS.say(c.en);
      render();
    });
    on('tr', () => {
      E.trShown = true;
      render();
    });
    on('help', () => {
      E.help = true;
      render();
    });
    const cue = act('cue');
    if (cue) {
      const f = () => {
        E.cueShown = true;
        render();
      };
      cue.onclick = f;
      cue.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          f();
        }
      };
    }
    on('self-ok', () => finish(true));
    on('self-bad', () => finish(false));
    on('mic', () => {
      if (MIC.busy) return MIC.stop();
      E.msg = '';
      MIC.listen((err, alts) => {
        if (!E || E.id !== c.id) return;
        if (err) {
          if (err === 'not-allowed' || err === 'service-not-allowed') {
            S.settings.mic = false;
            save();
          }
          E.msg = MICERR[err] || 'Olmadı, bir daha dene.';
        } else {
          E.heard = R.best(alts, c.en);
          if (E.kind === 'say' && E.heard.score >= 0.8) {
            E.phase = 'result';
            E.ok = true;
            TTS.say(c.en);
          }
        }
        render();
      });
      render();
    });
  }

  function renderDone() {
    const ids = Object.keys(T.first);
    const ok = ids.filter(id => T.first[id]).length;
    const t = today();
    const c = R.counts(allCards(), S.cards, t);
    const sc = T.key ? sceneOf(T.key) : null;
    const st = S.streak.n;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <section class="card done">
        <p class="big">${T.queue.length ? 'Tur bitti 🎉' : 'Şimdilik çalışılacak kart yok'}</p>
        ${ids.length ? `<p><b>${ok}/${ids.length}</b> kartı ilk denemede bildin.</p>` : ''}
        ${T.free ? '<p class="muted">Serbest tekrardı; takvim değişmedi.</p>' : `<p class="muted">${st > 1 ? `🔥 ${st} gün üst üste · ` : ''}Yarın ${c.tomorrow} tekrar.</p>`}
        <div class="actions center">
          ${sc && sc.dialog.length ? `<a class="btn primary glow" href="#rol/${sc.key}">🎭 Şimdi rol yap</a>` : ''}
          <a class="btn ${sc ? '' : 'primary glow'}" href="${sc ? '#s/' + sc.key : '#'}">${sc ? 'Sahneye dön' : 'Ana sayfa'}</a>
        </div>
      </section>`;
  }

  // ---------------- rol yap
  function renderRole(sc) {
    if (!P || P.key !== sc.key)
      P = {
        key: sc.key,
        i: 0,
        hide: true,
        show: {},
        tr: {},
        heard: null,
        msg: '',
        said: {},
        done: false,
        played: -1
      };
    const L = sc.dialog;
    const bubble = (l, i) => {
      const cur = i === P.i && !P.done;
      if (l.who === 'them') {
        const hidden = P.hide && !P.show[i] && cur;
        return `<div class="bub them ${cur ? 'cur' : ''}">
          <div class="bub-row">${play(l.en)}${cur ? playSlow(l.en) : ''}
            <span class="en ${hidden ? 'blur' : ''}" ${hidden ? `data-reveal="${i}" role="button" tabindex="0" aria-label="Metni göster"` : ''}>${esc(l.en)}</span></div>
          ${P.tr[i] ? `<span class="tr">${esc(l.tr)}</span>` : cur ? `<button class="linkbtn" data-trs="${i}">Türkçesi</button>` : ''}
        </div>`;
      }
      const said = P.said[i] || !cur;
      return `<div class="bub me ${cur ? 'cur' : ''}">
        <span class="tr">${esc(l.tr)}</span>
        ${said ? `<div class="bub-row">${play(l.en)}<span class="en">${esc(l.en)}</span></div>` : ''}
        ${cur && P.heard && !said ? `<p class="diff">${diffHtml(P.heard)}</p>` : ''}
      </div>`;
    };
    const shown = L.slice(0, P.done ? L.length : P.i + 1);
    const cur = L[P.i];
    let controls;
    if (P.done)
      controls = `<p class="big center">Sahne bitti 🎉</p>
        <div class="actions center">
          <button class="btn primary glow" data-r="again">Baştan${P.hide ? '' : ' (metin gizli)'}</button>
          <button class="btn" data-copy="${sc.key}">Claude ile devam et (kopyala)</button>
          <a class="btn ghost" href="#s/${sc.key}">Sahneye dön</a>
        </div>`;
    else if (cur.who === 'them')
      controls = `<button class="btn big primary glow next" data-r="next">Devam</button>`;
    else if (!P.said[P.i])
      controls = `<p class="muted small center">Sıra sende: İngilizce söyle.</p>
        ${P.msg ? `<p class="msg center">${esc(P.msg)}</p>` : ''}
        <div class="actions center">
          ${micOn() ? `<button class="btn primary glow ${MIC.busy ? 'listening' : ''}" data-r="mic">${MIC.busy ? '🎙 Dinliyorum…' : P.heard ? '🎤 Bir daha' : '🎤 Söyle'}</button>` : ''}
          <button class="btn ${micOn() ? 'ghost' : 'primary glow'}" data-r="reveal">${micOn() ? 'Göster' : 'Söyledim, göster'}</button>
        </div>`;
    else controls = `<button class="btn big primary glow next" data-r="next">Devam</button>`;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#s/${sc.key}">← ${esc(sc.title)}</a>
        <label class="switch"><input type="checkbox" id="hideTxt" ${P.hide ? 'checked' : ''}/> Metni gizle</label></header>
      <h1 class="scene-h">🎭 ${esc(sc.title)}</h1>
      <div class="chat">${shown.map(bubble).join('')}</div>
      <div class="role-ctl">${controls}</div>
      <div id="promptBox" hidden><textarea rows="7" readonly></textarea></div>`;
    if (!P.done && cur.who === 'them' && P.played !== P.i) {
      P.played = P.i;
      setTimeout(() => TTS.say(cur.en), 250);
    }
    const last = $app.querySelector('.bub.cur') || $app.querySelector('.role-ctl');
    if (last)
      last.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
    document.getElementById('hideTxt').onchange = e => {
      P.hide = e.target.checked;
      render();
    };
    $app.querySelectorAll('[data-reveal]').forEach(el => {
      const f = () => {
        P.show[+el.dataset.reveal] = true;
        render();
      };
      el.onclick = f;
      el.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          f();
        }
      };
    });
    $app.querySelectorAll('[data-trs]').forEach(
      b =>
        (b.onclick = () => {
          P.tr[+b.dataset.trs] = true;
          render();
        })
    );
    const r = a => $app.querySelector(`[data-r="${a}"]`);
    const advance = () => {
      P.heard = null;
      P.msg = '';
      if (P.i >= L.length - 1) P.done = true;
      else P.i++;
      render();
    };
    if (r('next')) r('next').onclick = advance;
    if (r('again'))
      r('again').onclick = () => {
        P = null;
        render();
      };
    if (r('reveal'))
      r('reveal').onclick = () => {
        P.said[P.i] = true;
        TTS.say(cur.en);
        render();
      };
    if (r('mic'))
      r('mic').onclick = () => {
        if (MIC.busy) return MIC.stop();
        P.msg = '';
        const at = P.i;
        MIC.listen((err, alts) => {
          if (!P || P.i !== at) return;
          if (err) P.msg = MICERR[err] || 'Olmadı, bir daha dene.';
          else {
            P.heard = R.best(alts, cur.en);
            if (P.heard.score >= 0.8) {
              P.said[P.i] = true;
              TTS.say(cur.en);
            }
          }
          render();
        });
        render();
      };
  }

  // ---------------- ayarlar
  function renderSettings() {
    const vs = TTS.list();
    const cur = TTS.voice();
    const opt = (v, l, val) =>
      `<option value="${v}" ${String(val) === String(v) ? 'selected' : ''}>${l}</option>`;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Geri</a></header>
      <h1>Ayarlar</h1>
      <section class="card form">
        <label>Ses
          <select id="sVoice">${vs.length ? vs.map(v => `<option value="${esc(v.voiceURI)}" ${cur && cur.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option>Bu tarayıcıda İngilizce ses yok</option>'}</select>
        </label>
        <label>Konuşma hızı
          <select id="sRate">${opt(0.75, 'Yavaş', S.settings.rate)}${opt(0.9, 'Normal', S.settings.rate)}${opt(1.05, 'Hızlı', S.settings.rate)}</select>
        </label>
        <button class="btn" id="sTry">▶ Dene</button>
        <label>Günde kaç yeni cümle
          <select id="sNew">${opt(3, '3 · rahat', S.settings.newPerDay)}${opt(6, '6 · önerilen', S.settings.newPerDay)}${opt(10, '10 · yoğun', S.settings.newPerDay)}</select>
        </label>
        <label class="switch"><input type="checkbox" id="sMic" ${S.settings.mic ? 'checked' : ''} ${MIC.ok ? '' : 'disabled'} /> Mikrofonla söyleyip kontrol et</label>
        <p class="muted small">${MIC.ok ? 'Konuşma tanımayı tarayıcı yapar; Chrome’da ses Google’ın sunucusuna gider. Kapalıyken cümleyi sesli söyleyip kendin işaretlersin.' : 'Bu tarayıcı konuşma tanımayı desteklemiyor; cümleyi sesli söyleyip kendin işaretlersin. (Chrome ve Safari destekler.)'}</p>
      </section>
      <section class="card form">
        <p><b>İlerlemen</b> yalnız bu tarayıcıda saklanır. Telefona geçerken yedeği taşı.</p>
        <div class="actions">
          <button class="btn" id="sExport">Yedeği indir</button>
          <label class="btn">Yedeği yükle<input type="file" id="sImport" accept="application/json,.json" hidden /></label>
          <button class="btn bad ghost" id="sReset">Sıfırla</button>
        </div>
      </section>`;
    const g = id => document.getElementById(id);
    g('sVoice').onchange = e => {
      S.settings.voice = e.target.value;
      save();
      TTS.say('Hello! Nice to meet you.');
    };
    g('sRate').onchange = e => {
      S.settings.rate = +e.target.value;
      save();
    };
    g('sTry').onclick = () => TTS.say('Could you speak more slowly, please?');
    g('sNew').onchange = e => {
      S.settings.newPerDay = +e.target.value;
      save();
    };
    g('sMic').onchange = e => {
      S.settings.mic = e.target.checked;
      save();
    };
    g('sExport').onclick = () => {
      const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'yolda-ingilizce-yedek.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    g('sImport').onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      f.text().then(txt => {
        try {
          const r = JSON.parse(txt);
          if (!r || r.v !== 1) throw new Error('bad');
          S = blank(r);
          save();
          toast('Yedek yüklendi.');
          render();
        } catch (err) {
          toast('Bu dosya bir Yolda İngilizce yedeği değil.');
        }
      });
    };
    let armed = false;
    g('sReset').onclick = e => {
      if (!armed) {
        armed = true;
        e.target.textContent = 'Emin misin? Bütün ilerleme silinir — bir daha bas';
        return;
      }
      S = blank({ settings: S.settings });
      save();
      toast('Sıfırlandı.');
      location.hash = '';
    };
  }

  // ---------------- ortak tıklamalar
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-say]');
    if (s) return TTS.say(s.dataset.say, !!s.dataset.slow);
    const pk = e.target.closest('[data-peek]');
    if (pk) {
      const open = pk.parentElement.classList.toggle('open');
      pk.setAttribute('aria-expanded', open);
      return;
    }
    const cp = e.target.closest('[data-copy]');
    if (cp) return copyPrompt(cp.dataset.copy);
    const d = e.target.closest('[data-del]');
    if (d) {
      S.custom = S.custom.filter(c => c.id !== d.dataset.del);
      delete S.cards[d.dataset.del];
      save();
      render();
    }
  });

  if (!TTS.ok) toast('Bu tarayıcı sesli okuma desteklemiyor.');
  render();

  if (
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost')
  )
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();
