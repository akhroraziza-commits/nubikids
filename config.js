// Nubikids sozlamalari — faqat shu faylni o'zgartirish kifoya.
window.NUBI = {
  brand: "Nubikids",
  telegram: "charos1N",         // zakaz keladigan Telegram username (@ belgisisiz)
  phone: "",             // masalan: "+998 90 123 45 67"
  instagram: "",         // Instagram username (@ belgisisiz)
  delivery: "Toshkent bo'ylab yetkazib berish. Viloyatlarga pochta orqali.",
  // Admin sahifa tovarlarni shu GitHub repoga yozadi:
  repo: { owner: "akhroraziza-commits", name: "nubikids", branch: "main" }
};

// Tayyor kategoriyalar (admin sahifada tugma bo'lib chiqadi).
window.NUBI.cats = ["Chaqaloqlar", "O'g'il bolalar", "Qizlar"];
// Sotiladigan brendlar (admin sahifada katakcha bo'lib chiqadi).
window.NUBI.brands = ["Tu Baby", "Carter's", "George", "Next", "H&M"];
// Donalab sotiladigan to'plam: har bir donaning sotilgan yoshlari alohida belgilanadi.
window.nubiSizes = p => p.sizes && p.sizes.length ? p.sizes : [""];
window.nubiSoldOut = (p, piece) => window.nubiSizes(p).every(s => (piece.soldSizes || []).includes(s));
window.nubiGone = p => !!p.sold || !!(p.pieces && p.pieces.length && p.pieces.every(pc => window.nubiSoldOut(p, pc)));
// Tovar qaysi kategoriyalarga tegishli (eski, qo'lda yozilgan nomlarni ham tushunadi).
window.nubiCats = p => {
  if (Array.isArray(p.cats)) return p.cats;
  const t = String(p.category || "").toLowerCase().replace(/[^a-z\u0400-\u04ff ]/g, ""), r = [];
  if (/gil|ogl|ugl/.test(t)) r.push("O'g'il bolalar");
  if (/qiz/.test(t)) r.push("Qizlar");
  if (/chaqaloq/.test(t)) r.push("Chaqaloqlar");
  return r.length ? r : (p.category ? [p.category] : []);
};
