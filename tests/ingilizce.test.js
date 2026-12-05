// Yolda İngilizce testleri. Çalıştırmak için: node tests/ingilizce.test.js
'use strict';
const assert = require('assert');
const D = require('../ingilizce/data.js');
const R = require('../ingilizce/srs.js');
const O = require('../ingilizce/olcum.js');
const Y = require('../ingilizce/yolculuk.js');
const HU = require('../ingilizce/kalip.js');
const FL = require('../ingilizce/akicilik.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('✓ ' + name);
}

const cards = D.SCENES.flatMap(s => s.cards);

test('sahneler ve kartlar eksiksiz', () => {
  assert.ok(D.SCENES.length >= 10);
  const ids = new Set();
  for (const s of D.SCENES) {
    assert.ok(
      D.GROUPS.some(g => g.key === s.group),
      s.key + ' grubu'
    );
    assert.ok(s.cards.some(c => c.who === 'me') && s.cards.some(c => c.who === 'them'), s.key);
    assert.ok(s.role && s.en && s.emoji && s.title, s.key + ' bilgileri');
    for (const c of s.cards) {
      assert.ok(c.en.trim() && c.tr.trim(), c.id);
      assert.ok(!ids.has(c.id), 'tekrarlanan kimlik ' + c.id);
      ids.add(c.id);
      assert.ok(R.words(c.en).length >= 1);
    }
  }
});

test('diyalog satırlarının Türkçesi var', () => {
  for (const s of D.SCENES) {
    assert.ok(s.dialog.length >= 4, s.key);
    for (const l of s.dialog) assert.ok(l.tr, s.key + ': ' + l.en);
    assert.ok(
      s.dialog.some(l => l.card),
      s.key + ' diyalogu kartlara bağlı değil'
    );
  }
});

test('aralıklı tekrar: doğru bildikçe aralık uzar, yanlışta başa döner', () => {
  const t = 100;
  let st = R.meet(undefined, t);
  assert.strictEqual(R.exercise({ who: 'me' }, undefined), 'meet');
  assert.strictEqual(R.exercise({ who: 'me' }, st), 'build');
  assert.strictEqual(R.exercise({ who: 'them' }, st), 'hear');
  assert.strictEqual(R.exercise({ who: 'them' }, { met: true, box: 1 }), 'echo');
  st = R.grade(st, true, t);
  assert.deepStrictEqual([st.box, st.due], [1, 101]);
  assert.strictEqual(R.exercise({ who: 'me' }, st), 'say');
  st = R.grade(st, true, 101);
  assert.deepStrictEqual([st.box, st.due], [2, 104]);
  st = R.grade(st, false, 104);
  assert.deepStrictEqual([st.box, st.due, st.lapses], [0, 104, 1]);
  for (let i = 0; i < 20; i++) st = R.grade(st, true, 200);
  assert.strictEqual(st.box, R.DAYS.length - 1);
});

test('tur planı: vadesi gelenler + sınırlı yeni', () => {
  const states = {};
  states[cards[0].id] = { met: true, box: 2, due: 50 };
  states[cards[1].id] = { met: true, box: 1, due: 10 };
  states[cards[2].id] = { met: true, box: 3, due: 99 };
  const p = R.plan(cards, states, 20, 4);
  assert.deepStrictEqual(p.review, [cards[1].id]);
  assert.strictEqual(p.fresh.length, 4);
  assert.ok(!p.fresh.includes(cards[0].id));
  const p2 = R.plan(cards, states, 60, 0);
  assert.deepStrictEqual(p2.review, [cards[1].id, cards[0].id]);
  assert.strictEqual(p2.fresh.length, 0);
});

test('konuşma karşılaştırma: kısaltma, sayı, büyük harf, noktalama', () => {
  assert.strictEqual(
    R.match("i'd like to check in please", "I'd like to check in, please.").score,
    1
  );
  assert.strictEqual(
    R.match('I would like to check in please', "I'd like to check in, please.").score,
    1
  );
  assert.strictEqual(R.match('where is gate twelve', 'Where is gate 12?').score, 1);
  assert.strictEqual(R.match('what is the wifi password', "What's the Wi-Fi password?").score, 1);
  assert.strictEqual(R.match('what is the wi fi password', "What's the Wi-Fi password?").score, 1);
  const m = R.match('can I have window seat', 'Can I have a window seat?');
  assert.ok(m.score >= 0.8 && m.score < 1);
  assert.deepStrictEqual(
    m.words.filter(w => !w.ok).map(w => w.w),
    ['a']
  );
  assert.strictEqual(R.match('', 'Hello there').score, 0);
  const b = R.best(
    ['can I have the bill', 'can I have the bill please'],
    'Can I have the bill, please?'
  );
  assert.strictEqual(b.score, 1);
  assert.strictEqual(b.said, 'can I have the bill please');
});

test('kelime kartları karışık gelir ama aynı kelimelerdir', () => {
  const rnd = R.rng(7);
  for (const c of cards) {
    const w = R.words(c.en);
    const t = R.tiles(c.en, rnd);
    assert.deepStrictEqual(t.slice().sort(), w.slice().sort());
    if (new Set(w).size > 1) assert.notStrictEqual(t.join(' '), w.join(' '), c.en);
    assert.ok(R.sameOrder(w, c.en));
  }
});

test('dinle-anla seçenekleri: 4 farklı anlam, biri doğru', () => {
  const rnd = R.rng(3);
  const pool = cards.filter(c => c.who === 'them');
  for (const c of pool) {
    const o = R.options(
      c,
      pool.filter(x => x.id !== c.id),
      rnd,
      4
    );
    assert.strictEqual(o.length, 4);
    assert.strictEqual(new Set(o).size, 4);
    assert.ok(o.includes(c.tr));
  }
});

test('seri: üst üste günler', () => {
  let s = R.streak(null, 10);
  assert.deepStrictEqual(s, { last: 10, n: 1 });
  s = R.streak(s, 10);
  assert.strictEqual(s.n, 1);
  s = R.streak(s, 11);
  assert.strictEqual(s.n, 2);
  s = R.streak(s, 14);
  assert.strictEqual(s.n, 1);
});

test('Türkçe ipucu adım adım geri çekilir: çeviri → durum → karşı tarafın sözü', () => {
  for (const s of D.SCENES) {
    const ens = new Set(s.cards.map(c => c.en));
    for (const f of ['sit', 'cue', 'reply'])
      for (const en of Object.keys(s.extra[f]))
        assert.ok(ens.has(en), `${s.key}.${f}: "${en}" kart değil`);
    for (const c of s.cards) {
      if (c.who === 'me') assert.ok(c.sit, 'durum eksik: ' + c.en);
      else assert.ok(!c.sit && !c.cue, 'sana söylenen kartta durum olmaz: ' + c.en);
      if (c.reply) assert.ok(c.who === 'them' && c.reply.length >= 1, c.en);
    }
  }
  const c = cards.find(x => x.en === 'Can I have a window seat?');
  assert.strictEqual(c.cue, 'Window or aisle?');
  assert.strictEqual(R.cueMode(c, { box: 1 }), 'tr');
  assert.strictEqual(R.cueMode(c, { box: 2 }), 'sit');
  assert.strictEqual(R.cueMode(c, { box: 4 }), 'cue');
  const own = { who: 'me', en: 'We make software.', tr: 'Yazılım yapıyoruz.', sit: '', cue: '' };
  assert.strictEqual(R.cueMode(own, { box: 5 }), 'tr');
  // diyalogdan türetilen ipucu
  assert.strictEqual(
    cards.find(x => x.en === 'Is it far from here?').cue,
    'Take the number 5 bus. The stop is over there.'
  );
});

test('sana söylenen kart oturunca İngilizce cevap seçilir; öteki doğru cevaplar çeldirici olmaz', () => {
  const q = cards.find(x => x.en === "What's the purpose of your visit?");
  assert.strictEqual(R.exercise(q, { met: true, box: 0 }), 'hear');
  assert.strictEqual(R.exercise(q, { met: true, box: 1 }), 'echo');
  assert.strictEqual(R.exercise(q, { met: true, box: 2 }), 'reply');
  const noReply = cards.find(x => x.en === "It's on your right.");
  assert.strictEqual(R.exercise(noReply, { met: true, box: 4 }), 'echo');
  const pool = cards.filter(x => x.who === 'me');
  const rnd = R.rng(11);
  for (const c of cards.filter(x => x.reply)) {
    const o = R.replyOptions(c, pool, rnd, 4);
    assert.strictEqual(o.length, 4, c.en);
    assert.strictEqual(new Set(o).size, 4);
    assert.ok(o.includes(c.reply[0]));
    for (const alt of c.reply.slice(1)) assert.ok(!o.includes(alt), c.en + ' → ' + alt);
  }
});

test('ölçüm: sorular tam, her seviyede soru var', () => {
  for (const s of O.SECTIONS) {
    const items = O.ITEMS[s.key];
    for (let L = 0; L <= 3; L++)
      assert.ok(
        items.some(x => x.lvl === L),
        s.key + ' ' + L
      );
    assert.strictEqual(new Set(items.map(x => x.id)).size, items.length);
  }
  for (const it of O.ITEMS.listen) {
    assert.strictEqual(it.wrong.length, 3, it.en);
    assert.strictEqual(new Set([it.ok].concat(it.wrong)).size, 4, it.en);
  }
  for (const it of O.ITEMS.respond)
    assert.ok(O.scoreRespond(it, it.model), 'örnek cevap kabul edilmeli: ' + it.en);
  for (const it of O.ITEMS.build) for (const a of it.alts) assert.ok(O.scoreBuild(it, a).ok, a);
});

test('ölçüm: cevap verme puanı', () => {
  const [howAreYou, , window] = O.ITEMS.respond;
  assert.ok(O.scoreRespond(howAreYou, "I'm okay thanks"));
  assert.ok(O.scoreRespond(window, 'aisle please'));
  assert.ok(!O.scoreRespond(window, 'window or aisle'), 'soruyu tekrarlamak cevap değil');
  assert.ok(!O.scoreRespond(window, 'yes'));
  const fair = O.ITEMS.respond.find(x => x.en === 'What brings you to the fair?');
  assert.ok(!O.scoreRespond(fair, 'business'), 'B1 sorusu en az üç kelime ister');
  assert.ok(O.scoreRespond(fair, 'I want to find new partners'));
});

test('ölçüm: cümle kurma puanı', () => {
  const bag = O.ITEMS.build.find(x => x.tr === 'Bavulum henüz gelmedi.');
  assert.ok(O.scoreBuild(bag, 'my bag has not arrived yet').ok);
  assert.ok(O.scoreBuild(bag, 'my luggage hasnt arrived yet').ok);
  assert.ok(!O.scoreBuild(bag, 'my bag').ok);
});

test('ölçüm: seviye, en zayıf beceri ve ayarlar', () => {
  const res = {};
  const set = (key, ids) =>
    ids.forEach(i => (res[O.ITEMS[key][i].id] = { ok: true, lat: 1500 + i * 100 }));
  set('listen', [0, 1, 3, 4, 6]); // A1, A2, B1 (1/3 → geçmez)
  set('respond', [0, 2]); // A1 (1/2 geçer), A2 (1/3 geçmez)
  const sum = O.summarize(res);
  assert.strictEqual(sum.listen.lvl, 1);
  assert.strictEqual(sum.respond.lvl, 0);
  assert.strictEqual(sum.build.lvl, -1);
  assert.strictEqual(sum.respond.lat, 1600);
  assert.strictEqual(O.weakest(sum), 'build');
  const a = O.advice(sum);
  assert.strictEqual(a.prefer, 'me');
  assert.strictEqual(a.rate, 0.9);
  assert.strictEqual(a.probeThem, true);
  assert.strictEqual(a.probeMe, false);
  assert.strictEqual(O.LABELS[sum.build.lvl + 1], 'Başlangıç');
  // eşitlikte dinleme öne
  assert.strictEqual(
    O.weakest({ listen: { lvl: 1 }, respond: { lvl: 1 }, build: { lvl: 2 } }),
    'listen'
  );
  assert.ok(O.retestDue([], 5));
  assert.ok(!O.retestDue([{ day: 100 }], 129));
  assert.ok(O.retestDue([{ day: 100 }], 130));
});

test('plan: zayıf beceriye ait yeni kartlar öne gelir, sahne sırası korunur', () => {
  const p = R.plan(cards, {}, 1, 4, 40, 'them');
  const picked = p.fresh.map(id => cards.find(c => c.id === id));
  assert.strictEqual(picked.length, 4);
  assert.ok(picked.every(c => c.scene === cards[0].scene));
  assert.ok(picked.filter(c => c.who === 'them').length >= 1);
  assert.strictEqual(picked[0].who, 'them');
  const k = R.known(undefined, 10);
  assert.deepStrictEqual([k.met, k.box, k.due], [true, 3, 17]);
});

test('Yolculuk: bölümler tam, aksilikler yerinde, kartlar bağlı', () => {
  const ens = new Map(cards.map(c => [c.en, c]));
  const scenes = new Set(D.SCENES.map(s => s.key));
  assert.ok(Y.EPISODES.length >= 10);
  assert.strictEqual(new Set(Y.EPISODES.map(e => e.key)).size, Y.EPISODES.length);
  const covered = new Set(Y.EPISODES.map(e => e.scene));
  for (const k of scenes) assert.ok(covered.has(k), 'Yolculuk bu sahneyi kapsamıyor: ' + k);
  for (const ep of Y.EPISODES) {
    assert.ok(scenes.has(ep.scene), ep.key);
    assert.ok(ep.title && ep.story && ep.goal, ep.key);
    assert.ok(ep.twists.length >= 1, ep.key + ' aksilik yok');
    for (const tw of ep.twists) {
      assert.ok(tw.at >= 0 && tw.at + tw.skip <= ep.steps.length, ep.key + ' aksilik sınır dışı');
      assert.ok(tw.steps.length >= 1);
    }
    const linked = Y.cardTexts(ep).filter(t => ens.has(t));
    assert.ok(linked.length >= 2, ep.key + ' en az 2 karta bağlı olmalı, ' + linked.length);
    for (let run = 0; run < 4; run++) {
      const b = Y.buildRun(ep, run);
      assert.strictEqual(b.twist, run > 0, ep.key);
      for (const st of b.steps) {
        const txt = st.who === 'them' ? st.en + st.tr : st.intent + st.ok.join('');
        assert.ok(!/[{}]/.test(txt), ep.key + ' doldurulmamış değişken: ' + txt);
        if (st.who === 'me') {
          assert.ok(st.ok.length >= 1 && st.intent);
          // örnek cevap kendi ölçütünü geçmeli
          assert.ok(R.best([st.ok[0]], st.ok[0]).score === 1);
        }
      }
      assert.ok(b.steps.some(x => x.who === 'me') && b.steps.some(x => x.who === 'them'));
    }
  }
});

test('Yolculuk: her oynayış farklı', () => {
  for (const ep of Y.EPISODES) {
    const a = Y.buildRun(ep, 0)
      .steps.map(s => s.en || s.intent)
      .join('|');
    const b = Y.buildRun(ep, 1)
      .steps.map(s => s.en || s.intent)
      .join('|');
    const c = Y.buildRun(ep, 2)
      .steps.map(s => s.en || s.intent)
      .join('|');
    assert.notStrictEqual(a, b, ep.key);
    assert.notStrictEqual(b, c, ep.key);
  }
  const pass = Y.EPISODES.find(e => e.key === 'passport');
  const s0 = Y.buildRun(pass, 0).steps.find(s => s.who === 'me' && /gün/.test(s.intent));
  const s1 = Y.buildRun(pass, 1).steps.find(s => s.who === 'me' && /gün/.test(s.intent));
  assert.notStrictEqual(s0.ok[0], s1.ok[0]);
  assert.strictEqual(Y.fill('{n} / {n_tr}', { n: ['five', 'beş'] }), 'five / beş');
});

test('ölçüt: yeni kart iki doğru ister, görülmüş kart bir', () => {
  assert.strictEqual(R.needHits(undefined), 2);
  assert.strictEqual(R.needHits(R.meet(undefined, 5)), 2);
  assert.strictEqual(R.needHits(R.grade(R.meet(undefined, 5), false, 5)), 1);
});

test('Kalıp avı: örnekler temiz, sık hatalar yakalanır', () => {
  const P = k => HU.PATTERNS.find(p => p.key === k);
  for (const p of HU.PATTERNS) {
    assert.deepStrictEqual(HU.check(p, p.model), [], 'örnek cümle uyarı almamalı: ' + p.model);
    for (const e of p.ex) {
      const s = `${p.pre} ${e}${p.post === '?' || p.post === '.' ? '' : ' '}${p.post}`;
      assert.deepStrictEqual(HU.check(p, s), [], 'örnek kelime uyarı almamalı: ' + s);
    }
  }
  const has = (k, s, re) =>
    assert.ok(
      HU.check(P(k), s).some(w => re.test(w.msg)),
      s
    );
  has('have', 'Can I have a water?', /sayılamaz/);
  has('have', 'Can I have a apple?', /an apple/);
  has('need', 'I need a umbrella', /an umbrella/);
  has('near', 'Is there an university near here?', /a university/);
  has('have', 'Can I have two chair?', /two chairs/);
  has('need', 'I need pen', /a \/ an/);
  has('have', 'Can I get a chair?', /iskelet/);
  has('where', 'Where is the the exit?', /fazla/);
  assert.deepStrictEqual(HU.check(P('need'), 'I need an hour.'), []);
  assert.deepStrictEqual(HU.check(P('near'), 'Is there a university near here?'), []);
  const pr = HU.claudePrompt([
    { text: 'I need pen', unsure: false },
    { text: 'Can I have a water?', unsure: true }
  ]);
  assert.ok(/1\. Can I have a water\?\s+\(not sure\)/.test(pr), 'emin olunmayan ilk sırada');
  assert.ok(/do NOT give the correct sentence/.test(pr));
});

test('Hızlı konuşma: cümleler, dönüşümler, aşama önerisi', () => {
  const ids = new Set();
  for (const t of FL.TOPICS) {
    assert.ok(t.items.length >= 10, t.key);
    for (const it of t.items) {
      assert.ok(!ids.has(it.id), it.id);
      ids.add(it.id);
      assert.ok(it.en && it.tr && it.tf.length === 2, it.en);
      for (const x of it.tf) assert.ok(x.cmd && x.en && x.en !== it.en, it.en + ' → ' + x.en);
      assert.ok(R.best([it.en], it.en).score === 1);
    }
    for (let p = 1; p <= 4; p++) {
      const r = FL.round(t, p, R.rng(p), 3);
      assert.strictEqual(r.length, t.items.length);
      assert.strictEqual(new Set(r.map(x => x.id)).size, r.length);
      if (p === 4) assert.ok(r.every(x => x.cmd && x.target !== x.show));
      else assert.ok(r.every(x => x.target === x.show));
    }
  }
  assert.ok(FL.showMs('I get up at seven.') < FL.showMs('What are you going to do this weekend?'));
  const h = [];
  assert.strictEqual(FL.suggest(h, 'want'), 1);
  h.push({ topic: 'want', phase: 1, n: 12, ok: 8, lat: 3000 });
  assert.strictEqual(FL.suggest(h, 'want'), 1, 'doğruluk %80 altında');
  h.push({ topic: 'want', phase: 1, n: 12, ok: 11, lat: 2000 });
  assert.strictEqual(FL.suggest(h, 'want'), 2, 'doğru ve ilk turdan %25+ hızlı');
  h.push({ topic: 'want', phase: 2, n: 12, ok: 12, lat: 2800 });
  assert.strictEqual(FL.suggest(h, 'want'), 2, 'ilk tur kendisiyle kıyaslanamaz');
  assert.strictEqual(FL.suggest(h, 'plan'), 1);
});

console.log(`\n${passed} test geçti.`);
