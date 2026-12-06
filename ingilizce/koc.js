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
  // basamak → kaç gün sonra tekrar (Esnek'te ikinci başarı 30). Ardışık yeniden öğrenme
  // (Rawson & Dunlosky): yeni cümle aynı turda Isın → Hatırla → Çıkar ile bir kez "öğrenilir",
  // ertesi gün yeniden çıkarılınca Otomatik olur; sonra aralıklar açılır.
  const GAP = [0, 1, 1, 1, 7, 14];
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
      theta: 1.5, // yetenek puanı (Elo); seviye tahmini ≈ θ + 0,5 — ilk kullanımda orta seviyeden başlar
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
    if (m.placed && !m.tn && (m.theta === 0.5 || m.theta === 1.5)) m.theta = m.level - 0.5;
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
  function prob(m, id, lvl, p, dInit) {
    const it = m.items[id];
    const d = it && it.d != null ? it.d : dInit != null ? dInit : d0(lvl);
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
  const wordSeenOnly = w => !!w && !w.prod && !w.rec && w.seen >= 1;
  const wordRecOnly = w => !!w && !w.prod && w.rec >= 1;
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
  // r: { ok (ilk denemede doğru), help (geri getir / atladı), lat (ms), missed: [kelime], mic (mikrofonla mı),
  //      speed (hız değerlendirilsin mi; verilmezse mic), text (hedef cümle), lvl (cümlenin seviyesi),
  //      learning (öğrenme anı: ipucuyla doğru / aynı gün öğrenirken takılma — takılma sayılmaz) }
  const speedOf = r => (r.speed != null ? !!r.speed : !!r.mic);
  function update(m, id, p, r, today) {
    const it =
      m.items[id] ||
      (m.items[id] = { st: 0, n: 0, ok: 0, miss: 0, due: today, lats: [], w: {}, p3ok: 0 });
    const before = it.st;
    const good = !!r.ok && !r.help;
    // Elo: beklenen başarıya göre yetenek ve cümle zorluğu güncellenir
    // (doğru ve hızlı = 1, doğru ama yavaş = 0,7, yanlış = 0).
    const pr = prob(m, id, r.lvl, p, r.d);
    const slow = good && p === 3 && speedOf(r) && r.lat != null && r.lat > fastMs(m);
    const score = good ? (slow ? 0.7 : 1) : 0;
    const ku = Math.max(0.08, 0.5 / (1 + m.tn / 15)),
      ki = Math.max(0.05, 0.4 / (1 + (it.dn || 0) / 5));
    if (it.d == null) it.d = r.d != null ? r.d : d0(r.lvl);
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
      else if (missedSet.has(w) && !r.learning) k.miss++;
    }
    it.n++;
    m.ph[p].n++;
    it.last = today;
    // Yapı bilgisi yalnız kendi çıkardıklarından ölçülür (3–4. aşama): duyup tekrar etmek sayılmaz.
    if (productive) {
      it.pn = (it.pn || 0) + 1;
      if (good) it.pok = (it.pok || 0) + 1;
    }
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
        // Süre mikrofonla her zaman kaydedilir (ileride hız ölçümü açılınca eşik buradan çıkar);
        // hız yalnız ölçüm açıksa değerlendirilir, kapalıyken hız yerine ikinci doğru aranır.
        if (r.mic && r.lat != null) {
          m.p3.push(Math.round(r.lat));
          if (m.p3.length > 40) m.p3.shift();
        }
        fast = speedOf(r) && r.lat != null ? r.lat <= fastMs(m) : it.p3ok >= 2;
      }
      let st = it.st;
      if (p === 1) st = Math.max(st, 1);
      else if (p === 2) st = Math.max(st, 2);
      else if (p === 3) st = Math.max(st, fast ? 4 : 3);
      else if (p === 4) st = it.st >= 4 ? 5 : Math.max(st, 4);
      it.st = st;
      it.due = today + (st === 5 && before === 5 ? 30 : GAP[st]);
    } else if (r.learning) {
      // Öğrenme anı (ipucuyla doğru ya da aynı gün öğrenirken takılma): "takıldı" sayılmaz,
      // basamak düşmez; ertesi gün yeniden gelir.
      it.due = today + 1;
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
    // Bugün zaten çalışılan cümle aynı gün yeniden planlanmaz (sıkıcı tekrar olmasın).
    const due = seen.filter(id => m.items[id].due <= today && m.items[id].last !== today);
    const hard = due
      .filter(id => m.items[id].miss > 0 && m.items[id].st < 4)
      .sort((a, b) => m.items[a].st - m.items[b].st || m.items[b].miss - m.items[a].miss);
    // Pekiştirme: zayıf kelime ya da zorlandığın yapıyı içeren, henüz oturmamış cümleler
    // tekrar günü gelmemiş olsa da öne alınır (aynı kelime/kalıp farklı cümlelerde).
    const hs = hardStructSet(m, catalog);
    const gf = gramFocus(m, catalog);
    const needs = id => {
      const c = byId.get(id);
      return (
        (!!c.en && (hasWeak(m, c.en) || hs.has(structureOf(c.en)))) ||
        cellsOf(c).some(k => gf.weak.has(k))
      );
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
          const pr = prob(m, c.id, c.lvl, 3, c.d);
          let cost = Math.abs(pr - 0.6) + rnd() * 0.15;
          if (wordData && c.en) {
            cost += 0.25 * Math.max(0, newWords(m, c.en) - 1);
            if (hasWeak(m, c.en)) cost -= 0.15;
          }
          // Yapılar: zorlandığın biçim ya da sıradaki öğrenilecek yapı öne
          if (cellsOf(c).some(k => gf.weak.has(k))) cost -= 0.2;
          else if (c.g && gf.frontier.has(c.g)) cost -= 0.12;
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
    // Yeni cümle: biraz bilen için doğrudan Türkçeden (3. aşama, takılınca kademeli ipucu); bilmeden
    // önce denemek sonraki öğrenmeyi güçlendirir (Kornell, Hays & Bjork 2009). Sıfırdan başlayan için Isın.
    const fresh3 = !m.cefr || m.cefr.band !== 'A0' || m.cefr.plus;
    return head.concat(tail).map(id => {
      const st = m.items[id] ? m.items[id].st : 0;
      return { id, p: st === 0 && fresh3 ? 3 : askPhase(st) };
    });
  }

  // ---- AKIŞ: oturum yok; her seferinde en faydalı tek cümle. İlk kullanımda orta zorluktan başlar,
  // cevaplara göre (Elo) zorlaşır / kolaylaşır: seviye tespiti akışın kendisidir. Sonra karışım:
  // tekrar günü gelenler, zorlandıklarına destek (aynı yapı / kelime, gerekirse önce dinle-tekrar et), yeni,
  // ara sıra İngilizce soruya kısa cevap. recent: son sorulan kimlikler (yakın tekrar olmasın), n: kaçıncı.
  // Dönen: { id, p, kind? } (kind: 'cevap')
  const MIX = ['new', 'review', 'new', 'support', 'new', 'qa', 'review', 'new', 'support', 'new'];
  function nextItem(m, catalog, today, recent, n, rnd, isQ) {
    const byId = new Map(catalog.map(c => [c.id, c]));
    const near = new Set((recent || []).slice(-14));
    const calibrating = m.tn < 16; // ilk ~16 cevap: seviyeyi bul (başarı ihtimali ~%50 olanlar, yapılar dağınık)
    const st = id => (m.items[id] ? m.items[id].st : 0);
    const seen = Object.keys(m.items).filter(id => byId.has(id) && !near.has(id));
    const review = seen
      .filter(id => m.items[id].due <= today && m.items[id].last !== today)
      .sort((a, b) => m.items[b].miss - m.items[a].miss || m.items[a].due - m.items[b].due);
    const gf = gramFocus(m, catalog);
    const support = seen
      .filter(id => {
        const x = m.items[id],
          c = byId.get(id);
        if (x.st >= 4 || x.last === today) return false;
        return x.miss > 0 || (c.en && hasWeak(m, c.en)) || cellsOf(c).some(k => gf.weak.has(k));
      })
      .sort((a, b) => m.items[b].miss - m.items[a].miss || st(a) - st(b));
    const target = calibrating ? 0.5 : 0.7;
    const tested = {};
    for (const c of catalog) if (c.g && m.items[c.id]) tested[c.g] = (tested[c.g] || 0) + 1;
    const fresh = () =>
      catalog
        .filter(c => !m.items[c.id] && !near.has(c.id) && c.lvl <= m.level + 2)
        .map(c => {
          let cost = Math.abs(prob(m, c.id, c.lvl, 3, c.d) - target) + rnd() * 0.12;
          if (calibrating)
            cost += c.g ? 0.04 * (tested[c.g] || 0) : 0.15; // önce yapılar, dağınık
          else if (c.g && gf.frontier.has(c.g)) cost -= 0.1;
          if (c.en && hasWeak(m, c.en)) cost -= 0.08;
          return { id: c.id, cost };
        })
        .sort((a, b) => a.cost - b.cost)
        .map(x => x.id);
    const want = calibrating
      ? n % 6 === 5 && review.length
        ? 'review'
        : 'new'
      : MIX[n % MIX.length];
    const order = {
      new: ['new', 'review', 'support'],
      review: ['review', 'support', 'new'],
      support: ['support', 'review', 'new'],
      qa: ['qa', 'new', 'review']
    }[want];
    const fresh3 = !m.cefr || m.cefr.band !== 'A0' || m.cefr.plus;
    for (const w of order) {
      if (w === 'qa') {
        const q = qaPick(m, catalog, 1, today, rnd, isQ || (() => false)).filter(
          id => !near.has(id)
        );
        if (q.length) return { id: q[0], p: 1, kind: 'cevap' };
      }
      if (w === 'review' && review.length) return { id: review[0], p: askPhase(st(review[0])) };
      if (w === 'support' && support.length) {
        const id = support[0];
        const x = m.items[id];
        // Çok takılınan cümleye fazla destek: önce dinle-tekrar et
        return { id, p: x.miss >= 2 && x.st <= 1 ? 1 : askPhase(x.st) };
      }
      if (w === 'new') {
        const f = fresh();
        if (f.length) return { id: f[0], p: fresh3 ? 3 : 1 };
      }
    }
    const any = catalog.filter(c => !near.has(c.id));
    const c = any[Math.floor(rnd() * any.length)];
    return { id: c.id, p: askPhase(st(c.id)) };
  }

  // Kısa cevap soruları (İngilizce soru → İngilizce kısa cevap): karşılaşılan yapılardaki evet/hayır
  // soruları; bugün sorulmamış olanlar, az sorulanlar önce. isQ: soru mu (kısa cevabı var mı).
  function qaPick(m, catalog, n, today, rnd, isQ) {
    const met = new Set(catalog.filter(c => c.g && m.items[c.id]).map(c => c.g));
    return shuffle(
      catalog.filter(c => c.g && c.f === '?' && met.has(c.g) && isQ(c.en)),
      rnd
    )
      .filter(c => !(m.items[c.id] && m.items[c.id].qlast === today))
      .sort((a, b) => ((m.items[a.id] || {}).qn || 0) - ((m.items[b.id] || {}).qn || 0))
      .slice(0, n)
      .map(c => c.id);
  }
  function qaUpdate(m, id, ok, today) {
    const it =
      m.items[id] ||
      (m.items[id] = { st: 0, n: 0, ok: 0, miss: 0, due: today, lats: [], w: {}, p3ok: 0 });
    it.qn = (it.qn || 0) + 1;
    if (ok) it.qok = (it.qok || 0) + 1;
    it.qlast = today;
    return it;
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
    else if (kind.startsWith('g:')) {
      // Bir yapı: önce zorlandığın biçimler, sonra görülenler, sonra yeniler (biçimler karışık)
      const g = kind.slice(2);
      const gf = gramFocus(m, catalog);
      const all = catalog.filter(c => c.g === g);
      const score = c => {
        const it = m.items[c.id];
        const weak = cellsOf(c).some(k => gf.weak.has(k)) ? 0 : 1;
        return weak * 2 + (it ? (it.st >= 4 ? 1.5 : 0) : 1) + rnd() * 0.5;
      };
      ids = all
        .map(c => ({ id: c.id, s: score(c) }))
        .sort((a, b) => a.s - b.s)
        .map(x => x.id);
    } else if (kind === 'words') {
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

  // ---- anlama ("Dinle, Türkçesini söyle"): İngilizce cümleyi duyup anlamını Türkçe söylemek.
  // Üretimden ayrı tutulur (basamak değişmez): kelimeler "tanıyor" (rec), cümle ln / lok.
  // Laufer & Goldstein (2004): anlamı hatırlamak (passive recall), kendin çıkarmaktan bir alt basamak.
  function listenUpdate(m, id, ok, today, text) {
    const it =
      m.items[id] ||
      (m.items[id] = { st: 0, n: 0, ok: 0, miss: 0, due: today, lats: [], w: {}, p3ok: 0 });
    it.ln = (it.ln || 0) + 1;
    if (ok) it.lok = (it.lok || 0) + 1;
    it.llast = today;
    if (ok)
      for (const w of new Set(toks(text))) {
        const k = (m.words[w] = m.words[w] || { seen: 0, prod: 0, days: [], miss: 0 });
        k.rec = (k.rec || 0) + 1;
      }
    return it;
  }

  // ---- seviye testi: yapı merdiveni. Temel yapılar CEFR sırasıyla (am/is/are → geniş zaman → … → if/will);
  // her yapıdan PB (3) cümle Türkçeden söylenir: olumlu, olumsuz, soru (biri he/she ile).
  // Yapıyı DOĞRULUK belirler (3'te 2 = biliyor); hız ayrıca kaydedilir, cümlenin basamağını belirler.
  // Art arda 3 yapıda en fazla 1 doğru olursa test durur (kalan yapılar "henüz denenmedi").
  // Sonuç: yapı yapı profil + tahmini CEFR + antrenmanın başlayacağı seviye.
  const PB = 3;
  // order: [{g, cefr}] yapılar sırayla
  function placeStart(order) {
    return { order: order || [], i: 0, blocks: [], miss: 0, done: false, result: null, cefr: null };
  }
  function placeBlock(st, results) {
    const ok = results.filter(r => r.ok).length;
    const fast = results.filter(r => r.ok && r.fast).length;
    const pass = ok >= Math.ceil(results.length * 0.66);
    st.blocks.push({
      g: st.order[st.i].g,
      cefr: st.order[st.i].cefr,
      ok,
      fast,
      n: results.length,
      pass,
      forms: results.map(r => ({ f: r.f, who: r.who, ok: !!r.ok }))
    });
    st.miss = ok <= 1 ? st.miss + 1 : 0;
    st.i++;
    if (st.i >= st.order.length || st.miss >= 3) {
      st.cefr = cefrOf(
        st.order.map(x => {
          const b = st.blocks.find(y => y.g === x.g);
          return { cefr: x.cefr, known: !!(b && b.pass) };
        })
      );
      return end(st, levelFromCefr(st.cefr));
    }
    return st;
  }
  function placeSummary(st) {
    return st.blocks;
  }

  // Tahmini CEFR: bir bantın yapılarının en az %75'i biliniyorsa o bant geçilmiş sayılır; bantlar sırayla.
  // structs: [{cefr, known}] (denenmeyenler bilinmiyor sayılır). Sonuç: {band: 'A0'|'A1'|'A2'|'B1', plus}.
  const BANDS = ['A1', 'A2', 'B1'];
  function cefrOf(all) {
    let band = 'A0',
      plus = false;
    for (const B of BANDS) {
      const inB = all.filter(x => x.cefr === B);
      if (!inB.length) break;
      const k = inB.filter(x => x.known).length;
      if (k / inB.length >= 0.75) band = B;
      else {
        plus = k > 0;
        break;
      }
    }
    return { band, plus };
  }
  // Antrenmanın başlayacağı seviye (cümle uzunluğu): A0 → 0 (sıfırdan), A1'e yakın / A1 → 1, A1+/A2 → 2, A2+ → 3, B1 → 4.
  function levelFromCefr(c) {
    if (!c || c.band === 'A0') return c && c.plus ? 1 : 0;
    if (c.band === 'A1') return c.plus ? 2 : 1;
    if (c.band === 'A2') return c.plus ? 3 : 2;
    return 4;
  }

  // ---- yapı profili: her yapı ve biçim (olumlu / olumsuz / soru / he-she) için üretim kanıtı.
  // durum: 'yok' (veri yok), 'iyi' (≥ %66 doğru, en az 3 deneme), 'orta', 'zor' (< %50); az veride 'iyi1' / 'zor1'.
  // Az veride (1–2 deneme) "ilk izlenim": 'iyi1' / 'zor1' (arayüzde soluk), veri biriktikçe kesinleşir.
  function cellState(n, ok) {
    if (!n) return 'yok';
    const r = ok / n;
    if (n < 3) return r === 0 && n >= 2 ? 'zor' : r >= 0.66 ? 'iyi1' : r < 0.5 ? 'zor1' : 'orta';
    return r >= 0.66 ? 'iyi' : r < 0.5 ? 'zor' : 'orta';
  }
  function gramProfile(m, catalog) {
    const order = [],
      by = {};
    for (const c of catalog) {
      if (!c.g) continue;
      if (!by[c.g]) {
        order.push(c.g);
        by[c.g] = {
          g: c.g,
          cefr: c.cefr,
          n: 0,
          ok: 0,
          cells: { '+': [0, 0], '-': [0, 0], '?': [0, 0], '3s': [0, 0], anl: [0, 0] }
        };
      }
      const it = m.items[c.id];
      if (it && it.ln) {
        by[c.g].cells.anl[0] += it.ln;
        by[c.g].cells.anl[1] += it.lok || 0;
      }
      if (!it || !it.pn) continue;
      const x = by[c.g];
      x.n += it.pn;
      x.ok += it.pok || 0;
      x.cells[c.f][0] += it.pn;
      x.cells[c.f][1] += it.pok || 0;
      if (c.who === '3s') {
        x.cells['3s'][0] += it.pn;
        x.cells['3s'][1] += it.pok || 0;
      }
    }
    const rows = order.map(g => {
      const x = by[g];
      const cells = {};
      for (const k of Object.keys(x.cells)) cells[k] = cellState(x.cells[k][0], x.cells[k][1]);
      return { g, cefr: x.cefr, n: x.n, ok: x.ok, state: cellState(x.n, x.ok), cells };
    });
    const cefr = rows.some(r => r.n)
      ? cefrOf(rows.map(r => ({ cefr: r.cefr, known: r.state === 'iyi' })))
      : null;
    return { rows, cefr };
  }
  // Zayıf yapı-biçim hücreleri ("past:-", "ps:3s") ve sıradaki öğrenme sınırı (henüz "iyi" olmayan ilk 2 yapı).
  function gramFocus(m, catalog) {
    const P = gramProfile(m, catalog);
    const weak = new Set();
    for (const r of P.rows)
      for (const k of Object.keys(r.cells))
        if (r.cells[k] === 'zor' || r.cells[k] === 'zor1') weak.add(r.g + ':' + k);
    const frontier = new Set(
      P.rows
        .filter(r => r.state !== 'iyi')
        .slice(0, 2)
        .map(r => r.g)
    );
    return { weak, frontier };
  }
  const cellsOf = c => (c.g ? [c.g + ':' + c.f].concat(c.who === '3s' ? [c.g + ':3s'] : []) : []);

  function end(st, lvl) {
    st.done = true;
    st.result = lvl;
    return st;
  }

  // Bir seviyenin durumu: kaç cümle, kaçı Otomatik ya da Esnek.
  // Bir seviyenin ilerlemesi: her cümle basamağı kadar katkı yapar (Yeni 0 … Otomatik ve üstü 1);
  // her basamak atlama çubukta görünür. learning: başlanmış ama henüz otomatik olmayanlar.
  function levelStatus(m, catalog, lvl) {
    const ids = catalog.filter(c => c.lvl === lvl).map(c => c.id);
    const st = id => (m.items[id] ? m.items[id].st : 0);
    const auto = ids.filter(id => st(id) >= 4).length;
    const learning = ids.filter(id => st(id) > 0 && st(id) < 4).length;
    const sum = ids.reduce((a, id) => a + Math.min(st(id), 4) / 4, 0);
    return { total: ids.length, auto, learning, pct: ids.length ? sum / ids.length : 0 };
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
    const recOnly = Object.keys(m.words)
      .filter(w => wordRecOnly(m.words[w]))
      .sort();
    // Anlıyor ama söyleyemiyor: duyunca anladığı, Türkçesinden çıkaramadığı cümleler
    const understandNotSay = catalog
      .filter(c => {
        const x = m.items[c.id];
        return x && x.lok > 0 && (x.pn || 0) > 0 && !(x.pok > 0);
      })
      .map(c => c.id);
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
      recOnly,
      understandNotSay,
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
    gramProfile,
    levelFromCefr,
    listenUpdate,
    nextItem,
    qaPick,
    qaUpdate,
    placeStart,
    placeBlock,
    levelStatus,
    maybeLevelUp,
    insights
  };
});
