(() => {
  const C = window.NUBI || {};
  const nubiCats = window.nubiCats || (p => p.category ? [p.category] : []);
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const som = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " so'm";
  const HANGER = '<svg viewBox="0 0 64 64" fill="none" stroke="#2b2a33" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M32 22v-3a5 5 0 1 0-5-5"/><path d="M32 22 6 42a4 4 0 0 0 2.5 7h47A4 4 0 0 0 58 42L32 22z"/></svg>';

  const SOON = "Yo'lda";
  let products = [], cat = "Hammasi", cart = [];
  try { cart = JSON.parse(localStorage.getItem("nubi_cart") || "[]"); } catch (e) {}
  const save = () => { try { localStorage.setItem("nubi_cart", JSON.stringify(cart)); } catch (e) {} badge(); };
  const find = id => products.find(p => p.id === id);
  const gone = window.nubiGone, soldOut = window.nubiSoldOut;
  // Telegram xabaridagi surat havolasi: Telegram uni rasm qilib ko'rsatadi.
  const photoLink = u => u ? new URL(u, location.href).href : "";
  const pieceOf = (p, id) => (p.pieces || []).find(x => x.id === id);
  const pieceSold = (pc, s) => (pc.soldSizes || []).includes(s || "");
  // To'plam faqat shu yoshda hech bir donasi sotilmagan bo'lsa butun sotiladi.
  const setFree = (p, s) => !(p.pieces || []).some(pc => pieceSold(pc, s));
  // Shu yoshdan nechta qolgan. Soni yozilmagan tovarda cheklov yo'q.
  const left = (p, s) => !(p.pieces && p.pieces.length) && p.stock && p.stock[s || ""] !== undefined ? p.stock[s || ""] : Infinity;
  const badge = () => {
    const n = cart.reduce((s, i) => s + i.qty, 0);
    $("cartCount").textContent = n; $("cartCount").hidden = !n;
  };

  // Yoshni oyga aylantirib solishtiradi: "1-1,5 yosh" deb qidirilsa "12, 18 oy" ham topiladi.
  const UNIT = "(oylik|oy|ойлик|ой|мес[а-я]*|yoshli|yosh|йош|ёш|лет|года|год)(?![a-zа-яё'])";
  const NUM = "(\\d+(?:\\.\\d+)?)";
  const AGE = new RegExp(`${NUM}(?:\\s*(?:${UNIT})?\\s*[-–—]\\s*${NUM})?\\s*(?:${UNIT})?`, "g");
  const clean = s => String(s ?? "").toLowerCase().replace(/(\d),5(?!\d)/g, "$1.5");
  const isYear = u => /^(y|йош|ёш|лет|год)/.test(u);
  // Ro'yxatdagi yozuvlardan oy oraliqlarini chiqaradi. Birligi yozilmagan son keyingisining birligini oladi.
  function ages(list) {
    const out = []; let next = "";
    [...list].reverse().forEach(raw => {
      let m = [...clean(raw).matchAll(AGE)];
      if (m.some(x => x[2] || x[4])) m = m.filter(x => x[2] || x[4]);
      m.reverse().forEach(x => {
        const a = +x[1], b = +(x[3] || x[1]);
        const u2 = x[4] || x[2] || next, u1 = x[2] || u2;
        if (x[4] || x[2]) next = x[2] || x[4];
        if (!u2 && b > 36) return; // 62, 98 kabi santimetr o'lchamlar yosh emas
        const months = (n, u) => n * ((u ? isYear(u) : b < 3) ? 12 : 1);
        out.push([months(a, u1), months(b, u2)]);
      });
    });
    return out;
  }
  const overlap = ([a, b], [c, d]) => a === b || c === d ? a <= d && c <= b : a < d && c < b;
  function matches(p, q) {
    q = clean(q).trim();
    if (!q) return true;
    const isAge = !q.replace(AGE, "").replace(/[\s,;.\-–—]/g, "");
    if (isAge) {
      const want = ages(q.split(/[,;]/)), have = ages(p.sizes || []);
      return want.some(w => have.some(h => overlap(w, h)));
    }
    return clean([p.brand, p.name, p.desc, ...(p.sizes || []), ...nubiCats(p)].join(" ")).includes(q);
  }

  function chips() {
    const used = new Set(products.filter(p => !p.soon && !gone(p)).flatMap(nubiCats));
    const cats = ["Hammasi", ...(C.cats || []), ...[...used].filter(c => !(C.cats || []).includes(c)), SOON];
    $("chips").innerHTML = cats.map(c => `<button class="chip" aria-pressed="${c === cat}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  }
  const cardPrice = p => {
    const each = (p.pieces || []).filter(pc => pc.price > 0 && !soldOut(p, pc)).map(pc => pc.price);
    if (each.length) return `<div class="price">Donasi ${som(Math.min(...each))}${Math.max(...each) > Math.min(...each) ? "dan" : ""}</div>`;
    return `<div class="price">${som(p.price)}${p.old_price > p.price ? `<s>${som(p.old_price)}</s>` : ""}</div>`;
  };
  const card = p => `
      <button class="card${p.sold ? " is-sold" : ""}" data-id="${esc(p.id)}">
        <div class="ph">${p.photos && p.photos[0] ? `<img loading="lazy" src="${esc(p.photos[0])}" alt="${esc(p.name)}">` : HANGER}
          ${p.soon ? '<span class="badge soon">Yo\'lda</span>' : p.sold ? '<span class="badge sold">Sotildi</span>' : p.old_price > p.price ? `<span class="badge">−${Math.round(100 - p.price / p.old_price * 100)}%</span>` : ""}
          ${p.brand ? `<span class="brand-tag">${esc(p.brand)}</span>` : ""}
        </div>
        <div class="info"><h3>${esc(p.name)}</h3>
          ${p.soon ? '<div class="price soon">Tez kunda</div>' : cardPrice(p)}
          ${p.pieces && p.pieces.length ? '<div class="sizes-mini">Donalab ham sotiladi</div>' : ""}
          ${p.sizes && p.sizes.length ? `<div class="sizes-mini">O'lcham: ${esc(p.sizes.join(", "))}</div>` : ""}
        </div>
      </button>`;
  function grid() {
    const q = $("q").value, found = products.filter(p => matches(p, q));
    const soon = found.filter(p => p.soon && !gone(p) && (cat === "Hammasi" || cat === SOON || nubiCats(p).includes(cat)));
    const list = cat === SOON ? [] : found.filter(p => !p.soon && !gone(p) && (cat === "Hammasi" || nubiCats(p).includes(cat)));
    let h = list.map(card).join("");
    if (soon.length)
      h += `<div class="sec"><h2>Yo'lda kelyapti</h2><p>Bu kiyimlar yo'lda — tez kunda sotuvga chiqadi. Narxi kelganda qo'yiladi.</p></div>` + soon.map(card).join("");
    $("grid").innerHTML = h || `<p class="empty">${q.trim() ? "Hech narsa topilmadi." : "Hozircha tovar yo'q."}</p>`;
  }

  // Tovar va savatcha sahifasining tepa qatori: pastga tushilsa ham ko'rinib turadi.
  const topBar = withCart => {
    const n = cart.reduce((s, i) => s + i.qty, 0);
    return `<div class="bar"><button class="barback" data-close>‹ Orqaga</button><span class="logo">nubi<span>kids</span></span>
      ${withCart ? `<button class="barcart" data-cart>Savatcha${n ? ` <b>${n}</b>` : ""}</button>` : "<i></i>"}</div>`;
  };

  // Statistika (Yandex Metrika): faqat nubi.uz'da sanaydi, ekranni yozib olmaydi.
  if (C.metrika && /(^|\.)nubi\.uz$/.test(location.hostname)) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const tag = document.createElement("script");
    tag.async = true; tag.src = "https://mc.yandex.ru/metrika/tag.js";
    document.head.appendChild(tag);
    window.ym(C.metrika, "init", { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  }
  function track(goal, params) { if (window.ym) window.ym(C.metrika, "reachGoal", goal, params); }
  function openProduct(id) {
    const p = find(id); if (!p) return;
    track("tovar", { tovar: p.name });
    const pieces = p.pieces || [];
    // piece = null bo'lsa butun to'plam tanlangan.
    let piece = pieces.length && !p.soon && !p.price ? pieces.find(x => x.price > 0 && !soldOut(p, x)) || null : null;
    let size = p.sizes && p.sizes.length === 1 ? p.sizes[0] : null;
    const needSize = !p.soon && p.sizes && p.sizes.length > 0;
    const free = s => piece ? !pieceSold(piece, s) : setFree(p, s) && left(p, s) > 0;
    // Shu yoshda kamida bitta donasi qolganmi. Tugagan yosh ham bosiladi, lekin kulrang va chizilgan turadi.
    const sizeOpen = s => pieces.length ? pieces.some(x => !pieceSold(x, s)) : left(p, s) > 0;
    // Tanlangan yoshda to'plam to'liq bo'lmasa, qolgan donasiga o'tadi. Tanlangan dona o'zi qoladi.
    const pickSize = s => {
      size = s;
      if (!piece && !free(s)) piece = pieces.find(x => x.price > 0 && !pieceSold(x, s)) || pieces.find(x => !pieceSold(x, s)) || piece;
    };
    if (size) pickSize(size);
    // Tanlangan dona yoki yosh tugaganmi: rasmlar kulrang, ustida "Sotildi" yozuvi turadi.
    const isSold = () => !p.soon && (size ? (piece ? pieceSold(piece, size) : !sizeOpen(size)) : !!piece && soldOut(p, piece));
    const shown = () => piece ? [piece.photo] : (p.photos || []);
    // off: "sold" — donasi sotilgan, "part" — to'plam bu yoshda to'liq emas.
    // Sotilgan donani ham bosib ko'rish mumkin; to'plam hech bir yoshda to'liq bo'lmasa bosilmaydi.
    const buyable = x => !!x || !needSize || p.sizes.some(s => setFree(p, s));
    const option = (pc, photo, name, price, off) => `<button data-pc="${esc(pc)}" aria-pressed="${(piece ? piece.id : "") === pc}" ${off ? `class="${off}"` : ""} ${buyable(pieceOf(p, pc)) ? "" : "disabled"}>
        <span class="pimg"><img src="${esc(photo)}" alt=""></span><b>${esc(name)}</b><small>${off === "sold" ? "SOTILDI" : off === "part" ? "To'liq emas" : p.soon ? "Tez kunda" : price ? som(price) : "—"}</small></button>`;
    const draw = () => {
      if (!piece && size && !free(size) && sizeOpen(size)) size = null;
      const sold = isSold();
      const price = piece ? piece.price : p.price;
      const noSize = needSize && !size;
      const any = needSize ? p.sizes.some(free) : free("");
      const blocked = p.sold || sold || !price || !any || noSize;
      const label = sold ? (any ? "Bu o'lchami sotuvda tugadi" : "Sotuvda tugadi") : p.sold || !any ? (pieces.length ? "To'plam to'liq qolmagan, donasini tanlang" : "Sotuvda tugadi") : !price ? "Rangini tanlang" : noSize ? "Avval o'lchamni tanlang" : "Savatga qo'shish";
      const photos = shown();
      $("pdBody").innerHTML = `
        ${topBar(true)}
        <div class="pgrid"><div class="gal-wrap${sold ? " sold" : ""}"><div class="gal${p.soon || piece ? " fit" : ""}">${photos.length ? photos.map((u, i) => `<img src="${esc(u)}" alt="${esc(p.name)}" data-zoom="${i}">`).join("") : `<div>${HANGER}</div>`}</div>${arrows(photos.length)}${sold ? '<span class="soldmark">Sotildi</span>' : ""}</div>
        <div class="sheet-in">
          ${p.brand ? `<div class="brand">${esc(p.brand)}</div>` : ""}
          <h2>${esc(p.name)}${piece ? " — " + esc(piece.name) : ""}</h2>
          ${p.soon ? '<div class="price soon">Yo\'lda — tez kunda keladi</div>' : price ? `<div class="price">${som(price)}${!piece && p.old_price > p.price ? `<s>${som(p.old_price)}</s>` : ""}</div>` : ""}
          ${pieces.length ? `<div class="lbl">To'plam yoki donasini tanlang</div><div class="pieces">
            ${p.soon || p.price ? option("", (p.photos || [])[0] || "", "To'plam", p.price, size && !setFree(p, size) ? (sizeOpen(size) ? "part" : "sold") : "") : ""}
            ${pieces.map(x => option(x.id, x.photo, x.name, x.price, soldOut(p, x) || (size && pieceSold(x, size)) ? "sold" : "")).join("")}</div>
            ${p.pieceNote ? `<p class="desc" style="font-size:13px">${esc(p.pieceNote)}</p>` : ""}` : ""}
          ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}
          ${needSize ? `<div class="lbl">O'lchamni tanlang</div><div class="sz">${p.sizes.map(s => `<button data-s="${esc(s)}" aria-pressed="${s === size}" ${(piece ? pieceSold(piece, s) : !sizeOpen(s)) ? 'class="off"' : ""}>${esc(s)}</button>`).join("")}</div>` : ""}
          ${p.soon ? `${p.sizes && p.sizes.length ? `<p class="desc">O'lchamlar: ${esc(p.sizes.join(", "))}</p>` : ""}<button class="cta tg" id="askBtn">Telegram'da so'rash</button>` : `<button class="cta${sold ? " out" : ""}" id="addBtn" ${blocked ? "disabled" : ""}>${label}</button>`}
        </div></div>`;
    };
    draw();
    $("pdBody").onclick = e => {
      if (e.target.closest("[data-cart]")) { $("pd").close(); openCart(); return; }
      const go = e.target.closest("[data-go]");
      if (go) { slide($("pdBody").querySelector(".gal"), +go.dataset.go); return; }
      const z = e.target.closest("[data-zoom]");
      if (z) { zoom(shown(), +z.dataset.zoom); return; }
      const pc = e.target.closest("[data-pc]");
      if (pc) {
        piece = pieceOf(p, pc.dataset.pc) || null;
        if (needSize && !(size && (piece || free(size) || !sizeOpen(size)))) {
          const open = p.sizes.filter(free);
          // Yosh tanlangan bo'lsa bo'sh yoshga o'tadi; tanlanmagan bo'lsa faqat bitta yosh qolganda tanlaydi.
          size = size || open.length === 1 ? open[0] || null : null;
        }
        draw(); return;
      }
      const s = e.target.closest("[data-s]");
      if (s) { pickSize(s.dataset.s); draw(); return; }
      if (e.target.closest("#askBtn")) {
        track("sorash", { tovar: p.name });
        const msg = `Assalomu alaykum! ${C.brand || "Nubikids"} saytida yo'lda kelayotgan «${p.name}${piece ? " — " + piece.name : ""}» qachon keladi va narxi qancha bo'ladi?${shown()[0] ? "\n\n" + photoLink(shown()[0]) : ""}`;
        window.open(C.telegram ? `https://t.me/${encodeURIComponent(C.telegram)}?text=${encodeURIComponent(msg)}` : `https://t.me/share/url?url=${encodeURIComponent(location.origin + location.pathname)}&text=${encodeURIComponent(msg)}`, "_blank", "noopener");
        return;
      }
      if (e.target.closest("#addBtn")) {
        track("savatga", { tovar: p.name });
        const key = piece ? piece.id : "";
        const it = cart.find(i => i.id === p.id && i.size === (size || "") && (i.piece || "") === key);
        if (!it) cart.push({ id: p.id, size: size || "", piece: key, qty: 1 });
        else if (!pieces.length && it.qty < left(p, size)) it.qty++;
        save(); $("pd").close(); openCart();
      }
    };
    $("pd").showModal();
    $("pd").scrollTop = 0;
  }

  // Rasm yonidagi strelkalar (rasm 2 ta va undan ko'p bo'lsa).
  const arrows = n => n > 1 ? '<button class="arr prev" data-go="-1" aria-label="Oldingi rasm">‹</button><button class="arr next" data-go="1" aria-label="Keyingi rasm">›</button>' : "";
  // Oxirgi rasmdan keyin yana birinchisiga qaytadi.
  function slide(t, d) {
    const n = t.children.length, i = (Math.round(t.scrollLeft / t.clientWidth) + d + n) % n;
    t.scrollTo({ left: i * t.clientWidth, behavior: "smooth" });
  }

  // Telefonning "orqaga" tugmasi saytdan chiqib ketmasin, ochiq oynani yopsin.
  // Har bir ochiq oynaga tarixda bitta qadam to'g'ri keladi.
  const openCount = () => document.querySelectorAll("dialog[open]").length;
  new MutationObserver(() => {
    const want = openCount(), have = (history.state && history.state.n) || 0;
    for (let n = have + 1; n <= want; n++) history.pushState({ n }, "");
    if (want < have) history.go(want - have);
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
  addEventListener("popstate", e => {
    const want = (e.state && e.state.n) || 0;
    ["lb", "cd", "pd"].forEach(id => { const d = $(id); if (d && d.open && openCount() > want) d.close(); });
  });

  // Suratni to'liq ekranda ko'rsatish (chapga-o'ngga surib almashtiriladi).
  function zoom(photos, i) {
    if (!$("lb")) document.body.insertAdjacentHTML("beforeend", '<dialog id="lb" class="lb"><div id="lbBody"></div></dialog>');
    $("lbBody").innerHTML = `<button class="x" data-close aria-label="Yopish">×</button><button class="back" data-close>‹ Orqaga</button>
      <div class="lb-track">${photos.map(u => `<div><img src="${esc(u)}" alt=""></div>`).join("")}</div>
      ${arrows(photos.length)}
      ${photos.length > 1 ? `<div class="lb-n"><span id="lbN">${i + 1}</span> / ${photos.length}</div>` : ""}`;
    $("lb").showModal();
    const t = $("lbBody").querySelector(".lb-track");
    t.scrollLeft = t.clientWidth * i;
    t.onscroll = () => { const n = $("lbN"); if (n) n.textContent = Math.round(t.scrollLeft / t.clientWidth) + 1; };
    t.onclick = e => { if (e.target.tagName !== "IMG") $("lb").close(); };
    $("lbBody").onclick = e => { const go = e.target.closest("[data-go]"); if (go) slide(t, +go.dataset.go); };
  }

  // Savatdagi qator: butun tovar yoki to'plamning bitta donasi.
  function line(i) {
    const p = find(i.id), pc = i.piece ? pieceOf(p, i.piece) : null;
    return pc ? { name: `${p.name} — ${pc.name}`, price: pc.price, photo: pc.photo }
              : { name: p.name, price: p.price, photo: p.photos && p.photos[0] };
  }

  function openCart() {
    cart = cart.filter(i => {
      const p = find(i.id); if (!p || p.soon || gone(p)) return false;
      if (!i.piece) {
        i.qty = Math.min(i.qty, left(p, i.size));
        return p.price > 0 && i.qty > 0 && setFree(p, i.size);
      }
      const pc = pieceOf(p, i.piece); return !!pc && pc.price > 0 && !pieceSold(pc, i.size);
    });
    const total = cart.reduce((s, i) => s + line(i).price * i.qty, 0);
    $("cdBody").innerHTML = `
      ${topBar(false)}
      <div class="sheet-in"><h2>Savatcha</h2>
      ${cart.length ? cart.map((i, n) => { const p = line(i); return `
        <div class="row">
          ${p.photo ? `<img class="th" src="${esc(p.photo)}" alt="">` : '<div class="th"></div>'}
          <div><b>${esc(p.name)}</b><small>${i.size ? "O'lcham " + esc(i.size) + " · " : ""}${som(p.price)}</small></div>
          <div class="qty"><button data-q="-1" data-n="${n}" aria-label="Kamaytirish">−</button><b>${i.qty}</b><button data-q="1" data-n="${n}" aria-label="Ko'paytirish">+</button></div>
        </div>`; }).join("") + `
        <div class="total"><span>Jami</span><span>${som(total)}</span></div>
        <div class="lbl">Manzil yoki izoh (ixtiyoriy)</div>
        <textarea id="note" placeholder="Masalan: Chilonzor 5-kvartal, kechki payt"></textarea>
        <button class="cta tg" id="orderBtn">Telegram orqali zakaz berish</button>
        <p class="desc" style="font-size:13px">Tugmani bossangiz Telegram ochiladi va tayyor zakaz matni yoziladi — faqat «Yuborish»ni bosasiz.</p>`
        : '<p class="desc">Savatcha bo\'sh. Yoqqan kiyimni tanlang.</p>'}
      </div>`;
    save();
    if (!$("cd").open) $("cd").showModal();
  }
  $("cdBody").onclick = e => {
    const q = e.target.closest("[data-q]");
    if (q) {
      const i = cart[+q.dataset.n];
      // Har rang va o'lchamdan bittadan bor.
      if (+q.dataset.q > 0 && ((find(i.id).pieces || []).length || i.qty >= left(find(i.id), i.size))) return;
      i.qty += +q.dataset.q;
      if (i.qty < 1) cart.splice(+q.dataset.n, 1);
      openCart(); return;
    }
    if (e.target.closest("#orderBtn")) {
      track("zakaz");
      const lines = cart.map((i, n) => { const p = line(i); return `${n + 1}) ${p.name}${i.size ? " — o'lcham " + i.size : ""} — ${i.qty} ta — ${som(p.price * i.qty)}${p.photo ? "\nRasmi: " + photoLink(p.photo) : ""}`; });
      const total = cart.reduce((s, i) => s + line(i).price * i.qty, 0);
      const note = $("note").value.trim();
      const msg = `Assalomu alaykum! ${C.brand || "Nubikids"} saytidan zakaz:\n\n${lines.join("\n")}\n\nJami: ${som(total)}${note ? "\n\nManzil/izoh: " + note : ""}`;
      const url = C.telegram
        ? `https://t.me/${encodeURIComponent(C.telegram)}?text=${encodeURIComponent(msg)}`
        : `https://t.me/share/url?url=${encodeURIComponent(location.origin + location.pathname)}&text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank", "noopener");
    }
  };

  document.addEventListener("click", e => {
    if (e.target.closest("[data-close]")) e.target.closest("dialog").close();
    else if (e.target.tagName === "DIALOG") e.target.close();
    const c = e.target.closest(".chip"); if (c) { cat = c.dataset.c; chips(); grid(); }
    const card = e.target.closest(".card"); if (card) openProduct(card.dataset.id);
  });
  $("cartBtn").onclick = openCart;
  // Qidiruvda yordam: firma va yosh bo'yicha tayyor variantlar.
  const BRANDS = C.brands || [];
  const AGES = ["0-3 oy", "3-6 oy", "6-12 oy", "1-1,5 yosh", "1,5-2 yosh", "2-3 yosh", "4-5 yosh"];
  // Yozayotganda chiqadigan hamma yosh variantlari: "1,5" yozilsa "1,5-2 yosh" taklif qilinadi.
  const TYPED = ["0-3 oy", "3-6 oy", "6-9 oy", "6-12 oy", "9-12 oy", "12-18 oy", "18-24 oy", "24-36 oy",
    "1-1,5 yosh", "1,5-2 yosh", "2-3 yosh", "2,5-3 yosh", "3-4 yosh", "4-5 yosh", "5-6 yosh", "6-7 yosh", "7-8 yosh"];
  function ageHints(t) {
    const num = t.replace(/\./g, ",").replace(/\s+/g, "").replace(/[–—]/g, "-").match(/^[\d,-]+/)[0];
    const unit = /y|й|ё/.test(t.replace(/oy/g, "")) ? "yosh" : /o|о|м/.test(t) ? "oy" : "";
    const fits = a => !unit || a.endsWith(unit);
    // "1,5" yoki "1-" kabi yozilganda son to'liq mos kelishi kerak, "1" yozilganda esa boshlanishi.
    const start = TYPED.filter(a => fits(a) && a.startsWith(num));
    return start.length ? start : TYPED.filter(a => fits(a) && a.split(" ")[0].split("-")[1] === num.replace(/[,-]+$/, ""));
  }
  function suggest() {
    const t = $("q").value.trim().toLowerCase();
    const list = !t ? [...BRANDS, ...AGES]
      : /^\d/.test(t) ? ageHints(t)
      : BRANDS.filter(b => b.toLowerCase().replace(/[^a-z]/g, "").startsWith(t.replace(/[^a-z]/g, "") || "?"));
    const show = list.filter(s => s.toLowerCase() !== t);
    $("sug").innerHTML = show.map(s => `<button type="button" data-sug="${esc(s)}">${esc(s)}</button>`).join("");
    $("sug").hidden = !show.length;
  }
  $("q").oninput = () => { cat = "Hammasi"; chips(); grid(); suggest(); };
  $("q").onfocus = suggest;
  $("q").onkeydown = e => { if (e.key === "Enter" || e.key === "Escape") { $("sug").hidden = true; $("q").blur(); } };
  $("sug").onpointerdown = e => e.preventDefault(); // bosilganda maydon fokusi yo'qolmasin
  $("sug").onclick = e => {
    const b = e.target.closest("[data-sug]"); if (!b) return;
    $("q").value = b.dataset.sug; cat = "Hammasi"; chips(); grid(); $("q").blur(); $("sug").hidden = true;
  };
  $("q").onblur = () => { $("sug").hidden = true; };

  $("footDelivery").textContent = C.delivery || "";
  $("footLinks").innerHTML = [
    C.telegram && `<a href="https://t.me/${esc(C.telegram)}">Telegram</a>`,
    C.instagram && `<a href="https://instagram.com/${esc(C.instagram)}">Instagram</a>`,
    C.phone && `<a href="tel:${esc(C.phone.replace(/[^+\d]/g, ""))}">${esc(C.phone)}</a>`
  ].filter(Boolean).join("");

  fetch("products.json?t=" + Date.now()).then(r => r.json()).then(d => { products = d; chips(); grid(); badge(); })
    .catch(() => { $("grid").innerHTML = '<p class="empty">Tovarlarni yuklab bo\'lmadi. Sahifani yangilang.</p>'; });
})();
