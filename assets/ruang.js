// Ruang puisi dan ruang tulisan. Keduanya memakai berkas ini, dibedakan data-jenis di <main>.
// Kertas, tinta, dan warna cetakan kedua, dari kuning hangat. Warnanya mengikuti nomor edisi, jadi satu tulisan selalu berwarna sama.
const WARNA = {
  puisi: [['#e0a03c', '#23281f', '#ffd98a'], ['#f3f1e6', '#23281f', '#e0a03c'], ['#ffd98a', '#23281f', '#ff9a6b'], ['#ecdfc6', '#23281f', '#ff9a6b']],
  tulisan: [['#ecdfc6', '#23281f', '#ff9a6b'], ['#ffd98a', '#23281f', '#ff9a6b'], ['#e0a03c', '#23281f', '#ffd98a']],
};
const ruang = $('main'), JENIS = ruang.dataset.jenis, SEBUTAN = JENIS === 'puisi' ? 'Puisi' : 'Tulisan';
const wadah = $('#isi'), depan = $('.depan'), indeks = $('.indeks');

const palet = no => WARNA[JENIS][(no - 1) % WARNA[JENIS].length];
// Halaman muka: kuning lampu untuk puisi, kuning tua untuk tulisan. Bertukar kalau kertas teratas kebetulan sewarna.
const MUKA = [['#ffd98a', '#23281f', '#ff9a6b'], ['#e0a03c', '#23281f', '#ffd98a']];
const paletMuka = () => (JENIS === 'puisi' ? MUKA : MUKA.toReversed()).find(w => w[0] !== palet(daftar.length)[0]);
function kertasi(el, [latar, fg, titik]) {
  for (const [k, v] of Object.entries({ '--latar': latar, '--fg': fg, '--titik': titik, '--kertas': latar, '--tinta': fg })) el.style.setProperty(k, v);
}
// Tepi sobekan: gelombang besar ditambah gerigi kecil. Bentuknya tetap untuk nomor yang sama.
function sobek(el, no) {
  let b = no * 7919; const acak = () => (b = (b * 16807) % 2147483647) / 2147483647, serat = [], isi = [];
  for (let i = 0; i <= 90; i++) {
    const x = i / 90 * 100, y = 16 + 9 * Math.sin(i * .19 + no) + 5 * Math.sin(i * .57 + no * 2) + acak() * 5;
    serat.push(`${x.toFixed(2)}% ${y.toFixed(1)}px`); isi.push(`${x.toFixed(2)}% ${(y + 3 + acak() * 5).toFixed(1)}px`);
  }
  for (const [k, v] of [['--serat', serat], ['--sobek', isi]]) el.style.setProperty(k, `polygon(${v.join()},100% 100%,0 100%)`);
}
const tombol = (tag, teks, sifat) => { const t = buat(tag, { className: 'tombol', ...sifat }, buat('span', {}, teks)); t.dataset.magnet = ''; return t; };

let daftar = [];
function pasang(baru) {
  daftar = baru.toSorted((a, b) => b.tanggal.localeCompare(a.tanggal));
  const n = daftar.length;
  wadah.replaceChildren(...daftar.flatMap((p, i) => {
    const no = n - i, lanjut = daftar[i + 1];
    const bagi = tombol('button', `Bagikan ${JENIS} ini`, { type: 'button' });
    const edisi = buat('p', { className: 'edisi' }, `No. ${no}`, kapan(p.tanggal));
    const aksi = buat('div', { className: 'aksi' }, bagi, tombol('a', lanjut ? `${SEBUTAN} berikutnya` : 'Kembali ke daftar', { href: '#' + (lanjut ? lanjut.slug : 'atas') }));
    const naskah = buat('div', { className: 'naskah' }, ...p.isi), judul = buat('h2', { className: 'cap' }, p.judul);
    bagi.addEventListener('click', () => { kertasi($('.kartu'), palet(no)); bukaKartu({ ...p, no }, naskah, palet(no)); });
    if (JENIS === 'tulisan') { const g = buat('i', { className: 'garis' }); g.setAttribute('aria-hidden', 'true'); naskah.append(g); }
    const k = JENIS === 'puisi' ? buat('article', { className: 'kertas' }, judul, edisi, naskah, aksi)
      : buat('article', { className: 'kertas' }, judul, buat('div', { className: 'koran' }, buat('div', { className: 'samping' }, edisi, aksi), naskah));
    kertasi(k, palet(no)); sobek(k, no); k.style.setProperty('--miring', (no % 2 ? 2.2 : -2.2) + 'deg'); k.dataset.dari = p.tanggal;
    // Tombol di kertas yang tertutup tetap bisa dicapai dengan keyboard.
    const jangkar = buat('span', { className: 'jangkar', id: p.slug });
    k.addEventListener('focusin', e => { if (e.target.matches(':focus-visible') && diTitik(innerHeight / 2) !== k) jangkar.scrollIntoView({ behavior: 'instant' }); });
    return [jangkar, k];
  }));
  indeks.replaceChildren(...daftar.map((p, i) => {
    const a = buat('a', { href: '#' + p.slug }, buat('span', {}, `No. ${n - i}`), buat('b', {}, p.judul), kapan(p.tanggal)); a.dataset.no = n - i;
    return buat('li', {}, a);
  }));
  kertasi(depan, paletMuka()); depan.dataset.dari = daftar[0].tanggal;
  daftarBagian(); cariMagnet(); ukur(); gulir();
}

const ukur = () => $$('.kertas').forEach(k => k.style.setProperty('--t', k.offsetHeight + 'px'));
function gulir() {
  warnaiKepala();
  const el = diTitik(innerHeight * .5); if (el) penunjuk.textContent = teksTanggal(hari(el.dataset.dari), BULAN);
}

/* ---------- interaksi ---------- */
const sentuh = e => { const a = e.type.endsWith('leave') || e.type.endsWith('out') ? null : e.target.closest('a'); kertasi(depan, a ? palet(+a.dataset.no) : paletMuka()); warnaiKepala(); };
indeks.addEventListener('pointerover', sentuh); indeks.addEventListener('focusin', sentuh);
indeks.addEventListener('pointerleave', sentuh); indeks.addEventListener('focusout', sentuh);
addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
  const i = $$('.kertas').indexOf(diTitik(innerHeight * .5)) + (e.key === 'ArrowRight' ? 1 : -1);
  (i < 0 ? depan : $$('.jangkar')[Math.min(i, daftar.length - 1)]).scrollIntoView();
});
if (halus && !minim) addEventListener('pointermove', e => {
  ruang.style.setProperty('--rx', (e.clientX / innerWidth - .5).toFixed(3)); ruang.style.setProperty('--ry', (e.clientY / innerHeight - .5).toFixed(3));
}, { passive: true });

/* ---------- isi: salinan di halaman dulu, lalu yang terbaru dari Blogger ---------- */
const salinan = $$('.kertas').map(k => ({ slug: k.previousElementSibling.id, judul: $('h2', k).textContent, tanggal: k.dataset.dari, isi: [...$('.naskah', k).childNodes], lokal: 'lokal' in k.dataset }));
function saatBlog(per) {
  const blog = per[JENIS].map(p => ({ slug: p.slug, judul: p.judul, tanggal: p.tanggal, isi: [...sisip(p), ...(JENIS === 'puisi' ? bait(p) : alinea(p))], teks: p.baris.join(' ') }));
  if (!blog.length) return;
  // Cerita siomay hanya ada di Instagram. Salinannya dipakai sampai Nisrina memuatnya di blog.
  const lokal = salinan.filter(s => s.lokal && !blog.some(b => b.teks.includes('jajan siomay bandung')));
  pasang([...blog, ...lokal]);
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView({ behavior: 'instant' });
}
pasang(salinan);
addEventListener('scroll', gulir, { passive: true });
new ResizeObserver(() => { ukur(); gulir(); }).observe(wadah);
addEventListener('resize', () => { ukur(); gulir(); });
ambil(BLOG);
