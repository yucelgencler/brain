// Hızlı konuşma — bildiğin İngilizce cümleleri hızlı ve kolay çıkarmak.
// Cümle gelir, söylersin; mikrofon dinler: yeşilse geçer, kırmızıysa doğrusunu dinleyip tekrar söylersin.
// Sayfalar: ana sayfa (seviye testi / bugünkü antrenman, kaldığın yer) · #tur (alıştırma) · #durum
//           #ayar
(function () {
  'use strict';
  const R = window.YI_SRS,
    FL = window.YI_FLU;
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
  const secs = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' sn';
  const CO = window.YI_COACH;
  const topicOf = k => FL.TOPICS.find(t => t.key === k) || null;
  // Koçun kurduğu turlar için başlık bilgisi
  const COACH_T = { key: 'coach', emoji: '🎯', title: 'Bugünkü antrenman' };
  const PLACE_T = { key: 'place', emoji: '🧭', title: 'Seviye testi' };
  const LEN = { 5: 8, 10: 14, 15: 20 }; // dakika → cümle
  const SKILL = {
    1: 'duyup tekrar etmek',
    2: 'bakmadan hatırlamak',
    3: 'Türkçesinden söylemek',
    4: 'değiştirerek söylemek'
  };
  const LEVEL_NAME = {
    1: 'kısa kalıplar (2–3 kelime)',
    2: '4 kelimelik cümleler',
    3: '5 kelimelik cümleler',
    4: '6 kelime ve üstü'
  };

  // ---------------- kayıt (bu tarayıcıda; her cihaz kendi ilerlemesini tutar)
  function blank(r) {
    r = r || {};
    const f = r.flu || {};
    return {
      v: 1,
      settings: Object.assign(
        { rate: 0.9, voice: '', mic: true, fs: 1, hands: false, len: 10, speed: false },
        r.settings
      ),
      flu: {
        sel: f.sel && topicOf(f.sel.topic) ? f.sel : null,
        hist: (f.hist || []).filter(x => topicOf(x.topic)),
        resume: f.resume && Array.isArray(f.resume.items) ? f.resume : null
      },
      coach: CO.ensure(r.coach),
      streak: r.streak || { last: -1, n: 0 }
    };
  }
  // ---------------- olay kaydı (ayrıntılı geçmiş; dışa aktarılıp incelenebilir)
  const LOG_KEY = 'konusma-kocu-log-v1';
  let LOG = [];
  try {
    LOG = JSON.parse(localStorage.getItem(LOG_KEY)) || [];
  } catch (e) {
    LOG = [];
  }
  function logEvent(e) {
    LOG.push(Object.assign({ ts: Date.now() }, e));
    if (LOG.length > 6000) LOG = LOG.slice(-6000);
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(LOG));
    } catch (er) {
      /* yer kalmadı: eskiler kırpılır */
      LOG = LOG.slice(-2000);
    }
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
      /* kaydedilemedi; tur yine çalışır */
    }
  }
  let S = load();
  // Yazı boyu: koşu bandında, uzaktan okunabilsin diye tur ekranı büyür (cümle, satırlar, düğmeler).
  const FS = [1, 1.3, 1.6];
  const FS_NAME = { 1: 'Normal', 1.3: 'Büyük', 1.6: 'Çok büyük' };
  const applyFs = () => document.documentElement.style.setProperty('--fs', S.settings.fs || 1);
  applyFs();

  // ---------------- Eller serbest: ekrana bakmadan, dokunmadan (araba, koşu bandı)
  // İpuçları sesli, sonuç kısa bir tonla; kırmızıda doğrusu okunur, 3 denemeden sonra kendiliğinden geçer;
  // ses gelmezse bir kez daha dinler; tur bitince sonucu söyler ve yeni tura geçer; ekran kararmaz.
  const hands = () => !!S.settings.hands && micOn();
  let AC = null;
  // tone(true) doğru, tone(false) yanlış, tone('go') "şimdi konuş" (dinleme gerçekten başladı).
  function tone(ok) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(),
        g = AC.createGain(),
        t = AC.currentTime;
      o.type = 'sine';
      if (ok === 'go') {
        o.frequency.setValueAtTime(990, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g).connect(AC.destination);
        o.start(t);
        o.stop(t + 0.15);
        return;
      }
      o.frequency.setValueAtTime(ok ? 880 : 220, t);
      if (ok) o.frequency.setValueAtTime(1320, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (ok ? 0.22 : 0.35));
      o.connect(g).connect(AC.destination);
      o.start(t);
      o.stop(t + 0.4);
    } catch (e) {
      /* ses çalınamadı; görsel sonuç yeter */
    }
  }
  let wake = null;
  // Cep modu (eller serbest): ekran açık kalır ama kapkara, dokunuşlar yok sayılır (cepte yanlışlıkla basılmasın).
  // Çıkmak için ekrana 2 sn basılı tut. Tur arka planda sürer; ses ve dinleme kulaklıktan.
  function pocket(on) {
    let el = document.getElementById('pocket');
    if (!on) {
      if (el) el.remove();
      return;
    }
    keepAwake(true);
    if (el) return;
    el = document.createElement('div');
    el.id = 'pocket';
    el.innerHTML = '<p>Cep modu · çıkmak için 2 sn basılı tut</p>';
    let t = 0;
    const down = e => {
      e.preventDefault();
      el.classList.add('hold');
      t = setTimeout(() => pocket(false), 2000);
    };
    const up = e => {
      e.preventDefault();
      el.classList.remove('hold');
      clearTimeout(t);
    };
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
    el.addEventListener('mousedown', down);
    el.addEventListener('mouseup', up);
    el.addEventListener('click', e => e.preventDefault());
    document.body.appendChild(el);
  }

  async function keepAwake(on) {
    // Telefonda: ekran kendiliğinden kararmasın (yerel); tarayıcıda Wake Lock
    const KA = NATIVE && CAP.Plugins.KeepAwake;
    if (KA) {
      try {
        await (on ? KA.keepAwake() : KA.allowSleep());
      } catch (e) {
        /* desteklenmiyor */
      }
      return;
    }
    try {
      if (on && !wake && navigator.wakeLock) wake = await navigator.wakeLock.request('screen');
      if (!on && wake) {
        await wake.release();
        wake = null;
      }
    } catch (e) {
      wake = null;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && F && hands()) {
      wake = null;
      keepAwake(true);
    }
  });

  // ---------------- ses: okuma
  // iPhone uygulamasında (Capacitor) dinleme ve okuma telefonun kendi motoruyla yapılır:
  // izin bir kez sorulur, bip yok, tanıma daha hızlı. Tarayıcıda Web Speech kullanılır.
  const CAP = window.Capacitor;
  const NATIVE = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
  const NSR = NATIVE ? CAP.Plugins.SpeechRecognition : null;
  const NTTS = NATIVE ? CAP.Plugins.TextToSpeech : null;

  const TTS = {
    ok: NATIVE || 'speechSynthesis' in window,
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
    say(text, slow, onend, lang) {
      if (!this.ok || !text) {
        if (onend) setTimeout(onend, 300);
        return;
      }
      const tr = lang === 'tr';
      if (NTTS) {
        const end = () => onend && onend();
        NTTS.stop()
          .catch(() => {})
          .then(() =>
            NTTS.speak({
              text,
              lang: tr ? 'tr-TR' : 'en-US',
              rate: tr ? 1 : S.settings.rate * (slow ? 0.7 : 1),
              category: 'playback'
            })
          )
          .then(end, end);
        return;
      }
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const v = tr
        ? speechSynthesis.getVoices().find(x => /^tr[-_]/i.test(x.lang)) || null
        : this.voice();
      if (v) u.voice = v;
      u.lang = v ? v.lang : tr ? 'tr-TR' : 'en-US';
      u.rate = tr ? 1 : S.settings.rate * (slow ? 0.7 : 1);
      if (onend) u.onend = u.onerror = onend;
      speechSynthesis.speak(u);
    }
  };
  TTS.cancel = () => {
    if (NTTS) NTTS.stop().catch(() => {});
    else if ('speechSynthesis' in window) speechSynthesis.cancel();
  };
  if (!NATIVE && TTS.ok)
    speechSynthesis.addEventListener('voiceschanged', () => {
      if (route().name === 'settings') render();
    });

  // ---------------- ses: dinleme
  const SRC = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Telefonun tanıması kendiliğinden durmaz: konuşma bitince (kısa bir sessizlik) biz durdururuz.
  const NATIVE_MIC = {
    ok: true,
    busy: false,
    listen(done, onStart, expect, onReady, lang) {
      if (this.busy) return;
      this.busy = true;
      let fired = false,
        last = null,
        started = false,
        quietT = 0,
        capT = 0;
      const handles = [];
      const finish = (err, alts) => {
        if (fired) return;
        fired = true;
        clearTimeout(quietT);
        clearTimeout(capT);
        handles.forEach(h => h && h.remove && h.remove());
        NSR.stop().catch(() => {});
        this.busy = false;
        this.endedAt = performance.now();
        done(err, alts);
      };
      this.cut = () => finish(last ? null : 'no-speech', last);
      const onPartial = d => {
        const m = d && d.matches;
        if (!m || !m.length || !m[0]) return;
        if (!started) {
          started = true;
          if (onStart) onStart(performance.now());
        }
        last = m;
        clearTimeout(quietT);
        // Söylenen henüz hedefin tamamı gibi görünmüyorsa (cümle ortasında duraksama) daha uzun bekle.
        const done1 = !expect || expect.some(t => R.best(m, t).score >= 0.8);
        quietT = setTimeout(() => finish(null, last), done1 ? 1100 : 1600);
      };
      (async () => {
        try {
          let p = await NSR.checkPermissions();
          if (p.speechRecognition !== 'granted') p = await NSR.requestPermissions();
          if (p.speechRecognition !== 'granted') return finish('not-allowed');
          await NTTS.stop().catch(() => {});
          // Önceki dinleme telefonda tam kapanmadan yenisi açılmasın (yarış durumu).
          const gap = 400 - (performance.now() - (this.endedAt || 0));
          if (gap > 0) await new Promise(res => setTimeout(res, gap));
          if (fired) return;
          handles.push(await NSR.addListener('partialResults', onPartial));
          capT = setTimeout(() => finish(last ? null : 'no-speech', last), 8000);
          // start() mikrofon motoru gerçekten çalışınca döner: "şimdi konuş" işareti ancak o zaman.
          NSR.start({
            language: lang || 'en-US',
            maxResults: 5,
            partialResults: true,
            popup: false
          })
            .then(() => !fired && onReady && onReady())
            .catch(() => finish(last ? null : 'error', last));
        } catch (e) {
          finish('error');
        }
      })();
    },
    stop() {
      if (this.busy && this.cut) this.cut();
    }
  };
  const WEB_MIC = {
    ok: !!SRC,
    busy: false,
    r: null,
    listen(done, onStart, _expect, onReady, lang) {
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
      r.lang = lang || 'en-US';
      r.interimResults = false;
      r.maxAlternatives = 5;
      r.onresult = e =>
        once(
          null,
          Array.from(e.results[0]).map(a => a.transcript)
        );
      r.onerror = e => once(e.error || 'error');
      if (onStart) r.onspeechstart = () => onStart(performance.now());
      if (onReady) r.onaudiostart = r.onstart = () => onReady();
      r.onend = () => {
        this.busy = false;
        once('no-speech');
      };
      try {
        TTS.cancel();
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
  const MIC = NATIVE ? NATIVE_MIC : WEB_MIC;
  const micOn = () => MIC.ok && S.settings.mic;
  // Hız ölçümü (ayar, varsayılan kapalı): kapalıyken koç yalnız doğruluğa bakar.
  const speedOn = () => micOn() && !!S.settings.speed;
  const MICERR = {
    'not-allowed': 'Mikrofon izni yok. Tarayıcıdan izin ver ya da mikrofonu kapat.',
    'service-not-allowed': 'Bu tarayıcı konuşma tanımaya izin vermiyor.',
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
  const play = (t, slow) =>
    `<button class="btn icon" data-say="${esc(t)}" ${slow ? 'data-slow="1"' : ''} aria-label="${slow ? 'Yavaş dinle' : 'Dinle'}">${slow ? '🐢' : '▶'}</button>`;
  const diffHtml = m =>
    m.words.map(x => `<span class="${x.ok ? 'w-ok' : 'w-miss'}">${esc(x.w)}</span>`).join(' ');

  // ---------------- yönlendirme
  function route() {
    const h = location.hash.replace(/^#/, '');
    const [a, b] = h.split('/');
    if (a === 'tur') return { name: 'run' };
    if (a === 'ayar') return { name: 'settings' };
    if (a === 'durum') return { name: 'status' };
    return { name: 'home' };
  }
  let F = null; // süren tur
  window.addEventListener('hashchange', () => {
    if (route().name !== 'run') {
      keepAwake(false);
      pocket(false);
      F = null;
      MIC.stop();
      TTS.cancel();
    }
    render();
    window.scrollTo(0, 0);
  });
  function render() {
    const r = route();
    document.body.dataset.view = r.name;
    if (r.name === 'run') return renderRun();
    if (r.name === 'settings') return renderSettings();
    if (r.name === 'status') return renderStatus();
    return renderHome();
  }

  function newRound(t, p, items, i, res, mode) {
    return {
      mode: mode || 'topic',
      topic: t,
      phase: p,
      items: items || FL.round(t, p, rnd, today()),
      i: i || 0,
      res: res || [],
      log: [],
      started: false
    };
  }
  function go() {
    if (location.hash === '#tur') render();
    else location.hash = 'tur';
  }
  // Koçun bugünkü planı: zorlandıkların → tekrarı gelenler → yeni → zorlama
  function coachPlan() {
    return CO.buildSession(S.coach, FL.CATALOG, today(), LEN[S.settings.len] || 14, rnd);
  }
  function beginCoach(plan) {
    const items = (plan || coachPlan())
      .map((x, n) => FL.itemFor(x.id, x.p, today() + n))
      .filter(Boolean);
    if (!plan && items.length >= 4) {
      const qa = CO.qaPick(
        S.coach,
        FL.CATALOG,
        Math.round(items.length / 4),
        today(),
        rnd,
        en => !!R.shortAnswers(en)
      )
        .map(qaItem)
        .filter(Boolean);
      qa.forEach((q, k) =>
        items.splice(
          Math.min(items.length, 2 + Math.round(((k + 1) * items.length) / (qa.length + 1))),
          0,
          q
        )
      );
    }
    if (!items.length)
      return toast(
        plan ? 'Bu listede çalışılacak cümle yok.' : 'Bugünlük çalışılacak cümle kalmadı.'
      );
    S.flu.resume = null;
    save();
    F = newRound(COACH_T, items[0].p, items, 0, [], 'coach');
    logEvent({
      k: 'tur',
      mode: plan ? 'odak' : 'coach',
      n: items.length,
      ids: items.map(x => x.base)
    });
    go();
  }
  // Seviye testi: temel yapılar sırayla; her yapıdan 3 cümle (olumlu, olumsuz, soru), Türkçeden söyleme.
  const GRAM = FL.GRAM;
  const STRUCT = Object.fromEntries(GRAM.STRUCTS.map(x => [x.g, x]));
  // Her seferinde farklı: her biçimden (olumlu, olumsuz, soru) havuzdan rastgele bir cümle;
  // biri rastgele he/she ile. Isınma cümleleri hariç.
  function placeItems(st) {
    const g = st.order[st.i] && st.order[st.i].g;
    const pool = FL.CATALOG.filter(c => c.g === g && !GRAM.WARM.includes(c.en));
    const s3 = Math.floor(rnd() * 3);
    return ['+', '-', '?']
      .map((f, k) => {
        const any = pool.filter(c => c.f === f);
        const he = any.filter(c => c.who === '3s');
        const from = k === s3 && he.length ? he : any;
        return from[Math.floor(rnd() * from.length)];
      })
      .filter(Boolean)
      .map(c => Object.assign(FL.itemFor(c.id, 3), { g, f: c.f, who: c.who }));
  }
  // Anla: aynı cümleyi duyup Türkçe anlamını söylemek. Tekrar et: duyup aynen söylemek (yazı görünmez).
  function anlaItem(it) {
    const x = FL.itemFor(it.base, 1);
    return x && Object.assign(x, { kind: 'anla', p: 1, g: it.g, f: it.f, who: it.who });
  }
  function imitateItems() {
    return imitateList().map((en, i) => ({
      k: -1,
      p: 1,
      t: 'ei',
      base: null,
      id: 'ei:' + i,
      target: en,
      show: en,
      tr: '',
      alt: [],
      kind: 'ei',
      n: en.replace(/[.,?!]/g, '').split(/\s+/).length
    }));
  }
  function imitateList() {
    // Her uzunluktan rastgele bir cümle
    return GRAM.IMITATE.map(opts => opts[Math.floor(rnd() * opts.length)]);
  }
  function beginPlace() {
    const pst = CO.placeStart(GRAM.STRUCTS.map(x => ({ g: x.g, cefr: x.cefr })));
    // Önce çok basit cümlelerle ısınma ("I play football."): duy ve tekrar et. Kişisel tepki süresi
    // ölçülür, seviyeye sayılmaz.
    const warm = R.shuffle(GRAM.WARM, rnd)
      .slice(0, 3)
      .map(en => FL.CATALOG.find(c => c.en === en))
      .filter(Boolean)
      .map(c => Object.assign(FL.itemFor(c.id, 1), { warm: true }));
    F = newRound(PLACE_T, 1, warm.concat(placeItems(pst)), 0, [], 'place');
    Object.assign(F, { pst, pres: [], warm: [], anla: [], ei: [] });
    go();
  }

  // ---------------- ana sayfa: koç
  function renderHome() {
    const m = S.coach;
    const r = S.flu.resume;
    const st = S.streak.last >= today() - 1 && S.streak.n > 0 ? S.streak.n : 0;
    const head = r && r.mode === 'coach' ? COACH_T : null;
    const resume = head
      ? `<section class="card resume">
          <p class="muted small">Kaldığın yer</p>
          <p class="resume-t"><span aria-hidden="true">${head.emoji}</span> <b>${esc(head.title)}</b> · ${r.i + 1}/${r.items.length}</p>
          <a class="btn big primary glow" href="#tur">Devam et</a>
        </section>`
      : '';
    let main;
    if (!m.placed)
      main = `<section class="card coach-card">
          <p class="coach-h">👋 Önce seni tanıyayım</p>
          <p class="muted">Yaklaşık 8–10 dakika, üç bölüm: 1) “I play football.” gibi 3 basit cümleyi dinleyip tekrar et (ısınma). 2) Türkçe cümlelerin İngilizcesini söyle: temel yapılar (am/is/are, geniş zaman, şimdiki, geçmiş, gelecek…) olumlu, olumsuz ve soru biçimleriyle; söyleyemediğin cümleyi bir de İngilizce dinleyip Türkçe anlamını söylersin. 3) Giderek uzayan cümleleri dinleyip aynen tekrar et. Her dinlemede bip sesinden sonra konuş; bilmediğinde “Bilmiyorum” de ya da sessiz kal.</p>
          <button class="btn big ${head ? '' : 'primary glow'}" data-go="place">Seviye testine başla</button>
        </section>`;
    else {
      const plan = coachPlan();
      const hard = plan.filter(
        x => m.items[x.id] && m.items[x.id].miss > 0 && m.items[x.id].st < 4
      ).length;
      const rev = plan.filter(x => m.items[x.id]).length - hard;
      const fresh = plan.length - hard - rev;
      const doneToday = m.sessions.filter(x => x.day === today()).length;
      const lv = CO.levelStatus(m, FL.CATALOG, m.level);
      main = `<section class="card coach-card">
          <p class="coach-h">🎯 Bugünkü antrenman <span class="tag">Seviye ${m.level}</span></p>
          <p class="muted">${[hard && `<b>${hard}</b> zorlandığın`, rev && `<b>${rev}</b> tekrar`, fresh && `<b>${fresh}</b> yeni`].filter(Boolean).join(' · ') || 'Bugünlük plan boş'}${doneToday ? ` · bugün ${doneToday} antrenman yaptın` : ''}</p>
          <div class="seg len" role="group" aria-label="Süre">${[5, 10, 15].map(d => `<button class="${(S.settings.len || 10) === d ? 'on' : ''}" data-len="${d}">${d} dk</button>`).join('')}</div>
          <button class="btn big ${head ? '' : 'primary glow'}" data-go="coach">Başla</button>
          <a class="lvl-line" href="#durum"><span>Seviye ${m.level}: ${esc(LEVEL_NAME[m.level])}</span><span class="bar"><i style="width:${Math.round(lv.pct * 100)}%"></i></span><span class="muted small">%${Math.round(lv.pct * 100)} · ${lv.auto} otomatik, ${lv.learning} öğreniliyor / ${lv.total} cümle${m.level < CO.LEVELS ? ` · %80 olunca ${m.level + 1}. seviye` : ''}</span></a>
        </section>`;
    }
    $app.innerHTML = `
      <header class="top"><h1>Konuşma koçu</h1><a class="btn icon" href="#ayar" aria-label="Ayarlar">⚙</a></header>
      ${resume}
      ${main}
      ${
        MIC.ok
          ? `<label class="card hands ${S.settings.hands ? 'on' : ''}"><input type="checkbox" id="hHands" ${S.settings.hands ? 'checked' : ''} />
          <span><b>🎧 Eller serbest</b><span class="muted small">Ekrana bakmadan, dokunmadan: ipuçları sesli, sonuç tonla, tur kendiliğinden akar. Koşu bandı, yürüyüş. Sesli komutlar: “I don't know” (ipucu), “repeat” (yeniden), “skip” (geç).</span></span></label>`
          : ''
      }
      ${micOn() ? '' : `<p class="muted small center">${MIC.ok ? '🎤 Mikrofonla kontrol kapalı · <a href="#ayar">Aç</a>' : 'Bu tarayıcı konuşmayı tanımıyor; telefonda Chrome ya da Safari tanır.'}</p>`}
      ${st ? `<p class="muted small center">🔥 ${st} gün üst üste</p>` : ''}
      <nav class="foot" aria-label="Diğer"><a href="#durum">Durumum</a><a href="#ayar">Ayarlar</a></nav>`;
    $app
      .querySelectorAll('[data-go]')
      .forEach(b => (b.onclick = () => (b.dataset.go === 'place' ? beginPlace() : beginCoach())));
    $app.querySelectorAll('[data-len]').forEach(
      b =>
        (b.onclick = () => {
          S.settings.len = +b.dataset.len;
          save();
          render();
        })
    );
    const hh = document.getElementById('hHands');
    if (hh)
      hh.onchange = e => {
        S.settings.hands = e.target.checked;
        if (S.settings.hands) S.settings.mic = true; // eller serbest mikrofonla çalışır
        save();
        render();
      };
  }

  // ---------------- Durumum: koçun gözünden
  function renderStatus() {
    const m = S.coach;
    const ins = CO.insights(m, FL.CATALOG);
    const lv = CO.levelStatus(m, FL.CATALOG, m.level);
    const total = FL.CATALOG.length;
    const steps = CO.STEPS.map(
      (name, i) =>
        `<li><span>${name}</span><span class="bar s${i}"><i style="width:${total ? Math.round((ins.steps[i] / total) * 100) : 0}%"></i></span><b>${ins.steps[i]}</b></li>`
    ).join('');
    const ses = m.sessions.filter(x => x.lat != null);
    // Yapı tablosu: her yapı × biçim
    const GP = CO.gramProfile(m, FL.CATALOG);
    const SYM = { iyi: '✓', iyi1: '✓', orta: '~', zor: '✗', zor1: '✗', yok: '·' };
    const gramRows = GP.rows
      .map(r => {
        const S0 = STRUCT[r.g] || { name: r.g };
        const cell = k =>
          `<td class="c-${r.cells[k]}" title="${/1$/.test(r.cells[k]) ? 'ilk izlenim (az veri)' : r.cells[k]}">${SYM[r.cells[k]]}</td>`;
        return `<tr><th><b>${esc(S0.name)}</b> <span class="muted small">${r.cefr}</span></th>${cell('+')}${cell('-')}${cell('?')}${cell('3s')}${cell('anl')}<td><button class="btn small ghost" data-focus="g:${r.g}">Çalış</button></td></tr>`;
      })
      .join('');
    const notes = [];
    if (!m.placed) notes.push('Henüz seviye testi yapılmadı.');
    if (ins.weakPhase)
      notes.push(
        `En zorlandığın beceri: <b>${SKILL[ins.weakPhase.p]}</b> (%${Math.round(ins.weakPhase.rate * 100)} ilk denemede doğru).`
      );
    if (ins.weakTopic)
      notes.push(`En zayıf konu: <b>${esc(topicOf(ins.weakTopic.topic).title)}</b>.`);
    if (ins.hardStructs.length)
      notes.push(
        `Zorlandığın yapılar: ${ins.hardStructs
          .slice(0, 3)
          .map(x => `<b>${esc(x.k)}…</b>`)
          .join(', ')}.`
      );
    if (ins.words.length)
      notes.push(
        `En çok düşürdüğün kelimeler: ${ins.words.map(x => `<b>${esc(x.w)}</b> (${x.n})`).join(', ')}.`
      );
    if (ses.length)
      notes.push(
        `Cevaba başlama: son antrenmanda <b>${secs(ses[ses.length - 1].lat)}</b>${ses.length > 1 ? `, ilkinde ${secs(ses[0].lat)}` : ''}.${speedOn() ? ` Hızlı sayılma eşiğin: ${secs(ins.fast)}${m.base ? ` (tepki süren ${secs(m.base)} + dil payı)` : ''}.` : ' Hız ölçümü kapalı (Ayarlar); süreler yine kaydediliyor.'}`
      );
    if (!notes.length) notes.push('Birkaç antrenmandan sonra koç burada seni anlatacak.');
    // Cümle listesi: dinle, İngilizcesi, Türkçesi, basamak
    const sentList = (ids, extra) =>
      ids
        .slice(0, 60)
        .map(id => {
          const it = FL.itemFor(id, 1);
          const x = m.items[id];
          return `<li>${play(it.target)}<span><span class="en">${esc(it.target)}</span><br><span class="muted small">${esc(it.tr)} · ${CO.STEPS[x.st]}${extra ? extra(x, id) : ''}</span></span></li>`;
        })
        .join('');
    const chips = (ws, n) =>
      ws
        .slice(0, 400)
        .map(w => `<span class="tag">${esc(w)}${n ? ` <small>${n(w)}</small>` : ''}</span>`)
        .join(' ');
    const block = (icon, title, count, body, open, focus) =>
      `<details class="card lst" ${open ? 'open' : ''}><summary>${icon} ${title} <span class="muted">(${count})</span></summary>${count ? (focus ? `<p><button class="btn primary small" data-focus="${focus}">▶ ${focus === 'words' ? 'Bu kelimelerle çalış' : 'Bunları çalış'}</button></p>` : '') + body : '<p class="muted small">Henüz yok.</p>'}</details>`;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>Durumum</h1>
      <section class="card">
        <p class="coach-h">Seviye ${m.level} <span class="muted small">· ${esc(LEVEL_NAME[m.level])}</span></p>
        <p class="muted small">${GP.cefr ? `Tahmini İngilizce seviyen <b>${cefrText(GP.cefr)}</b> (yapılara göre) · ` : ''}koç puanı <b>${ins.level.toFixed(1).replace('.', ',')}</b> · güven: ${ins.conf} (${m.tn} cevap). Her cevapla güncellenir.</p>
        <p class="lvl-line"><span class="bar"><i style="width:${Math.round(lv.pct * 100)}%"></i></span><span class="muted small">Seviye ilerlemesi %${Math.round(lv.pct * 100)}: ${lv.auto} cümle otomatik, ${lv.learning} cümle öğreniliyor (toplam ${lv.total}). Her basamak ilerlemeye sayılır; %80 olunca ${m.level < CO.LEVELS ? `${m.level + 1}. seviye` : 'son seviye tamam'}.</span></p>
        ${m.ei && m.ei.max ? `<p class="muted small">Duyup doğru tekrar edebildiğin en uzun cümle: <b>${m.ei.max} kelime</b> (seviye testi).</p>` : ''}
        <p>Toplam <b>${ins.auto}</b> cümle otomatik ya da esnek. Türkçesinden söyleyebildiğin kelime: <b>${ins.known.length}</b>${ins.said.length ? ` (+${ins.said.length} yeni)` : ''}.</p>
      </section>
      <h2>Yapılar</h2>
      <section class="card gram">
        <p class="muted small">Türkçesinden kendin söylediklerine göre (duyup tekrar etmek sayılmaz). ✓ rahat · ~ ara sıra · ✗ zorlanıyorsun · · henüz yok. Soluk işaret: ilk izlenim, veri biriktikçe kesinleşir. Son sütun: İngilizcesini duyunca anlamını söyleyebildin mi.</p>
        <table class="gram-t"><thead><tr><th></th><th>olumlu</th><th>olumsuz</th><th>soru</th><th>he/she</th><th>duyunca anlama</th><th></th></tr></thead><tbody>${gramRows}</tbody></table>
      </section>
      <h2>Basamaklar</h2>
      <ul class="card steps-list">${steps}</ul>
      <h2>Koçun notları</h2>
      <ul class="card coach-notes">${notes.map(n => `<li>${n}</li>`).join('')}</ul>
      <h2>Listeler</h2>
      ${block('🔴', 'Zorlandıkların', ins.hard.length, `<p class="muted small">Doğru söylediğin hâlde yanlış duyulduysa “Doğru söylemiştim” ile listeden çıkar.</p><ul class="slist">${sentList(ins.hard, (x, id) => ` · ${x.miss} kez takıldın${x.heard ? `<br>Son duyduğum: “${esc(x.heard)}”` : ''}<br><button class="btn small ghost" data-fixid="${esc(id)}">✓ Doğru söylemiştim</button>`)}</ul>`, ins.hard.length > 0, 'hard')}
      ${speedOn() ? block('🟡', 'Doğru ama yavaş', ins.slow.length, `<ul class="slist">${sentList(ins.slow)}</ul>`, false, 'slow') : ''}
      ${block('🟢', 'Rahat cümlelerin', ins.easy.length, `<ul class="slist">${sentList(ins.easy)}</ul>`)}
      ${block('⚠️', 'Zayıf kelimeler', ins.weakWords.length, `<p class="chips">${chips(ins.weakWords, w => m.words[w].miss)}</p>`, false, 'words')}
      ${block('🎧', 'Anlıyor ama söyleyemiyor', ins.understandNotSay.length, `<p class="muted small">İngilizcesini duyunca anladın, Türkçesinden henüz çıkaramadın: koçun öncelikli hedefi.</p><ul class="slist">${sentList(ins.understandNotSay)}</ul>`, ins.understandNotSay.length > 0)}
      ${block('📖', 'Bildiğin kelimeler', ins.known.length, `<p class="muted small">Türkçesinden en az iki farklı günde doğru söylediklerin.</p><p class="chips">${chips(ins.known)}</p>`)}
      ${block('🆕', 'Yeni söylediklerin', ins.said.length, `<p class="muted small">Türkçesinden bir günde söyledin; başka bir gün de söyleyince "bildiğin" olur.</p><p class="chips">${chips(ins.said)}</p>`)}
      ${block('👂', 'Duyunca anladıkların', ins.recOnly.length, `<p class="muted small">İngilizcesini duyunca anlamını söyledin; henüz kendin kullanmadın.</p><p class="chips">${chips(ins.recOnly)}</p>`)}
      ${block('👁', 'Karşılaştıkların', ins.seenOnly.length, `<p class="muted small">Yalnızca duyup tekrar ettin ya da gördüğün cümlede hatırladın; henüz kendin çıkarmadın.</p><p class="chips">${chips(ins.seenOnly)}</p>`)}
      <div class="actions"><button class="btn primary" data-go="coach" ${m.placed ? '' : 'hidden'}>Bugünkü antrenman</button><button class="btn" data-go="place">Seviye testini ${m.placed ? 'yeniden ' : ''}yap</button></div>`;
    $app
      .querySelectorAll('[data-go]')
      .forEach(b => (b.onclick = () => (b.dataset.go === 'place' ? beginPlace() : beginCoach())));
    // "Doğru söylemiştim": konuşma tanıma yanlış duyduysa cümlenin takılma kaydı silinir.
    $app.querySelectorAll('[data-fixid]').forEach(
      b =>
        (b.onclick = () => {
          const x = m.items[b.dataset.fixid];
          if (x) {
            x.miss = 0;
            delete x.heard;
          }
          save();
          toast('Listeden çıkarıldı.');
          renderStatus();
        })
    );
    // Odaklı çalışma: listedeki cümlelerle (ya da zayıf kelimeleri içerenlerle) bir antrenman
    $app
      .querySelectorAll('[data-focus]')
      .forEach(
        b =>
          (b.onclick = () =>
            beginCoach(
              CO.focusSession(m, FL.CATALOG, b.dataset.focus, LEN[S.settings.len] || 14, rnd)
            ))
      );
  }

  // ---------------- tur
  // Kaldığın yer her cümleden sonra kaydedilir; sayfa kapansa da "Devam et" ile sürer.
  function saveResume() {
    S.flu.resume =
      F && F.mode !== 'place' && F.i < F.items.length
        ? {
            mode: F.mode,
            topic: F.topic.key,
            phase: F.phase,
            i: F.i,
            items: F.items.map(x => [
              x.t,
              x.p,
              x.k,
              x.retry ? x.rep || 1 : 0,
              x.ladder ? 1 : 0,
              x.kind === 'cevap' ? x.base : 0
            ]),
            res: F.res
          }
        : null;
    save();
  }

  function renderRun() {
    if (!F) {
      const r = S.flu.resume;
      if (r) {
        const items = r.items.map(([t, p, k, re, ld, qa]) => {
          if (qa) return qaItem(qa);
          const x = topicOf(t) && FL.itemAt(topicOf(t), p, k);
          if (x && re) Object.assign(x, { retry: true, rep: re });
          if (x && ld) x.ladder = true;
          return x;
        });
        const head = r.mode === 'coach' ? COACH_T : null;
        if (head && items.every(Boolean) && r.i < items.length)
          F = newRound(head, items[r.i].p, items, r.i, r.res, r.mode);
      }
      if (!F) {
        location.replace('#');
        return;
      }
    }
    if (F.stage === 'end') return renderEnd();
    if (!F.started) {
      F.started = true;
      saveResume();
      return start();
    }
    draw();
  }

  function start() {
    const it = F.items[F.i];
    if (it.p) F.phase = it.p;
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
      firstMiss: [],
      firstHeard: null,
      lastHeard: null,
      lastScore: null,
      fixed: false,
      cutOnce: false,
      hint: null,
      hintLv: 0,
      listening: false,
      quiet: 0,
      seq: (F.seq || 0) + 1
    });
    const seq = F.seq;
    const alive = () => F && F.seq === seq;
    if (F.paused) return draw();
    if (hands()) keepAwake(true);
    draw();
    if (it.kind) return TTS.say(it.target, false, () => alive() && cue());
    if (F.phase === 1) TTS.say(it.show, false, () => alive() && cue());
    else if (F.phase === 2) {
      const t = performance.now();
      TTS.say(it.show, false, () => {
        if (!alive()) return;
        const left = Math.max(500, FL.showMs(it.show) - (performance.now() - t));
        setTimeout(() => alive() && F.stage === 'show' && cue(), left);
      });
    } else if (hands()) {
      if (F.phase === 3) TTS.say(it.tr, false, () => alive() && cue(), 'tr');
      else
        TTS.say(
          it.show,
          false,
          () => alive() && TTS.say(it.cmd, false, () => alive() && cue(), 'tr')
        );
    } else setTimeout(() => alive() && cue(), 400);
  }

  // İpucu bitti: süre başlar; mikrofon açıksa dinlemeye geçer.
  function pauseRun() {
    F.paused = true;
    F.seq++;
    F.listening = false;
    MIC.stop();
    TTS.cancel();
    F.msg = 'Duraklatıldı';
    draw();
  }

  function cue() {
    F.t0 = performance.now();
    F.stage = F.phase === 2 ? 'hidden' : 'wait';
    if (micOn()) listen();
    else draw();
  }

  function listen() {
    const seq = F.seq;
    F.listening = true;
    F.ready = false;
    F.msg = '';
    const itL = F.items[F.i];
    const lang = itL.kind === 'anla' ? 'tr-TR' : 'en-US';
    const expect = (itL.kind === 'anla' ? [] : itL.kind === 'cevap' ? itL.answers : [itL.target])
      .concat(itL.alt || [])
      .flatMap(t => ((itL.p || F.phase) === 3 ? [t].concat(R.genderAlts(t)) : [t]));
    MIC.listen(
      (err, alts) => {
        if (!F || F.seq !== seq) return;
        F.listening = false;
        if (err) {
          if (err === 'no-speech' && F.mode === 'place' && !F.paused) {
            F.help = true;
            F.ok = false;
            F.stage = 'result';
            F.msg = 'Cevap gelmedi; sıradakine geçiyorum.';
            draw();
            return setTimeout(() => F && F.seq === seq && next(false), 2200);
          }
          if (err === 'no-speech' && hands() && !F.paused) {
            F.quiet++;
            if (F.quiet < 2) return listen();
            F.help = true;
            tone(false);
            return setTimeout(() => F && F.seq === seq && next(false), 600);
          }
          F.msg =
            err === 'no-speech'
              ? 'Ses gelmedi. 🎤 ile tekrar dene.'
              : MICERR[err] || 'Olmadı, bir daha dene.';
          return draw();
        }
        const it = F.items[F.i];
        // Sesli komut (dokunmadan): "I don't know" / "bilmiyorum", "hint", "repeat", "skip"
        const cmd = voiceCommand(alts, it);
        if (cmd) return runCommand(cmd, seq);
        if (it.kind === 'anla') {
          // Türkçe anlam: kelime kökleri + olumlu / olumsuz uyumu (yaklaşık; "Doğru söyledim" ile düzeltilir)
          const mr = R.trMeaning(alts, it.tr);
          F.heard = { said: mr.said, score: mr.score, words: [] };
          F.ok = mr.ok;
          F.lastHeard = mr.said;
          F.lastScore = Math.round(mr.score * 100) / 100;
          F.tries++;
          if (F.firstOk == null) {
            F.firstOk = F.ok;
            F.firstMiss = [];
            F.firstHeard = F.ok ? null : mr.said;
          }
          return reveal();
        }
        if (it.kind === 'cevap') {
          F.heard = it.answers
            .map(t => R.best(alts, t))
            .reduce((a, b) => (b.score > a.score ? b : a));
          F.ok = F.heard.score >= 0.8;
          F.lastHeard = (alts && alts[0]) || '';
          F.lastScore = Math.round(F.heard.score * 100) / 100;
          F.tries++;
          if (F.firstOk == null) {
            F.firstOk = F.ok;
            F.firstMiss = [];
            F.firstHeard = F.ok ? null : F.lastHeard;
          }
          return reveal();
        }
        // Kabul edilen diğer söyleyişler (ör. going to / will): en iyi eşleşen hedef sayılır
        // Türkçeden söylerken (3. aşama) "O" he de she de olabilir: ikisi de doğru.
        const targets = [it.target].concat(it.alt || []);
        F.heard = (
          (it.p || F.phase) === 3 ? targets.concat(targets.flatMap(R.genderAlts)) : targets
        )
          .map(t => R.best(alts, t))
          .reduce((a, b) => (b.score > a.score ? b : a));
        // Seviye testi ne söyleyebildiğini ölçer: aynı anlamdaki yaygın söyleyişler de doğru sayılır.
        F.ok = F.heard.score >= 0.8 || (F.mode === 'place' && R.looseOk(alts, it.target));
        // Yarım kalan cevap (baştan doğru, sonu yok): dinleme erken kesilmiş olabilir. Bir kez,
        // deneme sayılmadan yeniden dinlenir.
        const hw = F.heard.words;
        const k = hw.findIndex(w => !w.ok);
        const k0 = hw.findIndex(w => w.ok);
        const tailCut = k >= 1 && hw.slice(k).every(w => !w.ok);
        // Başı kesik: ilk 1–2 kelime yok, gerisi doğru (konuşmaya dinleme açılmadan başlanmış).
        const headCut = k0 >= 1 && k0 <= 2 && hw.slice(k0).every(w => w.ok);
        if (!F.ok && !F.cutOnce && (tailCut || headCut)) {
          F.cutOnce = true;
          F.msg = headCut
            ? 'Başını duyamadım; bip sesinden sonra baştan söyle.'
            : 'Cümlenin sonunu duyamadım; tamamını söyle.';
          draw();
          return setTimeout(() => F && F.seq === seq && listen(), 700);
        }
        F.lastHeard = (alts && alts[0]) || '';
        F.lastScore = Math.round(F.heard.score * 100) / 100;
        F.tries++;
        if (F.firstOk == null) {
          F.firstOk = F.ok;
          F.firstHeard = F.ok ? null : (alts && alts[0]) || '';
          // Düşürülen kelime yalnız kısmen doğru cevaptan sayılır; tümden farklı cevap "bilmiyorum" demektir.
          F.firstMiss = F.heard.score >= 0.5 ? F.heard.words.filter(w => !w.ok).map(w => w.w) : [];
        }
        reveal();
      },
      ts => {
        if (F && F.seq === seq && F.lat == null) F.lat = ts - F.t0;
      },
      expect,
      () => {
        if (!F || F.seq !== seq || !F.listening || F.ready) return;
        F.ready = true;
        tone('go'); // bipten sonra konuş: telefon artık dinliyor, cümlenin başı kaçmaz
        draw();
      },
      lang
    );
    draw();
  }

  // Yeşil: kısa bir an gösterip sonrakine geç. Kırmızı: doğrusunu dinlet, sonra yeniden dinle (en çok 3 deneme).
  // ---- sesli komutlar: ekrana dokunmadan yönetmek için. Hedef cümle aynı kelimeleri içeriyorsa komut sayılmaz.
  // İngilizce tanıyıcı Türkçe "bilmiyorum"u bozuk yazar ("Dil Meru", "Bill me your"): bilinen biçimler de tanınır.
  const CMDS = [
    ['dunno', /\b(i don'?t know|don'?t know|no idea|pass)\b|bilmiyor|bil ?mi|dil ?mer|bill me/],
    ['hint', /\b(hint|help|help me|clue|ipucu)\b/],
    ['repeat', /\b(repeat|again|say it again|one more time|tekrar)\b/],
    ['skip', /\b(skip|next|geç)\b/]
  ];
  function voiceCommand(alts, it) {
    const said = String((alts && alts[0]) || '').toLowerCase();
    if (!said || said.split(/\s+/).length > 6) return null;
    const tgt = [it.target, it.tr || '']
      .concat(it.answers || [])
      .join(' ')
      .toLowerCase();
    for (const [name, re] of CMDS) if (re.test(said) && !re.test(tgt)) return name;
    return null;
  }
  function runCommand(cmd, seq) {
    const it = F.items[F.i];
    const ph = it.p || F.phase;
    F.listening = false;
    if (cmd === 'repeat') {
      // Soruyu yeniden oku, yeniden dinle (deneme sayılmaz)
      const text = it.kind ? it.target : ph === 3 ? it.tr : ph === 4 ? `${it.show}` : it.show;
      const lang = !it.kind && ph === 3 ? 'tr' : undefined;
      F.msg = '';
      draw();
      return TTS.say(text, false, () => F && F.seq === seq && micOn() && listen(), lang);
    }
    if (cmd === 'skip' || F.mode === 'place' || it.kind) {
      // Geç / seviye testinde bilmiyorum: doğrusu gösterilir, sıradakine
      F.help = true;
      F.ok = false;
      if (F.firstOk == null) F.firstOk = false;
      if (cmd === 'skip' && F.mode !== 'place') return next(false);
      F.stage = 'result';
      F.heard = null;
      draw();
      return sayThenNext(
        it.kind === 'anla' ? it.tr : it.target,
        it.kind === 'anla' ? 'tr' : null,
        seq,
        1500
      );
    }
    // Antrenmanda "bilmiyorum" / "ipucu": kademeli ipucu (deneme sayılmaz); ipuçları bittiyse doğrusu
    if (ph >= 3 && (F.hintLv || 0) < 2) return giveHint(seq);
    F.help = true;
    F.ok = false;
    if (F.firstOk == null) F.firstOk = false;
    F.stage = 'result';
    F.heard = null;
    draw();
    TTS.say(it.target, false, () => {
      if (F && F.seq === seq && micOn()) listen();
    });
  }

  // Doğrusunu söyle, okuma bitince bekle (en az 4,5 sn ekranda), sonra sıradakine geç.
  function sayThenNext(text, lang, seq, after) {
    let done = false;
    const t0 = performance.now();
    const go = () => {
      if (done) return;
      done = true;
      // En az 4,5 sn ekranda: okuma hemen bitse de neyin yanlış olduğu görülebilsin
      const wait = Math.max(after, 4500 - (performance.now() - t0));
      setTimeout(() => F && F.seq === seq && next(), wait);
    };
    setTimeout(() => {
      if (!F || F.seq !== seq) return;
      TTS.say(text, false, go, lang || undefined);
      setTimeout(go, 7000);
    }, 400);
  }

  function reveal() {
    const it = F.items[F.i];
    const seq = F.seq;
    // Türkçeden / dönüştürerek söylerken yanlışta: tam cümle gösterilmez; hemen ipucu (takılınan yerden)
    const ph = it.p || F.phase;
    if (
      !F.ok &&
      !it.kind &&
      F.mode !== 'place' &&
      ph >= 3 &&
      micOn() &&
      F.tries < 3 &&
      (F.hintLv || 0) < 2
    ) {
      if (hands()) tone(false);
      return giveHint(seq);
    }
    F.stage = 'result';
    draw();
    if (hands()) tone(F.ok);
    if (F.ok) return setTimeout(() => F && F.seq === seq && next(), F.tries > 1 ? 1200 : 900);
    if (it.kind) {
      // Anla / Tekrar et / Cevap ver: doğrusu sesli, okuma bitince bir süre ekranda kalır; yeniden dinlenmez
      if (it.kind === 'anla') return sayThenNext(it.tr, 'tr', seq, 2500);
      if (it.kind === 'cevap')
        return sayThenNext(`${it.answers[0]} ${it.answers[1]}`, null, seq, 2000);
      return sayThenNext(it.target, null, seq, 2000);
    }
    // Seviye testi: doğrusu sesli okunur, kırmızı/yeşil kelimeler okuma bitince 2 sn daha ekranda kalır
    if (F.mode === 'place') return sayThenNext(it.target, null, seq, 2000);
    setTimeout(
      () =>
        F &&
        F.seq === seq &&
        TTS.say(it.target, false, () => {
          if (!F || F.seq !== seq || F.stage !== 'result' || F.paused) return;
          if (micOn() && F.tries < 3) listen();
          else if (hands()) setTimeout(() => F && F.seq === seq && next(), 700);
        }),
      hands() ? 350 : 0
    );
  }

  // İstatistikte ilk denemede yeşil olan sayılır; sonradan yeşile dönen "yardımlı" kaydedilir.
  function next(markOk) {
    const it = F.items[F.i];
    const ok = markOk != null ? markOk : !!F.firstOk;
    const good = ok && !F.help;
    F.res.push({ ok: good, lat: F.help ? null : F.lat });
    const r = record(it, good);
    logEvent({
      k: 'cevap',
      mode: F.mode,
      id: it.base,
      p: it.p || F.phase,
      target: it.target,
      retry: it.retry ? it.rep || 1 : 0,
      ladder: !!it.ladder,
      warm: !!it.warm,
      good,
      first: F.firstOk,
      tries: F.tries,
      heard: F.lastHeard,
      firstHeard: F.firstHeard,
      score: F.lastScore,
      lat: F.lat == null ? null : Math.round(F.lat),
      help: !!F.help,
      fix: !!F.fixed,
      cut: !!F.cutOnce,
      st: r ? [r.before, r.after] : null
    });
    if (F.mode !== 'place' && !it.kind) reinforce(it, good, r);
    // Seviye testi: Türkçesinden söyleyemediğin cümle hemen bir de dinlenir (anlıyor mu?)
    if (F.mode === 'place' && !good && !it.warm && !it.kind) {
      const a = anlaItem(it);
      if (a) F.items.splice(F.i + 1, 0, a);
    }
    MIC.stop();
    F.i++;
    if (F.mode === 'place') {
      if (it.kind === 'ei') {
        const e = F.ei;
        const twoMiss = e.length >= 2 && !e[e.length - 1].ok && !e[e.length - 2].ok;
        if (F.i >= F.items.length || twoMiss) return finishPlace();
      } else if (F.i >= F.items.length) {
        CO.placeBlock(F.pst, F.pres.slice(-CO.PB));
        // Yapılar bitti: son bölüm, uzayan cümleleri duyup tekrar etmek
        F.items.push(...(F.pst.done ? imitateItems() : placeItems(F.pst)));
      }
    }
    if (F.i >= F.items.length) return finish();
    saveResume();
    start();
  }

  // Koçun kaydı: basamak, takılma, düşürülen kelimeler, hız. Takıldığın cümle aynı turda
  // birkaç cümle sonra bir kez daha gelir (bu tekrar kayda ikinci kez yazılmaz).
  function record(it, good) {
    if (it && it.kind === 'ei') {
      F.ei.push({ n: it.n, ok: good });
      return null;
    }
    if (it && it.kind === 'cevap') {
      CO.qaUpdate(S.coach, it.base, good, today());
      save();
      return null;
    }
    if (it && it.kind === 'anla') {
      CO.listenUpdate(S.coach, it.base, good, today(), it.target);
      if (F.anla) F.anla.push({ g: it.g, f: it.f, ok: good });
      save();
      return null;
    }
    if (!it || !it.base || it.retry) return null;
    const lat = F.help ? null : F.lat;
    const r = CO.update(
      S.coach,
      it.base,
      it.p || F.phase,
      {
        ok: good,
        lat,
        missed: good ? [] : F.firstMiss || [],
        mic: micOn(),
        speed: speedOn(),
        text: it.target,
        lvl: it.lvl,
        // İpucuyla doğru söyledi ya da cümleyi bugün öğrenirken (merdiven) takıldı: takılma sayılmaz
        learning: !good && (!!it.ladder || (!!F.help && F.ok === true))
      },
      today()
    );
    // Takıldı sayılan cümlede en son ne duyulduğu (Durumum'da gösterilir; yanlış duyulduysa düzeltilebilir)
    const rec = S.coach.items[it.base];
    if (rec) {
      if (!good && F.firstHeard != null) rec.heard = F.firstHeard;
      else if (good) delete rec.heard;
    }
    F.log.push({
      id: it.base,
      before: r.before,
      after: r.after,
      good,
      missed: good ? [] : F.firstMiss || []
    });
    if (F.mode === 'place' && it.warm) {
      // Isınma: duyduğunu tekrar etme süresi = senin ve telefonun tepki süresi (kişisel hız tabanı).
      if (good && lat != null && micOn()) F.warm.push(lat);
      if (F.items.slice(F.i + 1).every(x => !x.warm) && F.warm.length >= 2)
        S.coach.base = Math.round(FL.median(F.warm));
    } else if (F.mode === 'place') {
      const fast = good && (speedOn() ? lat != null && lat <= CO.fastMs(S.coach) : true);
      F.pres.push({ ok: good, fast, f: it.f, who: it.who });
    }
    save();
    return r;
  }

  // Tur içi pekiştirme (bu tekrarlar kayda ikinci kez yazılmaz):
  // - takılınca 2 cümle sonra yeniden; o tekrar doğruysa 5 cümle sonra bir kez daha (aralık açılır);
  // - yeni cümle ilk kez doğru söylenince birkaç cümle sonra bakmadan (2. aşama) bir kez daha;
  // - bir cümle turda en fazla 3 kez tekrar gelir.
  function reinforce(it, good, r) {
    const rep = it.rep || 0;
    // Bir cümle turda en fazla iki kez gelir (bir tekrar): sıkıcı tekrar olmasın.
    if (!it.base || rep >= 1) return;
    const put = (gap, x) =>
      F.items.splice(
        Math.min(F.i + 1 + gap, F.items.length),
        0,
        Object.assign(x, { retry: true, rep: rep + 1 })
      );
    if (!good) return put(3, Object.assign({}, it));
    // Ardışık yeniden öğrenme: yeni cümle doğru tekrar edilince birkaç cümle sonra bakmadan (2. aşama),
    // o da doğruysa Türkçesinden (3. aşama) gelir; bunlar kaydedilir, cümle aynı turda basamak atlar.
    const ph = it.p || F.phase;
    const ladder = (gap, phase) => {
      const x = FL.itemFor(it.base, phase, F.i);
      if (x)
        F.items.splice(
          Math.min(F.i + 1 + gap, F.items.length),
          0,
          Object.assign(x, { ladder: true })
        );
    };
    if (!it.retry && r && r.before === 0 && ph === 1) ladder(3, 2);
    else if (it.ladder && r && ph === 2 && r.after === 2) ladder(3, 3);
  }

  function finish() {
    return finishCoach();
  }

  // ---- koç antrenmanı sonu: ne kazandın, nerede takıldın, yarın ne gelecek
  function finishCoach() {
    logEvent({
      k: 'tur-sonu',
      n: F.log.length,
      ok: F.log.filter(x => x.good).length,
      level: S.coach.level,
      theta: Math.round(S.coach.theta * 100) / 100
    });
    const n = F.log.length,
      ok = F.log.filter(x => x.good).length,
      lat = FL.median(F.res.filter(r => r.ok).map(r => r.lat));
    const up = F.log.filter(x => x.after > x.before).length,
      down = F.log.filter(x => x.after < x.before).length;
    const wc = {};
    F.log.forEach(x =>
      x.missed.forEach(w => (wc[w.toLowerCase()] = (wc[w.toLowerCase()] || 0) + 1))
    );
    const words = Object.entries(wc)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([w]) => w);
    const lvlUp = CO.maybeLevelUp(S.coach, FL.CATALOG);
    S.coach.sessions.push({
      day: today(),
      n,
      ok,
      lat: lat == null ? null : Math.round(lat),
      up,
      down
    });
    if (S.coach.sessions.length > 200) S.coach.sessions.shift();
    S.flu.resume = null;
    S.streak = R.streak(S.streak, today());
    save();
    const hardSoon = CO.insights(S.coach, FL.CATALOG).hard.length;
    F.end = { n, ok, lat, up, down, words, lvlUp, hardSoon };
    F.stage = 'end';
    renderEnd();
    if (hands()) {
      const seq = F.seq;
      TTS.say(
        `Antrenman bitti. ${n} cümleden ${ok} tanesi ilk seferde doğru. ${up} cümle bir basamak çıktı.${lvlUp > 0 ? ` Tebrikler, ${S.coach.level}. seviyeye geçtin.` : lvlUp < 0 ? ` Bir süre ${S.coach.level}. seviyede pekiştireceğiz.` : ''} Yeni antrenman beş saniye sonra başlıyor.`,
        false,
        () =>
          setTimeout(
            () => F && F.seq === seq && F.stage === 'end' && !F.paused && beginCoach(),
            5000
          ),
        'tr'
      );
    }
  }

  // ---- seviye testi sonu
  function finishPlace() {
    // Sonuç 0 (sıfırdan) da antrenmanda 1. seviyeden başlar; fark: hepsi dinle-tekrar et ile başlar.
    S.coach.level = Math.max(1, F.pst.result);
    S.coach.placed = true;
    S.flu.resume = null;
    save();
    S.coach.cefr = F.pst.cefr;
    const eiMax = Math.max(0, ...F.ei.filter(x => x.ok).map(x => x.n));
    S.coach.ei = { max: eiMax, day: today() };
    logEvent({
      ei: F.ei,
      anla: F.anla,
      k: 'seviye-testi',
      result: F.pst.result,
      cefr: F.pst.cefr,
      base: S.coach.base,
      blocks: F.pst.blocks
    });
    // Testte takıldığın cümleler henüz bilmediklerin: ertesi günü beklemeden ilk antrenmanda öne gelsin.
    for (const x of F.log) if (!x.good && S.coach.items[x.id]) S.coach.items[x.id].due = today();
    save();
    F.end = {
      lvl: F.pst.result,
      cefr: F.pst.cefr,
      n: F.pres.length,
      ok: F.pres.filter(x => x.ok).length,
      sum: CO.placeSummary(F.pst),
      ei: eiMax,
      eiN: F.ei.length,
      anla: F.anla
    };
    F.stage = 'end';
    renderEnd();
    if (hands())
      TTS.say(
        F.end.lvl
          ? `Seviye testi bitti. Tahmini seviyen ${cefrText(F.end.cefr)}.`
          : 'Seviye testi bitti. Sıfırdan, dinleyip tekrar ederek başlıyoruz.',
        false,
        null,
        'tr'
      );
  }

  function renderEnd() {
    if (F.mode === 'place') return renderPlaceEnd();
    return renderCoachEnd();
  }

  function renderCoachEnd() {
    const e = F.end;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <section class="card done">
        <p class="big">Antrenman bitti</p>
        ${e.lvlUp > 0 ? `<p class="verdict ok">Tebrikler, ${S.coach.level}. seviyeye geçtin: ${LEVEL_NAME[S.coach.level]}.</p>` : ''}
        ${e.lvlUp < 0 ? `<p class="muted">Son cevaplarına göre bir süre ${S.coach.level}. seviyede pekiştireceğiz; sağlamlaşınca yeniden yükselir.</p>` : ''}
        <p><b>${e.ok}/${e.n}</b> cümle ilk denemede doğru${e.lat != null ? ` · cevaba başlama ortalaması <b>${secs(e.lat)}</b>` : ''}</p>
        <ul class="coach-notes">
          <li><b>${e.up}</b> cümle bir basamak çıktı${e.down ? `, <b>${e.down}</b> cümle geri indi` : ''}.</li>
          ${e.words.length ? `<li>En çok düşürdüğün: <b>${e.words.map(esc).join(', ')}</b>. Bu kelimeli cümleler yarın önce gelecek.</li>` : ''}
          <li>${e.hardSoon ? `Zorlandıkların listesinde <b>${e.hardSoon}</b> cümle var; tekrar günleri gelince başa alınacak.` : 'Zorlandığın cümle kalmadı.'}</li>
        </ul>
        <div class="actions center">
          <a class="btn primary glow" href="#durum">Durumum</a>
          <button class="btn" data-e="more">Bir antrenman daha</button>
          ${hands() ? '<button class="btn" data-e="stop">⏸ Yeni antrenmanı başlatma</button>' : ''}
          <a class="btn ghost" href="#">Ana sayfa</a>
        </div>
      </section>`;
    $app.querySelector('[data-e="more"]').onclick = () => beginCoach();
    const stop = $app.querySelector('[data-e="stop"]');
    if (stop)
      stop.onclick = () => {
        F.paused = true;
        TTS.cancel();
        stop.remove();
      };
  }

  function renderPlaceEnd() {
    const e = F.end;
    const mark = ok => (ok ? '<b class="ok-t">✓</b>' : '<b class="bad-t">✗</b>');
    const tested = new Set(e.sum.map(b => b.g));
    const rows = GRAM.STRUCTS.map(S0 => {
      const b = e.sum.find(x => x.g === S0.g);
      const an = (e.anla || []).filter(x => x.g === S0.g);
      const cells = b
        ? b.forms
            .map(
              x =>
                `<span>${GRAM.FORM_NAME[x.f]}${x.who === '3s' ? ' (he/she)' : ''} ${mark(x.ok)}</span>`
            )
            .join('') +
          (an.length
            ? `<span class="muted">· duyunca anladı ${an.filter(x => x.ok).length}/${an.length}</span>`
            : '')
        : '<span class="muted small">henüz denenmedi</span>';
      return `<li class="${b ? (b.pass ? 'pass' : 'fail') : 'skip'}"><span><b>${esc(S0.name)}</b> <span class="muted small">${S0.cefr}</span></span><span class="forms">${cells}</span></li>`;
    }).join('');
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <section class="card done">
        <p class="muted">Seviye testi bitti</p>
        <p class="big">${e.lvl ? `Tahmini: ${cefrText(e.cefr)}` : 'Başlangıç: sıfırdan'}</p>
        <p class="muted small">${e.lvl ? 'Yapılara göre tahmin; resmî sınav sonucu değil. Her antrenmanla güncellenir.' : 'Türkçesinden henüz kurabildiğin cümle olmadı. Basit cümleleri önce dinleyip tekrar ederek öğreneceğiz; bildikçe kendin kurmaya geçeceksin.'}</p>
        <ul class="gram-sum">${rows}</ul>
        ${e.eiN ? `<p>Duyup doğru tekrar edebildiğin en uzun cümle: <b>${e.ei ? e.ei + ' kelime' : '—'}</b> <span class="muted small">(cümleler 3'ten 13 kelimeye uzadı)</span></p>` : ''}
        <p class="muted small">Türkçesinden ${e.n} cümlenin ${e.ok} tanesini doğru söyledin${tested.size < GRAM.STRUCTS.length ? '; zorlandığın yerden sonraki yapılar denenmedi, antrenmanda sırası gelince ölçülecek' : ''}. Antrenman zorlandığın yapılardan ve ${Math.max(1, e.lvl)}. seviye cümlelerden başlar.</p>
        <button class="btn big primary glow" data-e="start">Bugünkü antrenmana başla</button>
      </section>`;
    $app.querySelector('[data-e="start"]').onclick = () => beginCoach();
  }
  function cefrText(c) {
    return c
      ? c.band === 'A0'
        ? c.plus
          ? "A1'e yakın"
          : 'A1 altı'
        : c.band + (c.plus ? '+' : '')
      : '—';
  }

  // Kademeli ipucu (Türkçeden söylerken takılınca; azalan ipucu, Finley vd. 2011): hatırlama çabası korunur.
  // Doğru söylediğin kelimeler yerinde kalır, takıldığın yer açılır, gerisi boşluk ("She's ___ dinner").
  // Cevap yoksa ipucu cümleden cümleye başından, ortasından ya da sonundan gelir.
  // 1. ipucu: bir kelime · 2. ipucu: eksiklerin yarısı · 3. tam cümle.
  // Ortadan ipucu verirken işlev kelimeleri yerine anlam taşıyan kelime açılır ("the" değil "hotel")
  const FUNC = new Set('a an the to of in on at for my your his her our their it'.split(' '));
  function hintFor(target, lv, heard, seed) {
    const w = R.words(target);
    if (lv >= 3 || w.length <= 2) return { text: target, say: target };
    const okw =
      heard && heard.words && heard.words.length === w.length && heard.score > 0
        ? heard.words.map(x => x.ok)
        : null;
    const show = new Set();
    if (okw) okw.forEach((v, i) => v && show.add(i));
    const miss = w.map((_, i) => i).filter(i => !show.has(i));
    let order = miss;
    if (!show.size) {
      const mid = (w.length - 1) / 2;
      const where = ['baş', 'orta', 'son'][seed % 3];
      order =
        where === 'baş'
          ? miss
          : where === 'son'
            ? miss.slice().reverse()
            : miss
                .slice()
                .sort(
                  (a, b) =>
                    FUNC.has(w[a].toLowerCase()) - FUNC.has(w[b].toLowerCase()) ||
                    Math.abs(a - mid) - Math.abs(b - mid)
                );
    }
    const k = lv === 1 ? 1 : Math.max(2, Math.ceil(miss.length / 2));
    const add = order.slice(0, k);
    // Açılacak kelime cümleyi tamamlayacaksa (tek eksik), 1. ipucunda yalnız baş harfleri: "co___"
    if (show.size + add.length >= w.length) {
      if (lv > 1 || !add.length) return { text: target, say: target };
      const i = add[0];
      const head = w[i].slice(0, Math.max(1, Math.ceil(w[i].length / 3)));
      return {
        text: w.map((x, j) => (j === i ? head + '___' : show.has(j) ? x : '___')).join(' '),
        say: ''
      };
    }
    add.forEach(i => show.add(i));
    return {
      text: w.map((x, i) => (show.has(i) ? x : '___')).join(' '),
      say: add
        .sort((a, b) => a - b)
        .map(i => w[i])
        .join(' ')
    };
  }
  function giveHint(seq) {
    const it = F.items[F.i];
    F.hintLv = (F.hintLv || 0) + 1;
    const h = hintFor(it.target, F.hintLv, F.heard, (it.base || '').length + F.i);
    F.hint = h.text;
    F.help = true;
    F.stage = 'hint';
    F.msg = F.heard && F.heard.said ? `Duyduğum: “${F.heard.said}”` : '';
    draw();
    const go = () => {
      if (!F || F.seq !== seq || !micOn()) return;
      if (MIC.busy) return setTimeout(go, 300);
      listen();
    };
    if (h.say) TTS.say(h.say, false, go);
    else go();
  }

  const KIND_NAME = { cevap: '💬 Cevap ver', anla: '🎧 Anla', ei: '🎧 Tekrar et' };
  // Kısa cevap görevi: İngilizce soru → İngilizce kısa cevap (Yes, she does. / No, she doesn't.)
  function qaItem(id) {
    const x = FL.itemFor(id, 1);
    const ans = x && R.shortAnswers(x.target);
    return ans && Object.assign(x, { kind: 'cevap', p: 1, answers: ans });
  }

  // Seviye testi başlığı: ısınma · yapı · anlama · tekrar et
  function placeLabel() {
    const it = F.items[F.i] || {};
    if (it.warm) return `ısınma · ${F.i + 1}/3`;
    if (it.kind === 'ei') return `tekrar et · ${F.ei.length + 1}/${GRAM.IMITATE.length}`;
    const name = esc((STRUCT[it.g] || {}).name || '');
    if (it.kind === 'anla') return `anlama · ${name}`;
    return `${Math.min(F.pst.i + 1, F.pst.order.length)}/${F.pst.order.length} · ${name}`;
  }

  function draw() {
    const P = FL.PHASES[F.phase - 1];
    const it = F.items[F.i];
    const res = F.stage === 'result';
    const selfCheck = res && F.ok == null; // mikrofonsuz: kendin işaretle
    // Sabit ekran: yerleri önceden ayrılmış satırlar; cümle yerinde durur, sonuç aynı cümlenin
    // kelimelerinde yeşil/kırmızı görünür. Ayrı fark satırı, büyük işaret ya da kayan animasyon yok.
    const heardWords = F.heard ? diffHtml(F.heard) : '';
    let cue = '',
      main,
      sub = '',
      mainCls = '';
    if (it.kind) {
      // Anla / Tekrar et: yazı görünmez, yalnız duyulur; sonuçta cümle (ve anlamı) görünür
      if (res) {
        main = it.kind === 'ei' && F.heard ? heardWords : esc(it.show);
        mainCls = F.ok ? 'ok' : 'checked';
        sub =
          it.kind === 'anla'
            ? esc(it.tr)
            : it.kind === 'cevap'
              ? `${esc(it.answers[0])} / ${esc(it.answers[1])}`
              : '';
        if (it.kind === 'cevap') cue = esc(it.tr);
      } else if (it.kind === 'cevap') {
        main = esc(it.show);
        sub = 'İngilizce kısa cevap ver: Yes, … / No, …';
      } else {
        main = '🎧';
        sub = it.kind === 'anla' ? 'Dinle, Türkçe anlamını söyle' : 'Dinle, aynen tekrar et';
      }
    } else if (res) {
      if (F.phase === 3) cue = esc(it.tr);
      if (F.phase === 4) cue = `${esc(it.show)} · ${esc(it.cmd)}`;
      main = F.heard ? heardWords : esc(it.target);
      mainCls = F.ok ? 'ok' : F.heard ? 'checked' : '';
      if (F.phase <= 2) sub = esc(it.tr);
      else if (F.hint) sub = `<span class="hint">${esc(F.hint)}</span>`;
    } else if (F.phase === 1) {
      main = esc(it.show);
      sub = F.stage === 'show' ? '' : esc(it.tr); // anlam, cümle okunduktan sonra küçük ve soluk
    } else if (F.phase === 2) {
      main = esc(it.show);
      mainCls = F.stage === 'show' ? '' : 'gone';
      sub = F.stage === 'show' ? '' : 'Şimdi bakmadan söyle';
    } else if (F.phase === 3) {
      main = esc(it.tr);
      sub = F.hint ? `<span class="hint">${esc(F.hint)}</span>` : 'İngilizce söyle';
    } else {
      cue = `<span class="tag big-tag">${esc(it.cmd)}</span>`;
      main = esc(it.show);
      sub = F.hint ? `<span class="hint">${esc(F.hint)}</span>` : 'Değiştirip söyle';
    }
    let status = '';
    if (F.listening)
      status = F.ready
        ? `<span class="listen-now">🎙 ${res ? 'Tekrar söyle…' : 'Dinliyorum…'}</span>`
        : '<span class="muted">⏳ Bip sesinden sonra konuş…</span>';
    else if (F.msg) status = `<span class="msg">${esc(F.msg)}</span>`;
    else if (res && F.heard && !F.ok)
      status =
        F.tries >= 3
          ? 'Sorun değil; doğrusunu dinle, sonra geç.'
          : `Duyduğum: “${esc(F.heard.said)}”`;
    const showBar = F.phase === 2 && F.stage === 'show';
    const showSound = res || F.phase === 1;
    let bar;
    if (hands())
      bar = F.paused
        ? `<a class="btn" href="#">Bitir</a><button class="btn primary" data-fx="resume">▶ Devam</button>`
        : `<button class="btn" data-fx="pause">⏸ Durdur</button><button class="btn" data-fx="pocket">🌙 Cep</button><button class="btn" data-fx="skip">Sonraki →</button>`;
    else if (selfCheck)
      bar = `<button class="btn bad" data-fx="no">✗ Değil</button><button class="btn primary" data-fx="yes">✓ Doğru</button>`;
    else if (res)
      bar = `<button class="btn" data-fx="back">↺ Bir daha</button>${F.ok === false && micOn() ? '<button class="btn" data-fx="fix">✓ Doğru söyledim</button>' : ''}<button class="btn primary" data-fx="next">Sonraki →</button>`;
    else {
      const canSay = F.stage !== 'show';
      bar = `<button class="btn" data-fx="back">${F.mode === 'place' ? 'Bilmiyorum' : '↺ Geri getir'}</button>${
        micOn()
          ? F.listening
            ? `<button class="btn" data-fx="skip">Sonraki →</button>`
            : `<button class="btn primary" data-fx="mic" ${canSay ? '' : 'disabled'}>🎤 Söyle</button>`
          : `<button class="btn primary" data-fx="said" ${canSay ? '' : 'disabled'}>Söyledim</button>`
      }`;
    }
    const pct = Math.round((F.i / F.items.length) * 100);
    $app.innerHTML = `
      <header class="top flu-top"><a class="btn ghost" href="#" aria-label="Turu bırak; kaldığın yerden devam edebilirsin">✕</a>
        <span class="muted small">${F.topic.emoji} ${esc(F.topic.title)} · ${F.mode === 'place' ? placeLabel() : `${KIND_NAME[it.kind] || `${P.n}. ${P.name}`} · ${F.i + 1}/${F.items.length}`}</span>
        <button class="btn ghost fs-btn" data-fx="fs" aria-label="Yazı boyu: ${FS_NAME[S.settings.fs || 1]}">A<small>${(S.settings.fs || 1) > 1 ? '+'.repeat(FS.indexOf(S.settings.fs)) : ''}</small></button></header>
      <div class="prog" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <section class="flu-stage" aria-live="polite">
        <p class="flu-cue">${cue}</p>
        <p class="flu-text ${mainCls}">${main}</p>
        <p class="flu-sub">${sub}</p>
        <div class="flu-bar ${showBar ? '' : 'off'}">${showBar ? `<i style="animation-duration:${FL.showMs(it.show)}ms"></i>` : ''}</div>
        <p class="flu-status">${status}</p>
        <div class="actions center flu-sound ${showSound ? '' : 'off'}">${play(it.target)}${play(it.target, true)}</div>
      </section>
      <div class="flu-actions">${bar}</div>`;
    const q = a => $app.querySelector(`[data-fx="${a}"]`);
    const on = (a, f) => q(a) && (q(a).onclick = f);
    on('next', () => next());
    on('pause', () => pauseRun());
    on('pocket', () => pocket(true));
    on('resume', () => {
      F.paused = false;
      start();
    });
    on('skip', () => {
      F.help = true;
      next(false);
    });
    on('yes', () => next(true));
    on('no', () => next(false));
    on('mic', () => listen());
    on('fs', () => {
      S.settings.fs = FS[(FS.indexOf(S.settings.fs || 1) + 1) % FS.length];
      save();
      applyFs();
      draw();
    });
    on('said', () => {
      F.lat = performance.now() - F.t0;
      if (F.phase === 1) return next(true); // ısınmada tekrar etmek yeter, işaretleme yok
      F.ok = null;
      F.stage = 'result';
      draw();
      TTS.say(it.target);
    });
    // Konuşma tanıma yanlış duyduysa: kullanıcı doğru söylediğini işaretler, doğru sayılır.
    on('fix', () => {
      MIC.stop();
      F.seq++;
      F.ok = true;
      F.firstOk = true;
      F.firstMiss = [];
      F.firstHeard = null;
      F.help = false;
      F.fixed = true;
      F.msg = 'Doğru sayıldı.';
      draw();
      const seq = F.seq;
      setTimeout(() => F && F.seq === seq && next(true), 700);
    });
    on('back', () => {
      // Seviye testinde "Bilmiyorum": doğrusu kısaca gösterilir, sıradakine geçilir.
      if (F.mode === 'place') {
        const seq = ++F.seq;
        MIC.stop();
        Object.assign(F, { help: true, ok: false, stage: 'result', listening: false, msg: '' });
        draw();
        let done = false;
        const go = () => {
          if (done) return;
          done = true;
          setTimeout(() => F && F.seq === seq && next(false), 2000);
        };
        TTS.say(it.target, false, go);
        return setTimeout(go, 7000);
      }
      // Geri getir: yardım sayılır (o cümle bu turda "yardımlı" kaydedilir), ceza yok.
      F.help = true;
      if (F.stage === 'result' && micOn()) {
        if (!MIC.busy) listen(); // kırmızıdan sonra bir daha dene
        return;
      }
      MIC.stop();
      if (F.stage === 'result') {
        F.stage = 'wait';
        F.heard = null;
        F.ok = null;
        F.t0 = performance.now();
        draw();
        return;
      }
      if (F.phase <= 2) {
        F.stage = 'show';
        draw();
        const seq = F.seq;
        TTS.say(it.show, false, () => {
          if (F && F.seq === seq)
            setTimeout(() => F && F.seq === seq && cue(), F.phase === 2 ? 800 : 0);
        });
      } else if ((F.hintLv || 0) < 2) {
        F.seq++; // süren dinlemenin geç gelen sonucu yok sayılsın
        F.listening = false;
        MIC.stop();
        giveHint(F.seq);
      } else {
        F.stage = 'result';
        F.ok = false;
        draw();
        TTS.say(it.target);
      }
    });
  }

  // ---------------- ayarlar
  function renderSettings() {
    const vs = TTS.list();
    const cur = TTS.voice();
    const opt = (v, l, val) =>
      `<option value="${v}" ${String(val) === String(v) ? 'selected' : ''}>${l}</option>`;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>Ayarlar</h1>
      <section class="card form">
        <label class="switch"><input type="checkbox" id="sMic" ${S.settings.mic ? 'checked' : ''} ${MIC.ok ? '' : 'disabled'} /> 🎤 Sesimi mikrofondan alıp kontrol et</label>
        <label class="switch"><input type="checkbox" id="sHands" ${S.settings.hands ? 'checked' : ''} ${MIC.ok ? '' : 'disabled'} /> 🎧 Eller serbest (ekrana bakmadan, dokunmadan)</label>
        <label class="switch"><input type="checkbox" id="sSpeed" ${S.settings.speed ? 'checked' : ''} ${MIC.ok ? '' : 'disabled'} /> ⏱ Hızı da ölç</label>
        <p class="muted small">Kapalıyken koç yalnız doğruluğa bakar; başta böyle kalması önerilir. Açınca doğru ama yavaş cevaplar ayrıca izlenir ve "Otomatik" basamağı için hız gerekir. Cevap süreleri her zaman kaydedilir.</p>
        <p class="muted small">${MIC.ok ? 'Konuşma tanımayı tarayıcı yapar; Chrome’da ses Google’ın sunucusuna gider. Kapalıyken söyleyip “Söyledim”e basarsın.' : 'Bu tarayıcı konuşmayı tanımıyor (telefonda Chrome ya da Safari tanır).'}</p>
        ${NATIVE ? '<p class="muted small">Okuma telefonun İngilizce sesiyle yapılır.</p>' : ''}
        <label ${NATIVE ? 'hidden' : ''}>Ses
          <select id="sVoice">${vs.length ? vs.map(v => `<option value="${esc(v.voiceURI)}" ${cur && cur.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option>Bu tarayıcıda İngilizce ses yok</option>'}</select>
        </label>
        <label>Yazı boyu
          <select id="sFs">${FS.map(v => opt(v, FS_NAME[v], S.settings.fs || 1)).join('')}</select>
        </label>
        <label>Konuşma hızı
          <select id="sRate">${opt(0.75, 'Yavaş', S.settings.rate)}${opt(0.9, 'Normal', S.settings.rate)}${opt(1.05, 'Doğal', S.settings.rate)}</select>
        </label>
        <button class="btn" id="sTry">▶ Dene</button>
      </section>
      <section class="card form">
        <button class="btn" id="sExport">📤 Verileri dışa aktar</button>
        <p class="muted small">Koçun kaydı ve her cevabın ayrıntısı (ne istendi, ne duyuldu, sonuç) tek bir dosyada. İncelemek için koça gönderebilirsin; kişisel bilgi ve ses kaydı içermez.</p>
      </section>
      <section class="card form">
        <button class="btn bad ghost" id="sReset">🗑 Her şeyi sıfırla</button>
        <div class="reset-box" id="sResetBox" hidden>
          <p><b>Her şey silinsin mi?</b></p>
          <p class="small">Silinecekler: seviyen ve seviye testi sonucu, bütün cümle kayıtları, bildiğin ve zayıf kelimeler, antrenman geçmişi, seri, kaldığın yer.</p>
          <p class="small muted">Ayarların (yazı boyu, ses, hız, mikrofon, eller serbest) kalır. Bu işlem geri alınamaz.</p>
          <div class="actions"><button class="btn bad" id="sResetYes">Evet, her şeyi sıfırla</button><button class="btn" id="sResetNo">Vazgeç</button></div>
        </div>
      </section>`;
    const g = id => document.getElementById(id);
    g('sMic').onchange = e => {
      S.settings.mic = e.target.checked;
      if (!S.settings.mic) S.settings.hands = false;
      save();
      render();
    };
    g('sSpeed').onchange = e => {
      S.settings.speed = e.target.checked;
      save();
    };
    g('sHands').onchange = e => {
      S.settings.hands = e.target.checked;
      if (S.settings.hands) S.settings.mic = true;
      save();
      render();
    };
    g('sVoice').onchange = e => {
      S.settings.voice = e.target.value;
      save();
      TTS.say('Could I have a cup of tea, please?');
    };
    g('sFs').onchange = e => {
      S.settings.fs = +e.target.value;
      save();
      applyFs();
    };
    g('sRate').onchange = e => {
      S.settings.rate = +e.target.value;
      save();
    };
    g('sTry').onclick = () => TTS.say('Could I have a cup of tea, please?');
    g('sExport').onclick = () => exportData();
    // Sıfırlama: önce ne silineceği gösterilir, onaylanınca silinir (ayarlar kalır).
    g('sReset').onclick = () => {
      g('sReset').hidden = true;
      g('sResetBox').hidden = false;
    };
    g('sResetNo').onclick = () => {
      g('sResetBox').hidden = true;
      g('sReset').hidden = false;
    };
    g('sResetYes').onclick = () => {
      MIC.stop();
      F = null;
      S = blank({ settings: S.settings });
      save();
      logEvent({ k: 'sifirlama' });
      toast('Her şey sıfırlandı. Seviye testiyle yeniden başlayabilirsin.');
      location.hash = '';
    };
  }

  // Dışa aktarma: telefonda paylaşım menüsü (AirDrop, Dosyalar…), tarayıcıda dosya indirme.
  async function exportData() {
    const d = new Date();
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    const name = `konusma-kocu-${stamp}.json`;
    const data = JSON.stringify({
      app: 'konusma-kocu',
      exportedAt: d.toISOString(),
      native: NATIVE,
      settings: S.settings,
      coach: S.coach,
      log: LOG
    });
    try {
      const P = NATIVE && CAP.Plugins;
      if (P && P.Filesystem && P.Share) {
        const w = await P.Filesystem.writeFile({
          path: name,
          data,
          directory: 'CACHE',
          encoding: 'utf8'
        });
        await P.Share.share({ title: name, url: w.uri, dialogTitle: 'Verileri gönder' });
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1000);
    } catch (e) {
      if (!/cancel/i.test(String(e && e.message)))
        toast('Dışa aktarılamadı: ' + ((e && e.message) || e));
    }
  }

  // ---------------- ortak tıklama
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-say]');
    if (s) TTS.say(s.dataset.say, !!s.dataset.slow);
  });

  render();

  if (
    !NATIVE &&
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost')
  )
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();
