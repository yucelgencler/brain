// Yolda İngilizce — arayüz
(function () {
  'use strict';
  const D = window.YI_DATA,
    R = window.YI_SRS,
    O = window.YI_TEST;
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
      settings: Object.assign(
        { rate: 0.9, newPerDay: 5, voice: '', mic: true, varied: true },
        r.settings
      ),
      intro: r.intro || { day: -1, n: 0 },
      streak: r.streak || { last: -1, n: 0 },
      tests: r.tests || [],
      story: r.story || {},
      hunt: r.hunt || [],
      listened: r.listened || {},
      flu: r.flu || {}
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
  // Yeni kart sırası: önce kendi cümlelerin, sonra sahneler Yolculuk'taki sırayla.
  const STORY_ORDER = [...new Set(window.YI_STORY.EPISODES.map(e => e.scene))];
  const ORDERED = STORY_ORDER.map(k => D.SCENES.find(s => s.key === k))
    .filter(Boolean)
    .concat(D.SCENES.filter(s => !STORY_ORDER.includes(s.key)));
  const allCards = () => mineScene().cards.concat(...ORDERED.map(s => s.cards));
  const cardById = id => allCards().find(c => c.id === id);
  // Genel turda yeni kartlar: kendi cümlelerin + Yolculuk'ta oynanmış bölümlerin sahneleri (kalıplarla önce bağlamda tanış).
  const tourCards = () => {
    const open = new Set(
      window.YI_STORY.EPISODES.filter((e, i) => (S.story[i] || {}).runs >= 1).map(e => e.scene)
    );
    return allCards().filter(
      c => c.scene === 'mine' || open.has(c.scene) || (S.cards[c.id] && S.cards[c.id].met)
    );
  };
  const newLeft = t => Math.max(0, S.settings.newPerDay - (S.intro.day === t ? S.intro.n : 0));

  // ---------------- ses: okuma
  // macOS'un eğlence sesleri (zil, fısıltı…) dinleme alıştırmasına uygun değil.
  const NOVELTY =
    /\b(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley)\b/i;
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
    say(text, slow, onend, vURI) {
      this.sayAt(text, S.settings.rate * (slow ? 0.7 : 1), onend, vURI ? this.byURI(vURI) : null);
    },
    byURI(u) {
      return this.list().find(v => v.voiceURI === u) || null;
    },
    // Karşı tarafın sözleri her seferinde başka bir sesle (başka aksanla) çalar:
    // kulak tek bir konuşmacıya değil, sesin kendisine alışır.
    other() {
      if (!S.settings.varied) return '';
      const mine = this.voice();
      const L = this.list().filter(v => v !== mine && !NOVELTY.test(v.name));
      return L.length ? L[Math.floor(rnd() * L.length)].voiceURI : '';
    },
    sayAt(text, rate, onend, voice) {
      if (!this.ok || !text) {
        if (onend) setTimeout(onend, 300);
        return;
      }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = voice || this.voice();
      if (v) u.voice = v;
      u.lang = v ? v.lang : 'en-US';
      u.rate = rate;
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
    listen(done, onStart) {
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
      if (onStart) r.onspeechstart = () => onStart(performance.now());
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
  const play = (t, label, v) =>
    `<button class="btn icon" data-say="${esc(t)}" ${v ? `data-v="${esc(v)}"` : ''} aria-label="${label || 'Dinle'}">▶</button>`;
  const playSlow = (t, v) =>
    `<button class="btn icon" data-say="${esc(t)}" ${v ? `data-v="${esc(v)}"` : ''} data-slow="1" aria-label="Yavaş dinle">🐢</button>`;
  const whoLabel = c => (c.who === 'me' ? 'Sen söylersin' : 'Sana söylenir');
  const diffHtml = m =>
    m.words.map(x => `<span class="${x.ok ? 'w-ok' : 'w-miss'}">${esc(x.w)}</span>`).join(' ');
  function noteHtml(c) {
    return c.note
      ? `<details class="note"><summary>ⓘ İpucu</summary><p>${esc(c.note)}</p></details>`
      : '';
  }

  function claudePrompt(ep) {
    const sc = sceneOf(ep.scene);
    return [
      `Let's do a role-play in English. Scene: ${sc.en}.`,
      `You are ${sc.role}. I am a Turkish traveller on a business trip to a trade fair, learning English (around A2 level).`,
      "Change the details from what I might expect (numbers, small problems), so I can't just repeat memorized lines.",
      'Rules:',
      '- Use short, simple, natural sentences. One question at a time.',
      '- If I make a mistake, do not give the correct sentence at once: first give a short hint in Turkish and let me try again. If I still get it wrong, then show the correct sentence on one line starting with ✔. Then continue.',
      '- If I write in Turkish, tell me how to say it in English, then continue.',
      '- After about 10 turns, give me 3 useful phrases from our talk.',
      'Start now with your first line.'
    ].join('\n');
  }
  async function copyPrompt(i) {
    const text = claudePrompt(window.YI_STORY.EPISODES[+i]);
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
    if (a === 'ayar') return { name: 'settings' };
    if (a === 'olcum') return { name: 'test' };
    if (a === 'seviye') return { name: 'level' };
    if (a === 'yol') return b != null && b !== '' ? { name: 'episode', i: +b } : { name: 'story' };
    if (a === 'av') return { name: 'hunt' };
    if (a === 'liste') return { name: 'list' };
    if (a === 'hiz') return { name: 'flu' };
    if (a === 'yerlestir' && b != null) return { name: 'session', key: 'yol:' + b };
    return { name: 'home' };
  }
  let Q = null; // seviye ölçümü
  let Y = null; // Yolculuk bölümü
  let T = null, // tur
    E = null; // o anki alıştırma
  window.addEventListener('hashchange', () => {
    T = E = Q = Y = F = null;
    if (route().name !== 'hunt') H = null;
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
    if (r.name === 'settings') return renderSettings();
    if (r.name === 'test') return renderTest();
    if (r.name === 'level') return renderLevel();
    if (r.name === 'story') return renderStoryList();
    if (r.name === 'hunt') return renderHunt();
    if (r.name === 'list') return renderList();
    if (r.name === 'flu') return renderFlu();
    if (r.name === 'episode') return renderEpisode(r.i);
    return renderHome();
  }

  // ---------------- ana sayfa
  // ---------------- ana sayfa: bugünkü plan (YONTEM.md'deki oturum sırası)
  const LISTEN_TIPS = [
    'Öğreniciler için çok yavaş, kısa kayıtlar; metnini okuyarak dinle.',
    'Öğreniciler için kısa bölümler (ör. BBC Learning English “6 Minute English”): önce metniyle, sonra metinsiz.',
    '“6 Minute English” metinsiz; ya da bildiğin bir diziyi İngilizce ses ve İngilizce altyazıyla.',
    'Normal hızda podcast ve diziler; İngilizce altyazıyla ya da altyazısız.'
  ];
  const listenTip = () => {
    const L = lastTest();
    return LISTEN_TIPS[Math.max(0, L ? L.listen : 1)];
  };

  function renderHome() {
    const t = today();
    const p = R.plan(tourCards(), S.cards, t, newLeft(t));
    const n = p.review.length + p.fresh.length;
    const mins = Math.max(1, Math.round(p.review.length * 0.4 + p.fresh.length * 1.1));
    const st = S.streak.last >= t - 1 && S.streak.n > 0 ? S.streak.n : 0;
    const lt = lastTest();
    const sg = storySuggest();
    const huntToday = S.hunt.filter(x => x.day === t).length,
      huntWait = pending().length;
    const steps = [];
    if (!lt)
      steps.push({
        title: 'Seviye ölçümü',
        meta: '10 dakika · bildiğini atlar, zayıf beceriye odaklanır',
        href: '#olcum',
        btn: 'Ölç',
        done: false
      });
    const fluToday = (S.flu.hist || []).some(x => x.day === t);
    steps.push({
      title: 'Hızlı konuşma · ısınma',
      meta: 'Bildiğin cümleleri hızlı çıkar · 3–4 dk',
      href: '#hiz',
      btn: 'Başla',
      done: fluToday
    });
    steps.push(
      n
        ? {
            title: 'Tekrar',
            meta: `${p.review.length ? `${p.review.length} kart` : ''}${p.review.length && p.fresh.length ? ' + ' : ''}${p.fresh.length ? `${p.fresh.length} yeni` : ''} · ≈ ${mins} dk · sesli`,
            href: '#tur',
            btn: 'Başla',
            done: false
          }
        : { title: 'Tekrar', meta: 'Şimdilik tekrar edilecek kart yok', done: true }
    );
    steps.push(
      sg
        ? {
            title: `Yolculuk · ${sg.i + 1}. bölüm`,
            meta: `${ST.EPISODES[sg.i].title} · ${sg.kind === 'new' ? 'yeni kalıplar burada gelir' : 'bu sefer farklı'}`,
            href: `#yol/${sg.i}`,
            btn: 'Oyna',
            done: false
          }
        : { title: 'Yolculuk', meta: 'Bugünkü görev tamam', href: '#yol', done: true }
    );
    steps.push({
      title: 'Dinleme · ≈ 8 dk',
      meta: 'Seviyene uygun bir kayıt ya da İngilizce altyazılı video; öneri Seviyen sayfasında',
      act: 'listen',
      btn: 'Dinledim',
      done: !!S.listened[t]
    });
    steps.push({
      title: 'Kalıp avı',
      meta: `Gün içinde gördüğün şeylerle 2–3 cümle, akşam kontrol${huntToday ? ` · bugün ${huntToday}` : ''}${huntWait ? ` · ${huntWait} kontrol bekliyor` : ''}`,
      href: '#av',
      btn: huntWait ? 'Kontrol et' : 'Aç',
      done: huntToday >= 2 && !huntWait
    });
    const next = steps.findIndex(s => !s.done);
    const stepHtml = (
      s,
      i
    ) => `<li class="step ${s.done ? 'is-done' : ''} ${i === next ? 'next' : ''}">
        <span class="step-n" aria-hidden="true">${s.done ? '✓' : i + 1}</span>
        <span class="step-txt"><b>${esc(s.title)}</b><span class="muted small">${esc(s.meta)}</span></span>
        ${
          s.done && !s.href
            ? ''
            : s.act
              ? s.done
                ? ''
                : `<button class="btn ${i === next ? 'primary glow' : ''}" data-step="${s.act}">${s.btn}</button>`
              : `<a class="btn ${i === next ? 'primary glow' : s.done ? 'ghost' : ''}" href="${s.href}">${s.done ? 'Aç' : s.btn}</a>`
        }
      </li>`;
    $app.innerHTML = `
      <header class="top"><h1>Yolda İngilizce</h1><a class="btn icon" href="#ayar" aria-label="Ayarlar">⚙</a></header>
      ${
        lt
          ? `<a class="card level-strip" href="#seviye" aria-label="Seviyen, ayrıntılar">
          ${['listen', 'respond', 'build'].map(k => `<span><span class="muted small">${SKILL[k]}</span> <b>${O.LABELS[lt[k] + 1]}</b></span>`).join('')}
          ${O.retestDue(S.tests, t) ? '<span class="due">Yeniden ölçme zamanı →</span>' : ''}
        </a>`
          : ''
      }
      <section class="card plan">
        <h2>Bugün</h2>
        <ol class="plan-steps">${steps.map(stepHtml).join('')}</ol>
        ${st ? `<p class="muted small center">🔥 ${st} gün üst üste</p>` : ''}
      </section>
      <details class="how card">
        <summary>Nasıl çalışır?</summary>
        <ul>
          <li><b>Yeni kalıplar bir görevin içinde gelir.</b> Yolculuk’ta, amacı olan bir sahnede, doğru örnekle tanışırsın.</li>
          <li><b>Kalıcılığı aralıklı, sesli hatırlama sağlar.</b> Cevabı görmeden söylemeye çalışırsın; bildiğin kart 1, 3, 7, 14… gün sonra döner.</li>
          <li><b>Sahneye her seferinde başka hâliyle dönersin.</b> Başka söz, başka sayı, bir aksilik: kalıp tek bir senaryoya bağlanmaz.</li>
          <li><b>Kendi cümlelerini kurarsın.</b> Kalıp avında gördüğün şeylerle; hatalar akşam düzeltilir, doğrusu kart olur.</li>
          <li><b>Her gün az, mümkünse akşam.</b> Uyku öğrendiğini pekiştirir; atlanan gün telafi edilmez.</li>
        </ul>
        <p class="muted small">Kanıtlar ve kaynaklar: <a href="https://github.com/yucelgencler/brain/blob/main/ingilizce/KANIT.md" target="_blank" rel="noopener">KANIT.md</a> · Beynin nasıl öğrendiğini kendin dene: <a href="../">Nörondan Beyne</a></p>
      </details>
      <nav class="foot" aria-label="Diğer sayfalar"><a href="#liste">Bütün kalıplar</a><a href="#yol">Yolculuk bölümleri</a>${lt ? '<a href="#seviye">Seviyen</a>' : ''}</nav>`;
    const ls = $app.querySelector('[data-step="listen"]');
    if (ls)
      ls.onclick = () => {
        S.listened[t] = true;
        save();
        render();
      };
  }

  // ---------------- bütün kalıplar (göz atma, kendi cümlelerin)
  function renderList() {
    const t = today();
    const tile = s => {
      const k = R.counts(s.cards, S.cards, t);
      const pct = k.total ? Math.round((k.known / k.total) * 100) : 0;
      return `<a class="tile" href="#s/${s.key}">
        <span class="tile-emoji" aria-hidden="true">${s.emoji}</span>
        <span class="tile-title">${esc(s.title)}</span>
        <span class="tile-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>
        <span class="tile-meta">${k.total ? `${k.known}/${k.total}` : 'ekle'}</span>
      </a>`;
    };
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>Bütün kalıplar</h1>
      <p class="muted">Sahnelere göre bütün cümleler. Yeni kalıplar Yolculuk’ta gelir; burada göz atabilir, dinleyebilir, kendi cümleni ekleyebilirsin.</p>
      ${D.GROUPS.map(
        g =>
          `<h2>${g.title}</h2><div class="grid">${scenes()
            .filter(s => s.group === g.key)
            .map(tile)
            .join('')}</div>`
      ).join('')}
      <h2>Senin</h2><div class="grid">${tile(mineScene())}</div>`;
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
      <header class="top"><a class="btn ghost" href="#liste">← Bütün kalıplar</a></header>
      <h1 class="scene-h"><span aria-hidden="true">${sc.emoji}</span> ${esc(sc.title)}</h1>
      ${addForm}
      ${sc.cards.length ? '<p class="muted small">Anlamını önce kendin tahmin et; Türkçesi için cümleye dokun.</p>' : ''}
      ${me.length ? `<h2>Sen söylersin</h2><ul class="list">${me.map(row).join('')}</ul>` : ''}
      ${them.length ? `<h2>Sana söylenir</h2><ul class="list">${them.map(row).join('')}</ul>` : ''}
      ${!sc.cards.length ? '<p class="muted">Henüz cümle yok. Fuarda kendini ve işini anlatacağın 3–5 cümleyle başla; Kalıp avında düzelttiğin cümleler de buraya gelir.</p>' : ''}`;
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
    const free = false;
    let ids;
    if (key && key.startsWith('yol:')) {
      const i = +key.slice(4);
      ids = epCards(i)
        .filter(c => S.cards[c.id] && S.cards[c.id].met && S.cards[c.id].due <= t)
        .map(c => c.id);
    } else {
      const adv = curAdvice();
      const p = R.plan(tourCards(), S.cards, t, newLeft(t), 40, adv ? adv.prefer : '');
      ids = p.review.concat(p.fresh);
    }
    return {
      key,
      free,
      queue: ids,
      pos: 0,
      tries: {},
      first: {},
      probed: {},
      hits: {},
      need: {},
      skipped: 0,
      done: !ids.length
    };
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
      // Ölçüt: yeni kart bugün iki kez doğru hatırlanmadan ertesi güne geçmez (araya başka kartlar girer).
      if (ok) {
        T.hits[id] = (T.hits[id] || 0) + 1;
        if (T.hits[id] < (T.need[id] || 1)) later(id, 5);
        else if (!T.free) S.cards[id] = R.grade(S.cards[id], true, t);
      } else if (!T.free) S.cards[id] = R.grade(S.cards[id], false, t);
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
      if (!(id in T.need)) T.need[id] = T.free ? 1 : R.needHits(st);
      // İkinci hatırlama daha zor olsun: kelime dizmek yerine söyle, şık seçmek yerine duyduğunu tekrar et.
      if (!T.free && st && st.met && st.box === 0 && (T.hits[id] || 0) >= 1)
        E.kind = card.who === 'me' ? 'say' : 'echo';
      // Seviyesi uygunsa yeni kartı öğretmeden önce bir kez sor: biliyorsa atlanır.
      // Bilmese bile önce denemek sonradan öğrenmeyi güçlendirir (ön deneme etkisi).
      const adv = curAdvice();
      if (E.kind === 'meet' && !T.free && adv && !T.probed[id]) {
        if (card.who === 'me' ? adv.probeMe : adv.probeThem) E.kind = 'probe';
      }
      if (E.kind === 'meet' && T.probed[id]) E.trShown = true; // ön denemede anlamı zaten gördü
      if (E.kind === 'probe' && card.who === 'them') {
        const pool = allCards().filter(c => c.who === 'them' && c.id !== id);
        E.opts = R.options(card, pool, rnd, 4);
        E.answer = card.tr;
        E.autoplay = card.en;
      }
      if (E.kind === 'build') Object.assign(E, { pool: R.tiles(card.en, rnd), placed: [] });
      if (E.kind === 'hear') {
        const pool = allCards().filter(c => c.who === 'them' && c.id !== id);
        Object.assign(E, { opts: R.options(card, pool, rnd, 4), answer: card.tr });
      }
      if (E.kind === 'say') E.mode = R.cueMode(card, st);
      const them = card.who === 'them' && E.kind !== 'meet';
      E.wantV = them || E.mode === 'cue';
      E.v = '';
      E.autoplay =
        E.kind === 'meet' || them || E.autoplay ? card.en : E.mode === 'cue' ? card.cue : '';
    }
    // Sesler sayfa açıldıktan biraz sonra yüklenir; karşı tarafın sesi hazır olunca seçilir.
    if (E.wantV && !E.v) E.v = TTS.other();
    const pct = Math.round((T.pos / T.queue.length) * 100);
    const head = `<header class="top sess-top">
        <a class="btn ghost" href="#" aria-label="Turu bırak">✕</a>
        <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
        <span class="muted small">${T.pos + 1}/${T.queue.length}</span>
      </header>`;
    const body = {
      meet: exMeet,
      build: exBuild,
      say: exSay,
      hear: exChoice,
      echo: exEcho,
      reply: exReply,
      probe: exProbe
    }[E.kind](card);
    $app.innerHTML = head + `<section class="ex card" data-kind="${E.kind}">${body}</section>`;
    wireEx(card);
    if (E.kind === 'probe') wireProbe(card);
    if (E.autoplay) {
      const text = E.autoplay,
        meet = E.kind === 'meet';
      E.autoplay = '';
      // Tanışırken Türkçe hemen görünmez: önce İngilizceyi duy, anlamını tahmin et.
      const reveal = () => setTimeout(() => showTr(id, E && E.pos), 700);
      setTimeout(() => TTS.say(text, false, meet ? reveal : null, E && E.v), 250);
      if (meet) setTimeout(() => showTr(id, E && E.pos), TTS.ok ? 7000 : 2500);
    }
    const next = $app.querySelector('.next');
    if (next) next.focus({ preventScroll: true });
  }

  function heardHtml() {
    if (E.msg) return `<p class="msg">${esc(E.msg)}</p>`;
    if (!E.heard) return '';
    return `<p class="diff">${diffHtml(E.heard)}</p><p class="muted small">${micOn() ? 'Duyduğum' : 'Yazdığın'}: “${esc(E.heard.said)}”</p>`;
  }

  function showTr(id, pos) {
    if (!E || E.id !== id || E.pos !== pos || E.trShown || E.kind !== 'meet') return;
    E.trShown = true;
    render();
  }

  // ---- üretim: her alıştırma senin sesli (mikrofon yoksa yazılı) cevabınla biter
  const DUNNO = { say: 'Bilmiyorum', echo: 'Anlamadım', reply: 'Anlamadım' };
  function prodBox() {
    const no = `<button class="btn ghost" data-act="dunno">${DUNNO[E.kind] || 'Bilmiyorum'}</button>`;
    if (micOn())
      return `${heardHtml()}<div class="actions center">
          <button class="btn primary glow ${MIC.busy ? 'listening' : ''}" data-act="mic">${MIC.busy ? '🎙 Dinliyorum… (bitince sus)' : E.heard ? '🎤 Bir daha' : '🎤 Söyle'}</button>${no}</div>`;
    return `${heardHtml()}<form class="type-ans" data-form="ans">
        <input name="a" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="İngilizce cevabın" placeholder="Önce sesli söyle, sonra yaz" />
        <button class="btn primary" type="submit">Tamam</button>
      </form>
      <div class="actions center">${no}</div>`;
  }
  // Doğru sayılacak hedef(ler)
  const targets = c => (E.kind === 'reply' ? c.reply : [c.en]);
  function check(c, texts) {
    let b = null;
    for (const t of targets(c)) {
      const m = R.best(texts, t);
      if (!b || m.score > b.score) b = Object.assign(m, { target: t });
    }
    return { m: b, ok: b.score >= (E.kind === 'reply' ? 0.7 : 0.8) };
  }
  function playModel(c) {
    if (E.kind === 'reply') TTS.say(c.reply[0]);
    else TTS.say(c.en, false, null, E.kind === 'echo' ? E.v : '');
  }
  function answered(c, texts) {
    const r = check(c, texts);
    E.heard = r.m;
    E.msg = '';
    E.tries = (E.tries || 0) + 1;
    if (r.ok) {
      E.phase = 'result';
      E.ok = true;
      playModel(c);
    } else if (!(micOn() && E.tries < 2)) {
      E.phase = 'shown';
      playModel(c);
    }
    render();
  }
  function modelHtml(c) {
    if (E.kind === 'reply') {
      const alts = c.reply.slice(1);
      return `<p class="en">${esc(c.reply[0])}</p>${alts.length ? `<p class="muted small">ya da: ${alts.map(esc).join(' · ')}</p>` : ''}
        <div class="actions center">${play(c.reply[0])}</div>`;
    }
    return `<p class="en big">${esc(c.en)}</p>
      <div class="actions center">${play(c.en, 'Dinle', E.kind === 'echo' ? E.v : '')}${playSlow(c.en, E.kind === 'echo' ? E.v : '')}</div>`;
  }
  // Sonuç: doğruysa otomatik; değilse cevabın ve doğrusu yan yana, kararı sen verirsin.
  function resultHtml(c) {
    if (E.phase === 'result')
      return `<p class="verdict ${E.ok ? 'ok' : 'bad'}">${E.ok ? (E.heard && E.heard.score < 1 ? '✓ Neredeyse; kırmızı kelimeye dikkat' : '✓ Harika') : 'Doğrusu:'}</p>
        ${E.ok && E.heard && E.heard.score < 1 ? `<p class="diff">${diffHtml(E.heard)}</p>` : ''}
        ${modelHtml(c)}
        <button class="btn big primary glow next" data-act="done">Devam</button>`;
    const loose = E.kind === 'reply' || E.mode === 'cue';
    return `${E.heard ? `<p class="diff">${diffHtml(E.heard)}</p><p class="muted small">${micOn() ? 'Duyduğum' : 'Yazdığın'}: “${esc(E.heard.said)}”</p>` : ''}
      <p class="verdict bad">${loose ? 'Örnek cevap:' : 'Doğrusu:'}</p>
      ${modelHtml(c)}
      <p class="muted small">${loose ? 'Anlamı aynı bir cevap verdiysen doğru say.' : 'Küçük bir yazım ya da tanıma hatasıysa doğru say.'}</p>
      <div class="actions center">
        <button class="btn bad" data-act="self-bad">✗ Yanlıştı</button>
        <button class="btn ok" data-act="self-ok">✓ Doğruydu</button>
      </div>`;
  }

  // Yeni kartla tanış: duy, anlamını tahmin et, sonra Türkçesini gör; duyduğun gibi sesli tekrar et.
  function exMeet(c) {
    const spoke = !!E.heard;
    return `<p class="kind">Yeni · ${whoLabel(c)}</p>
      <p class="en big">${esc(c.en)}</p>
      ${E.trShown ? `<p class="tr">${esc(c.tr)}</p>` : '<p class="tr"><button class="linkbtn veil" data-act="tr">Anlamı ne? Tahmin et · göster</button></p>'}
      <div class="actions center">${play(c.en)}${playSlow(c.en)}</div>
      ${heardHtml()}
      ${noteHtml(c)}
      ${micOn() ? `<div class="actions center"><button class="btn ${spoke ? '' : 'primary glow'} ${MIC.busy ? 'listening' : ''}" data-act="mic">${MIC.busy ? '🎙 Dinliyorum…' : spoke ? '🎤 Bir daha' : '🎤 Duyduğun gibi söyle'}</button></div>` : '<p class="muted small">Duyduğun gibi bir kez sesli söyle.</p>'}
      <button class="btn big ${spoke || !micOn() ? 'primary glow' : ''} next" data-act="next">${micOn() ? 'Devam' : 'Söyledim · Devam'}</button>`;
  }

  // Kelimeleri sırala, sonra sesli söyle.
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
    const spoke = !!E.heard;
    const speak = micOn()
      ? `${heardHtml()}<div class="actions center"><button class="btn ${spoke ? '' : 'primary glow'} ${MIC.busy ? 'listening' : ''}" data-act="mic">${MIC.busy ? '🎙 Dinliyorum…' : spoke ? '🎤 Bir daha' : '🎤 Şimdi sesli söyle'}</button></div>`
      : '<p class="muted small">Şimdi bir kez sesli söyle.</p>';
    const res = done
      ? `<p class="verdict ${E.ok ? 'ok' : 'bad'}">${E.ok ? '✓ Doğru' : '✗ Doğrusu:'}</p>
         ${E.ok ? '' : `<p class="en">${esc(c.en)}</p>`}
         <div class="actions center">${play(c.en)}${playSlow(c.en)}</div>
         ${speak}
         <button class="btn big ${spoke || !micOn() ? 'primary glow' : ''} next" data-act="done">Devam</button>`
      : `<button class="btn ghost small" data-act="giveup">Bilmiyorum</button>`;
    return `<p class="kind">Cümleyi kur</p>
      <p class="tr big">${esc(c.tr)}</p>
      <div class="answer ${done ? (E.ok ? 'ok' : 'bad') : ''}" aria-label="Senin cümlen">${ans || '<span class="muted small">Kelimelere sırayla dokun</span>'}</div>
      ${done ? '' : `<div class="pool">${pool}</div>`}
      ${res}`;
  }

  // Türkçesinden, durumdan ya da karşındakinin sözünden: İngilizce söyle.
  function exSay(c) {
    const open = E.phase !== 'ask';
    let prompt;
    if (E.mode === 'cue')
      prompt = `<p class="kind">Karşındaki diyor ki</p>
        <div class="actions center"><button class="btn icon-lg" data-say="${esc(c.cue)}" data-v="${esc(E.v)}" aria-label="Karşındakini dinle">▶</button>${playSlow(c.cue, E.v)}</div>
        <p class="en ${open || E.cueShown ? '' : 'blur'}" ${open || E.cueShown ? '' : 'data-act="cue" role="button" tabindex="0" aria-label="Metni göster"'}>${esc(c.cue)}</p>
        <p class="sit">${esc(c.sit)}</p>`;
    else if (E.mode === 'sit')
      prompt = `<p class="kind">Durum · İngilizce söyle</p><p class="tr big">${esc(c.sit)}</p>`;
    else prompt = `<p class="kind">İngilizce söyle</p><p class="tr big">${esc(c.tr)}</p>`;
    const help =
      E.mode !== 'tr' && !open
        ? E.help
          ? `<p class="muted small">Çevirisi: ${esc(c.tr)}</p>`
          : '<button class="linkbtn" data-act="help">Çevirisine bak</button>'
        : '';
    const meaning = open && E.mode !== 'tr' ? `<p class="muted small">${esc(c.tr)}</p>` : '';
    return `${prompt}
      ${help}
      ${open ? resultHtml(c) + meaning + noteHtml(c) : prodBox()}`;
  }

  // Sana söylenen cümle, farklı bir sesle: yazısız duy, aynen tekrar et (ya da yaz).
  // Kulağı İngilizce ses akışını kelimelere ayırmaya alıştırır.
  function exEcho(c) {
    const open = E.phase !== 'ask';
    return `<p class="kind">Dinle ve tekrar et · sana söyleniyor</p>
      <div class="actions center"><button class="btn big icon-lg" data-say="${esc(c.en)}" data-v="${esc(E.v)}" aria-label="Dinle">▶</button>${playSlow(c.en, E.v)}</div>
      ${open ? `${resultHtml(c)}<p class="muted small">${esc(c.tr)}</p>${noteHtml(c)}` : `<p class="muted small center">Duyduğunu aynen ${micOn() ? 'söyle' : 'söyle ve yaz'}.</p>${prodBox()}`}`;
  }

  // Sana söylenen cümleye kendi cevabını ver.
  function exReply(c) {
    const open = E.phase !== 'ask';
    return `<p class="kind">Sana söyleniyor · cevap ver</p>
      <div class="actions center"><button class="btn big icon-lg" data-say="${esc(c.en)}" data-v="${esc(E.v)}" aria-label="Dinle">▶</button>${playSlow(c.en, E.v)}</div>
      <p class="en ${open || E.cueShown ? '' : 'blur'}" ${open || E.cueShown ? '' : 'data-act="cue" role="button" tabindex="0" aria-label="Metni göster"'}>${esc(c.en)}</p>
      ${open ? `<p class="muted small">${esc(c.tr)}</p>${resultHtml(c)}` : prodBox()}`;
  }

  // Duy ve anla: yalnız ilk karşılaşmada şık seçilir.
  function exChoice(c) {
    const done = E.phase === 'result';
    const opts = E.opts
      .map(o => {
        let cls = '';
        if (done && o === E.answer) cls = 'ok';
        else if (done && o === E.chosen) cls = 'bad';
        return `<button class="opt ${cls}" data-opt="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`;
      })
      .join('');
    return `<p class="kind">Dinle ve anla · sana söyleniyor</p>
      <div class="actions center"><button class="btn big icon-lg" data-say="${esc(c.en)}" data-v="${esc(E.v)}" aria-label="Dinle">▶</button>${playSlow(c.en, E.v)}</div>
      ${done ? `<p class="en">${esc(c.en)}</p>` : '<p class="muted small center">Ne dendi?</p>'}
      <div class="opts">${opts}</div>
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
          render();
        })
    );
    const act = a => $app.querySelector(`[data-act="${a}"]`);
    const on = (a, fn) => {
      const b = act(a);
      if (b) b.onclick = fn;
    };
    const prod = E.kind === 'say' || E.kind === 'echo' || E.kind === 'reply';
    on('next', () => finish(true));
    on('done', () => finish(E.ok));
    on('giveup', () => {
      E.phase = 'result';
      E.ok = false;
      TTS.say(c.en);
      render();
    });
    on('dunno', () => {
      E.phase = 'result';
      E.ok = false;
      playModel(c);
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
    const f = $app.querySelector('[data-form="ans"]');
    if (f) {
      if (E.kind !== 'say' || E.mode !== 'cue') f.a.focus({ preventScroll: true });
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.a.value.trim();
        if (v) answered(c, [v]);
      };
    }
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
          return render();
        }
        if (prod && E.phase === 'ask') return answered(c, alts);
        E.heard = R.best(alts, c.en); // tanışma ve cümle kurmada yalnız geri bildirim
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
    const st = S.streak.n;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <section class="card done">
        <p class="big">${T.queue.length ? 'Tur bitti 🎉' : 'Şimdilik çalışılacak kart yok'}</p>
        ${ids.length ? `<p><b>${ok}/${ids.length}</b> kartı ilk denemede bildin.</p>` : ''}
        <p class="muted">${st > 1 ? `🔥 ${st} gün üst üste · ` : ''}Yarın ${c.tomorrow} tekrar.</p>
        <div class="actions center"><a class="btn primary glow" href="#">Ana sayfa</a></div>
      </section>`;
  }

  // ---------------- önce dene (yeni kart)
  function answerBox(act) {
    if (micOn())
      return `<div class="actions center">
          <button class="btn primary glow ${MIC.busy ? 'listening' : ''}" data-act="${act}-mic">${MIC.busy ? '🎙 Dinliyorum…' : '🎤 Söyle'}</button>
          <button class="btn ghost" data-act="${act}-no">Bilmiyorum</button>
        </div>`;
    return `<form class="type-ans" data-form="${act}">
        <input name="a" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="İngilizce cevabın" placeholder="İngilizce yaz" />
        <button class="btn primary" type="submit">Tamam</button>
      </form>
      <div class="actions center"><button class="btn ghost" data-act="${act}-no">Bilmiyorum</button></div>`;
  }

  function exProbe(c) {
    const done = E.phase === 'result';
    const verdict = done
      ? `<p class="verdict ${E.ok ? 'ok' : 'bad'}">${E.ok ? '✓ Biliyorsun; bu kart bir hafta sonra yoklanacak.' : 'Şimdi öğrenelim.'}</p>
         <p class="en">${esc(c.en)}</p>
         <button class="btn big primary glow next" data-act="probe-go">Devam</button>`
      : '';
    if (c.who === 'them') {
      const opts = E.opts
        .map(o => {
          const cls = done && o === E.answer ? 'ok' : done && o === E.chosen ? 'bad' : '';
          return `<button class="opt ${cls}" data-popt="${esc(o)}" ${done ? 'disabled' : ''}>${esc(o)}</button>`;
        })
        .join('');
      return `<p class="kind">Önce dene · anlıyor musun?</p>
        <div class="actions center"><button class="btn big icon-lg" data-say="${esc(c.en)}" aria-label="Dinle">▶</button></div>
        <div class="opts">${opts}</div>
        ${done ? verdict : '<button class="btn ghost small" data-act="probe-no">Bilmiyorum</button>'}`;
    }
    return `<p class="kind">Önce dene · İngilizce nasıl dersin?</p>
      <p class="tr big">${esc(c.sit || c.tr)}</p>
      ${c.sit ? `<p class="muted small">${esc(c.tr)}</p>` : ''}
      ${done ? (E.heard ? `<p class="diff">${diffHtml(E.heard)}</p>` : '') + verdict : answerBox('probe') + heardHtml()}`;
  }

  function wireProbe(c) {
    const result = ok => {
      E.ok = ok;
      E.phase = 'result';
      TTS.say(c.en);
      render();
    };
    $app.querySelectorAll('[data-popt]').forEach(
      b =>
        (b.onclick = () => {
          E.chosen = b.dataset.popt;
          result(E.chosen === E.answer);
        })
    );
    const no = $app.querySelector('[data-act="probe-no"]');
    if (no) no.onclick = () => result(false);
    const f = $app.querySelector('[data-form="probe"]');
    if (f) {
      f.a.focus();
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.a.value.trim();
        if (!v) return;
        E.heard = R.best([v], c.en);
        result(E.heard.score >= 0.8);
      };
    }
    const mic = $app.querySelector('[data-act="probe-mic"]');
    if (mic)
      mic.onclick = () => {
        if (MIC.busy) return MIC.stop();
        E.msg = '';
        MIC.listen((err, alts) => {
          if (!E || E.id !== c.id) return;
          if (err) {
            E.msg = MICERR[err] || 'Olmadı, bir daha dene.';
            return render();
          }
          E.heard = R.best(alts, c.en);
          if (E.heard.score >= 0.8) return result(true);
          E.tries = (E.tries || 0) + 1;
          if (E.tries >= 2) return result(false);
          render();
        });
        render();
      };
    const go = $app.querySelector('[data-act="probe-go"]');
    if (go)
      go.onclick = () => {
        const id = E.id,
          t = today();
        T.probed[id] = true;
        if (E.ok) {
          S.cards[id] = R.known(S.cards[id], t);
          T.skipped++;
          T.pos++;
          if (T.pos >= T.queue.length) {
            T.done = true;
            S.streak = R.streak(S.streak, t);
          }
          save();
        }
        E = null;
        render();
      };
  }

  // ---------------- Yolculuk (hikâye içinde görev)
  // İlk oynayış: kalıplarla anlam içinde tanış (doğrusu gösterilir, sen söylersin), ardından kalıpları yerleştir.
  // Sonraki oynayışlar: karşı taraf başka sözlerle konuşur, değerler değişir, bir aksilik çıkar; sen bellekten söylersin.
  const ST = window.YI_STORY;
  const epState = i => S.story[i] || { runs: 0, day: -1, first: -1, stumbles: 0 };
  const epUnlocked = i => i === 0 || epState(i - 1).runs >= 1;
  const epCards = i =>
    ST.cardTexts(ST.EPISODES[i])
      .map(en => allCards().find(c => c.en === en))
      .filter(Boolean);
  // Bugün ne oynanmalı: önce başlanmış ama 3 kez oynanmamış bir bölümün değişik hâli
  // (akıcılık için yakın günlerde tekrar), yoksa günde en çok bir yeni bölüm.
  function storySuggest() {
    const t = today(),
      E_ = ST.EPISODES;
    for (let i = 0; i < E_.length; i++) {
      const s = epState(i);
      if (s.runs >= 1 && s.runs < 3 && s.day < t) return { i, kind: 'repeat' };
    }
    if (E_.some((_, i) => epState(i).first === t)) return null;
    const i = E_.findIndex((_, k) => epState(k).runs === 0);
    return i >= 0 ? { i, kind: 'new' } : null;
  }
  function renderStoryList() {
    const sg = storySuggest();
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>Yolculuk</h1>
      <p class="muted">Fuar için yurt dışına gidiyorsun. Her bölümde bir görevin var. İlk oynayışta kalıplarla tanışırsın; sonraki oynayışlarda karşındaki başka sözlerle konuşur ve bir aksilik çıkar.</p>
      <ol class="eps">${ST.EPISODES.map((ep, i) => {
        const s = epState(i),
          open = epUnlocked(i);
        const meta = s.runs
          ? `${s.runs} kez oynandı${s.stumbles ? ` · son seferde ${s.stumbles} takılma` : ' · son sefer takılmadan'}`
          : open
            ? 'Yeni'
            : 'Önceki bölümden sonra açılır';
        return `<li class="ep ${open ? '' : 'locked'} ${sg && sg.i === i ? 'next' : ''}">
          ${open ? `<a href="#yol/${i}">` : '<span>'}<b>${i + 1}. ${esc(ep.title)}</b><span class="muted small">${esc(meta)}</span>${open ? '</a>' : '</span>'}
        </li>`;
      }).join('')}</ol>`;
  }

  function stepCheck(step, texts) {
    let b = null;
    for (const t of step.ok) {
      const m = R.best(texts, t);
      if (!b || m.score > b.score) b = Object.assign(m, { target: t });
    }
    return { m: b, ok: b.score >= 0.7 };
  }

  function renderEpisode(i) {
    const ep = ST.EPISODES[i];
    if (!ep || !epUnlocked(i)) {
      location.replace('#yol');
      return;
    }
    if (!Y || Y.i !== i) {
      const run = epState(i).runs;
      const b = ST.buildRun(ep, run);
      Y = {
        i,
        run,
        steps: b.steps,
        twist: b.twist,
        pos: -1,
        hide: run > 0,
        show: {},
        tr: {},
        said: {},
        res: {},
        played: -1,
        v: ''
      };
    }
    if (!Y.v) Y.v = TTS.other();
    const learn = Y.run === 0;
    const head = `<header class="top"><a class="btn ghost" href="#yol">← Yolculuk</a>
      ${Y.pos >= 0 && Y.pos < Y.steps.length ? `<label class="switch"><input type="checkbox" id="hideTxt" ${Y.hide ? 'checked' : ''}/> Metni gizle</label>` : ''}</header>`;
    if (Y.pos < 0) {
      $app.innerHTML = `${head}
        <section class="card test-card">
          <p class="kind">Bölüm ${i + 1}/${ST.EPISODES.length}${Y.run ? ` · ${Y.run + 1}. oynayış` : ''}</p>
          <h1>${esc(ep.title)}</h1>
          <p>${esc(ep.story)}</p>
          <p><b>Görevin:</b> ${esc(ep.goal)}</p>
          <p class="muted small">${learn ? 'İlk oynayış: söyleyeceğin cümle gösterilecek; duy, sonra sesli söyle. Sahneyi gözünde canlandır.' : 'Bu sefer cümleler gösterilmeyecek; karşındaki başka sözlerle konuşacak' + (Y.twist ? ' ve bir aksilik çıkacak' : '') + '. Takılırsan doğrusunu görürsün.'}</p>
          <button class="btn big primary glow next" data-y="go">Başla</button>
        </section>`;
      return wireEpisode(ep);
    }
    if (Y.pos >= Y.steps.length) return renderEpisodeEnd(ep);
    const shown = Y.steps.slice(0, Y.pos + 1);
    const bub = (s, k) => {
      const cur = k === Y.pos;
      if (s.who === 'them') {
        const hidden = Y.hide && !Y.show[k] && cur;
        return `<div class="bub them ${cur ? 'cur' : ''}">
          <div class="bub-row">${play(s.en, 'Dinle', Y.v)}${cur ? playSlow(s.en, Y.v) : ''}
            <span class="en ${hidden ? 'blur' : ''}" ${hidden ? `data-yreveal="${k}" role="button" tabindex="0" aria-label="Metni göster"` : ''}>${esc(s.en)}</span></div>
          ${Y.tr[k] ? `<span class="tr">${esc(s.tr)}</span>` : cur ? `<button class="linkbtn" data-ytr="${k}">Ne dedi?</button>` : ''}
        </div>`;
      }
      const r = Y.res[k];
      const model = learn || r;
      return `<div class="bub me ${cur ? 'cur' : ''}">
        <span class="tr">${esc(s.intent)}</span>
        ${model ? `<div class="bub-row">${play(s.ok[0])}<span class="en">${esc(r && r.ok && r.said ? r.said : s.ok[0])}</span>${r ? `<span class="mk ${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '✗'}</span>` : ''}</div>` : ''}
        ${r && !r.ok ? `<p class="muted small">Şöyle diyebilirsin: ${esc(s.ok[0])}${s.ok[1] ? ` · ${esc(s.ok[1])}` : ''}</p>` : ''}
        ${cur && Y.heard && !r ? `<p class="diff">${diffHtml(Y.heard)}</p>` : ''}
      </div>`;
    };
    const cur = Y.steps[Y.pos];
    let ctl;
    if (cur.who === 'them')
      ctl = `<button class="btn big primary glow next" data-y="next">Devam</button>`;
    else if (Y.res[Y.pos])
      ctl = `<button class="btn big primary glow next" data-y="next">Devam</button>`;
    else if (learn)
      ctl = `${micOn() ? `<div class="actions center"><button class="btn ${Y.heard ? '' : 'primary glow'} ${MIC.busy ? 'listening' : ''}" data-y="mic">${MIC.busy ? '🎙 Dinliyorum…' : Y.heard ? '🎤 Bir daha' : '🎤 Söyle'}</button></div>` : '<p class="muted small center">Duyduğun gibi sesli söyle.</p>'}
        ${Y.msg ? `<p class="msg center">${esc(Y.msg)}</p>` : ''}
        <button class="btn big ${Y.heard || !micOn() ? 'primary glow' : ''} next" data-y="learned">${micOn() ? 'Devam' : 'Söyledim · Devam'}</button>`;
    else
      ctl = `<p class="muted small center">Sıra sende: İngilizce söyle.</p>
        ${Y.msg ? `<p class="msg center">${esc(Y.msg)}</p>` : ''}
        ${
          micOn()
            ? `<div class="actions center"><button class="btn primary glow ${MIC.busy ? 'listening' : ''}" data-y="mic">${MIC.busy ? '🎙 Dinliyorum…' : Y.heard ? '🎤 Bir daha' : '🎤 Söyle'}</button><button class="btn ghost" data-y="no">Bilmiyorum</button></div>`
            : `<form class="type-ans" data-form="y"><input name="a" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="İngilizce cevabın" placeholder="Önce sesli söyle, sonra yaz" /><button class="btn primary" type="submit">Tamam</button></form>
               <div class="actions center"><button class="btn ghost" data-y="no">Bilmiyorum</button></div>`
        }`;
    $app.innerHTML = `${head}
      <h1 class="scene-h">${esc(ep.title)}</h1>
      <p class="muted small">Görevin: ${esc(ep.goal)}</p>
      <div class="chat">${shown.map(bub).join('')}</div>
      <div class="role-ctl">${ctl}</div>`;
    if (cur.who === 'them' && Y.played !== Y.pos) {
      Y.played = Y.pos;
      setTimeout(() => TTS.say(cur.en, false, null, Y.v), 250);
    }
    if (cur.who === 'me' && learn && Y.played !== Y.pos) {
      Y.played = Y.pos;
      setTimeout(() => TTS.say(cur.ok[0]), 250);
    }
    const last = $app.querySelector('.bub.cur');
    if (last)
      last.scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
    wireEpisode(ep);
  }

  function epAnswer(texts) {
    const s = Y.steps[Y.pos];
    const r = stepCheck(s, texts);
    Y.heard = r.m;
    Y.tries = (Y.tries || 0) + 1;
    if (r.ok) Y.res[Y.pos] = { ok: true, said: texts.length === 1 ? texts[0] : r.m.said };
    else if (!(micOn() && Y.tries < 2)) {
      Y.res[Y.pos] = { ok: false };
      TTS.say(s.ok[0]);
    }
    render();
  }

  function wireEpisode(ep) {
    const q = a => $app.querySelector(`[data-y="${a}"]`);
    const on = (a, f) => q(a) && (q(a).onclick = f);
    const step = () => {
      Y.pos++;
      Y.heard = null;
      Y.msg = '';
      Y.tries = 0;
      render();
    };
    on('go', step);
    on('next', step);
    on('learned', () => {
      Y.res[Y.pos] = { ok: true, learn: true };
      step();
    });
    on('no', () => {
      Y.res[Y.pos] = { ok: false };
      TTS.say(Y.steps[Y.pos].ok[0]);
      render();
    });
    const h = document.getElementById('hideTxt');
    if (h)
      h.onchange = e => {
        Y.hide = e.target.checked;
        render();
      };
    $app.querySelectorAll('[data-yreveal]').forEach(el => {
      const f = () => {
        Y.show[+el.dataset.yreveal] = true;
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
    $app.querySelectorAll('[data-ytr]').forEach(
      b =>
        (b.onclick = () => {
          Y.tr[+b.dataset.ytr] = true;
          render();
        })
    );
    const f = $app.querySelector('[data-form="y"]');
    if (f) {
      f.a.focus({ preventScroll: true });
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.a.value.trim();
        if (v) epAnswer([v]);
      };
    }
    on('mic', () => {
      if (MIC.busy) return MIC.stop();
      Y.msg = '';
      const at = Y.pos,
        learn = Y.run === 0;
      MIC.listen((err, alts) => {
        if (!Y || Y.pos !== at) return;
        if (err) {
          Y.msg = MICERR[err] || 'Olmadı, bir daha dene.';
          return render();
        }
        if (learn) {
          Y.heard = R.best(alts, Y.steps[at].ok[0]);
          return render();
        }
        epAnswer(alts);
      });
      render();
    });
  }

  function renderEpisodeEnd(ep) {
    const t = today(),
      i = Y.i;
    if (!Y.saved) {
      Y.saved = true;
      const s = epState(i);
      const stumbles = Y.steps
        .map((st, k) => ({ st, r: Y.res[k] }))
        .filter(x => x.st.who === 'me' && x.r && !x.r.ok);
      Y.stumbles = stumbles;
      S.story[i] = {
        runs: s.runs + 1,
        day: t,
        first: s.runs ? s.first : t,
        stumbles: Y.run ? stumbles.length : 0
      };
      if (Y.run === 0) {
        // Kalıplarla bağlam içinde tanışıldı: kartlar "tanışıldı" olur, şimdi yerleştirilir.
        for (const c of epCards(i)) {
          if (!S.cards[c.id] || !S.cards[c.id].met) {
            S.cards[c.id] = R.meet(S.cards[c.id], t);
            S.intro = { day: t, n: (S.intro.day === t ? S.intro.n : 0) + 1 };
          }
        }
      } else {
        // Takıldığın kalıplar bir sonraki turda yeniden sorulur.
        for (const x of stumbles) {
          const c = allCards().find(k => k.en === x.st.card);
          if (c && S.cards[c.id] && S.cards[c.id].met)
            S.cards[c.id].due = Math.min(S.cards[c.id].due, t);
        }
      }
      S.streak = R.streak(S.streak, t);
      save();
    }
    const next = i + 1 < ST.EPISODES.length ? i + 1 : -1;
    const list = (Y.stumbles || [])
      .map(
        x =>
          `<li>${play(x.st.ok[0])}<span><span class="muted small">${esc(x.st.intent)}</span><br>${esc(x.st.ok[0])}</span></li>`
      )
      .join('');
    const fresh = epCards(i).filter(
      c => S.cards[c.id] && S.cards[c.id].met && !S.cards[c.id].seen
    ).length;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#yol">← Yolculuk</a></header>
      <section class="card done">
        <p class="big">Görev tamam 🎉</p>
        ${
          Y.run === 0
            ? `<p>Bu bölümün kalıplarıyla tanıştın. Şimdi onları yerleştirelim: her biri bugün iki kez, araya başkaları girerek sorulacak (≈ 5 dakika).</p>
             <div class="actions center"><a class="btn big primary glow" href="#yerlestir/${i}">Kalıpları yerleştir${fresh ? ` · ${fresh}` : ''}</a></div>`
            : Y.stumbles.length
              ? `<p>${Y.stumbles.length} yerde takıldın. Bu kalıplar bir sonraki turda yeniden sorulacak.</p><ul class="rev stumbles">${list}</ul>`
              : '<p>Hiç takılmadan bitirdin.</p>'
        }
        <div class="actions center">
          ${Y.run > 0 && next >= 0 && epUnlocked(next) ? `<a class="btn ${Y.stumbles.length ? '' : 'primary glow'}" href="#yol/${next}">Sonraki bölüm</a>` : ''}
          <a class="btn ghost" href="#">Ana sayfa</a>
        </div>
      </section>
      <section class="card ai">
        <p><b>Canlı prova</b> · Claude bu sahnede karşı tarafı oynasın; beklemediğin şeyler sorsun, hatanda önce ipucu versin.</p>
        <div class="actions"><button class="btn" data-copy="${i}">Komutu kopyala</button><a class="btn ghost" href="https://claude.ai/new" target="_blank" rel="noopener">Claude’u aç ↗</a></div>
        <div id="promptBox" hidden><textarea rows="8" readonly></textarea></div>
      </section>`;
  }

  // ---------------- Kalıp avı
  const HU = window.YI_HUNT;
  let H = null; // { p, step: 'model' | 'make' | 'saved', text, warns, unsure, checked }
  const frameHtml = p =>
    `${esc(p.pre)} <span class="blank">___</span>${p.post === '?' || p.post === '.' ? '' : ' '}${esc(p.post)}`;
  const pending = () => S.hunt.filter(x => !x.done);

  function renderHunt() {
    if (H && H.p) return renderHuntMake(HU.PATTERNS.find(p => p.key === H.p));
    const items = pending();
    const rows = items
      .map(
        x => `<li class="hrow" data-hid="${x.id}">
          <div class="hrow-top"><span class="en">${esc(x.text)}</span>${x.unsure ? '<span class="tag">emin değilim</span>' : ''}${x.warn ? '<span class="tag warn">uyarı vardı</span>' : ''}</div>
          <div class="hrow-fix">
            <input name="en" lang="en" value="${esc(x.text)}" aria-label="Düzeltilmiş İngilizce" autocomplete="off" spellcheck="false" />
            <input name="tr" placeholder="Türkçesi (kısaca)" aria-label="Türkçesi" autocomplete="off" />
            <button class="btn small primary" data-hcard="${x.id}">Kart yap</button>
            <button class="btn small ghost" data-hdel="${x.id}" aria-label="Sil">✕</button>
          </div>
          <p class="hwarn" hidden></p>
        </li>`
      )
      .join('');
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>🔎 Kalıp avı</h1>
      <p class="muted">Gün içinde bir şey gördüğünde bir kalıba koy. Önce örneği söyle, sonra kendi cümleni kur ve <b>bir kez</b> sesli söyle. Kontrol edilmemiş cümleyi tekrar etme; akşam birlikte kontrol ederiz.</p>
      <div class="hunt-pats">${HU.PATTERNS.map(
        p => `<button class="card hpat" data-hp="${p.key}">
          <span class="hpat-frame">${frameHtml(p)}</span>
          <span class="muted small">${esc(p.tr)} · örnek: ${esc(p.model)}</span>
        </button>`
      ).join('')}</div>
      ${
        items.length
          ? `<section class="card hcheck">
          <h2>Akşam kontrolü · ${items.length} cümle</h2>
          <ol class="steps">
            <li>Cümleleri Claude’a gönder. Önce yalnız ipucu verecek, doğrusunu söylemeyecek.
              <div class="actions"><button class="btn" data-hcopy>Komutu kopyala</button><a class="btn ghost" href="https://claude.ai/new" target="_blank" rel="noopener">Claude’u aç ↗</a></div>
              <div id="promptBox" hidden><textarea rows="8" readonly></textarea></div></li>
            <li>İpucuna göre cümleyi kendin düzelt. Claude onaylayınca Türkçesini yaz ve <b>Kart yap</b>. Yanlış hâli silinir, doğrusu tekrar turuna girer.</li>
          </ol>
          <ul class="hlist">${rows}</ul>
        </section>`
          : ''
      }`;
    $app.querySelectorAll('[data-hp]').forEach(
      b =>
        (b.onclick = () => {
          H = { p: b.dataset.hp, step: 'model' };
          render();
        })
    );
    const cp = $app.querySelector('[data-hcopy]');
    if (cp)
      cp.onclick = async () => {
        const text = HU.claudePrompt(items);
        try {
          await navigator.clipboard.writeText(text);
          toast('Kopyalandı. Claude’da yeni sohbete yapıştır.');
        } catch (e) {
          const box = document.getElementById('promptBox');
          box.hidden = false;
          box.querySelector('textarea').value = text;
          box.querySelector('textarea').select();
        }
      };
    $app.querySelectorAll('[data-hdel]').forEach(
      b =>
        (b.onclick = () => {
          S.hunt = S.hunt.filter(x => x.id !== b.dataset.hdel);
          save();
          render();
        })
    );
    $app.querySelectorAll('[data-hcard]').forEach(
      b =>
        (b.onclick = () => {
          const li = b.closest('.hrow'),
            x = S.hunt.find(k => k.id === b.dataset.hcard);
          const en = li.querySelector('[name=en]').value.trim().replace(/\s+/g, ' '),
            tr = li.querySelector('[name=tr]').value.trim().replace(/\s+/g, ' ');
          const warn = li.querySelector('.hwarn');
          const p = HU.PATTERNS.find(k => k.key === x.p);
          const ws = p ? HU.check(p, en) : [];
          if (!en || !tr) {
            warn.hidden = false;
            warn.textContent = !en
              ? 'İngilizce boş olamaz.'
              : 'Türkçesini de yaz; tekrar turunda ipucu olacak.';
            return;
          }
          if (ws.length && !li.dataset.forced) {
            warn.hidden = false;
            warn.textContent = ws.map(w => w.msg).join(' ') + ' Claude doğru dediyse bir daha bas.';
            li.dataset.forced = '1';
            return;
          }
          S.custom.push({
            id: 'mine:' + Date.now().toString(36),
            en: /[.?!]$/.test(en) ? en : en + (p ? p.post.slice(-1) : '.'),
            tr
          });
          S.hunt = S.hunt.filter(k => k.id !== x.id);
          save();
          toast('Kart oldu. Tekrar turunda karşına çıkacak.');
          render();
        })
    );
  }

  function renderHuntMake(p) {
    const back = `<header class="top"><a class="btn ghost" href="#av" data-hback>← Kalıplar</a></header>`;
    let body;
    if (H.step === 'model')
      body = `<p class="kind">Önce örneği söyle</p>
        <p class="hpat-frame big">${frameHtml(p)}</p>
        <p class="en big">${esc(p.model)}</p>
        <p class="muted small">${esc(p.modelTr)}</p>
        <div class="actions center">${play(p.model)}${playSlow(p.model)}${micOn() ? `<button class="btn ${MIC.busy ? 'listening' : ''}" data-h="mic-model">${MIC.busy ? '🎙 Dinliyorum…' : '🎤 Söyle'}</button>` : ''}</div>
        ${H.heard ? `<p class="diff">${diffHtml(H.heard)}</p>` : ''}
        <button class="btn big primary glow next" data-h="go">${micOn() ? 'Devam' : 'Söyledim · Devam'}</button>`;
    else if (H.step === 'make') {
      const res = H.checked
        ? H.warns.length
          ? `<ul class="hwarns">${H.warns.map(w => `<li><b>${esc(w.msg)}</b>${w.hint ? `<br><span class="muted small">${esc(w.hint)}</span>` : ''}</li>`).join('')}</ul>
             <div class="actions center"><button class="btn primary" data-h="fix">Düzelt</button><button class="btn ghost" data-h="save">Yine de kaydet</button></div>`
          : `<p class="verdict ok">✓ Sık hatalardan biri yok.</p><p class="muted small">Şimdi bir kez sesli söyle ve kaydet. Doğruluğunu akşam kesinleştireceğiz.</p>
             <button class="btn big primary glow next" data-h="save">Söyledim · Kaydet</button>`
        : '';
      body = `<p class="kind">Etrafına bak · gördüğün bir şeyle kur</p>
        <p class="hpat-frame big">${frameHtml(p)}</p>
        <p class="muted small">${esc(p.tr)}</p>
        ${H.ex ? `<p class="hex">${p.ex.map(e => `<span class="tag">${esc(e)}</span>`).join(' ')}</p><p class="muted small">${esc(p.tip)}</p>` : '<button class="linkbtn" data-h="ex">Örnek kelimeler</button>'}
        <form class="type-ans" data-form="h">
          <input name="a" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(H.text != null ? H.text : p.pre + ' ')}" aria-label="Cümlen" />
          ${micOn() ? `<button class="btn ${MIC.busy ? 'listening' : ''}" type="button" data-h="mic" aria-label="Söyle">🎤</button>` : ''}
          <button class="btn primary" type="submit">Kontrol</button>
        </form>
        <label class="switch small"><input type="checkbox" id="hUnsure" ${H.unsure ? 'checked' : ''}/> Emin değilim (akşam ilk sıraya alınır)</label>
        ${H.msg ? `<p class="msg">${esc(H.msg)}</p>` : ''}
        ${res}`;
    } else
      body = `<p class="verdict ok">Kaydedildi.</p>
        <p class="en">${esc(H.text)}</p>
        <p class="muted small">Bunu şimdilik tekrar etme. Akşam kontrolünden sonra kart olacak.</p>
        <div class="actions center"><button class="btn primary glow" data-h="again">Başka bir cümle</button><a class="btn ghost" href="#av" data-hback>Kalıplar</a></div>`;
    $app.innerHTML = back + `<section class="ex card hunt">${body}</section>`;
    if (H.step === 'model' && !H.played) {
      H.played = true;
      setTimeout(() => TTS.say(p.model), 250);
    }
    const q = a => $app.querySelector(`[data-h="${a}"]`);
    const on = (a, f) => q(a) && (q(a).onclick = f);
    $app.querySelectorAll('[data-hback]').forEach(
      a =>
        (a.onclick = e => {
          e.preventDefault();
          H = null;
          if (location.hash !== '#av') location.hash = 'av';
          else render();
        })
    );
    on('go', () => {
      H = { p: p.key, step: 'make' };
      render();
    });
    on('again', () => {
      H = { p: p.key, step: 'make' };
      render();
    });
    on('ex', () => {
      H.ex = true;
      render();
    });
    const u = document.getElementById('hUnsure');
    if (u) u.onchange = e => (H.unsure = e.target.checked);
    const f = $app.querySelector('[data-form="h"]');
    if (f) {
      if (!H.checked) {
        f.a.focus({ preventScroll: true });
        f.a.setSelectionRange(f.a.value.length, f.a.value.length);
      }
      f.a.oninput = () => {
        H.text = f.a.value;
        H.checked = false;
      };
      f.onsubmit = e => {
        e.preventDefault();
        H.text = f.a.value.trim();
        H.warns = HU.check(p, H.text);
        H.checked = true;
        render();
      };
    }
    on('fix', () => {
      H.checked = false;
      render();
    });
    on('save', () => {
      S.hunt.push({
        id: 'h' + Date.now().toString(36),
        day: today(),
        p: p.key,
        text: H.text,
        unsure: !!H.unsure,
        warn: H.warns.length > 0
      });
      save();
      H.step = 'saved';
      render();
    });
    const mic = (target, k) =>
      on(k, () => {
        if (MIC.busy) return MIC.stop();
        H.msg = '';
        MIC.listen((err, alts) => {
          if (!H) return;
          if (err) H.msg = MICERR[err] || 'Olmadı, bir daha dene.';
          else if (target === 'model') H.heard = R.best(alts, p.model);
          else {
            // Duyulanı kutuya yaz; tanıma yanlış duyduysa düzeltebilirsin.
            const a = alts[0] || '';
            H.text = a.charAt(0).toUpperCase() + a.slice(1);
            H.checked = false;
          }
          render();
        });
        render();
      });
    mic('model', 'mic-model');
    mic('make', 'mic');
  }

  // ---------------- Hızlı konuşma (akıcılık)
  const FL = window.YI_FLU;
  let F = null; // tur durumu
  const fluHist = () => S.flu.hist || (S.flu.hist = []);
  const secs1 = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' sn';

  function renderFluSetup() {
    const sel = S.flu.sel || { topic: FL.TOPICS[0].key, phase: 0 };
    const topic = FL.TOPICS.find(t => t.key === sel.topic) || FL.TOPICS[0];
    const sug = FL.suggest(fluHist(), topic.key);
    const phase = sel.phase || sug;
    const h = fluHist().filter(x => x.topic === topic.key && x.phase === phase);
    const trend = h.length
      ? `<p class="muted small center">${esc(topic.title)} · ${phase}. aşama: ${h.length} tur${h[0].lat != null && h[h.length - 1].lat != null ? ` · ilk ${secs1(h[0].lat)} → son ${secs1(h[h.length - 1].lat)}` : ''}</p>`
      : '';
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>Hızlı konuşma</h1>
      <p class="muted">Bildiğin cümleleri hızlı ve kolay çıkarmak için. Bir tur 12 cümle, 3–4 dakika. Sesli söyle.</p>
      <p class="flu-label">Konu</p>
      <div class="seg">${FL.TOPICS.map(t => `<button class="${t.key === topic.key ? 'on' : ''}" data-ft="${t.key}">${esc(t.title)}</button>`).join('')}</div>
      <p class="flu-label">Aşama</p>
      <div class="phases">${FL.PHASES.map(
        p => `<button class="phase ${p.n === phase ? 'on' : ''}" data-fp="${p.n}">
          <b>${p.n} · ${p.name}</b><span class="muted small">${p.how}</span>${p.n === sug ? '<span class="tag">önerilen</span>' : ''}
        </button>`
      ).join('')}</div>
      ${trend}
      <button class="btn big primary glow" data-fgo>Başla</button>
      ${
        MIC.ok
          ? `<label class="switch mic-switch"><input type="checkbox" id="fMic" ${S.settings.mic ? 'checked' : ''} /> 🎤 Sesimi mikrofondan alıp kontrol et</label>
             <p class="muted small center">${S.settings.mic ? 'Cümle kaybolunca dinlemeye başlar; doğruysa kendiliğinden geçer, cevaba başlama süreni ölçer.' : 'Kapalıyken sesli söyleyip “Söyledim”e basarsın, doğru mu kendin işaretlersin.'}</p>`
          : '<p class="muted small center">Bu tarayıcı konuşmayı tanımıyor (telefonda Chrome ya da Safari tanır). Sesli söyleyip “Söyledim”e basarsın.</p>'
      }`;
    $app.querySelectorAll('[data-ft]').forEach(
      b =>
        (b.onclick = () => {
          S.flu.sel = { topic: b.dataset.ft, phase: 0 };
          save();
          render();
        })
    );
    $app.querySelectorAll('[data-fp]').forEach(
      b =>
        (b.onclick = () => {
          S.flu.sel = { topic: topic.key, phase: +b.dataset.fp };
          save();
          render();
        })
    );
    const fm = document.getElementById('fMic');
    if (fm)
      fm.onchange = e => {
        S.settings.mic = e.target.checked;
        save();
        render();
      };
    $app.querySelector('[data-fgo]').onclick = () => {
      F = {
        topic,
        phase,
        items: FL.round(topic, phase, rnd, today()),
        i: 0,
        res: [],
        started: false
      };
      render();
    };
  }

  function fluStart() {
    const it = F.items[F.i];
    Object.assign(F, {
      stage: 'show',
      help: false,
      heard: null,
      t0: 0,
      lat: null,
      msg: '',
      ok: null,
      tries: 0,
      firstOk: null,
      seq: (F.seq || 0) + 1
    });
    const seq = F.seq;
    const alive = () => F && F.seq === seq;
    render();
    if (F.phase === 1) TTS.say(it.show, false, () => alive() && fluCue());
    else if (F.phase === 2) {
      const t = performance.now();
      TTS.say(it.show, false, () => {
        if (!alive()) return;
        const left = Math.max(500, FL.showMs(it.show) - (performance.now() - t));
        setTimeout(() => alive() && F.stage === 'show' && fluCue(), left);
      });
    } else setTimeout(() => alive() && fluCue(), 400);
  }

  // İpucu bitti: süre başlar; mikrofon açıksa dinlemeye geçer.
  function fluCue() {
    F.t0 = performance.now();
    F.stage = F.phase === 2 ? 'hidden' : 'wait';
    if (micOn()) fluListen();
    else render();
  }

  function fluListen() {
    const seq = F.seq;
    F.listening = true;
    F.msg = '';
    MIC.listen(
      (err, alts) => {
        if (!F || F.seq !== seq) return;
        F.listening = false;
        if (err) {
          F.msg =
            err === 'no-speech'
              ? 'Ses gelmedi. 🎤 ile tekrar dene.'
              : MICERR[err] || 'Olmadı, bir daha dene.';
          return render();
        }
        const it = F.items[F.i];
        F.heard = R.best(alts, it.target);
        F.ok = F.heard.score >= 0.8;
        F.tries++;
        if (F.firstOk == null) F.firstOk = F.ok;
        fluReveal();
      },
      ts => {
        if (F && F.seq === seq && F.lat == null) F.lat = ts - F.t0;
      }
    );
    render();
  }

  // Yeşil: kısa bir an gösterip sonrakine geç. Kırmızı: doğrusunu dinlet, sonra yeniden dinle (en çok 3 deneme).
  function fluReveal() {
    const it = F.items[F.i];
    const seq = F.seq;
    F.stage = 'result';
    render();
    if (F.ok) return setTimeout(() => F && F.seq === seq && fluNext(), F.tries > 1 ? 1200 : 900);
    TTS.say(it.target, false, () => {
      if (F && F.seq === seq && F.stage === 'result' && micOn() && F.tries < 3) fluListen();
    });
  }

  function fluNext(markOk) {
    const it = F.items[F.i];
    // İstatistikte ilk denemede yeşil olan sayılır; sonradan yeşile dönen "yardımlı" kaydedilir.
    const ok = markOk != null ? markOk : !!F.firstOk;
    F.res.push({ id: it.id, ok: ok && !F.help, lat: F.help ? null : F.lat });
    MIC.stop();
    F.i++;
    if (F.i >= F.items.length) return fluEnd();
    fluStart();
  }

  function fluEnd() {
    const n = F.res.length,
      ok = F.res.filter(r => r.ok).length,
      lat = FL.median(F.res.filter(r => r.ok).map(r => r.lat));
    const h = fluHist();
    const prev = h.filter(x => x.topic === F.topic.key && x.phase === F.phase);
    h.push({
      day: today(),
      topic: F.topic.key,
      phase: F.phase,
      n,
      ok,
      lat: lat == null ? null : Math.round(lat),
      mode: micOn() ? 'mic' : 'self'
    });
    if (h.length > 300) h.splice(0, h.length - 300);
    S.streak = R.streak(S.streak, today());
    save();
    F.end = {
      n,
      ok,
      lat,
      first: prev.length ? prev[0].lat : null,
      sug: FL.suggest(h, F.topic.key)
    };
    F.stage = 'end';
    render();
  }

  function renderFlu() {
    if (!F) return renderFluSetup();
    if (!F.started) {
      F.started = true;
      return fluStart();
    }
    const P = FL.PHASES[F.phase - 1];
    if (F.stage === 'end') {
      const e = F.end;
      const up = e.sug > F.phase;
      $app.innerHTML = `
        <header class="top"><a class="btn ghost" href="#" >← Ana sayfa</a></header>
        <section class="card done">
          <p class="big">Tur bitti</p>
          <p><b>${e.ok}/${e.n}</b> cümle doğru ve yardımsız${e.lat != null ? ` · cevaba başlama ortalaması <b>${secs1(e.lat)}</b>` : ''}</p>
          ${e.first != null && e.lat != null ? `<p class="muted">Bu aşamadaki ilk turun: ${secs1(e.first)}${e.lat < e.first ? ' · hızlanıyorsun' : ''}</p>` : '<p class="muted">İlk tur; sonrakiler bununla karşılaştırılacak.</p>'}
          ${up ? `<p class="verdict ok">Bu aşama oturuyor. Sıradaki: ${e.sug}. aşama · ${FL.PHASES[e.sug - 1].name}</p>` : ''}
          <div class="actions center">
            ${up ? `<button class="btn primary glow" data-fnext="${e.sug}">${e.sug}. aşamaya geç</button>` : ''}
            <button class="btn ${up ? '' : 'primary glow'}" data-fagain>Bir tur daha</button>
            <a class="btn ghost" href="#">Ana sayfa</a>
          </div>
        </section>`;
      const again = $app.querySelector('[data-fagain]');
      again.onclick = () => {
        F = {
          topic: F.topic,
          phase: F.phase,
          items: FL.round(F.topic, F.phase, rnd, today() + 1),
          i: 0,
          res: [],
          started: false
        };
        render();
      };
      const nx = $app.querySelector('[data-fnext]');
      if (nx)
        nx.onclick = () => {
          const p = +nx.dataset.fnext;
          S.flu.sel = { topic: F.topic.key, phase: p };
          save();
          F = {
            topic: F.topic,
            phase: p,
            items: FL.round(F.topic, p, rnd, today()),
            i: 0,
            res: [],
            started: false
          };
          render();
        };
      return;
    }
    const it = F.items[F.i];
    const res = F.stage === 'result';
    const selfCheck = res && F.ok == null; // mikrofonsuz: kendin işaretle
    let stage;
    if (res)
      stage = `${F.phase >= 3 ? `<p class="flu-cue">${esc(F.phase === 3 ? it.tr : it.show)}${F.phase === 4 ? ` <span class="tag">${esc(it.cmd)}</span>` : ''}</p>` : ''}
        <p class="flu-text ${F.ok ? 'ok' : F.heard ? 'bad' : ''}">${esc(it.target)}</p>
        ${F.phase <= 2 ? `<p class="flu-tr">${esc(it.tr)}</p>` : ''}
        ${F.heard ? `<p class="flu-mark ${F.ok ? 'ok' : 'bad'}" aria-label="${F.ok ? 'doğru' : 'tekrar'}">${F.ok ? '✓' : '✗'}</p>` : ''}
        ${F.heard && !F.ok ? `<p class="diff">${diffHtml(F.heard)}</p><p class="muted small">Duyduğum: “${esc(F.heard.said)}”</p>` : ''}
        ${F.heard && !F.ok && !F.listening && F.tries >= 3 ? '<p class="muted small">Sorun değil. Doğrusunu bir kez daha dinle, sonra geç.</p>' : ''}`;
    else if (F.phase === 1)
      // Türkçe anlam, cümle okunduktan sonra küçük ve soluk: anlamını bilerek tekrar, ama göz İngilizcede kalsın.
      stage = `<p class="flu-text flu-in">${esc(it.show)}</p>${F.stage === 'show' ? '' : `<p class="flu-tr flu-in">${esc(it.tr)}</p>`}<p class="muted small">${F.stage === 'show' ? 'Dinle…' : 'Şimdi sen söyle'}</p>`;
    else if (F.phase === 2)
      stage =
        F.stage === 'show'
          ? `<p class="flu-text flu-in">${esc(it.show)}</p><div class="flu-bar"><i style="animation-duration:${FL.showMs(it.show)}ms"></i></div>`
          : `<p class="flu-text flu-gone" aria-hidden="true">${esc(it.show)}</p><p class="muted">Şimdi bakmadan söyle</p>`;
    else if (F.phase === 3)
      stage = `<p class="flu-text flu-in tr-cue">${esc(it.tr)}</p><p class="muted small">İngilizce söyle</p>`;
    else
      stage = `<p class="flu-text flu-in">${esc(it.show)}</p><p class="flu-cmd flu-in"><span class="tag big-tag">${esc(it.cmd)}</span></p><p class="muted small">Değiştirip söyle</p>`;
    const listen =
      res || F.phase === 1
        ? `<div class="actions center">${play(it.target, 'Dinle')}${playSlow(it.target)}</div>`
        : '';
    const status = F.listening
      ? `<p class="listen-now">🎙 ${F.stage === 'result' ? 'Şimdi tekrar söyle…' : 'Dinliyorum…'}</p>`
      : F.msg
        ? `<p class="msg">${esc(F.msg)}</p>`
        : '';
    let bar;
    if (selfCheck)
      bar = `<button class="btn bad" data-fx="no">✗ Değil</button><button class="btn primary" data-fx="yes">✓ Doğru</button>`;
    else if (res)
      bar = `<button class="btn" data-fx="back">↺ Bir daha</button><button class="btn primary" data-fx="next">Sonraki →</button>`;
    else {
      const canSay = F.stage !== 'show';
      bar = `<button class="btn" data-fx="back">↺ Geri getir</button>${
        micOn()
          ? F.listening
            ? `<button class="btn" data-fx="skip">Sonraki →</button>`
            : `<button class="btn primary" data-fx="mic" ${canSay ? '' : 'disabled'}>🎤 Söyle</button>`
          : `<button class="btn primary" data-fx="said" ${canSay ? '' : 'disabled'}>Söyledim</button>`
      }`;
    }
    $app.innerHTML = `
      <header class="top flu-top"><button class="btn ghost" data-fx="quit" aria-label="Turu bırak">✕</button>
        <span class="muted small">${P.n} · ${P.name} · ${F.i + 1}/${F.items.length}</span></header>
      <section class="flu-stage" aria-live="polite">${stage}${status}${listen}</section>
      <div class="flu-actions">${bar}</div>`;
    const q = a => $app.querySelector(`[data-fx="${a}"]`);
    const on = (a, f) => q(a) && (q(a).onclick = f);
    on('quit', () => {
      MIC.stop();
      F = null;
      render();
    });
    on('next', () => fluNext());
    on('skip', () => {
      F.help = true;
      fluNext(false);
    });
    on('yes', () => fluNext(true));
    on('no', () => fluNext(false));
    on('mic', () => fluListen());
    on('said', () => {
      F.lat = performance.now() - F.t0;
      if (F.phase === 1) return fluNext(true); // ısınmada tekrar etmek yeter, işaretleme yok
      F.ok = null;
      F.stage = 'result';
      render();
      TTS.say(it.target);
    });
    on('back', () => {
      // Geri getir: yardım sayılır (o cümle bu turda "yardımlı" kaydedilir), ceza yok.
      F.help = true;
      if (F.stage === 'result' && micOn()) {
        if (!MIC.busy) fluListen(); // kırmızıdan sonra bir daha dene
        return;
      }
      MIC.stop();
      if (F.stage === 'result') {
        F.stage = 'wait';
        F.heard = null;
        F.ok = null;
        F.t0 = performance.now();
        render();
        return;
      }
      if (F.phase <= 2) {
        F.stage = 'show';
        render();
        const seq = F.seq;
        TTS.say(it.show, false, () => {
          if (F && F.seq === seq)
            setTimeout(() => F && F.seq === seq && fluCue(), F.phase === 2 ? 800 : 0);
        });
      } else {
        F.stage = 'result';
        F.ok = false;
        render();
        TTS.say(it.target);
      }
    });
  }

  // ---------------- seviye ölçümü
  const SKILL = { listen: 'Dinleme', respond: 'Cevap verme', build: 'Cümle kurma' };
  const lastTest = () => (S.tests.length ? S.tests[S.tests.length - 1] : null);
  function curAdvice() {
    const L = lastTest();
    return L
      ? O.advice({
          listen: { lvl: L.listen },
          respond: { lvl: L.respond },
          build: { lvl: L.build }
        })
      : null;
  }
  const dayLabel = d =>
    new Date(d * 86400000 + 12 * 3600000).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  const secs = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' sn';

  function testNext(ok, lat, said) {
    const s = O.SECTIONS[Q.sec],
      it = O.ITEMS[s.key][Q.i];
    Q.res[it.id] = { ok: !!ok, lat: lat == null ? null : Math.round(lat), said: said || '' };
    Q.fails = ok ? 0 : Q.fails + 1;
    Q.i++;
    Q.item = null;
    MIC.stop();
    if (Q.i >= O.ITEMS[s.key].length || Q.fails >= 3) {
      Q.sec++;
      Q.i = 0;
      Q.fails = 0;
      Q.phase = Q.sec >= O.SECTIONS.length ? 'done' : 'section';
    }
    if (Q.phase === 'done') {
      const sum = O.summarize(Q.res),
        t = today();
      S.tests = S.tests
        .filter(x => x.day !== t)
        .concat([
          {
            day: t,
            mode: micOn() ? 'mic' : 'type',
            listen: sum.listen.lvl,
            respond: sum.respond.lvl,
            build: sum.build.lvl,
            lat: sum.respond.lat,
            res: Q.res
          }
        ])
        .slice(-24);
      S.settings.rate = O.advice(sum).rate;
      save();
      location.hash = 'seviye';
      return;
    }
    render();
  }

  function renderTest() {
    if (!Q) Q = { phase: 'intro', sec: 0, i: 0, res: {}, fails: 0, item: null };
    const head = `<header class="top"><a class="btn ghost" href="#" aria-label="Ölçümü bırak">✕</a><span class="muted small">Seviye ölçümü${Q.phase === 'item' ? ` · ${Q.sec + 1}/3` : ''}</span></header>`;
    let body;
    if (Q.phase === 'intro')
      body = `<section class="card test-card">
        <h1>Seviyeni ölçelim</h1>
        <p>Yaklaşık 10 dakika. Üç beceriye ayrı ayrı bakacağız: <b>dinleme</b>, <b>cevap verme</b>, <b>cümle kurma</b>.</p>
        <p class="muted">Bilmediğin yerde “Bilmiyorum” de, tahmin etme: doğru sonuç doğru başlangıç demek. Ölçüm sırasında doğru ya da yanlış gösterilmez; sonunda hepsini görürsün.</p>
        <p class="muted small">Kulaklık ya da sessiz bir oda iyi olur.</p>
        <p><b>Nasıl cevap vereceksin?</b></p>
        <div class="actions center">
          ${MIC.ok ? '<button class="btn primary glow" data-q="mic">🎤 Konuşarak (önerilen)</button>' : ''}
          <button class="btn ${MIC.ok ? '' : 'primary glow'}" data-q="type">⌨️ Yazarak</button>
        </div>
        ${MIC.ok ? '<p class="muted small">Konuşarak cevap, gerçek kullanıma daha yakın; cevaba ne kadar sürede başladığını da ölçer.</p>' : '<p class="muted small">Bu tarayıcı konuşmayı tanımıyor; yazarak cevaplayacaksın. (Chrome ve Safari tanır.)</p>'}
      </section>`;
    else if (Q.phase === 'section') {
      const s = O.SECTIONS[Q.sec];
      body = `<section class="card test-card center">
        <p class="kind">Bölüm ${Q.sec + 1}/3</p>
        <h1>${s.title}</h1>
        <p>${s.intro}</p>
        <button class="btn big primary glow next" data-q="go">Başla</button>
      </section>`;
    } else body = testItem();
    $app.innerHTML = head + body;
    wireTest();
  }

  function testItem() {
    const s = O.SECTIONS[Q.sec],
      items = O.ITEMS[s.key],
      it = items[Q.i];
    const n = `${s.title} · ${Q.i + 1}/${items.length}`;
    const I = Q.item || (Q.item = { replays: 0, played: false, t0: 0 });
    const dunno = `<button class="btn ghost" data-q="no">${s.key === 'build' ? 'Bilmiyorum' : 'Anlamadım'}</button>`;
    const replay =
      I.played && I.replays < 1
        ? `<button class="btn icon-lg" data-q="replay" aria-label="Bir daha dinle">↻</button>`
        : `<button class="btn icon-lg" data-q="replay" disabled aria-label="Dinleniyor">▶</button>`;
    if (s.key === 'listen') {
      I.opts = I.opts || R.shuffle([it.ok].concat(it.wrong), rnd);
      return `<section class="ex card">
        <p class="kind">${n}</p>
        <div class="actions center">${replay}</div>
        <p class="muted small center">${I.played ? (I.replays < 1 ? 'Bir kez daha dinleyebilirsin.' : '') : 'Dinle…'}</p>
        <div class="opts">${I.opts.map((o, k) => `<button class="opt" data-qopt="${k}">${esc(o)}</button>`).join('')}</div>
        <div class="actions center">${dunno}</div>
      </section>`;
    }
    const prompt =
      s.key === 'respond'
        ? `<div class="actions center">${replay}</div>`
        : `<p class="tr big">${esc(it.tr)}</p>`;
    let ans;
    if (micOn()) {
      if (I.listening) ans = '<p class="listen-now">🎙 Dinliyorum… konuş</p>';
      else if (I.heard != null)
        ans = `<p class="muted small">Duyduğum:</p><p class="en">“${esc(I.heard)}”</p>
          <div class="actions center"><button class="btn primary glow" data-q="ok">Devam</button>${I.tries < 2 ? '<button class="btn" data-q="mic">🎤 Bir daha</button>' : ''}</div>`;
      else if (s.key === 'build' || I.played)
        ans = `${I.msg ? `<p class="msg">${esc(I.msg)}</p>` : ''}<div class="actions center"><button class="btn primary glow" data-q="mic">🎤 ${I.msg ? 'Bir daha' : 'Söyle'}</button>${I.msg ? '<button class="btn" data-q="totype">⌨️ Yazarak devam et</button>' : ''}</div>`;
      else ans = '<p class="muted small center">Dinle…</p>';
    } else
      ans = `<form class="type-ans" data-form="q">
          <input name="a" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="İngilizce cevabın" placeholder="İngilizce yaz" />
          <button class="btn primary" type="submit">Tamam</button>
        </form>`;
    return `<section class="ex card">
      <p class="kind">${n}</p>
      ${prompt}
      ${ans}
      ${I.heard == null ? `<div class="actions center">${dunno}</div>` : ''}
    </section>`;
  }

  function wireTest() {
    const q = a => $app.querySelector(`[data-q="${a}"]`);
    const on = (a, f) => q(a) && (q(a).onclick = f);
    on('mic', () => {
      if (Q.phase === 'intro') {
        S.settings.mic = true;
        save();
        Q.phase = 'section';
        return render();
      }
      startTestListen();
    });
    on('type', () => {
      S.settings.mic = false;
      save();
      Q.phase = 'section';
      render();
    });
    on('go', () => {
      Q.phase = 'item';
      render();
    });
    if (Q.phase !== 'item') return;
    const s = O.SECTIONS[Q.sec],
      it = O.ITEMS[s.key][Q.i],
      I = Q.item;
    const score = texts =>
      s.key === 'respond'
        ? texts.some(t => O.scoreRespond(it, t))
        : texts.some(t => O.scoreBuild(it, t).ok);
    on('no', () => testNext(false, null, ''));
    on('totype', () => {
      S.settings.mic = false;
      save();
      render();
    });
    on('ok', () => testNext(score(I.alts || [I.heard]), I.lat, I.heard));
    on('replay', () => {
      if (!I.played || I.replays >= 1) return;
      I.replays++;
      playCue();
    });
    $app
      .querySelectorAll('[data-qopt]')
      .forEach(b => (b.onclick = () => testNext(I.opts[+b.dataset.qopt] === it.ok, null, '')));
    const f = $app.querySelector('[data-form="q"]');
    if (f) {
      f.a.focus({ preventScroll: true });
      f.a.addEventListener('keydown', () => {
        if (I.keyAt == null && I.t0) I.keyAt = performance.now();
      });
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.a.value.trim();
        if (!v) return;
        testNext(score([v]), I.keyAt != null ? I.keyAt - I.t0 : null, v);
      };
    }
    // Soru sesli ise bir kez kendiliğinden çalar; bitince süre başlar (konuşarak cevapta dinleme de).
    function playCue() {
      const rate = s.key === 'listen' ? O.RATE[it.lvl] : 0.95;
      I.played = false;
      TTS.sayAt(it.en, rate, () => {
        if (Q && Q.item === I) {
          I.played = true;
          I.t0 = performance.now();
          if (s.key === 'respond' && micOn() && !I.listening && I.heard == null) startTestListen();
          else render();
        }
      });
    }
    if ((s.key === 'listen' || s.key === 'respond') && !I.started) {
      I.started = true;
      setTimeout(playCue, 300);
    }
    if (s.key === 'build' && !I.t0) I.t0 = performance.now();
  }

  function startTestListen() {
    const I = Q.item;
    I.listening = true;
    I.msg = '';
    I.tries = (I.tries || 0) + 1;
    MIC.listen(
      (err, alts) => {
        if (!Q || Q.item !== I) return;
        I.listening = false;
        if (err) {
          I.msg = MICERR[err] || 'Olmadı, bir daha dene.';
        } else {
          I.alts = alts;
          I.heard = alts[0];
        }
        render();
      },
      ts => {
        if (I.lat == null && I.t0) I.lat = ts - I.t0;
      }
    );
    render();
  }

  function renderLevel() {
    const L = lastTest();
    if (!L) {
      location.replace('#olcum');
      return;
    }
    const t = today();
    const adv = curAdvice();
    const meter = k => {
      const lvl = L[k];
      return `<div class="meter-row">
        <span class="m-name">${SKILL[k]}</span>
        <span class="meter" role="img" aria-label="${SKILL[k]}: ${O.LABELS[lvl + 1]}">${O.LABELS.map((_, j) => `<i class="${j <= lvl + 1 ? 'on' : ''}"></i>`).join('')}</span>
        <b class="m-lvl">${O.LABELS[lvl + 1]}</b>
      </div>`;
    };
    const prefer =
      adv.prefer === 'them'
        ? 'yeni kartların çoğu sana söylenecek cümlelerden gelecek (dinleme)'
        : 'yeni kartların çoğu senin söyleyeceğin cümlelerden gelecek';
    const rate = { 0.75: 'yavaş', 0.9: 'normal', 1.05: 'doğal hız' }[adv.rate] || 'normal';
    const lis = listenTip();
    const hist =
      S.tests.length >= 2
        ? `<h2>Geçmiş ölçümler</h2>
          <table class="hist"><thead><tr><th>Tarih</th><th>Dinleme</th><th>Cevap</th><th>Kurma</th><th>Süre</th></tr></thead><tbody>
          ${S.tests
            .slice()
            .reverse()
            .map(
              x =>
                `<tr><td>${dayLabel(x.day)}</td><td>${O.LABELS[x.listen + 1]}</td><td>${O.LABELS[x.respond + 1]}</td><td>${O.LABELS[x.build + 1]}</td><td>${x.lat != null ? secs(x.lat) : '–'}</td></tr>`
            )
            .join('')}</tbody></table>`
        : '';
    const review = O.SECTIONS.map(s => {
      const rows = O.ITEMS[s.key]
        .map(it => {
          const r = L.res && L.res[it.id];
          const mark = !r ? '–' : r.ok ? '✓' : '✗';
          const main =
            s.key === 'listen'
              ? `${esc(it.en)}<br><span class="muted">${esc(it.ok)}</span>`
              : s.key === 'respond'
                ? `${esc(it.en)}<br><span class="muted">Örnek cevap: ${esc(it.model)}${r && r.said ? ` · Senin: “${esc(r.said)}”` : ''}</span>`
                : `${esc(it.tr)}<br><span class="muted">${esc(it.alts[0])}${r && r.said ? ` · Senin: “${esc(r.said)}”` : ''}</span>`;
          return `<li><span class="mk ${r && r.ok ? 'ok' : 'bad'}" aria-label="${mark === '✓' ? 'doğru' : mark === '✗' ? 'yanlış' : 'sorulmadı'}">${mark}</span><span>${main}</span></li>`;
        })
        .join('');
      return `<h3>${s.title}</h3><ul class="rev">${rows}</ul>`;
    }).join('');
    const nextDay = L.day + 30;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>Seviyen</h1>
      <section class="card">
        ${meter('listen')}${meter('respond')}${meter('build')}
        <p class="muted small">${dayLabel(L.day)} · ${L.mode === 'mic' ? 'konuşarak' : 'yazarak'}${L.lat != null ? ` · cevaba başlama süren ${secs(L.lat)}` : ''}</p>
      </section>
      <section class="card adv">
        <p><b>Buna göre</b></p>
        <ul>
          <li>Önce <b>${SKILL[adv.weakest].toLowerCase()}</b> üzerinde duracağız: ${prefer}.</li>
          <li>Konuşma hızı <b>${rate}</b> olarak ayarlandı.</li>
          ${adv.probeMe || adv.probeThem ? '<li>Yeni bir kalıbı öğretmeden önce bir kez soracağım; biliyorsan atlanır. Bilmesen bile önce denemek, sonradan öğrenmeyi güçlendirir.</li>' : '<li>Yeni kalıplar baştan, adım adım gelecek.</li>'}
          <li><b>Günlük dinleme:</b> ${lis}</li>
          ${L.lat != null ? '<li>Cevaba başlama süren ilk ölçümün; sonraki ölçümlerde bununla karşılaştıracağız.</li>' : ''}
        </ul>
        <a class="btn big primary glow" href="#tur">Tura başla</a>
      </section>
      ${hist}
      <details class="card how"><summary>Cevapların</summary>${review}</details>
      <p class="muted small">Sonraki ölçüm: ${dayLabel(nextDay)} civarı. Daha sık ölçmek ilerlemeyi göstermez; ayda bir yeter.</p>
      <a class="btn ghost" href="#olcum">${O.retestDue(S.tests, t) ? 'Yeniden ölç' : 'Yine de şimdi yeniden ölç'}</a>`;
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
          <select id="sNew">${opt(3, '3 · rahat', S.settings.newPerDay)}${opt(5, '5 · önerilen', S.settings.newPerDay)}${opt(8, '8 · yoğun', S.settings.newPerDay)}</select>
        </label>
        <label class="switch"><input type="checkbox" id="sVar" ${S.settings.varied ? 'checked' : ''} /> Karşı taraf farklı seslerle konuşsun</label>
        <p class="muted small">Farklı aksan ve konuşmacılar kulağı gerçek hayata hazırlar.</p>
        <label class="switch"><input type="checkbox" id="sMic" ${S.settings.mic ? 'checked' : ''} ${MIC.ok ? '' : 'disabled'} /> Mikrofonla söyleyip kontrol et</label>
        <p class="muted small">${MIC.ok ? 'Konuşma tanımayı tarayıcı yapar; Chrome’da ses Google’ın sunucusuna gider. Kapalıyken önce sesli söyler, sonra yazarsın; yazdığın kontrol edilir.' : 'Bu tarayıcı konuşma tanımayı desteklemiyor; önce sesli söyler, sonra yazarsın. (Chrome ve Safari destekler.)'}</p>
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
    g('sVar').onchange = e => {
      S.settings.varied = e.target.checked;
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
    if (s) return TTS.say(s.dataset.say, !!s.dataset.slow, null, s.dataset.v || '');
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
