// Dipakai semua halaman: alat kecil, pegas, tombol magnet, warna kepala, dan sambungan ke Blogger.
// Dicoba berurutan. Setelah blognya pakai domain sendiri, alamat blogspot mengalihkan ke sana dan kadang ditolak browser,
// jadi alamat barunya menjadi cadangan.
const BLOG = ['https://rinanisfatina.blogspot.com', 'https://blog.nisrina.web.id'];

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const akar = document.documentElement, tenang = matchMedia('(prefers-reduced-motion: reduce)');
const hari = t => Date.parse(t + 'T00:00:00Z') / 864e5;
const teksTanggal = (h, opsi = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(h * 864e5).toLocaleDateString('id-ID', { timeZone: 'UTC', ...opsi });

const BULAN = { month: 'long', year: 'numeric' };

const minim = tenang.matches, halus = matchMedia('(pointer: fine)').matches;
const jepit = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/* ---------- satu putaran untuk semua gerak, berhenti kalau tidak ada yang bergerak ---------- */
const kerja = new Set(); let lalu = 0, putaran = 0;
function putar(t) {
  const dt = jepit((t - lalu) / 1000, .001, .033); lalu = t;
  for (const f of kerja) if (f(dt) === false) kerja.delete(f);
  putaran = kerja.size ? requestAnimationFrame(putar) : 0;
}
function gerakkan(f) { kerja.add(f); if (!putaran) { lalu = performance.now(); putaran = requestAnimationFrame(putar); } }
// Pegas: kecepatan ikut terbawa, jadi arahnya bisa berubah di tengah jalan tanpa patah.
function pegas(s, tuju, dt, k = 180, c = 14) { s.v += (k * (tuju - s.x) - c * s.v) * dt; s.x += s.v * dt; }
const diam = (s, tuju = 0, e = .05) => Math.abs(s.x - tuju) < e && Math.abs(s.v) < e;

/* ---------- tombol magnet ---------- */
let magnet = [];
// Dipanggil ulang setiap kali halaman menambah tombol baru.
function cariMagnet() { magnet = $$('[data-magnet]').map(el => magnet.find(m => m.el === el) || { el, x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, tx: 0, ty: 0 }); }
cariMagnet();
if (halus && !minim) {
  const tarik = dt => {
    let hidup = false;
    for (const m of magnet) {
      if (!m.tx && !m.ty && diam(m.x) && diam(m.y)) { if (m.x.x) { m.x.x = m.y.x = 0; for (const v of ['--gx', '--gy', '--regang']) m.el.style.removeProperty(v); } continue; }
      hidup = true; pegas(m.x, m.tx, dt); pegas(m.y, m.ty, dt);
      const laju = Math.hypot(m.x.v, m.y.v), regang = jepit(laju / 2600, 0, .16), arah = Math.atan2(m.y.v, m.x.v);
      m.el.style.setProperty('--gx', m.x.x + 'px'); m.el.style.setProperty('--gy', m.y.x + 'px');
      m.el.style.setProperty('--regang', `rotate(${arah}rad) scale(${1 + regang},${1 - regang}) rotate(${-arah}rad)`);
    }
    return hidup;
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    for (const m of magnet) {
      const r = m.el.getBoundingClientRect(); if (!r.width) { m.tx = m.ty = 0; continue; }
      const dx = e.clientX - (r.left + r.width / 2 - m.x.x), dy = e.clientY - (r.top + r.height / 2 - m.y.x);
      const kena = Math.abs(dx) < r.width / 2 + 44 && Math.abs(dy) < r.height / 2 + 44;
      // Tarikannya makin berat di ujung, supaya tombol tidak menutupi teks di sebelahnya.
      const batas = Math.min(18, r.width * .11), lunak = d => batas * Math.tanh(d * .36 / batas);
      m.tx = kena ? lunak(dx) : 0; m.ty = kena ? lunak(dy) : 0;
    }
    gerakkan(tarik);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { magnet.forEach(m => { m.tx = m.ty = 0; }); gerakkan(tarik); });
}

/* ---------- warna kepala mengikuti lembar di bawahnya ---------- */
const penunjuk = $('.kapan'), kepala = $('.kepala'), menu = $('nav', kepala);
let bagian = [];
const daftarBagian = () => { bagian = $$('[data-dari]'); };
// Yang teratas adalah yang terakhir di dokumen.
const diTitik = y => bagian.findLast(b => { const r = b.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
function warnai(sasaran, el) {
  for (const v of ['--latar', '--fg', '--lapis']) sasaran.style.setProperty(v, el?.style.getPropertyValue(v) || '');
}
const warnaiKepala = () => { warnai(kepala, diTitik(30)); warnai(menu, matchMedia('(max-width:760px)').matches ? diTitik(innerHeight - 20) : diTitik(30)); };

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
const sisip = p => p.gambar.map(g => buat('img', { className: 'sisip', loading: 'lazy', src: seukuran(g.src, 1200), alt: g.alt || `Gambar untuk ${p.judul}` }));
const bait = p => p.baris.join('\n').trim().split(/\n{2,}/).map(b => buat('p', { className: 'bait' }, ...b.split('\n').map(x => buat('span', {}, x))));
const alinea = p => p.baris.filter(Boolean).map(b => buat('p', {}, b));

let terisi = false;
// Zona waktu blognya masih waktu Amerika, jadi tanggalnya dihitung ulang ke WIB.
const hariWIB = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
function dariBlog(data) {
  terisi = true;
  const post = (data?.feed?.entry || []).map(e => ({
    judul: e.title.$t || 'Tanpa judul', slug: '', tanggal: hariWIB(e.published.$t), label: (e.category || []).map(c => c.term.toLowerCase()),
    alamat: (e.link.find(l => l.rel === 'alternate')?.href || BLOG[0]).replace(/^http:/, 'https:'), ...urai(e.content?.$t || e.summary?.$t || ''),
  })).filter(p => p.alamat.startsWith('https://') && (p.gambar.length || p.baris.some(Boolean)));
  if (!post.length) return;
  for (const p of post) p.slug = p.alamat.split('/').pop().replace(/\.html.*$/, '');
  const per = { puisi: [], tulisan: [], karya: [] }; post.forEach(p => per[jenis(p)].push(p));
  saatBlog(per);   // tiap halaman menentukan sendiri apa yang ditampilkan
}
function ambil([asal, ...sisa]) {
  if (!asal) return;
  const s = buat('script', { async: true, src: asal + '/feeds/posts/default?alt=json-in-script&callback=dariBlog&max-results=150' });
  s.onerror = () => ambil(sisa); s.onload = () => { if (!terisi) ambil(sisa); };
  document.head.append(s);
}
