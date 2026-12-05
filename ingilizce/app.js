// Hızlı konuşma — bildiğin İngilizce cümleleri hızlı ve kolay çıkarmak.
// Cümle gelir, söylersin; mikrofon dinler: yeşilse geçer, kırmızıysa doğrusunu dinleyip tekrar söylersin.
// Sayfalar: ana sayfa (konu seç, kaldığın yer) · #tur (alıştırma) · #k/<konu> (aşamalar, cümleler)
//           #nasil (kullanım) · #devam (başka cihazda devam) · #ayar · #al=<kod> (ilerlemeyi bu cihaza al)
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
  const topicOf = k => FL.TOPICS.find(t => t.key === k) || null;

  // ---------------- kayıt (bu tarayıcıda; başka cihaza #devam bağlantısıyla taşınır)
  function blank(r) {
    r = r || {};
    const f = r.flu || {};
    return {
      v: 1,
      settings: Object.assign({ rate: 0.9, voice: '', mic: true }, r.settings),
      flu: {
        sel: f.sel && topicOf(f.sel.topic) ? f.sel : null,
        hist: (f.hist || []).filter(x => topicOf(x.topic)),
        resume: f.resume && topicOf(f.resume.topic) && Array.isArray(f.resume.ks) ? f.resume : null
      },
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
  const hist = () => S.flu.hist;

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
      if (!this.ok || !text) {
        if (onend) setTimeout(onend, 300);
        return;
      }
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

  // ---------------- ses: dinleme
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
    if (h.startsWith('al=')) return { name: 'import', code: h.slice(3) };
    const [a, b] = h.split('/');
    if (a === 'tur') return { name: 'run' };
    if (a === 'k' && topicOf(b)) return { name: 'topic', key: b };
    if (a === 'nasil') return { name: 'help' };
    if (a === 'devam') return { name: 'transfer' };
    if (a === 'ayar') return { name: 'settings' };
    return { name: 'home' };
  }
  let F = null; // süren tur
  window.addEventListener('hashchange', () => {
    if (route().name !== 'run') {
      F = null;
      MIC.stop();
      if (TTS.ok) speechSynthesis.cancel();
    }
    render();
    window.scrollTo(0, 0);
  });
  function render() {
    const r = route();
    document.body.dataset.view = r.name;
    if (r.name === 'run') return renderRun();
    if (r.name === 'topic') return renderTopic(topicOf(r.key));
    if (r.name === 'help') return renderHelp();
    if (r.name === 'transfer') return renderTransfer();
    if (r.name === 'settings') return renderSettings();
    if (r.name === 'import') return renderImport(r.code);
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
  function newRound(t, p, items, i, res) {
    return {
      topic: t,
      phase: p,
      items: items || FL.round(t, p, rnd, today()),
      i: i || 0,
      res: res || [],
      started: false
    };
  }

  // ---------------- ana sayfa: kaldığın yer + bugün hangi konu
  function renderHome() {
    const r = S.flu.resume;
    const rt = r && topicOf(r.topic);
    const st = S.streak.last >= today() - 1 && S.streak.n > 0 ? S.streak.n : 0;
    const doneToday = hist().filter(x => x.day === today()).length;
    const resume = rt
      ? `<section class="card resume">
          <p class="muted small">Kaldığın yer</p>
          <p class="resume-t"><span aria-hidden="true">${rt.emoji}</span> <b>${esc(rt.title)}</b> · ${r.phase}. aşama · ${r.i + 1}/${r.ks.length}</p>
          <a class="btn big primary glow" href="#tur">Devam et</a>
        </section>`
      : '';
    const cards = FL.TOPICS.map(t => {
      const s = topicState(t);
      const dots = [1, 2, 3, 4]
        .map(p => `<i class="${p < s.sug ? 'on' : p === s.sug && s.rounds ? 'cur' : ''}"></i>`)
        .join('');
      const meta = s.rounds
        ? `${s.sug}. aşama${s.last && s.last.lat != null ? ` · son ${secs(s.last.lat)}` : ''}`
        : 'Yeni';
      const isSel = !rt && S.flu.sel && S.flu.sel.topic === t.key;
      return `<a class="tcard ${isSel ? 'sel' : ''}" href="#k/${t.key}">
          <span class="tcard-e" aria-hidden="true">${t.emoji}</span>
          <span class="tcard-t">${esc(t.title)}</span>
          <span class="dots4" aria-label="${s.sug}. aşamada">${dots}</span>
          <span class="tcard-m">${meta}</span>
        </a>`;
    }).join('');
    $app.innerHTML = `
      <header class="top"><h1>Hızlı konuşma</h1><a class="btn icon" href="#ayar" aria-label="Ayarlar">⚙</a></header>
      <p class="muted lead">Bildiğin İngilizce cümleleri hızlı ve kolay çıkarmak için. Cümle gelir, sen söylersin: yeşilse geçer, kırmızıysa doğrusunu dinleyip tekrar söylersin.</p>
      ${resume}
      <h2>${rt ? 'Ya da bugün başka bir konu' : 'Bugün hangi konu?'}</h2>
      <div class="tgrid">${cards}</div>
      <p class="muted small center">${doneToday ? `Bugün ${doneToday} tur · ` : ''}${st ? `🔥 ${st} gün üst üste · ` : ''}Günde 1–2 tur, 3–4 dakika yeter.</p>
      ${micOn() ? '' : `<p class="muted small center">${MIC.ok ? '🎤 Mikrofonla kontrol kapalı · <a href="#ayar">Aç</a>' : 'Bu tarayıcı konuşmayı tanımıyor; telefonda Chrome ya da Safari tanır.'}</p>`}
      <nav class="foot" aria-label="Diğer"><a href="#nasil">Nasıl kullanılır</a><a href="#devam">Başka cihazda devam et</a><a href="#ayar">Ayarlar</a></nav>`;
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
      <header class="top"><a class="btn ghost" href="#">← Konular</a></header>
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
      F && F.i < F.items.length
        ? { topic: F.topic.key, phase: F.phase, i: F.i, ks: F.items.map(x => x.k), res: F.res }
        : null;
    save();
  }

  function renderRun() {
    if (!F) {
      const r = S.flu.resume;
      const t = r && topicOf(r.topic);
      if (t) {
        const items = r.ks.map(k => FL.itemAt(t, r.phase, k));
        if (items.every(Boolean) && r.i < items.length) F = newRound(t, r.phase, items, r.i, r.res);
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
      listening: false,
      seq: (F.seq || 0) + 1
    });
    const seq = F.seq;
    const alive = () => F && F.seq === seq;
    draw();
    if (F.phase === 1) TTS.say(it.show, false, () => alive() && cue());
    else if (F.phase === 2) {
      const t = performance.now();
      TTS.say(it.show, false, () => {
        if (!alive()) return;
        const left = Math.max(500, FL.showMs(it.show) - (performance.now() - t));
        setTimeout(() => alive() && F.stage === 'show' && cue(), left);
      });
    } else setTimeout(() => alive() && cue(), 400);
  }

  // İpucu bitti: süre başlar; mikrofon açıksa dinlemeye geçer.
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
        if (F.firstOk == null) F.firstOk = F.ok;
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
    if (F.ok) return setTimeout(() => F && F.seq === seq && next(), F.tries > 1 ? 1200 : 900);
    TTS.say(it.target, false, () => {
      if (F && F.seq === seq && F.stage === 'result' && micOn() && F.tries < 3) listen();
    });
  }

  // İstatistikte ilk denemede yeşil olan sayılır; sonradan yeşile dönen "yardımlı" kaydedilir.
  function next(markOk) {
    const ok = markOk != null ? markOk : !!F.firstOk;
    F.res.push({ ok: ok && !F.help, lat: F.help ? null : F.lat });
    MIC.stop();
    F.i++;
    if (F.i >= F.items.length) return finish();
    saveResume();
    start();
  }

  function finish() {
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
  }

  function renderEnd() {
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
          <a class="btn ghost" href="#">Başka konu</a>
        </div>
      </section>`;
    $app.querySelector('[data-e="again"]').onclick = () => begin(t.key, p);
    const u = $app.querySelector('[data-e="up"]');
    if (u) u.onclick = () => begin(t.key, e.sug);
  }

  function draw() {
    const P = FL.PHASES[F.phase - 1];
    const it = F.items[F.i];
    const res = F.stage === 'result';
    const selfCheck = res && F.ok == null; // mikrofonsuz: kendin işaretle
    let stage;
    if (res)
      stage = `${F.phase >= 3 ? `<p class="flu-cue">${esc(F.phase === 3 ? it.tr : it.show)}${F.phase === 4 ? ` <span class="tag">${esc(it.cmd)}</span>` : ''}</p>` : ''}
        <p class="flu-text ${F.ok ? 'ok' : ''}">${esc(it.target)}</p>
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
      stage = `<p class="flu-text flu-in">${esc(it.tr)}</p><p class="muted small">İngilizce söyle</p>`;
    else
      stage = `<p class="flu-text flu-in">${esc(it.show)}</p><p class="flu-cmd flu-in"><span class="tag big-tag">${esc(it.cmd)}</span></p><p class="muted small">Değiştirip söyle</p>`;
    const sound =
      res || F.phase === 1
        ? `<div class="actions center">${play(it.target)}${play(it.target, true)}</div>`
        : '';
    const status = F.listening
      ? `<p class="listen-now">🎙 ${res ? 'Şimdi tekrar söyle…' : 'Dinliyorum…'}</p>`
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
    const pct = Math.round((F.i / F.items.length) * 100);
    $app.innerHTML = `
      <header class="top flu-top"><a class="btn ghost" href="#" aria-label="Turu bırak; kaldığın yerden devam edebilirsin">✕</a>
        <span class="muted small">${F.topic.emoji} ${esc(F.topic.title)} · ${P.n}. ${P.name} · ${F.i + 1}/${F.items.length}</span></header>
      <div class="prog" aria-hidden="true"><i style="width:${pct}%"></i></div>
      <section class="flu-stage" aria-live="polite">${stage}${status}${sound}</section>
      <div class="flu-actions">${bar}</div>`;
    const q = a => $app.querySelector(`[data-fx="${a}"]`);
    const on = (a, f) => q(a) && (q(a).onclick = f);
    on('next', () => next());
    on('skip', () => {
      F.help = true;
      next(false);
    });
    on('yes', () => next(true));
    on('no', () => next(false));
    on('mic', () => listen());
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

  // ---------------- nasıl kullanılır
  function renderHelp() {
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Konular</a></header>
      <h1>Nasıl kullanılır</h1>
      <section class="card help">
        <ol>
          <li><b>Bir konu seç.</b> Tanışma, yemek, seyahat, iş… Önerilen aşamadan başlar.</li>
          <li><b>Cümle gelir, sesli söyle.</b> Mikrofon dinler: <span class="w-ok">yeşil ✓</span> ise kendiliğinden geçer; <span class="w-miss">kırmızı ✗</span> ise doğrusunu dinler, tekrar söylersin.</li>
          <li><b>Takılırsan ↺ Geri getir.</b> Cümleyi yeniden gösterir; ceza yok, yalnız “yardımlı” sayılır. ▶ ve 🐢 ile telaffuzu istediğin kadar dinle.</li>
          <li><b>Günde 1–2 tur yeter</b> (12 cümle, 3–4 dakika). Her gün az, tek seferde çoktan iyidir.</li>
          <li><b>Yarıda bırakabilirsin.</b> Kaldığın yer her cümleden sonra kaydedilir; ana sayfada “Devam et” çıkar.</li>
        </ol>
      </section>
      <h2>Dört aşama</h2>
      <table class="hist"><tbody>
        ${FL.PHASES.map(p => `<tr><td><b>${p.n} · ${p.name}</b></td><td>${p.how}</td></tr>`).join('')}
      </tbody></table>
      <p class="muted small">Bir aşamada son tur en az %80 doğru ve aynı aşamadaki ilk turundan belirgin hızlıysa bir üst aşama önerilir. Hız: cümle bittikten sonra söylemeye başlayana kadar geçen süre.</p>
      <h2>Telefonda</h2>
      <p class="muted">Chrome ya da Safari kullan. İlk seferde mikrofon izni sorulur; kontrol için internet gerekir. Mikrofon yoksa söyleyip “Söyledim”e basarsın, doğru mu kendin işaretlersin.</p>
      <h2>Neden böyle?</h2>
      <p class="muted">Anlamak ile hızlıca söyleyebilmek ayrı becerilerdir. İkincisi, bildiğin cümleyi sık, kısa ve zorlanarak bellekten çıkarmakla gelişir. Kanıtlar: <a href="https://github.com/yucelgencler/brain/blob/main/ingilizce/KANIT.md" target="_blank" rel="noopener">KANIT.md</a></p>`;
  }

  // ---------------- başka cihazda devam
  const transferLink = () =>
    location.origin +
    location.pathname +
    '#al=' +
    FL.pack({ sel: S.flu.sel, hist: hist(), resume: S.flu.resume, streak: S.streak });

  function renderTransfer() {
    const link = transferLink();
    const r = S.flu.resume;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Konular</a></header>
      <h1>Başka cihazda devam et</h1>
      <p class="muted">İlerlemen bu tarayıcıda saklanıyor. Başka bir tarayıcıda ya da telefonda devam etmek için bu bağlantıyı orada aç; örneğin kendine mesajla gönder.</p>
      <section class="card form">
        <p class="small"><b>Bağlantıda:</b> ${hist().length} tur${r ? `, kaldığın yer (${esc(topicOf(r.topic).title)} · ${r.phase}. aşama · ${r.i + 1}/${r.ks.length})` : ''}. Yalnız alıştırma ilerlemen var; kişisel bilgi yok.</p>
        <textarea rows="3" readonly id="tLink">${esc(link)}</textarea>
        <div class="actions">
          <button class="btn primary" data-t="copy">Bağlantıyı kopyala</button>
          ${navigator.share ? '<button class="btn" data-t="share">Paylaş</button>' : ''}
        </div>
      </section>
      <p class="muted small">Bağlantıyı açtığın yerde önce sorulur; kabul edersen oradaki ilerlemeyle birleştirilir ve kaldığın yer buradaki olur. Bağlantı şu anki ilerlemeyi taşır; sonra yeniden taşımak istersen yeni bağlantı al.</p>`;
    $app.querySelector('[data-t="copy"]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(link);
        toast('Kopyalandı. Diğer cihazda aç.');
      } catch (e) {
        const ta = document.getElementById('tLink');
        ta.focus();
        ta.select();
        toast('Seçildi; kopyalayıp gönder.');
      }
    };
    const sh = $app.querySelector('[data-t="share"]');
    if (sh)
      sh.onclick = () =>
        navigator.share({ title: 'Hızlı konuşma: kaldığım yer', url: link }).catch(() => {});
  }

  function renderImport(code) {
    const st = FL.unpack(code);
    if (!st) {
      $app.innerHTML = `<header class="top"><a class="btn ghost" href="#">← Konular</a></header>
        <h1>Bağlantı okunamadı</h1><p class="muted">Bağlantı eksik kopyalanmış olabilir. Diğer cihazda “Başka cihazda devam et”ten yeniden al.</p>`;
      return;
    }
    const r = st.resume;
    $app.innerHTML = `
      <header class="top"><a class="btn ghost" href="#">← Vazgeç</a></header>
      <h1>İlerlemeyi bu cihaza al</h1>
      <section class="card">
        <p>Bağlantıda <b>${st.hist.length} tur</b>${r ? ` ve kaldığın yer: <b>${esc(topicOf(r.topic).title)} · ${r.phase}. aşama · ${r.i + 1}/${r.ks.length}</b>` : ''} var.</p>
        <p class="muted small">Buradaki ${hist().length} turla birleştirilir; kaldığın yer bağlantıdaki olur.</p>
        <div class="actions center"><button class="btn big primary glow" data-i="yes">Al ve devam et</button></div>
      </section>`;
    $app.querySelector('[data-i="yes"]').onclick = () => {
      S.flu.hist = FL.mergeHist(hist(), st.hist);
      if (st.resume) S.flu.resume = st.resume;
      if (st.sel) S.flu.sel = st.sel;
      if (st.streak && st.streak.last >= S.streak.last) S.streak = st.streak;
      save();
      toast('İlerleme alındı.');
      F = null;
      location.replace(S.flu.resume ? '#tur' : '#');
    };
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
        <p class="muted small">${MIC.ok ? 'Konuşma tanımayı tarayıcı yapar; Chrome’da ses Google’ın sunucusuna gider. Kapalıyken söyleyip “Söyledim”e basarsın.' : 'Bu tarayıcı konuşmayı tanımıyor (telefonda Chrome ya da Safari tanır).'}</p>
        <label>Ses
          <select id="sVoice">${vs.length ? vs.map(v => `<option value="${esc(v.voiceURI)}" ${cur && cur.voiceURI === v.voiceURI ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('') : '<option>Bu tarayıcıda İngilizce ses yok</option>'}</select>
        </label>
        <label>Konuşma hızı
          <select id="sRate">${opt(0.75, 'Yavaş', S.settings.rate)}${opt(0.9, 'Normal', S.settings.rate)}${opt(1.05, 'Doğal', S.settings.rate)}</select>
        </label>
        <button class="btn" id="sTry">▶ Dene</button>
      </section>
      <section class="card form">
        <p class="muted small">İlerlemeni başka cihaza taşı: <a href="#devam">Başka cihazda devam et</a></p>
        <button class="btn bad ghost" id="sReset">İlerlemeyi sıfırla</button>
      </section>`;
    const g = id => document.getElementById(id);
    g('sMic').onchange = e => {
      S.settings.mic = e.target.checked;
      save();
    };
    g('sVoice').onchange = e => {
      S.settings.voice = e.target.value;
      save();
      TTS.say('Could I have a cup of tea, please?');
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
    'serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost')
  )
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();
