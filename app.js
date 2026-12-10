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
    const used = new Set(products.filter(p => !p.soon && !p.sold).flatMap(nubiCats));
    const cats = ["Hammasi", ...(C.cats || []), ...[...used].filter(c => !(C.cats || []).includes(c)), SOON];
    $("chips").innerHTML = cats.map(c => `<button class="chip" aria-pressed="${c === cat}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
  }
  const card = p => `
      <button class="card${p.sold ? " is-sold" : ""}" data-id="${esc(p.id)}">
        <div class="ph">${p.photos && p.photos[0] ? `<img loading="lazy" src="${esc(p.photos[0])}" alt="${esc(p.name)}">` : HANGER}
          ${p.soon ? '<span class="badge soon">Yo\'lda</span>' : p.sold ? '<span class="badge sold">Sotildi</span>' : p.old_price > p.price ? `<span class="badge">−${Math.round(100 - p.price / p.old_price * 100)}%</span>` : ""}
        </div>
        <div class="info">${p.brand ? `<div class="brand">${esc(p.brand)}</div>` : ""}<h3>${esc(p.name)}</h3>
          ${p.soon ? '<div class="price soon">Tez kunda</div>' : `<div class="price">${som(p.price)}${p.old_price > p.price ? `<s>${som(p.old_price)}</s>` : ""}</div>`}
          ${p.sizes && p.sizes.length ? `<div class="sizes-mini">O'lcham: ${esc(p.sizes.join(", "))}</div>` : ""}
        </div>
      </button>`;
  function grid() {
    const q = $("q").value, found = products.filter(p => matches(p, q));
    const soon = found.filter(p => p.soon && (cat === "Hammasi" || cat === SOON || nubiCats(p).includes(cat)));
    const list = cat === SOON ? [] : found.filter(p => !p.soon && !p.sold && (cat === "Hammasi" || nubiCats(p).includes(cat)));
    let h = list.map(card).join("");
    if (soon.length)
      h += `<div class="sec"><h2>Yo'lda kelyapti</h2><p>Bu kiyimlar yo'lda — tez kunda sotuvga chiqadi. Narxi kelganda qo'yiladi.</p></div>` + soon.map(card).join("");
    $("grid").innerHTML = h || `<p class="empty">${q.trim() ? "Hech narsa topilmadi." : "Hozircha tovar yo'q."}</p>`;
  }

  function openProduct(id) {
    const p = find(id); if (!p) return;
    let size = p.sizes && p.sizes.length === 1 ? p.sizes[0] : null;
    const needSize = !p.soon && p.sizes && p.sizes.length > 0;
    const draw = () => {
      $("pdBody").innerHTML = `
        <button class="x" data-close aria-label="Yopish">×</button>
        <div class="gal${p.soon ? " fit" : ""}">${p.photos && p.photos.length ? p.photos.map((u, i) => `<img src="${esc(u)}" alt="${esc(p.name)}" data-zoom="${i}">`).join("") : `<div>${HANGER}</div>`}</div>
        <div class="sheet-in">
          ${p.brand ? `<div class="brand">${esc(p.brand)}</div>` : ""}
          <h2>${esc(p.name)}</h2>
          ${p.soon ? '<div class="price soon">Yo\'lda — tez kunda keladi</div>' : `<div class="price">${som(p.price)}${p.old_price > p.price ? `<s>${som(p.old_price)}</s>` : ""}</div>`}
          ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}
          ${needSize ? `<div class="lbl">O'lchamni tanlang</div><div class="sz">${p.sizes.map(s => `<button data-s="${esc(s)}" aria-pressed="${s === size}">${esc(s)}</button>`).join("")}</div>` : ""}
          ${p.soon ? `${p.sizes && p.sizes.length ? `<p class="desc">O'lchamlar: ${esc(p.sizes.join(", "))}</p>` : ""}<button class="cta tg" id="askBtn">Telegram'da so'rash</button>` : `<button class="cta" id="addBtn" ${p.sold || (needSize && !size) ? "disabled" : ""}>${p.sold ? "Sotilgan" : needSize && !size ? "Avval o'lchamni tanlang" : "Savatga qo'shish"}</button>`}
        </div>`;
    };
    draw();
    $("pdBody").onclick = e => {
      const z = e.target.closest("[data-zoom]");
      if (z) { zoom(p.photos, +z.dataset.zoom); return; }
      const s = e.target.closest("[data-s]");
      if (s) { size = s.dataset.s; draw(); return; }
      if (e.target.closest("#askBtn")) {
        const msg = `Assalomu alaykum! ${C.brand || "Nubikids"} saytida yo'lda kelayotgan «${p.name}» qachon keladi va narxi qancha bo'ladi?`;
        window.open(C.telegram ? `https://t.me/${encodeURIComponent(C.telegram)}?text=${encodeURIComponent(msg)}` : `https://t.me/share/url?url=${encodeURIComponent(location.origin + location.pathname)}&text=${encodeURIComponent(msg)}`, "_blank", "noopener");
        return;
      }
      if (e.target.closest("#addBtn")) {
        const it = cart.find(i => i.id === p.id && i.size === (size || ""));
        it ? it.qty++ : cart.push({ id: p.id, size: size || "", qty: 1 });
        save(); $("pd").close(); openCart();
      }
    };
    $("pd").showModal();
  }

  // Suratni to'liq ekranda ko'rsatish (chapga-o'ngga surib almashtiriladi).
  function zoom(photos, i) {
    if (!$("lb")) document.body.insertAdjacentHTML("beforeend", '<dialog id="lb" class="lb"><div id="lbBody"></div></dialog>');
    $("lbBody").innerHTML = `<button class="x" data-close aria-label="Yopish">×</button>
      <div class="lb-track">${photos.map(u => `<div><img src="${esc(u)}" alt=""></div>`).join("")}</div>
      ${photos.length > 1 ? `<div class="lb-n"><span id="lbN">${i + 1}</span> / ${photos.length}</div>` : ""}`;
    $("lb").showModal();
    const t = $("lbBody").querySelector(".lb-track");
    t.scrollLeft = t.clientWidth * i;
    t.onscroll = () => { const n = $("lbN"); if (n) n.textContent = Math.round(t.scrollLeft / t.clientWidth) + 1; };
    t.onclick = e => { if (e.target.tagName !== "IMG") $("lb").close(); };
  }

  function openCart() {
    cart = cart.filter(i => find(i.id) && !find(i.id).sold && !find(i.id).soon);
    const total = cart.reduce((s, i) => s + find(i.id).price * i.qty, 0);
    $("cdBody").innerHTML = `
      <button class="x" data-close aria-label="Yopish">×</button>
      <div class="sheet-in"><h2>Savatcha</h2>
      ${cart.length ? cart.map((i, n) => { const p = find(i.id); return `
        <div class="row">
          ${p.photos && p.photos[0] ? `<img class="th" src="${esc(p.photos[0])}" alt="">` : '<div class="th"></div>'}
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
      const i = cart[+q.dataset.n]; i.qty += +q.dataset.q;
      if (i.qty < 1) cart.splice(+q.dataset.n, 1);
      openCart(); return;
    }
    if (e.target.closest("#orderBtn")) {
      const lines = cart.map((i, n) => { const p = find(i.id); return `${n + 1}) ${p.name}${i.size ? " — o'lcham " + i.size : ""} — ${i.qty} ta — ${som(p.price * i.qty)}`; });
      const total = cart.reduce((s, i) => s + find(i.id).price * i.qty, 0);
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
  const BRANDS = ["Tu Baby", "H&M", "Carter's", "Next", "George"];
  const AGES = ["0-3 oy", "3-6 oy", "6-12 oy", "1-1,5 yosh", "2-3 yosh", "4-5 yosh"];
  function suggest() {
    const t = $("q").value.trim().toLowerCase();
    const list = !t ? [...BRANDS, ...AGES]
      : /^\d/.test(t) ? AGES.filter(a => a.startsWith(t))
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
