// Tur denetleyicisi (akış) testleri: sahte platform etkileri yanıtlar (okuma biter, bekleme dolar,
// dinleme hazır olur, senaryodaki cevap duyulur). Gerçek saat ve ses yok.
const assert = require('assert');
const R = require('../ingilizce/srs.js');
const FL = require('../ingilizce/akicilik.js');
const C = require('../ingilizce/koc.js');
const T = require('../ingilizce/tur.js');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log('✓ ' + name);
}

const CAT = {};
FL.CATALOG.forEach(c => (CAT[c.id] = c));

function newState(settings) {
  return {
    coach: C.blank(),
    settings: Object.assign({ mic: true, hands: false, speed: false, len: 10 }, settings),
    streak: { last: -1, n: 0 }
  };
}

// Sürücü: answer(item, listenEffect, ctl) → { alts } | { silence: true } | { tap } | null (cevap verme)
function drive(ctl, answer, maxItems) {
  let clock = 0;
  const effects = [];
  const logs = [];
  const q = ctl.start().slice();
  let guard = 0;
  while (q.length && guard++ < 20000) {
    const e = q.shift();
    effects.push(e);
    let evs = [];
    if (e.t === 'say') evs = [{ t: 'said', id: e.id }];
    else if (e.t === 'wait') {
      clock += e.ms;
      evs = [{ t: 'time', id: e.id }];
    } else if (e.t === 'log') logs.push(e.e);
    else if (e.t === 'listen') {
      const it = ctl.F.items[ctl.F.i];
      const a = answer(it, e, ctl);
      evs = [
        { t: 'ready', id: e.id },
        { t: 'speech', id: e.id }
      ];
      if (a && a.tap) evs.push({ t: 'tap', b: a.tap });
      else if (a && a.silence) evs.push({ t: 'silence', id: e.id });
      else if (a) evs.push({ t: 'heard', id: e.id, alts: a.alts });
    }
    for (const ev of evs) q.push(...ctl.event(ev));
    if (logs.filter(l => l.k === 'cevap').length >= maxItems) break;
  }
  return { effects, logs: logs.filter(l => l.k === 'cevap') };
}
const say = text => ({ alts: [text] });

test('akış: hiç bitmez; ilk cümle orta zorlukta, yakın tekrar yok', () => {
  const S = newState();
  const ctl = T.create({ state: S, today: 100, rnd: R.rng(1), now: () => 0 });
  const { logs } = drive(ctl, it => say(it.answers ? it.answers[0] : it.target), 30);
  assert.strictEqual(logs.length, 30);
  assert.ok(!ctl.done());
  const first = CAT[logs[0].id];
  assert.ok(first.d >= 0.8 && first.d <= 2.5, 'orta zorluk: ' + first.d);
  const ids = logs.filter(l => !l.retry && !l.kind).map(l => l.id);
  for (let i = 0; i < ids.length; i++)
    assert.ok(!ids.slice(Math.max(0, i - 10), i).includes(ids[i]), 'yakın tekrar: ' + ids[i]);
});

test('akış: bilen yukarı, bilmeyen aşağı (seviye tespiti akışın kendisi)', () => {
  const run = know => {
    const S = newState({ hands: true }); // eller serbest: takılınca da akış kendiliğinden sürer
    const ctl = T.create({ state: S, today: 100, rnd: R.rng(3), now: () => 0 });
    const { logs } = drive(
      ctl,
      it => (know ? say(it.answers ? it.answers[0] : it.target) : say('banana')),
      24
    );
    const d = logs.filter(l => l.id && CAT[l.id] && !l.kind).map(l => CAT[l.id].d);
    const late = d.slice(-6).reduce((a, b) => a + b, 0) / 6;
    return { theta: S.coach.theta, late };
  };
  const good = run(true),
    bad = run(false);
  assert.ok(good.theta > 2.2, 'bilen: θ yükseldi ' + good.theta);
  assert.ok(bad.theta < 1, 'bilmeyen: θ düştü ' + bad.theta);
  assert.ok(
    good.late > bad.late,
    `sonraki cümleler: bilen ${good.late.toFixed(2)} > bilmeyen ${bad.late.toFixed(2)}`
  );
});

test('yanlışta tam cümle değil ipucu; ipucuyla doğru "takıldı" sayılmaz', () => {
  const S = newState();
  const ctl = T.create({ state: S, today: 100, rnd: R.rng(5), now: () => 0 });
  let n = 0,
    hintSeen = null;
  const { logs } = drive(
    ctl,
    (it, e, c) => {
      if (n === 0 && it.p === 3 && !it.kind) {
        n++;
        return say('banana');
      }
      if (n === 1) {
        n++;
        hintSeen = c.view().hint;
        return say(it.target);
      }
      return say(it.answers ? it.answers[0] : it.target);
    },
    2
  );
  assert.ok(hintSeen && /___/.test(hintSeen), 'ipucu: ' + hintSeen);
  const l = logs[0];
  assert.deepStrictEqual([l.good, l.help, l.hint], [false, true, 1]);
  assert.strictEqual(S.coach.items[l.id].miss, 0, 'öğrenme anı: takılma yok');
});

test('söyleyemediğin cümle hemen dinlenir (anlıyor mu?), Türkçe tanıma ile', () => {
  const S = newState({ hands: true });
  const ctl = T.create({ state: S, today: 100, rnd: R.rng(7), now: () => 0 });
  let first = true;
  const langs = [];
  const { logs } = drive(
    ctl,
    (it, e) => {
      langs.push(e.lang);
      if (first && !it.kind) return say('banana'); // ipuçlarına rağmen bilemedi
      if (it.kind === 'anla') {
        first = false;
        return { alts: [it.tr] };
      }
      return say(it.answers ? it.answers[0] : it.target);
    },
    3
  );
  const a = logs.find(l => l.kind === 'anla');
  assert.ok(a && a.good, 'anla görevi geldi ve anlamı doğru');
  assert.ok(langs.includes('tr-TR'));
  assert.ok(C.insights(S.coach, FL.CATALOG).understandNotSay.includes(a.id));
});

test('sesli komut: "I don\'t know" ipucu verir, deneme sayılmaz; "skip" geçer', () => {
  const S = newState();
  const ctl = T.create({ state: S, today: 100, rnd: R.rng(9), now: () => 0 });
  let step = 0;
  const { logs } = drive(
    ctl,
    it => {
      step++;
      if (step === 1) return say("I don't know");
      if (step === 2) return say(it.target);
      if (step === 3) return say('skip');
      return say(it.answers ? it.answers[0] : it.target);
    },
    2
  );
  assert.deepStrictEqual([logs[0].tries, logs[0].hint, logs[0].help], [1, 1, true]);
  assert.strictEqual(logs[1].tries, 0, 'skip: cevapsız geçti');
});

test('başı kesik cevap bir kez, deneme sayılmadan yeniden dinlenir', () => {
  const S = newState();
  const ctl = T.create({ state: S, today: 100, rnd: R.rng(11), now: () => 0 });
  let step = 0;
  const { logs } = drive(
    ctl,
    it => {
      step++;
      if (step === 1) {
        const w = it.target.split(' ');
        return say(w.slice(1).join(' ')); // ilk kelime kayıp
      }
      return say(it.answers ? it.answers[0] : it.target);
    },
    1
  );
  assert.deepStrictEqual([logs[0].good, logs[0].tries, logs[0].cut], [true, 1, true]);
});

test('görünüm: akışta yalnız cümle ve olay; sayaç yok', () => {
  const S = newState();
  const ctl = T.create({ state: S, today: 100, rnd: R.rng(2), now: () => 0 });
  ctl.start();
  const v = ctl.view();
  assert.strictEqual(v.progress, null);
  assert.ok(!/\d+\/\d+/.test(v.label), v.label);
  assert.ok(v.main && v.buttons.length >= 2);
});

console.log(`\n${passed} test geçti.`);
