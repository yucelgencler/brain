// Konuşma koçu — TUR DENETLEYİCİSİ (platformdan bağımsız).
// Bir turun akışı (antrenman, odaklı çalışma, seviye testi): sıradaki cümle, okuma, bip, dinleme,
// değerlendirme, kademeli ipucu, sesli komut, tekrar, merdiven, seviye testi bölümleri, kayıt.
// Kendisi ses çalmaz, dinlemez, beklemez: ETKİ üretir; platform (iPhone / web) etkiyi yapar ve sonucunu
// OLAY olarak geri verir. Böylece aynı akış her platformda çalışır ve Node'da sahte saatle test edilir.
//
// Etkiler (platform yapar):
//   { t:'say', id, text, lang:'en'|'tr' }          → bitince { t:'said', id }
//   { t:'listen', id, lang:'en-US'|'tr-TR', expect } → { t:'ready', id } (mikrofon gerçekten açıldı)
//                                                     { t:'speech', id } (konuşma başladı; süre ölçümü)
//                                                     { t:'heard', id, alts:[...] } | { t:'silence', id } | { t:'error', id, err }
//   { t:'stopListen' } { t:'stopSay' }
//   { t:'wait', id, ms }                             → { t:'time', id }
//   { t:'tone', kind:'go'|'ok'|'bad' }
//   { t:'save' } { t:'log', e } { t:'awake', on } { t:'end' }
// Kullanıcı: { t:'tap', b } — b: back | fix | skip | mic | said | yes | no | next | pause | resume
// Görünüm: ctl.view() → ekranın çizilmesi için her şey (başlık, cümle, ipucu, durum, düğmeler, sonuç).
(function (root, factory) {
  if (typeof module === 'object' && module.exports)
    module.exports = factory(require('./srs.js'), require('./akicilik.js'), require('./koc.js'));
  else root.YI_TUR = factory(root.YI_SRS, root.YI_FLU, root.YI_COACH);
})(this, function (R, FL, CO) {
  'use strict';

  const GRAM = FL.GRAM;
  const STRUCT = {};
  GRAM.STRUCTS.forEach(x => (STRUCT[x.g] = x));
  const LEN = { 5: 8, 10: 14, 15: 20 }; // dakika → cümle
  const KIND_NAME = { cevap: '💬 Cevap ver', anla: '🎧 Anla', ei: '🎧 Tekrar et' };
  const TITLE = { flow: '', coach: '', focus: '', place: '🧭 Seviye ölçümü' };
  const CAT = {};
  FL.CATALOG.forEach(c => (CAT[c.id] = c));
  const OLAY = {};
  FL.TOPICS.forEach(t => (OLAY[t.key] = t.key === 'core' ? '' : `${t.emoji} ${t.title}`));

  // ---------------- tur kurma
  function qaItem(id) {
    const x = FL.itemFor(id, 1);
    const ans = x && R.shortAnswers(x.target);
    return ans && Object.assign(x, { kind: 'cevap', p: 1, answers: ans });
  }
  function anlaItem(it) {
    const x = FL.itemFor(it.base, 1);
    return x && Object.assign(x, { kind: 'anla', p: 1, g: it.g, f: it.f, who: it.who });
  }
  function imitateItems(rnd) {
    return GRAM.IMITATE.map(opts => opts[Math.floor(rnd() * opts.length)]).map((en, i) => ({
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
  // Seviye testi: bir yapıdan olumlu, olumsuz, soru (havuzdan rastgele; biri he/she ile)
  function placeItems(st, rnd) {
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
  // Turun soruları. mode: 'coach' (bugünkü antrenman) | 'focus' (odaklı: kind = hard / slow / words / g:…) | 'place'
  function plan(o) {
    const S = o.state,
      rnd = o.rnd || Math.random,
      today = o.today;
    if (o.mode === 'place') {
      const pst = CO.placeStart(GRAM.STRUCTS.map(x => ({ g: x.g, cefr: x.cefr })));
      const warm = R.shuffle(GRAM.WARM, rnd)
        .slice(0, 3)
        .map(en => FL.CATALOG.find(c => c.en === en))
        .filter(Boolean)
        .map(c => Object.assign(FL.itemFor(c.id, 1), { warm: true }));
      return { items: warm.concat(placeItems(pst, rnd)), pst };
    }
    const size = LEN[S.settings.len] || 14;
    const raw =
      o.mode === 'focus'
        ? CO.focusSession(S.coach, FL.CATALOG, o.kind, size, rnd)
        : CO.buildSession(S.coach, FL.CATALOG, today, size, rnd);
    const items = raw.map((x, n) => FL.itemFor(x.id, x.p, today + n)).filter(Boolean);
    if (o.mode === 'coach' && items.length >= 4) {
      // Yaklaşık dörtte biri: İngilizce soruya kısa cevap, aralara dağıtılmış
      const qa = CO.qaPick(
        S.coach,
        FL.CATALOG,
        Math.round(items.length / 4),
        today,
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
    return { items, pst: null };
  }

  // ---------------- kademeli ipucu (Finley vd. 2011): takılınan yerden, azalan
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

  // ---------------- sesli komutlar (dokunmadan): hedef cümle aynı kelimeyi içeriyorsa komut sayılmaz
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

  // ---------------- cevap değerlendirme (saf)
  // Dönen: { heard, ok, kind:'meaning'|'answer'|'match', cut:'head'|'tail'|null }
  function evaluate(it, alts, mode, phase) {
    if (it.kind === 'anla') {
      const mr = R.trMeaning(alts, it.tr);
      return { heard: { said: mr.said, score: mr.score, words: [] }, ok: mr.ok, cut: null };
    }
    if (it.kind === 'cevap') {
      const h = it.answers.map(t => R.best(alts, t)).reduce((a, b) => (b.score > a.score ? b : a));
      return { heard: h, ok: h.score >= 0.8, cut: null };
    }
    const targets = [it.target].concat(it.alt || []);
    const heard = (phase === 3 ? targets.concat(targets.flatMap(R.genderAlts)) : targets)
      .map(t => R.best(alts, t))
      .reduce((a, b) => (b.score > a.score ? b : a));
    const ok = heard.score >= 0.8 || (mode === 'place' && R.looseOk(alts, it.target));
    const hw = heard.words;
    const k = hw.findIndex(w => !w.ok);
    const k0 = hw.findIndex(w => w.ok);
    const tail = k >= 1 && hw.slice(k).every(w => !w.ok);
    const head = k0 >= 1 && k0 <= 2 && hw.slice(k0).every(w => w.ok);
    return { heard, ok, cut: ok ? null : head ? 'head' : tail ? 'tail' : null };
  }

  // ---------------- denetleyici
  // Akış: sıradaki cümleyi koç seçer (CO.nextItem); kuyruk hiç bitmez.
  function pickOne(S, today, recent, n, rnd) {
    const nx = CO.nextItem(S.coach, FL.CATALOG, today, recent, n, rnd, en => !!R.shortAnswers(en));
    if (nx.kind === 'cevap') return qaItem(nx.id) || FL.itemFor(nx.id, 3);
    return FL.itemFor(nx.id, nx.p, today + n);
  }

  // o: { state (S: {coach, settings, streak}), mode ('flow' varsayılan | 'focus' | 'place'), items, pst, today, rnd, now }
  function create(o) {
    const S = o.state;
    const now = o.now || (() => Date.now());
    const rnd = o.rnd || Math.random;
    const today = o.today;
    const flow = !o.mode || o.mode === 'flow';
    const F = {
      mode: o.mode || 'flow',
      items: o.items || [],
      count: 0, // akışta kaçıncı cümle
      recent: [],
      i: 0,
      res: [],
      log: [],
      seq: 0,
      paused: false,
      pst: o.pst || null,
      pres: [],
      warm: [],
      anla: [],
      ei: [],
      end: null,
      stage: 'show'
    };
    const micOn = () => S.settings.mic !== false;
    const hands = () => !!S.settings.hands && micOn();
    const speedOn = () => micOn() && !!S.settings.speed;
    let out = [];
    const K = new Map();
    let nid = 0;
    const emit = e => out.push(e);
    const say = (text, lang, then) => {
      const id = ++nid;
      if (then) K.set(id, { seq: F.seq, fn: then });
      emit({ t: 'say', id, text, lang: lang || 'en' });
    };
    const wait = (ms, then) => {
      const id = ++nid;
      K.set(id, { seq: F.seq, fn: then });
      emit({ t: 'wait', id, ms });
    };
    const cont = id => {
      const k = K.get(id);
      K.delete(id);
      if (k && k.seq === F.seq) k.fn();
    };
    const it = () => F.items[F.i];
    const ph = () => it().p || F.phase;
    const fill = () => {
      if (flow && F.i >= F.items.length) F.items.push(pickOne(S, today, F.recent, F.count, rnd));
    };

    function startItem() {
      fill();
      const x = it();
      if (x.p) F.phase = x.p;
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
        ready: false,
        quiet: 0,
        lid: 0,
        seq: F.seq + 1
      });
      if (F.paused) return;
      if (hands()) emit({ t: 'awake', on: true });
      if (x.kind) return say(x.target, 'en', cue);
      if (F.phase === 1) return say(x.show, 'en', cue);
      if (F.phase === 2) {
        const t = now();
        return say(x.show, 'en', () =>
          wait(Math.max(500, FL.showMs(x.show) - (now() - t)), () => F.stage === 'show' && cue())
        );
      }
      if (hands()) {
        if (F.phase === 3) return say(x.tr, 'tr', cue);
        return say(x.show, 'en', () => say(x.cmd, 'tr', cue));
      }
      wait(400, cue);
    }

    function cue() {
      F.t0 = now();
      F.stage = F.phase === 2 ? 'hidden' : 'wait';
      if (micOn()) listen();
    }

    function listen() {
      const x = it();
      const id = ++nid;
      F.lid = id;
      F.listening = true;
      F.ready = false;
      F.msg = '';
      const lang = x.kind === 'anla' ? 'tr-TR' : 'en-US';
      const expect = (x.kind === 'anla' ? [] : x.kind === 'cevap' ? x.answers : [x.target])
        .concat(x.alt || [])
        .flatMap(t => (ph() === 3 ? [t].concat(R.genderAlts(t)) : [t]));
      emit({ t: 'listen', id, lang, expect });
    }

    function onListen(ev) {
      if (ev.id !== F.lid) return; // eski dinlemenin geç gelen sonucu
      if (ev.t === 'ready') {
        if (!F.listening || F.ready) return;
        F.ready = true;
        return emit({ t: 'tone', kind: 'go' }); // bipten sonra konuş
      }
      if (ev.t === 'speech') {
        if (F.lat == null && F.t0) F.lat = now() - F.t0;
        return;
      }
      F.listening = false;
      F.lid = 0;
      if (ev.t === 'silence' || ev.t === 'error') {
        const silent = ev.t === 'silence';
        if (silent && F.mode === 'place' && !F.paused) {
          F.help = true;
          F.ok = false;
          F.stage = 'result';
          F.msg = 'Cevap gelmedi; sıradakine geçiyorum.';
          return wait(2200, () => next(false));
        }
        if (silent && hands() && !F.paused) {
          F.quiet++;
          if (F.quiet < 2) return listen();
          F.help = true;
          emit({ t: 'tone', kind: 'bad' });
          return wait(600, () => next(false));
        }
        F.msg = silent ? 'Ses gelmedi. 🎤 ile tekrar dene.' : 'Olmadı, bir daha dene.';
        return;
      }
      // duyuldu
      const x = it();
      const alts = ev.alts || [];
      const cmd = voiceCommand(alts, x);
      if (cmd) return runCommand(cmd);
      const r = evaluate(x, alts, F.mode, ph());
      F.heard = r.heard;
      F.ok = r.ok;
      if (r.cut && !F.cutOnce) {
        // Yarım / başı kesik cevap: bir kez, deneme sayılmadan yeniden dinle
        F.cutOnce = true;
        F.msg =
          r.cut === 'head'
            ? 'Başını duyamadım; bip sesinden sonra baştan söyle.'
            : 'Cümlenin sonunu duyamadım; tamamını söyle.';
        return wait(700, listen);
      }
      F.lastHeard = x.kind === 'anla' ? r.heard.said : alts[0] || '';
      F.lastScore = Math.round(r.heard.score * 100) / 100;
      F.tries++;
      if (F.firstOk == null) {
        F.firstOk = F.ok;
        F.firstHeard = F.ok ? null : F.lastHeard;
        F.firstMiss =
          !x.kind && r.heard.score >= 0.5 ? r.heard.words.filter(w => !w.ok).map(w => w.w) : [];
      }
      reveal();
    }

    function runCommand(cmd) {
      const x = it();
      const p = ph();
      F.listening = false;
      if (cmd === 'repeat') {
        F.msg = '';
        const text = x.kind ? x.target : p === 3 ? x.tr : x.show;
        return say(text, !x.kind && p === 3 ? 'tr' : 'en', () => micOn() && listen());
      }
      if (cmd === 'skip' || F.mode === 'place' || x.kind) {
        F.help = true;
        F.ok = false;
        if (F.firstOk == null) F.firstOk = false;
        if (cmd === 'skip' && F.mode !== 'place') return next(false);
        F.stage = 'result';
        F.heard = null;
        return sayThenNext(
          x.kind === 'anla' ? x.tr : x.target,
          x.kind === 'anla' ? 'tr' : 'en',
          1500
        );
      }
      if (p >= 3 && F.hintLv < 2) return giveHint();
      F.help = true;
      F.ok = false;
      if (F.firstOk == null) F.firstOk = false;
      F.stage = 'result';
      F.heard = null;
      say(x.target, 'en', () => micOn() && listen());
    }

    // Doğrusunu söyle; okuma bitince bekle (ekranda en az 4,5 sn), sonra sıradaki
    function sayThenNext(text, lang, after) {
      let done = false;
      const t0 = now();
      const go = () => {
        if (done) return;
        done = true;
        wait(Math.max(after, 4500 - (now() - t0)), () => next());
      };
      wait(400, () => {
        say(text, lang, go);
        wait(7000, go);
      });
    }

    function giveHint() {
      const x = it();
      F.hintLv++;
      const h = hintFor(x.target, F.hintLv, F.heard, (x.base || '').length + F.i);
      F.hint = h.text;
      F.help = true;
      F.stage = 'hint';
      F.msg = F.heard && F.heard.said ? `Duyduğum: “${F.heard.said}”` : '';
      const go = () => micOn() && listen();
      if (h.say) say(h.say, 'en', go);
      else go();
    }

    function reveal() {
      const x = it();
      const p = ph();
      if (
        !F.ok &&
        !x.kind &&
        F.mode !== 'place' &&
        p >= 3 &&
        micOn() &&
        F.tries < 3 &&
        F.hintLv < 2
      ) {
        if (hands()) emit({ t: 'tone', kind: 'bad' });
        return giveHint();
      }
      F.stage = 'result';
      if (hands()) emit({ t: 'tone', kind: F.ok ? 'ok' : 'bad' });
      if (F.ok) return wait(F.tries > 1 ? 1200 : 900, () => next());
      if (x.kind) {
        if (x.kind === 'anla') return sayThenNext(x.tr, 'tr', 2500);
        if (x.kind === 'cevap') return sayThenNext(`${x.answers[0]} ${x.answers[1]}`, 'en', 2000);
        return sayThenNext(x.target, 'en', 2000);
      }
      if (F.mode === 'place') return sayThenNext(x.target, 'en', 2000);
      wait(hands() ? 350 : 0, () =>
        say(x.target, 'en', () => {
          if (F.stage !== 'result' || F.paused) return;
          if (micOn() && F.tries < 3) listen();
          else if (hands()) wait(700, () => next());
        })
      );
    }

    function next(markOk) {
      const x = it();
      const ok = markOk != null ? markOk : !!F.firstOk;
      const good = ok && !F.help;
      F.res.push({ ok: good, lat: F.help ? null : F.lat });
      const r = record(x, good);
      emit({
        t: 'log',
        e: {
          k: 'cevap',
          mode: F.mode,
          id: x.base,
          p: x.p || F.phase,
          kind: x.kind || null,
          target: x.target,
          retry: x.retry ? x.rep || 1 : 0,
          ladder: !!x.ladder,
          warm: !!x.warm,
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
          hint: F.hintLv,
          st: r ? [r.before, r.after] : null
        }
      });
      if (F.mode !== 'place' && !x.kind) reinforce(x, good, r);
      if (x.base) F.recent.push(x.base);
      F.count++;
      // Akışta: söyleyemediğin cümle hemen İngilizce dinlenir, anlamını söylersin (anlıyor mu?) — destek
      if (flow && !good && !x.kind && !x.retry && x.base && F.tries > 0 && !F.fixed) {
        const a = anlaItem(x);
        if (a) F.items.splice(F.i + 1, 0, a);
      }
      if (flow && F.count % 10 === 0) {
        const lv = CO.maybeLevelUp(S.coach, FL.CATALOG);
        if (lv) emit({ t: 'log', e: { k: 'seviye', yon: lv, level: S.coach.level } });
      }
      if (F.mode === 'place' && !good && !x.warm && !x.kind) {
        const a = anlaItem(x);
        if (a) F.items.splice(F.i + 1, 0, a);
      }
      if (F.listening) emit({ t: 'stopListen' });
      F.listening = false;
      F.i++;
      if (F.mode === 'place') {
        if (x.kind === 'ei') {
          const e = F.ei;
          const twoMiss = e.length >= 2 && !e[e.length - 1].ok && !e[e.length - 2].ok;
          if (F.i >= F.items.length || twoMiss) return finishPlace();
        } else if (F.i >= F.items.length) {
          CO.placeBlock(F.pst, F.pres.slice(-CO.PB));
          F.items.push(...(F.pst.done ? imitateItems(rnd) : placeItems(F.pst, rnd)));
        }
      }
      if (!flow && F.i >= F.items.length) return finishCoach();
      startItem();
    }

    function record(x, good) {
      const m = S.coach;
      if (x.kind === 'ei') {
        F.ei.push({ n: x.n, ok: good });
        return null;
      }
      if (x.kind === 'cevap') {
        CO.qaUpdate(m, x.base, good, today);
        emit({ t: 'save' });
        return null;
      }
      if (x.kind === 'anla') {
        CO.listenUpdate(m, x.base, good, today, x.target);
        F.anla.push({ g: x.g, f: x.f, ok: good });
        emit({ t: 'save' });
        return null;
      }
      if (!x.base || x.retry) return null;
      const lat = F.help ? null : F.lat;
      const r = CO.update(
        m,
        x.base,
        x.p || F.phase,
        {
          ok: good,
          lat,
          missed: good ? [] : F.firstMiss || [],
          mic: micOn(),
          speed: speedOn(),
          text: x.target,
          lvl: x.lvl,
          d: (CAT[x.base] || {}).d,
          learning: !good && (!!x.ladder || (!!F.help && F.ok === true))
        },
        today
      );
      const rec = m.items[x.base];
      if (rec) {
        if (!good && F.firstHeard != null) rec.heard = F.firstHeard;
        else if (good) delete rec.heard;
      }
      F.log.push({
        id: x.base,
        before: r.before,
        after: r.after,
        good,
        missed: good ? [] : F.firstMiss || []
      });
      if (F.mode === 'place' && x.warm) {
        if (good && lat != null && micOn()) F.warm.push(lat);
        if (F.items.slice(F.i + 1).every(y => !y.warm) && F.warm.length >= 2)
          m.base = Math.round(FL.median(F.warm));
      } else if (F.mode === 'place') {
        const fast = good && (speedOn() ? lat != null && lat <= CO.fastMs(m) : true);
        F.pres.push({ ok: good, fast, f: x.f, who: x.who });
      }
      if (flow) {
        const d = (m.days = m.days || {});
        const t = (d[today] = d[today] || { n: 0, ok: 0, up: 0 });
        t.n++;
        if (good) t.ok++;
        if (r.after > r.before) t.up++;
        S.streak = R.streak(S.streak || { last: -1, n: 0 }, today);
      }
      emit({ t: 'save' });
      return r;
    }

    // Tur içi: takılınan cümle bir kez daha (3 sonra); sıfırdan başlayan için Isın → Hatırla → Çıkar merdiveni
    function reinforce(x, good, r) {
      const rep = x.rep || 0;
      if (!x.base || rep >= 1) return;
      if (!good) {
        F.items.splice(
          Math.min(F.i + 4, F.items.length),
          0,
          Object.assign({}, x, { retry: true, rep: 1 })
        );
        return;
      }
      const p = x.p || F.phase;
      const ladder = phase => {
        const y = FL.itemFor(x.base, phase, F.i);
        if (y)
          F.items.splice(Math.min(F.i + 4, F.items.length), 0, Object.assign(y, { ladder: true }));
      };
      if (!x.retry && r && r.before === 0 && p === 1) ladder(2);
      else if (x.ladder && r && p === 2 && r.after === 2) ladder(3);
    }

    function finishCoach() {
      const m = S.coach;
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
      const lvlUp = CO.maybeLevelUp(m, FL.CATALOG);
      m.sessions.push({ day: today, n, ok, lat: lat == null ? null : Math.round(lat), up, down });
      if (m.sessions.length > 200) m.sessions.shift();
      S.streak = R.streak(S.streak || { last: -1, n: 0 }, today);
      const hardSoon = CO.insights(m, FL.CATALOG).hard.length;
      F.end = { kind: 'coach', n, ok, lat, up, down, words, lvlUp, hardSoon, level: m.level };
      F.stage = 'end';
      emit({
        t: 'log',
        e: { k: 'tur-sonu', n, ok, level: m.level, theta: Math.round(m.theta * 100) / 100 }
      });
      emit({ t: 'save' });
      emit({ t: 'awake', on: false });
      if (hands())
        say(
          `Antrenman bitti. ${n} cümleden ${ok} tanesi ilk seferde doğru. ${up} cümle bir basamak çıktı.${lvlUp > 0 ? ` Tebrikler, ${m.level}. seviyeye geçtin.` : lvlUp < 0 ? ` Bir süre ${m.level}. seviyede pekiştireceğiz.` : ''}`,
          'tr'
        );
      emit({ t: 'end' });
    }

    function finishPlace() {
      const m = S.coach;
      m.level = Math.max(1, F.pst.result);
      m.placed = true;
      m.cefr = F.pst.cefr;
      const eiMax = Math.max(0, ...F.ei.filter(x => x.ok).map(x => x.n));
      m.ei = { max: eiMax, day: today };
      // Testte takılınan cümleler ilk antrenmanda öne gelsin
      for (const x of F.log) if (!x.good && m.items[x.id]) m.items[x.id].due = today;
      F.end = {
        kind: 'place',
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
      emit({
        t: 'log',
        e: {
          k: 'seviye-testi',
          result: F.pst.result,
          cefr: F.pst.cefr,
          base: m.base,
          blocks: F.pst.blocks,
          ei: F.ei,
          anla: F.anla
        }
      });
      emit({ t: 'save' });
      emit({ t: 'awake', on: false });
      if (hands())
        say(
          F.end.lvl
            ? `Seviye testi bitti. Tahmini seviyen ${cefrText(F.end.cefr)}.`
            : 'Seviye testi bitti. Sıfırdan, dinleyip tekrar ederek başlıyoruz.',
          'tr'
        );
      emit({ t: 'end' });
    }

    // ---------------- kullanıcı düğmeleri
    function tap(b) {
      const x = it();
      if (!x || F.stage === 'end') return;
      if (b === 'pause') {
        F.paused = true;
        F.seq++;
        F.listening = false;
        F.msg = 'Duraklatıldı';
        emit({ t: 'stopListen' });
        emit({ t: 'stopSay' });
        return;
      }
      if (b === 'resume') {
        F.paused = false;
        return startItem();
      }
      if (b === 'next') return next();
      if (b === 'skip') {
        F.help = true;
        return next(false);
      }
      if (b === 'yes') return next(true);
      if (b === 'no') return next(false);
      if (b === 'mic') return F.listening ? null : listen();
      if (b === 'said') {
        // Mikrofonsuz: söyledim → doğrusu görünür, kendin işaretle
        F.stage = 'result';
        F.ok = null;
        return say(x.target, 'en');
      }
      if (b === 'fix') {
        // Konuşma tanıma yanlış duyduysa: doğru sayılır
        F.seq++;
        if (F.listening) emit({ t: 'stopListen' });
        F.listening = false;
        Object.assign(F, {
          ok: true,
          firstOk: true,
          firstMiss: [],
          firstHeard: null,
          help: false,
          fixed: true,
          msg: 'Doğru sayıldı.'
        });
        F.stage = 'result';
        return wait(700, () => next(true));
      }
      if (b === 'back') {
        if (F.mode === 'place') {
          // Bilmiyorum: doğrusu gösterilir, sıradakine
          F.seq++;
          if (F.listening) emit({ t: 'stopListen' });
          Object.assign(F, {
            help: true,
            ok: false,
            stage: 'result',
            listening: false,
            msg: '',
            heard: null
          });
          if (F.firstOk == null) F.firstOk = false;
          return sayThenNext(
            x.kind === 'anla' ? x.tr : x.target,
            x.kind === 'anla' ? 'tr' : 'en',
            2000
          );
        }
        F.help = true;
        if (F.stage === 'result' && micOn()) return F.listening ? null : listen();
        if (F.listening) emit({ t: 'stopListen' });
        F.seq++;
        F.listening = false;
        if (F.stage === 'result') {
          F.stage = 'wait';
          F.heard = null;
          F.ok = null;
          F.t0 = now();
          return;
        }
        if (F.phase <= 2 || x.kind) {
          F.stage = 'show';
          return say(x.kind ? x.target : x.show, 'en', () => wait(F.phase === 2 ? 800 : 0, cue));
        }
        if (F.hintLv < 2) return giveHint();
        F.stage = 'result';
        F.ok = false;
        return say(x.target, 'en');
      }
    }

    // ---------------- görünüm (ekran çizimi için; platform bağımsız)
    function view() {
      const x = it() || {};
      const res = F.stage === 'result';
      const v = {
        mode: F.mode,
        title: TITLE[F.mode] || '',
        stage: F.stage,
        phase: F.phase,
        kind: x.kind || null,
        progress: F.items.length ? F.i / F.items.length : 1,
        label: '',
        cue: '',
        main: '',
        words: null, // [{w, ok}] sonuçta kelimeler yerinde renkli
        mainClass: '',
        sub: '',
        hint: F.hint,
        status: null, // { kind: 'wait'|'listen'|'msg'|'heard', text }
        buttons: [],
        showBar: F.phase === 2 && F.stage === 'show' && !x.kind,
        showMs: x.show ? FL.showMs(x.show) : 0,
        canPlay: res || F.phase === 1,
        play: x.target || '',
        end: F.end,
        paused: F.paused,
        olay: '',
        today: flow && S.coach.days ? S.coach.days[today] || null : null
      };
      if (F.stage === 'end') return v;
      // başlık
      if (F.mode === 'place') {
        if (x.warm) v.label = `ısınma · ${F.i + 1}/3`;
        else if (x.kind === 'ei') v.label = `tekrar et · ${F.ei.length + 1}/${GRAM.IMITATE.length}`;
        else {
          const name = (STRUCT[x.g] || {}).name || '';
          v.label =
            x.kind === 'anla'
              ? `anlama · ${name}`
              : `${Math.min(F.pst.i + 1, F.pst.order.length)}/${F.pst.order.length} · ${name}`;
        }
      } else if (flow) {
        v.label = KIND_NAME[x.kind] || '';
        v.olay = OLAY[x.t] || '';
        v.progress = null;
      } else {
        const P = FL.PHASES[(F.phase || 1) - 1];
        v.label = `${KIND_NAME[x.kind] || `${P.n}. ${P.name}`} · ${F.i + 1}/${F.items.length}`;
      }
      // içerik
      if (x.kind) {
        if (res) {
          if (x.kind === 'ei' && F.heard) v.words = F.heard.words;
          else v.main = x.show;
          v.mainClass = F.ok ? 'ok' : 'checked';
          v.sub =
            x.kind === 'anla'
              ? x.tr
              : x.kind === 'cevap'
                ? `${x.answers[0]} / ${x.answers[1]}`
                : '';
          if (x.kind === 'cevap') v.cue = x.tr;
        } else if (x.kind === 'cevap') {
          v.main = x.show;
          v.sub = 'İngilizce kısa cevap ver: Yes, … / No, …';
        } else {
          v.main = '🎧';
          v.sub = x.kind === 'anla' ? 'Dinle, Türkçe anlamını söyle' : 'Dinle, aynen tekrar et';
        }
      } else if (res) {
        if (F.phase === 3) v.cue = x.tr;
        if (F.phase === 4) v.cue = `${x.show} · ${x.cmd}`;
        if (F.heard) v.words = F.heard.words;
        else v.main = x.target;
        v.mainClass = F.ok ? 'ok' : F.heard ? 'checked' : '';
        if (F.phase <= 2) v.sub = x.tr;
      } else if (F.phase === 1) {
        v.main = x.show;
        v.sub = F.stage === 'show' ? '' : x.tr;
      } else if (F.phase === 2) {
        v.main = x.show;
        v.mainClass = F.stage === 'show' ? '' : 'gone';
        v.sub = F.stage === 'show' ? '' : 'Şimdi bakmadan söyle';
      } else if (F.phase === 3) {
        v.main = x.tr;
        v.sub = F.hint ? '' : 'İngilizce söyle';
      } else {
        v.cue = x.cmd;
        v.main = x.show;
        v.sub = F.hint ? '' : 'Değiştirip söyle';
      }
      // durum
      if (F.listening)
        v.status = F.ready
          ? { kind: 'listen', text: res ? 'Tekrar söyle…' : 'Dinliyorum…' }
          : { kind: 'wait', text: 'Bip sesinden sonra konuş…' };
      else if (F.msg) v.status = { kind: 'msg', text: F.msg };
      else if (res && F.heard && !F.ok && F.heard.said != null)
        v.status = {
          kind: 'heard',
          text:
            F.tries >= 3
              ? 'Sorun değil; doğrusunu dinle, sonra geç.'
              : `Duyduğum: “${F.heard.said}”`
        };
      // düğmeler
      const B = (id, label, primary) => ({ id, label, primary: !!primary });
      if (hands())
        v.buttons = F.paused
          ? [B('finish', 'Bitir'), B('resume', '▶ Devam', true)]
          : [B('pause', '⏸ Durdur'), B('skip', 'Sonraki →')];
      else if (res && F.ok == null) v.buttons = [B('no', '✗ Değil'), B('yes', '✓ Doğru', true)];
      else if (res)
        v.buttons = [B('back', '↺ Bir daha')].concat(
          F.ok === false && micOn() ? [B('fix', '✓ Doğru söyledim')] : [],
          [B('next', 'Sonraki →', true)]
        );
      else {
        const back = B('back', F.mode === 'place' ? 'Bilmiyorum' : '↺ Geri getir');
        const canSay = F.stage !== 'show';
        v.buttons = [
          back,
          micOn()
            ? F.listening
              ? B('skip', 'Sonraki →')
              : Object.assign(B('mic', '🎤 Söyle', true), { disabled: !canSay })
            : Object.assign(B('said', 'Söyledim', true), { disabled: !canSay })
        ];
      }
      return v;
    }

    function flush() {
      const r = out;
      out = [];
      return r;
    }
    return {
      F,
      start() {
        out = [];
        startItem();
        return flush();
      },
      // Olay: platformdan (said / time / ready / speech / heard / silence / error) ya da kullanıcıdan (tap)
      event(ev) {
        out = [];
        if (ev.t === 'said' || ev.t === 'time') cont(ev.id);
        else if (ev.t === 'tap') tap(ev.b);
        else if (
          ev.t === 'ready' ||
          ev.t === 'speech' ||
          ev.t === 'heard' ||
          ev.t === 'silence' ||
          ev.t === 'error'
        )
          onListen(ev);
        return flush();
      },
      view,
      done: () => F.stage === 'end'
    };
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

  return { plan, create, hintFor, voiceCommand, evaluate, cefrText, LEN, KIND_NAME, STRUCT };
});
