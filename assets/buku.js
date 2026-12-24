// Dicoba berurutan. Setelah blognya pakai domain sendiri, alamat blogspot mengalihkan ke sana dan kadang ditolak browser,
// jadi alamat barunya menjadi cadangan.
const BLOG = ['https://rinanisfatina.blogspot.com', 'https://blog.nisrina.web.id'];

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const akar = document.documentElement, tenang = matchMedia('(prefers-reduced-motion: reduce)');
const hari = t => Date.parse(t + 'T00:00:00Z') / 864e5;
const teksTanggal = (h, opsi = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(h * 864e5).toLocaleDateString('id-ID', { timeZone: 'UTC', ...opsi });

const BULAN = { month: 'long', year: 'numeric' };

/* ---------- warna kepala dan bulan karya mengikuti gulir ---------- */
const penunjuk = $('.kapan'), kepala = $('.kepala'), menu = $('nav', kepala), lembar = $$('.lembar');
let bagian = [], tampil = null, tuju = 0, jalan = 0;
const daftarBagian = () => { bagian = $$('[data-dari]'); };

// Lembar saling menumpuk (position: sticky), jadi posisi aslinya dihitung dari tinggi masing-masing.
function ukur() {
  let y = $('#karya').getBoundingClientRect().top + scrollY;
  for (const l of lembar) {
    l.style.setProperty('--t', l.offsetHeight + 'px');
    l.awal = y; l.tinggi = l.offsetHeight + parseFloat(getComputedStyle(l).marginTop); y += l.tinggi;
  }
}
// Yang teratas adalah yang terakhir di dokumen.
const diTitik = y => bagian.findLast(b => { const r = b.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
function warnai(sasaran, el) {
  for (const v of ['--latar', '--fg']) sasaran.style.setProperty(v, el?.style.getPropertyValue(v) || '');
}
function langkah() {
  jalan = 0;
  tampil = tenang.matches || Math.abs(tuju - tampil) < .6 ? tuju : tampil + (tuju - tampil) * .12;
  penunjuk.textContent = teksTanggal(tampil, BULAN);
  if (tampil !== tuju) jalan = requestAnimationFrame(langkah);
}
function gulir() {
  const tengah = innerHeight * .55, el = diTitik(tengah);
  warnai(kepala, diTitik(30)); warnai(menu, matchMedia('(max-width:760px)').matches ? diTitik(innerHeight - 20) : diTitik(30));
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

/* ---------- Blogger: apa pun yang Nisrina posting di blog tayang di sini ---------- */
// Halaman sudah berisi salinan post lama. Kalau Blogger gagal dimuat, salinan itu yang tetap terbaca.
const buat = (tag, isi = {}, ...anak) => { const e = Object.assign(document.createElement(tag), isi); e.append(...anak); return e; };

// Isi post hanya diambil teks dan gambarnya. HTML dari blog tidak pernah dijalankan.
function urai(html) {
  const d = new DOMParser().parseFromString(html.replace(/\s+/g, ' ').replace(/<br\b[^>]*>|<\/(p|div|li|h\d|blockquote|td)>/gi, '\n'), 'text/html');
  $$('script,style', d).forEach(e => e.remove());
  return {
    baris: d.body.textContent.split('\n').map(b => b.trim()),
    gambar: $$('img', d).map(i => ({ src: (i.getAttribute('src') || '').replace(/^http:/, 'https:'), alt: i.alt })).filter(g => g.src.startsWith('https://')),
  };
}
// Alamat gambar Blogger memuat ukurannya, contohnya /s320/ atau =w640-h480. Ganti untuk meminta ukuran lain.
const seukuran = (src, n) => src.replace(/\/(s\d+|w\d+-h\d+)[^/]*\/([^/]+)$/, `/s${n}/$2`).replace(/=(s\d+|w\d+)[^=/]*$/, `=s${n}`);

// Label puisi, tulisan, atau karya selalu menang. Tanpa label, jenisnya ditebak dari isinya.
function jenis(p) {
  const label = p.label.find(l => ['puisi', 'tulisan', 'karya'].includes(l));
  if (label && (label !== 'karya' || p.gambar.length)) return label;
  const isi = p.baris.filter(Boolean), kata = isi.join(' ').split(' ').length;
  if (p.gambar.length && kata < 60) return 'karya';
  return kata / isi.length > 9 ? 'tulisan' : 'puisi';   // baris puisi pendek, paragraf panjang
}

const kapan = t => buat('time', { dateTime: t }, teksTanggal(hari(t)));
const info = p => buat('p', { className: 'info' }, kapan(p.tanggal), ' ', buat('a', { href: p.alamat }, 'Buka di blog'));
const sisip = p => p.gambar.map(g => buat('img', { className: 'sisip', loading: 'lazy', src: seukuran(g.src, 1200), alt: g.alt || `Gambar untuk ${p.judul}` }));
const bait = p => p.baris.join('\n').trim().split(/\n{2,}/).map(b => buat('p', { className: 'bait' }, ...b.split('\n').map(x => buat('span', {}, x))));
const alinea = p => p.baris.filter(Boolean).map(b => buat('p', {}, b));
const bertanggal = (el, p) => { el.dataset.dari = p.tanggal; return el; };
const lipat = (p, isi) => bertanggal(buat('details', { className: 'tulis' }, buat('summary', {}, p.judul), ...sisip(p), ...isi(p), info(p)), p);
const puisi = p => bertanggal(buat('article', { className: 'puisi' }, buat('h3', {}, p.judul), ...sisip(p), ...bait(p), info(p)), p);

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
let terisi = false;
// Zona waktu blognya masih waktu Amerika, jadi tanggalnya dihitung ulang ke WIB.
const hariWIB = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
function dariBlog(data) {
  terisi = true;
  const post = (data?.feed?.entry || []).map(e => ({
    judul: e.title.$t || 'Tanpa judul', tanggal: hariWIB(e.published.$t), label: (e.category || []).map(c => c.term.toLowerCase()),
    alamat: (e.link.find(l => l.rel === 'alternate')?.href || BLOG[0]).replace(/^http:/, 'https:'), ...urai(e.content?.$t || e.summary?.$t || ''),
  })).filter(p => p.alamat.startsWith('https://') && (p.gambar.length || p.baris.some(Boolean)));
  if (!post.length) return;
  const per = { puisi: [], tulisan: [], karya: [] }; post.forEach(p => per[jenis(p)].push(p));
  // Lima puisi terbaru tampil penuh, yang lebih lama dilipat supaya halamannya tidak kepanjangan.
  if (per.puisi.length) $('#daftar-puisi').replaceChildren(...per.puisi.slice(0, 5).map(puisi), ...per.puisi.slice(5).map(p => lipat(p, bait)));
  if (per.tulisan.length) $('#daftar-tulisan').replaceChildren(...per.tulisan.map(p => lipat(p, alinea)));
  if (per.tulisan.some(p => p.baris.join(' ').includes('jajan siomay bandung'))) $('#siomay')?.remove();
  lembarBlog(per.karya);
  daftarBagian(); ukur(); gulir();
}
function ambil([asal, ...sisa]) {
  if (!asal) return;
  const s = buat('script', { async: true, src: asal + '/feeds/posts/default?alt=json-in-script&callback=dariBlog&max-results=150' });
  s.onerror = () => ambil(sisa); s.onload = () => { if (!terisi) ambil(sisa); };
  document.head.append(s);
}
ambil(BLOG);

/* ---------- mulai ---------- */
$$('[data-kini]').forEach(e => { e.dataset.dari = new Date().toISOString().slice(0, 10); });
daftarBagian(); ukur();
addEventListener('scroll', gulir, { passive: true });
new ResizeObserver(() => { ukur(); gulir(); }).observe($('#karya'));
addEventListener('resize', () => { ukur(); gulir(); });
gulir();
