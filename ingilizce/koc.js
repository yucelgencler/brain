// Konuşma koçu — öğrenen modeli, planlama, seviye testi, içgörüler.
// Arayüzden bağımsız, saf fonksiyonlar; tasarım: TASARIM.md.
//
// Her cümlenin bir basamağı var:
//   0 Yeni · 1 Tanıdık · 2 Hatırlıyor · 3 Çıkarabiliyor · 4 Otomatik · 5 Esnek
// Basamağa göre sorulacak aşama: 1 Isın · 2 Hatırla · 3 Çıkar · 4 Değiştir.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.YI_COACH = factory();
})(this, function () {
  'use strict';

  const STEPS = ['Yeni', 'Tanıdık', 'Hatırlıyor', 'Çıkarabiliyor', 'Otomatik', 'Esnek'];
  const ASK = [1, 2, 3, 3, 4, 3]; // basamak → sorulacak aşama
  const GAP = [0, 1, 1, 3, 7, 14]; // basamak → kaç gün sonra tekrar (Esnek'te ikinci başarı 30)
  const LEVELS = 4;

  function blank() {
    return {
      v: 1,
      placed: false,
      level: 1,
      items: {},
      ph: { 1: { n: 0, ok: 0 }, 2: { n: 0, ok: 0 }, 3: { n: 0, ok: 0 }, 4: { n: 0, ok: 0 } },
      errs: {},
      p3: [], // doğru 3. aşama cevap süreleri (mikrofonla) → kişisel hız eşiği
      sessions: []
    };
  }
  function ensure(m) {
    const b = blank();
    if (!m || m.v !== 1) return b;
    for (const k of Object.keys(b)) if (m[k] == null) m[k] = b[k];
    for (const p of [1, 2, 3, 4]) if (!m.ph[p]) m.ph[p] = { n: 0, ok: 0 };
    return m;
  }

  function median(xs) {
    const a = xs.filter(x => typeof x === 'number' && isFinite(x)).sort((p, q) => p - q);
    if (!a.length) return null;
    const k = a.length >> 1;
    return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2;
  }

  // Kişisel hız eşiği: doğru 3. aşama cevaplarının ortancasının %85'i (1,2–3 sn); az veri varken 2,5 sn.
  function fastMs(m) {
    if (m.p3.length < 5) return 2500;
    return Math.max(1200, Math.min(3000, Math.round(median(m.p3) * 0.85)));
  }

  const askPhase = st => ASK[Math.max(0, Math.min(5, st || 0))];

  // Bir cevabı modele işle.
  // r: { ok (ilk denemede doğru), help (geri getir / atladı), lat (ms), missed: [kelime], mic (mikrofonla mı) }
  function update(m, id, p, r, today) {
    const it =
      m.items[id] ||
      (m.items[id] = { st: 0, n: 0, ok: 0, miss: 0, due: today, lats: [], w: {}, p3ok: 0 });
    const before = it.st;
    const good = !!r.ok && !r.help;
    it.n++;
    m.ph[p].n++;
    it.last = today;
    if (good) {
      it.ok++;
      m.ph[p].ok++;
      if (r.lat != null) {
        it.lats.push(Math.round(r.lat));
        if (it.lats.length > 6) it.lats.shift();
      }
      let fast = false;
      if (p === 3) {
        it.p3ok++;
        if (r.mic && r.lat != null) {
          fast = r.lat <= fastMs(m);
          m.p3.push(Math.round(r.lat));
          if (m.p3.length > 40) m.p3.shift();
        } else fast = it.p3ok >= 2; // mikrofonsuz: hız yerine ikinci doğru
      }
      let st = it.st;
      if (p === 1) st = Math.max(st, 1);
      else if (p === 2) st = Math.max(st, 2);
      else if (p === 3) st = Math.max(st, fast ? 4 : 3);
      else if (p === 4) st = it.st >= 4 ? 5 : Math.max(st, 4);
      it.st = st;
      it.due = today + (st === 5 && before === 5 ? 30 : GAP[st]);
    } else {
      it.miss++;
      it.st = Math.max(0, it.st - 1);
      it.due = today + 1;
      for (const w of r.missed || []) {
        const k = String(w).toLowerCase();
        it.w[k] = (it.w[k] || 0) + 1;
        m.errs[k] = (m.errs[k] || 0) + 1;
      }
    }
    return { before, after: it.st };
  }

  function shuffle(a, rnd) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Bugünkü antrenman. catalog: [{ id, lvl, topic }]. Dönen: [{ id, p }]
  // Sıra: zorlandıkların → tekrarı gelenler → seviyeden yeni → 1–2 zorlama (bir üst seviye).
  function buildSession(m, catalog, today, size, rnd) {
    const byId = new Map(catalog.map(c => [c.id, c]));
    const seen = Object.keys(m.items).filter(id => byId.has(id));
    const due = seen.filter(id => m.items[id].due <= today);
    const hard = due
      .filter(id => m.items[id].miss > 0 && m.items[id].st < 4)
      .sort((a, b) => m.items[a].st - m.items[b].st || m.items[b].miss - m.items[a].miss);
    const other = due
      .filter(id => !hard.includes(id))
      .sort((a, b) => m.items[a].due - m.items[b].due || m.items[a].st - m.items[b].st);
    const fresh = lvl =>
      shuffle(
        catalog.filter(c => c.lvl === lvl && !m.items[c.id]).map(c => c.id),
        rnd
      );
    const stretchN = m.level < LEVELS && size >= 8 ? (size >= 14 ? 2 : 1) : 0;
    const out = [];
    const take = (ids, n) => {
      for (const id of ids) {
        if (out.length >= n) break;
        if (!out.includes(id)) out.push(id);
      }
    };
    take(hard, Math.ceil(size * 0.35));
    take(other, Math.ceil(size * 0.6));
    take(fresh(m.level), size - stretchN);
    for (let l = m.level - 1; l >= 1 && out.length < size - stretchN; l--)
      take(fresh(l), size - stretchN);
    take(other, size - stretchN);
    take(fresh(m.level + 1), size);
    take(hard, size);
    // Zorlandıkların başta kalsın, kalanı karışık (konular karışır, tekrar arası açılır).
    const head = out.filter(id => hard.includes(id)).slice(0, 3);
    const tail = shuffle(
      out.filter(id => !head.includes(id)),
      rnd
    );
    return head.concat(tail).map(id => ({ id, p: askPhase(m.items[id] ? m.items[id].st : 0) }));
  }

  // ---- seviye testi: merdiven. Her basamakta aynı seviyeden 3 cümle, Türkçeden söyleme (3. aşama).
  // En az 2'si doğru ve hızlıysa bir üst seviye; en fazla 1'i ise bir alt seviye. Yön değişince ya da uçta durur.
  // 1. seviyeden başlar: ilk cümleler kolay olur, bilen hızla yukarı çıkar.
  function placeStart() {
    return { lvl: 1, blocks: [], done: false, result: null };
  }
  function placeBlock(st, results) {
    const good = results.filter(r => r.ok && r.fast).length;
    const pass = good >= 2;
    st.blocks.push({ lvl: st.lvl, pass, good });
    const passed = st.blocks.filter(b => b.pass).map(b => b.lvl);
    const failed = st.blocks.filter(b => !b.pass).map(b => b.lvl);
    const best = passed.length ? Math.max(...passed) : 0;
    if (pass) {
      if (st.lvl >= LEVELS || failed.includes(st.lvl + 1)) return end(st, st.lvl);
      st.lvl++;
    } else {
      if (st.lvl <= 1 || passed.includes(st.lvl - 1)) return end(st, Math.max(1, st.lvl - 1));
      st.lvl--;
    }
    if (st.blocks.length >= 5) return end(st, Math.max(1, best));
    return st;
  }
  function end(st, lvl) {
    st.done = true;
    st.result = lvl;
    return st;
  }

  // Bir seviyenin durumu: kaç cümle, kaçı Otomatik ya da Esnek.
  function levelStatus(m, catalog, lvl) {
    const ids = catalog.filter(c => c.lvl === lvl).map(c => c.id);
    const auto = ids.filter(id => m.items[id] && m.items[id].st >= 4).length;
    return { total: ids.length, auto, pct: ids.length ? auto / ids.length : 0 };
  }
  // Seviyenin %80'i otomatikleşince bir üst seviye.
  function maybeLevelUp(m, catalog) {
    if (m.level < LEVELS && levelStatus(m, catalog, m.level).pct >= 0.8) {
      m.level++;
      return true;
    }
    return false;
  }

  // Koçun gözünden genel resim.
  function insights(m, catalog) {
    const steps = [0, 0, 0, 0, 0, 0];
    for (const c of catalog) steps[m.items[c.id] ? m.items[c.id].st : 0]++;
    const phases = [1, 2, 3, 4]
      .filter(p => m.ph[p].n >= 5)
      .map(p => ({ p, rate: m.ph[p].ok / m.ph[p].n, n: m.ph[p].n }))
      .sort((a, b) => a.rate - b.rate);
    const byTopic = {};
    for (const c of catalog) {
      const it = m.items[c.id];
      if (!it) continue;
      const t = (byTopic[c.topic] = byTopic[c.topic] || { seen: 0, sum: 0, miss: 0 });
      t.seen++;
      t.sum += it.st;
      t.miss += it.miss;
    }
    const topics = Object.entries(byTopic)
      .filter(([, t]) => t.seen >= 3)
      .map(([topic, t]) => ({ topic, avg: t.sum / t.seen, seen: t.seen, miss: t.miss }))
      .sort((a, b) => a.avg - b.avg);
    const words = Object.entries(m.errs)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([w, n]) => ({ w, n }));
    const hard = catalog
      .filter(c => m.items[c.id] && m.items[c.id].miss > 0 && m.items[c.id].st < 4)
      .sort(
        (a, b) => m.items[a.id].st - m.items[b.id].st || m.items[b.id].miss - m.items[a.id].miss
      )
      .map(c => c.id);
    return {
      steps,
      auto: steps[4] + steps[5],
      weakPhase: phases[0] || null,
      weakTopic: topics[0] || null,
      words,
      hard,
      fast: fastMs(m)
    };
  }

  return {
    STEPS,
    LEVELS,
    blank,
    ensure,
    askPhase,
    fastMs,
    update,
    buildSession,
    placeStart,
    placeBlock,
    levelStatus,
    maybeLevelUp,
    insights
  };
});
