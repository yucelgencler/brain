// Hızlı konuşma — bildiğin İngilizce cümleleri hızlı ve kolay çıkarmak.
// Cümle gelir, söylersin; mikrofon dinler: yeşilse geçer, kırmızıysa doğrusunu dinleyip tekrar söylersin.
// Sayfalar: ana sayfa (konu seç, kaldığın yer) · #tur (alıştırma) · #k/<konu> (aşamalar, cümleler)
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
        { rate: 0.9, voice: '', mic: true, fs: 1, hands: false, len: 10 },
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
  const hist = () => S.flu.hist;

  // ---------------- Eller serbest: ekrana bakmadan, dokunmadan (araba, koşu bandı)
  // İpuçları sesli, sonuç kısa bir tonla; kırmızıda doğrusu okunur, 3 denemeden sonra kendiliğinden geçer;
  // ses gelmezse bir kez daha dinler; tur bitince sonucu söyler ve yeni tura geçer; ekran kararmaz.
  const hands = () => !!S.settings.hands && micOn();
  let AC = null;
  function tone(ok) {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const o = AC.createOscillator(),
        g = AC.createGain(),
        t = AC.currentTime;
      o.type = 'sine';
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
  async function keepAwake(on) {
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
    listen(done, onStart) {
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
        quietT = setTimeout(() => finish(null, last), 1100);
      };
      (async () => {
        try {
          let p = await NSR.checkPermissions();
          if (p.speechRecognition !== 'granted') p = await NSR.requestPermissions();
          if (p.speechRecognition !== 'granted') return finish('not-allowed');
          await NTTS.stop().catch(() => {});
          handles.push(await NSR.addListener('partialResults', onPartial));
          capT = setTimeout(() => finish(last ? null : 'no-speech', last), 8000);
          NSR.start({ language: 'en-US', maxResults: 5, partialResults: true, popup: false }).catch(
            () => finish(last ? null : 'error', last)
          );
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

  // Konunun durumu: önerilen aşama, tur sayısı, son tur
  function topicState(t) {
    const h = hist().filter(x => x.topic === t.key);
    return {
      sug: FL.suggest(hist(), t.key),
      rounds: h.length,
      last: h.length ? h[h.length - 1] : null
    };
  }

  // ---------------- yönlendirme
  function route() {
    const h = location.hash.replace(/^#/, '');
    const [a, b] = h.split('/');
    if (a === 'tur') return { name: 'run' };
    if (a === 'k' && topicOf(b)) return { name: 'topic', key: b };
    if (a === 'ayar') return { name: 'settings' };
    if (a === 'durum') return { name: 'status' };
    return { name: 'home' };
  }
  let F = null; // süren tur
  window.addEventListener('hashchange', () => {
    if (route().name !== 'run') {
      keepAwake(false);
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
    if (r.name === 'topic') return renderTopic(topicOf(r.key));
    if (r.name === 'settings') return renderSettings();
    if (r.name === 'status') return renderStatus();
    return renderHome();
  }

  // Bir tur başlat: konu + aşama (aşama verilmezse önerilen)
  function begin(topicKey, phase) {
    const t = topicOf(topicKey);
    const p = phase || topicState(t).sug;
    S.flu.sel = { topic: t.key, phase: p };
    S.flu.resume = null;
    save();
    F = newRound(t, p);
    if (location.hash === '#tur') render();
    else location.hash = 'tur';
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
  function beginCoach() {
    const items = coachPlan()
      .map((x, n) => FL.itemFor(x.id, x.p, today() + n))
      .filter(Boolean);
    if (!items.length) return toast('Bugünlük çalışılacak cümle kalmadı.');
    S.flu.resume = null;
    save();
    F = newRound(COACH_T, items[0].p, items, 0, [], 'coach');
    go();
  }
  // Seviye testi: her basamakta aynı seviyeden 3 cümle, Türkçeden söyleme
  function placeItems(lvl, used) {
    const ids = R.shuffle(
      FL.CATALOG.filter(c => c.lvl === lvl && !used.has(c.id)).map(c => c.id),
      rnd
    ).slice(0, 3);
    ids.forEach(id => used.add(id));
    return ids.map(id => FL.itemFor(id, 3));
  }
  function beginPlace() {
    const used = new Set();
    const pst = CO.placeStart();
    F = newRound(PLACE_T, 3, placeItems(pst.lvl, used), 0, [], 'place');
    Object.assign(F, { pst, used, pres: [] });
    go();
  }

  // ---------------- ana sayfa: koç
  function topicCards() {
    return FL.TOPICS.map(t => {
      const s = topicState(t);
      const dots = [1, 2, 3, 4]
        .map(p => `<i class="${p < s.sug ? 'on' : p === s.sug && s.rounds ? 'cur' : ''}"></i>`)
        .join('');
      const meta = s.rounds
        ? `${s.sug}. aşama${s.last && s.last.lat != null ? ` · son ${secs(s.last.lat)}` : ''}`
        : 'Serbest';
      return `<a class="tcard" href="#k/${t.key}">
          <span class="tcard-e" aria-hidden="true">${t.emoji}</span>
          <span class="tcard-t">${esc(t.title)}</span>
          <span class="dots4" aria-label="${s.sug}. aşamada">${dots}</span>
          <span class="tcard-m">${meta}</span>
        </a>`;
    }).join('');
  }

  function renderHome() {
    const m = S.coach;
    const r = S.flu.resume;
    const st = S.streak.last >= today() - 1 && S.streak.n > 0 ? S.streak.n : 0;
    const head = r && (r.mode === 'coach' ? COACH_T : topicOf(r.topic));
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
          <p class="muted">Yaklaşık 3 dakika. Türkçe cümleler gelecek, İngilizcesini söyleyeceksin. Koç seviyeni buna göre belirler; bildiklerini yeniden öğretmez.</p>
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
          <a class="lvl-line" href="#durum"><span>Seviye ${m.level}: ${esc(LEVEL_NAME[m.level])}</span><span class="bar"><i style="width:${Math.round(lv.pct * 100)}%"></i></span><span class="muted small">${lv.auto}/${lv.total} otomatik · %80 olunca ${m.level < CO.LEVELS ? `${m.level + 1}. seviye` : 'tamam'}</span></a>
        </section>`;
    }
    $app.innerHTML = `
      <header class="top"><h1>Konuşma koçu</h1><a class="btn icon" href="#ayar" aria-label="Ayarlar">⚙</a></header>
      ${resume}
      ${main}
      ${
        MIC.ok
          ? `<label class="card hands ${S.settings.hands ? 'on' : ''}"><input type="checkbox" id="hHands" ${S.settings.hands ? 'checked' : ''} />
          <span><b>🎧 Eller serbest</b><span class="muted small">Ekrana bakmadan, dokunmadan: ipuçları sesli, sonuç tonla, tur kendiliğinden akar. Koşu bandı, yürüyüş.</span></span></label>`
          : ''
      }
      ${micOn() ? '' : `<p class="muted small center">${MIC.ok ? '🎤 Mikrofonla kontrol kapalı · <a href="#ayar">Aç</a>' : 'Bu tarayıcı konuşmayı tanımıyor; telefonda Chrome ya da Safari tanır.'}</p>`}
      <details class="free"><summary>Serbest çalış: konu seç</summary><div class="tgrid">${topicCards()}</div></details>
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
    const notes = [];
    if (!m.placed) notes.push('Henüz seviye testi yapılmadı.');
    if (ins.weakPhase)
      notes.push(
        `En zorlandığın beceri: <b>${SKILL[ins.weakPhase.p]}</b> (%${Math.round(ins.weakPhase.rate * 100)} ilk denemede doğru).`
      );
    if (ins.weakTopic)
      notes.push(`En zayıf konu: <b>${esc(topicOf(ins.weakTopic.topic).title)}</b>.`);
    if (ins.words.length)
      notes.push(
        `En çok düşürdüğün kelimeler: ${ins.words.map(x => `<b>${esc(x.w)}</b> (${x.n})`).join(', ')}.`
      );
    if (ses.length)
      notes.push(
        `Cevaba başlama: son antrenmanda <b>${secs(ses[ses.length - 1].lat)}</b>${ses.length > 1 ? `, ilkinde ${secs(ses[0].lat)}` : ''}. Hızlı sayılma eşiğin: ${secs(ins.fast)}.`
      );
    if (!notes.length) notes.push('Birkaç antrenmandan sonra koç burada seni anlatacak.');
    const hard = ins.hard
      .slice(0, 25)
      .map(id => {
        const it = FL.itemFor(id, 1);
        const x = m.items[id];
        return `<li>${play(it.target)}<span><span class="en">${esc(it.target)}</span><br><span class="muted small">${esc(it.tr)} · ${CO.STEPS[x.st]} · ${x.miss} kez takıldın</span></span></li>`;
      })
      .join('');
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1>Durumum</h1>
      <section class="card">
        <p class="coach-h">Seviye ${m.level} <span class="muted small">· ${esc(LEVEL_NAME[m.level])}</span></p>
        <p class="lvl-line"><span class="bar"><i style="width:${Math.round(lv.pct * 100)}%"></i></span><span class="muted small">${lv.auto}/${lv.total} cümle otomatik · %80 olunca ${m.level < CO.LEVELS ? `${m.level + 1}. seviye` : 'son seviye'}</span></p>
        <p>Toplam <b>${ins.auto}</b> cümle otomatik ya da esnek (düşünmeden, hızlı söyleyebildiklerin).</p>
      </section>
      <h2>Basamaklar</h2>
      <ul class="card steps-list">${steps}</ul>
      <h2>Koçun notları</h2>
      <ul class="card coach-notes">${notes.map(n => `<li>${n}</li>`).join('')}</ul>
      <h2>Zorlandıkların${ins.hard.length ? ` (${ins.hard.length})` : ''}</h2>
      ${hard ? `<ul class="card slist">${hard}</ul>` : '<p class="muted">Şu an zorlandığın cümle yok.</p>'}
      <div class="actions"><button class="btn primary" data-go="coach" ${m.placed ? '' : 'hidden'}>Bugünkü antrenman</button><button class="btn" data-go="place">Seviye testini ${m.placed ? 'yeniden ' : ''}yap</button></div>`;
    $app
      .querySelectorAll('[data-go]')
      .forEach(b => (b.onclick = () => (b.dataset.go === 'place' ? beginPlace() : beginCoach())));
  }

  // ---------------- konu: aşamalar ve cümleler
  function renderTopic(t) {
    const s = topicState(t);
    const rows = FL.PHASES.map(p => {
      const h = hist().filter(x => x.topic === t.key && x.phase === p.n);
      const last = h[h.length - 1];
      const info = h.length
        ? `${h.length} tur · son ${last.ok}/${last.n}${last.lat != null ? ` · ${secs(last.lat)}` : ''}${h.length > 1 && h[0].lat != null && last.lat != null ? ` (ilk ${secs(h[0].lat)})` : ''}`
        : p.how;
      return `<button class="phase ${p.n === s.sug ? 'on' : ''}" data-ph="${p.n}">
          <b>${p.n < s.sug ? '✓ ' : ''}${p.n} · ${p.name}</b>
          <span class="muted small">${esc(info)}</span>
          ${p.n === s.sug ? '<span class="tag">önerilen</span>' : ''}
        </button>`;
    }).join('');
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <h1><span aria-hidden="true">${t.emoji}</span> ${esc(t.title)}</h1>
      <button class="btn big primary glow" data-ph="${s.sug}">Başla · ${s.sug}. aşama, ${FL.PHASES[s.sug - 1].name}</button>
      <h2>Aşamalar</h2>
      <div class="phases">${rows}</div>
      <details class="card sentences"><summary>Bu konudaki cümleler (dinle)</summary>
        <ul class="slist">${t.items.map(it => `<li>${play(it.en)}<span><span class="en">${esc(it.en)}</span><br><span class="muted small">${esc(it.tr)}</span></span></li>`).join('')}</ul>
      </details>`;
    $app
      .querySelectorAll('[data-ph]')
      .forEach(b => (b.onclick = () => begin(t.key, +b.dataset.ph)));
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
            items: F.items.map(x => [x.t, x.p, x.k, x.retry ? 1 : 0]),
            res: F.res
          }
        : null;
    save();
  }

  function renderRun() {
    if (!F) {
      const r = S.flu.resume;
      if (r) {
        const items = r.items.map(([t, p, k, re]) => {
          const x = topicOf(t) && FL.itemAt(topicOf(t), p, k);
          if (x && re) x.retry = true;
          return x;
        });
        const head = r.mode === 'coach' ? COACH_T : topicOf(r.topic);
        if (head && items.every(Boolean) && r.i < items.length)
          F = newRound(head, items[r.i].p, items, r.i, r.res, r.mode);
      }
      if (!F) {
        const sel = S.flu.sel;
        if (!sel || !topicOf(sel.topic)) {
          location.replace('#');
          return;
        }
        const t2 = topicOf(sel.topic);
        F = newRound(t2, sel.phase || topicState(t2).sug);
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
      listening: false,
      quiet: 0,
      seq: (F.seq || 0) + 1
    });
    const seq = F.seq;
    const alive = () => F && F.seq === seq;
    if (F.paused) return draw();
    if (hands()) keepAwake(true);
    draw();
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
    F.msg = '';
    MIC.listen(
      (err, alts) => {
        if (!F || F.seq !== seq) return;
        F.listening = false;
        if (err) {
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
        F.heard = R.best(alts, it.target);
        F.ok = F.heard.score >= 0.8;
        F.tries++;
        if (F.firstOk == null) {
          F.firstOk = F.ok;
          // Düşürülen kelime yalnız kısmen doğru cevaptan sayılır; tümden farklı cevap "bilmiyorum" demektir.
          F.firstMiss = F.heard.score >= 0.5 ? F.heard.words.filter(w => !w.ok).map(w => w.w) : [];
        }
        reveal();
      },
      ts => {
        if (F && F.seq === seq && F.lat == null) F.lat = ts - F.t0;
      }
    );
    draw();
  }

  // Yeşil: kısa bir an gösterip sonrakine geç. Kırmızı: doğrusunu dinlet, sonra yeniden dinle (en çok 3 deneme).
  function reveal() {
    const it = F.items[F.i];
    const seq = F.seq;
    F.stage = 'result';
    draw();
    if (hands()) tone(F.ok);
    if (F.ok) return setTimeout(() => F && F.seq === seq && next(), F.tries > 1 ? 1200 : 900);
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
    record(it, good);
    MIC.stop();
    F.i++;
    if (F.mode === 'place' && F.i >= F.items.length) {
      CO.placeBlock(F.pst, F.pres.slice(-3));
      if (F.pst.done) return finishPlace();
      F.items.push(...placeItems(F.pst.lvl, F.used));
    }
    if (F.i >= F.items.length) return finish();
    saveResume();
    start();
  }

  // Koçun kaydı: basamak, takılma, düşürülen kelimeler, hız. Takıldığın cümle aynı turda
  // birkaç cümle sonra bir kez daha gelir (bu tekrar kayda ikinci kez yazılmaz).
  function record(it, good) {
    if (!it || !it.base || it.retry) return;
    const lat = F.help ? null : F.lat;
    const r = CO.update(
      S.coach,
      it.base,
      it.p || F.phase,
      { ok: good, lat, missed: good ? [] : F.firstMiss || [], mic: micOn() },
      today()
    );
    F.log.push({
      id: it.base,
      before: r.before,
      after: r.after,
      good,
      missed: good ? [] : F.firstMiss || []
    });
    if (F.mode === 'place') {
      const fast = good && (micOn() ? lat != null && lat <= CO.fastMs(S.coach) : true);
      F.pres.push({ ok: good, fast });
    } else if (!good) {
      F.items.splice(Math.min(F.i + 5, F.items.length), 0, Object.assign({}, it, { retry: true }));
    }
    save();
  }

  function finish() {
    if (F.mode === 'coach') return finishCoach();
    const n = F.res.length,
      ok = F.res.filter(r => r.ok).length,
      lat = FL.median(F.res.filter(r => r.ok).map(r => r.lat));
    const prev = hist().filter(x => x.topic === F.topic.key && x.phase === F.phase);
    hist().push({
      day: today(),
      topic: F.topic.key,
      phase: F.phase,
      n,
      ok,
      lat: lat == null ? null : Math.round(lat),
      mode: micOn() ? 'mic' : 'self'
    });
    if (hist().length > 300) hist().splice(0, hist().length - 300);
    S.flu.resume = null;
    S.streak = R.streak(S.streak, today());
    save();
    F.end = {
      n,
      ok,
      lat,
      first: prev.length ? prev[0].lat : null,
      sug: FL.suggest(hist(), F.topic.key)
    };
    F.stage = 'end';
    renderEnd();
    if (hands()) {
      const t = F.topic,
        p = F.end.sug > F.phase ? F.end.sug : F.phase,
        seq = F.seq;
      TTS.say(
        `Tur bitti. ${n} cümleden ${ok} tanesi ilk seferde doğru.${p > F.phase ? ' Sıradaki aşamaya geçiyoruz.' : ''} Yeni tur beş saniye sonra başlıyor.`,
        false,
        () =>
          setTimeout(
            () => F && F.seq === seq && F.stage === 'end' && !F.paused && begin(t.key, p),
            5000
          ),
        'tr'
      );
    }
  }

  // ---- koç antrenmanı sonu: ne kazandın, nerede takıldın, yarın ne gelecek
  function finishCoach() {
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
        `Antrenman bitti. ${n} cümleden ${ok} tanesi ilk seferde doğru. ${up} cümle bir basamak çıktı.${lvlUp ? ` Tebrikler, ${S.coach.level}. seviyeye geçtin.` : ''} Yeni antrenman beş saniye sonra başlıyor.`,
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
    S.coach.level = F.pst.result;
    S.coach.placed = true;
    S.flu.resume = null;
    save();
    F.end = { lvl: F.pst.result, n: F.log.length, ok: F.log.filter(x => x.good).length };
    F.stage = 'end';
    renderEnd();
    if (hands()) TTS.say(`Seviye testi bitti. Seviyen ${F.end.lvl}.`, false, null, 'tr');
  }

  function renderEnd() {
    if (F.mode === 'coach') return renderCoachEnd();
    if (F.mode === 'place') return renderPlaceEnd();
    const e = F.end;
    const up = e.sug > F.phase;
    const t = F.topic,
      p = F.phase;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Konular</a></header>
      <section class="card done">
        <p class="big">Tur bitti</p>
        <p><b>${e.ok}/${e.n}</b> cümle ilk denemede doğru${e.lat != null ? ` · cevaba başlama ortalaması <b>${secs(e.lat)}</b>` : ''}</p>
        ${e.first != null && e.lat != null ? `<p class="muted">Bu aşamadaki ilk turun: ${secs(e.first)}${e.lat < e.first ? ' · hızlanıyorsun' : ''}</p>` : '<p class="muted">Bu aşamada ilk turun; sonrakiler bununla karşılaştırılacak.</p>'}
        ${up ? `<p class="verdict ok">Bu aşama oturuyor. Sıradaki: ${e.sug}. aşama · ${FL.PHASES[e.sug - 1].name}</p>` : ''}
        <div class="actions center">
          ${up ? `<button class="btn primary glow" data-e="up">${e.sug}. aşamaya geç</button>` : ''}
          <button class="btn ${up ? '' : 'primary glow'}" data-e="again">Bir tur daha</button>
          ${hands() ? '<button class="btn" data-e="stop">⏸ Yeni turu başlatma</button>' : ''}
          <a class="btn ghost" href="#">Başka konu</a>
        </div>
      </section>`;
    $app.querySelector('[data-e="again"]').onclick = () => begin(t.key, p);
    const stop = $app.querySelector('[data-e="stop"]');
    if (stop)
      stop.onclick = () => {
        F.paused = true;
        TTS.cancel();
        stop.remove();
      };
    const u = $app.querySelector('[data-e="up"]');
    if (u) u.onclick = () => begin(t.key, e.sug);
  }

  function renderCoachEnd() {
    const e = F.end;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <section class="card done">
        <p class="big">Antrenman bitti</p>
        ${e.lvlUp ? `<p class="verdict ok">Tebrikler, ${S.coach.level}. seviyeye geçtin: ${LEVEL_NAME[S.coach.level]}.</p>` : ''}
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
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Ana sayfa</a></header>
      <section class="card done">
        <p class="muted">Seviye testi bitti</p>
        <p class="big">Seviyen: ${e.lvl}</p>
        <p>${esc(LEVEL_NAME[e.lvl])}</p>
        <p class="muted small">${e.n} cümle soruldu, ${e.ok} tanesini Türkçesinden doğru söyledin. Bildiklerin doğru basamağa yazıldı; koç bundan sonra seni bu seviyeden alıp yukarı taşıyacak.</p>
        <button class="btn big primary glow" data-e="start">Bugünkü antrenmana başla</button>
      </section>`;
    $app.querySelector('[data-e="start"]').onclick = () => beginCoach();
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
    if (res) {
      if (F.phase === 3) cue = esc(it.tr);
      if (F.phase === 4) cue = `${esc(it.show)} · ${esc(it.cmd)}`;
      main = F.heard ? heardWords : esc(it.target);
      mainCls = F.ok ? 'ok' : F.heard ? 'checked' : '';
      if (F.phase <= 2) sub = esc(it.tr);
    } else if (F.phase === 1) {
      main = esc(it.show);
      sub = F.stage === 'show' ? '' : esc(it.tr); // anlam, cümle okunduktan sonra küçük ve soluk
    } else if (F.phase === 2) {
      main = esc(it.show);
      mainCls = F.stage === 'show' ? '' : 'gone';
      sub = F.stage === 'show' ? '' : 'Şimdi bakmadan söyle';
    } else if (F.phase === 3) {
      main = esc(it.tr);
      sub = 'İngilizce söyle';
    } else {
      cue = `<span class="tag big-tag">${esc(it.cmd)}</span>`;
      main = esc(it.show);
      sub = 'Değiştirip söyle';
    }
    let status = '';
    if (F.listening)
      status = `<span class="listen-now">🎙 ${res ? 'Tekrar söyle…' : 'Dinliyorum…'}</span>`;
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
        : `<button class="btn" data-fx="pause">⏸ Durdur</button><button class="btn" data-fx="skip">Sonraki →</button>`;
    else if (selfCheck)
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
    const pct = Math.round((F.i / F.items.length) * 100);
    $app.innerHTML = `
      <header class="top flu-top"><a class="btn ghost" href="#" aria-label="Turu bırak; kaldığın yerden devam edebilirsin">✕</a>
        <span class="muted small">${F.topic.emoji} ${esc(F.topic.title)} · ${F.mode === 'place' ? `${F.pst.lvl}. seviye · ${F.i + 1}` : `${P.n}. ${P.name} · ${F.i + 1}/${F.items.length}`}</span>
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
    on('back', () => {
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
      <header class="top"><a class="btn ghost" href="#">← Konular</a></header>
      <h1>Ayarlar</h1>
      <section class="card form">
        <label class="switch"><input type="checkbox" id="sMic" ${S.settings.mic ? 'checked' : ''} ${MIC.ok ? '' : 'disabled'} /> 🎤 Sesimi mikrofondan alıp kontrol et</label>
        <label class="switch"><input type="checkbox" id="sHands" ${S.settings.hands ? 'checked' : ''} ${MIC.ok ? '' : 'disabled'} /> 🎧 Eller serbest (ekrana bakmadan, dokunmadan)</label>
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
        <button class="btn bad ghost" id="sReset">İlerlemeyi sıfırla</button>
      </section>`;
    const g = id => document.getElementById(id);
    g('sMic').onchange = e => {
      S.settings.mic = e.target.checked;
      if (!S.settings.mic) S.settings.hands = false;
      save();
      render();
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
