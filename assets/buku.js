// Halaman depan: karya yang bertumpuk, gambar yang membesar, dan dua pintu ke ruang baca.
const lembar = $$('.lembar');
let tampil = null, tuju = 0, jalan = 0;

// Lembar saling menumpuk (position: sticky), jadi posisi aslinya dihitung dari tinggi masing-masing.
function ukur() {
  let y = $('#karya').getBoundingClientRect().top + scrollY;
  for (const l of lembar) {
    l.style.setProperty('--t', l.offsetHeight + 'px');
    l.awal = y; l.tinggi = l.offsetHeight + parseFloat(getComputedStyle(l).marginTop); y += l.tinggi;
  }
}
function langkah() {
  jalan = 0;
  tampil = tenang.matches || Math.abs(tuju - tampil) < .6 ? tuju : tampil + (tuju - tampil) * .12;
  penunjuk.textContent = teksTanggal(tampil, BULAN);
  if (tampil !== tuju) jalan = requestAnimationFrame(langkah);
}
function gulir() {
  const tengah = innerHeight * .55, el = diTitik(tengah);
  warnaiKepala();
  if (!el) return;
  const r = el.getBoundingClientRect(), a = hari(el.dataset.dari), b = hari(el.dataset.sampai || el.dataset.dari);
  const maju = el.awal === undefined ? (tengah - r.top) / r.height : (scrollY + tengah - el.awal) / el.tinggi;
  tuju = Math.round(a + (b - a) * Math.min(1, Math.max(0, maju)));
  tampil ??= tenang.matches ? tuju : tuju - 900;
  jalan ||= requestAnimationFrame(langkah);
}
// Fokus keyboard bisa jatuh ke lembar yang sedang tertutup. Gulir ke lembar itu.
const jagaFokus = l => l.addEventListener('focusin', e => {
  if (e.target.matches(':focus-visible') && !zoom.open) scrollTo({ top: Math.max(l.awal, l.awal + e.target.offsetTop + e.target.offsetHeight + 120 - innerHeight), behavior: 'instant' });
});
lembar.forEach(jagaFokus);

/* ---------- karya diperbesar ---------- */
const zoom = $('#zoom'), karya = $$('.tiga a'), besar = $('img', zoom);
let ke = 0, asal = null;
function isi(i) {
  ke = (i + karya.length) % karya.length;
  const a = karya[ke];
  besar.src = a.href; besar.alt = $('img', a).alt;
  $('figcaption', zoom).replaceChildren(...[...$('figcaption', a.parentElement).childNodes].map(n => n.cloneNode(true)));
  warnai(zoom, a.closest('.lembar'));
}
// Gambar membesar dari kotaknya sendiri dan kembali ke sana. Tanpa View Transitions, langsung berganti.
function morf(dari, menuju, ubah) {
  if (tenang.matches || !document.startViewTransition || !dari || !menuju) return ubah();
  dari.style.viewTransitionName = 'karya';
  document.startViewTransition(async () => { dari.style.viewTransitionName = ''; ubah(); menuju.style.viewTransitionName = 'karya'; await besar.decode().catch(() => {}); })
    .finished.finally(() => { dari.style.viewTransitionName = menuju.style.viewTransitionName = ''; });
}
function buka(i, pemicu) { asal = pemicu; morf($('img', pemicu), besar, () => { isi(i); zoom.showModal(); }); }
function tutup() { morf(besar, asal && (asal === karya[ke] || asal.pathname === karya[ke].pathname) ? $('img', asal) : null, () => zoom.close()); }
const klik = (a, i) => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); buka(i, a); });
karya.forEach(klik);
$$('[data-buka]').forEach(a => klik(a, karya.findIndex(k => k.pathname === a.pathname)));
$('#sebelum').addEventListener('click', () => isi(ke - 1));
$('#lanjut').addEventListener('click', () => isi(ke + 1));
$('#tutup').addEventListener('click', tutup);
zoom.addEventListener('cancel', e => { e.preventDefault(); tutup(); });
zoom.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') isi(ke - 1); if (e.key === 'ArrowRight') isi(ke + 1); });

/* ---------- karya baru dari blog ---------- */
function figur(k) {
  const img = buat('img', { loading: 'lazy', crossOrigin: 'anonymous', width: 640, height: 640, alt: k.alt });
  // Server gambar lama tidak memberi izin lintas situs. Muat ulang tanpa izin itu, hanya efek tintanya yang hilang.
  img.addEventListener('error', () => { img.removeAttribute('crossorigin'); img.src = seukuran(k.src, 640); }, { once: true });
  img.src = seukuran(k.src, 640);
  return buat('figure', {}, buat('a', { href: seukuran(k.src, 1600) }, img), buat('figcaption', {}, ...k.teks.map(t => buat('p', {}, t)), kapan(k.tanggal)));
}
const lembarTetap = lembar.length, karyaTetap = karya.length;
function lembarBlog(post) {
  lembar.splice(lembarTetap).forEach(l => l.remove()); karya.length = karyaTetap;
  const semua = post.toReversed().flatMap(p => p.gambar.map((g, i) => ({ ...g, alt: g.alt || p.judul, judul: p.judul, tanggal: p.tanggal, teks: i ? [p.judul] : [p.judul, ...p.baris.filter(Boolean)] })));
  for (let i = 0; i < semua.length; i += 3) {
    const tiga = semua.slice(i, i + 3), a = tiga[0].tanggal, b = tiga.at(-1).tanggal;
    const bulan = [...new Set([a, b].map(t => teksTanggal(hari(t), BULAN)))].join(' sampai ');
    const satu = new Set(tiga.map(k => k.judul)).size === 1;
    const l = buat('article', { className: 'lembar' }, buat('header', {}, buat('h3', {}, satu ? tiga[0].judul : 'Karya dari blog'), buat('p', {}, bulan + '.')), buat('div', { className: 'tiga' }, ...tiga.map(figur)));
    l.style.cssText = `--latar:${i % 2 ? '#d8dbe4' : '#e9ebf0'};--fg:#000`; l.dataset.dari = a; l.dataset.sampai = b;
    $('#karya').append(l); lembar.push(l); jagaFokus(l);
    $$('.tiga a', l).forEach(x => { klik(x, karya.length); karya.push(x); });
  }
  dispatchEvent(new Event('lembar-baru'));
}
/* ---------- pintu ke ruang puisi dan ruang tulisan: isinya selalu yang terbaru ---------- */
function pintu(id, p, cuplik) {
  const el = $('#' + id);
  el.dataset.dari = p.tanggal; $('h3', el).textContent = p.judul; $('.cuplik', el).replaceChildren(...cuplik(p));
}
const singkat = t => { const k = t.split(' '); return k.length > 42 ? k.slice(0, 42).join(' ') + ' …' : t; };
function saatBlog(per) {
  lembarBlog(per.karya);
  if (per.puisi.length) pintu('puisi', per.puisi[0], p => [buat('p', { className: 'bait' }, ...p.baris.filter(Boolean).slice(0, 4).map(b => buat('span', {}, b)))]);
  // Cerita siomay (5 Desember 2026) hanya ada di Instagram, jadi tetap di pintu sampai ada tulisan yang lebih baru.
  if (per.tulisan[0]?.tanggal > '2026-12-05') pintu('tulisan', per.tulisan[0], p => [buat('p', {}, singkat(p.baris.filter(Boolean).slice(0, 3).join(' ')))]);
  daftarBagian(); ukur(); gulir();
}
ambil(BLOG);

/* ---------- mulai ---------- */
$$('[data-kini]').forEach(e => { e.dataset.dari = new Date().toISOString().slice(0, 10); });
daftarBagian(); ukur();
addEventListener('scroll', gulir, { passive: true });
new ResizeObserver(() => { ukur(); gulir(); }).observe($('#karya'));
addEventListener('resize', () => { ukur(); gulir(); });
gulir();
