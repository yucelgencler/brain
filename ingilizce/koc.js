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
      sessions: [],
      theta: 0.5, // yetenek puanı (Elo); seviye tahmini ≈ θ + 0,5
      tn: 0, // yetenek puanını besleyen cevap sayısı (güven)
      base: null, // kişisel tepki süresi tabanı (ms), seviye testinin ısınmasından
      words: {} // kelime → { seen, prod, days, miss } (bkz. kelime modeli)
    };
  }
  function ensure(m) {
    const b = blank();
    if (!m || m.v !== 1) return b;
    for (const k of Object.keys(b)) if (m[k] == null) m[k] = b[k];
    for (const p of [1, 2, 3, 4]) if (!m.ph[p]) m.ph[p] = { n: 0, ok: 0 };
    // Ölçme eklenmeden önce seviye testi yapılmışsa yetenek puanı o seviyeden başlar.
    if (m.placed && !m.tn && m.theta === 0.5) m.theta = m.level - 0.5;
    // Eski kelime kaydı ({ok, miss}) hangi aşamadan geldiğini bilmez: temkinli olarak "karşılaştı" sayılır.
    for (const w of Object.keys(m.words)) {
      const k = m.words[w];
      if (k.seen == null) m.words[w] = { seen: k.ok || 0, prod: 0, days: [], miss: k.miss || 0 };
    }
    return m;
  }

  function median(xs) {
    const a = xs.filter(x => typeof x === 'number' && isFinite(x)).sort((p, q) => p - q);
    if (!a.length) return null;
    const k = a.length >> 1;
    return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2;
  }

  // Kişisel hız eşiği: doğru 3. aşama cevaplarının ortancasının %85'i (1,2–3 sn); az veri varken 2,5 sn.
  // Kişisel hız eşiği. Taban varsa (ısınmadaki tepki süresi): taban + dil için pay.
  function fastMs(m) {
    const lo = m.base ? m.base + 400 : 1200,
      hi = m.base ? m.base + 2500 : 3000,
      def = m.base ? m.base + 1200 : 2500;
    if (m.p3.length < 5) return Math.round(def);
    return Math.round(Math.max(lo, Math.min(hi, median(m.p3) * 0.85)));
  }

  // ---- Elo: yetenek (θ) ve cümle zorluğu (d) birlikte; aşamanın kendi zorluğu eklenir.
  const OFF = { 1: -1.5, 2: -0.8, 3: 0, 4: 0.5 };
  const d0 = lvl => (lvl || 1) - 0.5;
  function prob(m, id, lvl, p) {
    const it = m.items[id];
    const d = it && it.d != null ? it.d : d0(lvl);
    return 1 / (1 + Math.exp(-(m.theta - d - OFF[p || 3])));
  }
  function levelEst(m) {
    return Math.max(1, Math.min(LEVELS + 0.99, m.theta + 0.5));
  }
  function confidence(m) {
    return m.tn < 15 ? 'düşük' : m.tn < 50 ? 'orta' : 'iyi';
  }

  // ---- kelimeler
  function toks(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[^a-z0-9'\s-]/g, ' ')
      .split(/[\s-]+/)
      .map(w => w.replace(/^'+|'+$/g, ''))
      .filter(Boolean);
  }
  // Kelime modeli — kelime bilmenin dereceleri:
  //  · karşılaştı: duyup tekrar etti ya da gördüğü cümleyi hatırladı (1–2. aşama) → bilgi sayılmaz;
  //  · söyledi:    Türkçeden İngilizceye kendisi çıkardı (3–4. aşama, yardımsız) → üretim kanıtı;
  //  · biliyor:    bunu en az iki FARKLI GÜNDE yaptı (tek sefer kısa süreli hafıza olabilir).
  // (İleride: dinleme testinde anlamını seçmek "tanıyor", İngilizce soruya İngilizce cevap üretim kanıtı.)
  const wordKnown = w => !!w && (w.days || []).length >= 2 && w.miss <= w.prod;
  const wordSaid = w => !!w && w.prod >= 1 && !wordKnown(w);
  const wordSeenOnly = w => !!w && !w.prod && w.seen >= 1;
  const wordFamiliar = w => !!w && (w.seen >= 1 || w.prod >= 1);
  const wordWeak = w => !!w && w.miss >= 2 && w.miss > (w.prod || 0) / 2;
  // Bir cümlede henüz hiç karşılaşılmamış kelime sayısı
  function newWords(m, en) {
    return [...new Set(toks(en))].filter(w => !wordFamiliar(m.words[w])).length;
  }
  function hasWeak(m, en) {
    return toks(en).some(w => wordWeak(m.words[w]));
  }

  const askPhase = st => ASK[Math.max(0, Math.min(5, st || 0))];

  // Bir cevabı modele işle. r.text: hedef cümle, r.lvl: cümlenin seviyesi.
  // r: { ok (ilk denemede doğru), help (geri getir / atladı), lat (ms), missed: [kelime], mic (mikrofonla mı) }
  function update(m, id, p, r, today) {
    const it =
      m.items[id] ||
      (m.items[id] = { st: 0, n: 0, ok: 0, miss: 0, due: today, lats: [], w: {}, p3ok: 0 });
    const before = it.st;
    const good = !!r.ok && !r.help;
    // Elo: beklenen başarıya göre yetenek ve cümle zorluğu güncellenir
    // (doğru ve hızlı = 1, doğru ama yavaş = 0,7, yanlış = 0).
    const pr = prob(m, id, r.lvl, p);
    const slow = good && p === 3 && r.mic && r.lat != null && r.lat > fastMs(m);
    const score = good ? (slow ? 0.7 : 1) : 0;
    const ku = Math.max(0.08, 0.5 / (1 + m.tn / 15)),
      ki = Math.max(0.05, 0.4 / (1 + (it.dn || 0) / 5));
    if (it.d == null) it.d = d0(r.lvl);
    m.theta += ku * (score - pr);
    it.d -= ki * (score - pr);
    it.dn = (it.dn || 0) + 1;
    m.tn++;
    // Kelimeler: Türkçeden doğru çıkarılan cümlenin kelimeleri "söyledi" (gün kaydıyla);
    // duyup tekrar edilen / hatırlanan cümleninkiler yalnız "karşılaştı"; düşürülenler "zayıf" kanıtı.
    const productive = p >= 3;
    const missedSet = new Set((r.missed || []).map(w => String(w).toLowerCase()));
    for (const w of new Set(toks(r.text))) {
      const k = (m.words[w] = m.words[w] || { seen: 0, prod: 0, days: [], miss: 0 });
      if (good && productive) {
        k.prod++;
        if (!k.days.includes(today)) k.days = k.days.concat(today).slice(-3);
      } else if (good) k.seen++;
      else if (missedSet.has(w)) k.miss++;
    }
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
    // Pekiştirme: zayıf kelime ya da zorlandığın yapıyı içeren, henüz oturmamış cümleler
    // tekrar günü gelmemiş olsa da öne alınır (aynı kelime/kalıp farklı cümlelerde).
    const hs = hardStructSet(m, catalog);
    const needs = id => {
      const c = byId.get(id);
      return !!c.en && (hasWeak(m, c.en) || hs.has(structureOf(c.en)));
    };
    const other = due
      .filter(id => !hard.includes(id))
      .sort(
        (a, b) =>
          needs(b) - needs(a) || m.items[a].due - m.items[b].due || m.items[a].st - m.items[b].st
      );
    const boost = seen
      .filter(id => m.items[id].due > today && m.items[id].st <= 3 && m.items[id].last !== today)
      .filter(needs)
      .sort((a, b) => m.items[a].st - m.items[b].st);
    // Yeni cümle seçimi: başarma ihtimali (3. aşamada) ~%60'a yakın, en fazla bir bilinmeyen
    // kelime, zayıf kelime içeren öne. Kelime verisi azken yalnız ihtimal ve rastgelelik.
    const wordData = Object.keys(m.words).length >= 40;
    const fresh = lvl =>
      catalog
        .filter(c => c.lvl === lvl && !m.items[c.id])
        .map(c => {
          const pr = prob(m, c.id, c.lvl, 3);
          let cost = Math.abs(pr - 0.6) + rnd() * 0.15;
          if (wordData && c.en) {
            cost += 0.25 * Math.max(0, newWords(m, c.en) - 1);
            if (hasWeak(m, c.en)) cost -= 0.15;
          }
          return { id: c.id, cost };
        })
        .sort((a, b) => a.cost - b.cost)
        .map(x => x.id);
    const stretchN = m.level < LEVELS && size >= 8 ? (size >= 14 ? 2 : 1) : 0;
    const out = [];
    const take = (ids, n) => {
      for (const id of ids) {
        if (out.length >= n) break;
        if (!out.includes(id)) out.push(id);
      }
    };
    take(hard, Math.ceil(size * 0.35));
    take(boost, Math.ceil(size * 0.5));
    take(other, Math.ceil(size * 0.6));
    take(fresh(m.level), size - stretchN);
    for (let l = m.level - 1; l >= 1 && out.length < size - stretchN; l--)
      take(fresh(l), size - stretchN);
    take(other, size - stretchN);
    take(fresh(m.level + 1), size);
    take(hard, size);
    // Zorlandıkların başta kalsın, kalanı karışık (konular karışır, tekrar arası açılır).
    const head = out.filter(id => hard.includes(id)).slice(0, 3);
    return order(m, head, out, rnd);
  }
  function order(m, head, out, rnd) {
    const tail = shuffle(
      out.filter(id => !head.includes(id)),
      rnd
    );
    return head.concat(tail).map(id => ({ id, p: askPhase(m.items[id] ? m.items[id].st : 0) }));
  }

  // Zorlandığın yapılar (açılış kalıbı): en az 2 cümlede, ortalama basamak < 2,5, cümle başına takılma ≥ 0,5.
  function hardStructSet(m, catalog) {
    const st = {};
    for (const c of catalog) {
      const x = m.items[c.id];
      if (!x || !c.en) continue;
      const k = structureOf(c.en);
      const a = (st[k] = st[k] || { n: 0, sum: 0, miss: 0 });
      a.n++;
      a.sum += x.st;
      a.miss += x.miss;
    }
    return new Set(
      Object.keys(st).filter(
        k => st[k].n >= 2 && st[k].sum / st[k].n < 2.5 && st[k].miss / st[k].n >= 0.5
      )
    );
  }

  // Odaklı çalışma (Durumum'dan): "hard" zorlandıkların, "slow" doğru ama yavaşlar,
  // "words" zayıf kelimeleri içeren cümleler (önce görülenler, sonra seviyene uygun yeniler).
  function focusSession(m, catalog, kind, size, rnd) {
    const seen = catalog.filter(c => m.items[c.id]);
    let ids = [];
    if (kind === 'hard')
      ids = seen
        .filter(c => m.items[c.id].miss > 0 && m.items[c.id].st < 4)
        .sort(
          (a, b) => m.items[a.id].st - m.items[b.id].st || m.items[b.id].miss - m.items[a.id].miss
        )
        .map(c => c.id);
    else if (kind === 'slow') ids = seen.filter(c => m.items[c.id].st === 3).map(c => c.id);
    else if (kind === 'words') {
      const has = c => !!c.en && hasWeak(m, c.en);
      ids = seen
        .filter(c => has(c) && m.items[c.id].st < 5)
        .map(c => c.id)
        .concat(
          shuffle(
            catalog.filter(c => !m.items[c.id] && c.lvl <= m.level + 1 && has(c)).map(c => c.id),
            rnd
          )
        );
    }
    ids = ids.slice(0, size);
    return order(m, ids.slice(0, 3), ids, rnd);
  }

  // ---- seviye testi: merdiven. Her basamakta aynı seviyeden PB (4) cümle, Türkçeden söyleme (3. aşama).
  // Seviyeyi DOĞRULUK belirler (4'te 3 doğru = geçti); hız ayrıca kaydedilir ve cümlenin basamağını belirler.
  // 1. seviyeden başlar, geçtikçe yukarı çıkar. Bir seviyede takılınca hemen bitmez: aynı seviyeden
  // 4 cümle daha sorulur (yanlış duyma ya da tek bir bilinmeyen kelime sonucu belirlemesin);
  // ikinci denemede de geçemezse bir önceki seviyede durur.
  const PB = 4;
  function placeStart() {
    return { lvl: 1, blocks: [], done: false, result: null };
  }
  function placeBlock(st, results) {
    const ok = results.filter(r => r.ok).length;
    const fast = results.filter(r => r.ok && r.fast).length;
    const pass = ok >= Math.ceil(results.length * 0.75);
    st.blocks.push({ lvl: st.lvl, pass, ok, fast, n: results.length });
    if (pass) {
      if (st.lvl >= LEVELS) return end(st, st.lvl);
      st.lvl++;
    } else if (st.blocks.filter(b => b.lvl === st.lvl).length >= 2) {
      // 1. seviyede de iki kez kalan: 8 cümlenin 3'ünden azı doğruysa sonuç 0 (sıfırdan başlangıç).
      if (st.lvl === 1) {
        const ok1 = st.blocks.filter(b => b.lvl === 1).reduce((a, b) => a + b.ok, 0);
        return end(st, ok1 >= 3 ? 1 : 0);
      }
      return end(st, st.lvl - 1);
    }
    if (st.blocks.length >= 8) {
      const passed = st.blocks.filter(b => b.pass).map(b => b.lvl);
      return end(st, passed.length ? Math.max(...passed) : 0);
    }
    return st;
  }
  // Seviye seviye özet: kaç cümle, kaçı doğru, kaçı doğru ve hızlı.
  function placeSummary(st) {
    const out = {};
    for (const b of st.blocks) {
      const x = (out[b.lvl] = out[b.lvl] || { lvl: b.lvl, n: 0, ok: 0, fast: 0 });
      x.n += b.n;
      x.ok += b.ok;
      x.fast += b.fast;
    }
    return Object.values(out).sort((a, b) => a.lvl - b.lvl);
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
  // Bir üst seviye: seviyenin %80'i otomatik ya da yetenek puanı bir üst seviyeye ulaştı (yeterli veriyle).
  // Bir alt seviye: puan belirgin biçimde düştü. Dönen: +1, -1 ya da 0.
  function maybeLevelUp(m, catalog) {
    const est = levelEst(m);
    if (
      m.level < LEVELS &&
      (levelStatus(m, catalog, m.level).pct >= 0.8 || (m.tn >= 30 && est >= m.level + 1))
    ) {
      m.level++;
      return 1;
    }
    if (m.level > 1 && m.tn >= 30 && est < m.level - 1) {
      m.level--;
      return -1;
    }
    return 0;
  }

  // ---- yapılar: cümlenin açılış kalıbı ("can i", "i'll", "where is"…)
  function structureOf(en) {
    const t = toks(en);
    return t.slice(0, t.length > 2 ? 2 : 1).join(' ');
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
    const items = catalog.filter(c => m.items[c.id]);
    const easy = items.filter(c => m.items[c.id].st >= 4).map(c => c.id);
    const slow = items.filter(c => m.items[c.id].st === 3).map(c => c.id);
    const known = Object.keys(m.words)
      .filter(w => wordKnown(m.words[w]))
      .sort();
    const said = Object.keys(m.words)
      .filter(w => wordSaid(m.words[w]))
      .sort();
    const seenOnly = Object.keys(m.words)
      .filter(w => wordSeenOnly(m.words[w]))
      .sort();
    const weakWords = Object.keys(m.words)
      .filter(w => wordWeak(m.words[w]))
      .sort((a, b) => m.words[b].miss - m.words[a].miss);
    const st = {};
    for (const c of items) {
      if (!c.en) continue;
      const k = structureOf(c.en);
      const x = (st[k] = st[k] || { k, n: 0, sum: 0, miss: 0 });
      x.n++;
      x.sum += m.items[c.id].st;
      x.miss += m.items[c.id].miss;
    }
    const structs = Object.values(st)
      .filter(x => x.n >= 2)
      .map(x => ({ k: x.k, n: x.n, avg: x.sum / x.n, miss: x.miss }));
    return {
      steps,
      easy,
      slow,
      known,
      said,
      seenOnly,
      weakWords,
      easyStructs: structs.filter(x => x.avg >= 3.5).sort((a, b) => b.avg - a.avg),
      hardStructs: structs
        .filter(x => x.avg < 2.5 && x.miss / x.n >= 0.5)
        .sort((a, b) => a.avg - b.avg),
      level: levelEst(m),
      conf: confidence(m),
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
    prob,
    levelEst,
    confidence,
    toks,
    structureOf,
    update,
    buildSession,
    focusSession,
    PB,
    placeSummary,
    placeStart,
    placeBlock,
    levelStatus,
    maybeLevelUp,
    insights
  };
});
