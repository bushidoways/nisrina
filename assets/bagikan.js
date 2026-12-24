// Tombol bagikan: kartu gambar 1080 x 1350 dari satu bait atau satu paragraf, siap untuk Instagram dan WhatsApp.
const bukaKartu = (() => {
const L = 1080, T = 1350, TEPI = 118, HURUF = '"Averia Serif Libre", Georgia, serif';
const kanvas = Object.assign(document.createElement('canvas'), { width: L, height: T }), x = kanvas.getContext('2d');
const daun = Object.assign(new Image(), { src: new URL('../assets/sampul.webp', location.href) });
let p, bagian = [], no = 0, urut = 0, berkas = null, warna;

/* ---------- isi kartu ---------- */
// Puisi dibagi per bait. Bait yang panjang dipecah enam baris, tulisan dibagi per paragraf.
function pecah(naskah) {
  const bait = $$('.bait', naskah).map(b => $$('span', b).map(s => s.textContent).filter(Boolean)).filter(b => b.length);
  if (!bait.length) return $$('p', naskah).map(t => [t.textContent]).filter(b => b[0]);
  return bait.flatMap(b => b.length <= 10 ? [b] : Array.from({ length: Math.ceil(b.length / 6) }, (_, i) => b.slice(i * 6, i * 6 + 6)));
}
function lipat(baris, lebar, inden = '   ') {
  const hasil = [];
  for (const b of baris) {
    let kini = '';
    for (const kata of b.split(/\s+/)) {
      const coba = kini ? kini + ' ' + kata : kata;
      if (kini && x.measureText(coba).width > lebar) { hasil.push(kini); kini = inden + kata; } else kini = coba;
    }
    hasil.push(kini);
  }
  return hasil;
}
function kertas(geser, isi) {
  let b = p.no * 7919; const acak = () => (b = (b * 16807) % 2147483647) / 2147483647;
  x.beginPath(); x.moveTo(44, T - 60);
  for (let i = 0; i <= 80; i++) x.lineTo(44 + i / 80 * (L - 88), 78 + geser + 13 * Math.sin(i * .19 + p.no) + 6 * Math.sin(i * .57 + p.no * 2) + acak() * 9);
  x.lineTo(L - 44, T - 60); x.closePath(); x.fillStyle = isi; x.fill();
}
function gambar() {
  berkas = null;
  const [latar, tinta, titik] = warna, lebar = L - TEPI * 2;
  x.fillStyle = titik; x.fillRect(0, 0, L, T);
  x.save(); x.translate(L / 2, T / 2); x.rotate(p.no % 2 ? -.011 : .011); x.translate(-L / 2, -T / 2);
  kertas(0, '#fff'); kertas(9, latar);
  x.textBaseline = 'alphabetic';

  // judul dengan cetakan kedua yang meleset
  let uj = 78, judul;
  do { uj -= 2; x.font = `300 ${uj}px ${HURUF}`; judul = lipat([p.judul], lebar, ''); } while (uj > 46 && judul.length > 2);
  if (judul.length > 3) judul = [...judul.slice(0, 2), judul[2] + ' …'];
  judul.forEach((t, i) => { const y = 208 + i * uj * 1.04; x.fillStyle = titik; x.fillText(t, TEPI + 4, y + 4); x.fillStyle = tinta; x.fillText(t, TEPI, y); });
  const atas = 208 + (judul.length - 1) * uj * 1.04 + 62, bawah = T - 330, ruang = bawah - atas;

  // isi, hurufnya mengecil sampai muat
  const puisi = JENIS === 'puisi'; let u = puisi ? 60 : 52, isi;
  do { u -= 2; x.font = `400 ${u}px ${HURUF}`; isi = lipat(bagian[no], lebar, puisi ? '   ' : ''); } while (u > 30 && (isi.length * u * 1.42 > ruang || (puisi && u > 42 && isi.length > bagian[no].length)));   // baris puisi sebisanya tidak patah
  const muat = Math.floor(ruang / (u * 1.42));
  if (isi.length > muat) { isi = isi.slice(0, muat); isi[muat - 1] += ' …'; }
  x.fillStyle = tinta; isi.forEach((t, i) => x.fillText(t, TEPI, atas + (i + .8) * u * 1.42));

  // daun gambaran Nisrina, diwarnai tinta edisi ini
  if (daun.naturalWidth) {
    const h = 268, w = Math.round(h * daun.naturalWidth / daun.naturalHeight), d = Object.assign(document.createElement('canvas'), { width: w * 2, height: h * 2 }), c = d.getContext('2d');
    c.imageSmoothingQuality = 'high'; c.drawImage(daun, 0, 0, w * 2, h * 2); c.globalCompositeOperation = 'source-in'; c.fillStyle = tinta; c.fillRect(0, 0, w * 2, h * 2);
    x.drawImage(d, L - TEPI - w + 24, T - 100 - h, w, h);
  }
  x.font = `400 38px ${HURUF}`; x.fillText('Nisrina Fatinawati', TEPI, T - 158); x.fillText('nisrina.web.id', TEPI, T - 108);
  x.restore();

  $('[role=status]', dialog).textContent = `Bagian ${no + 1} dari ${bagian.length}`;
  $('.pilih', dialog).hidden = bagian.length < 2; mundur.disabled = no === 0; maju.disabled = no === bagian.length - 1;
  kanvas.setAttribute('aria-label', `Kartu ${p.judul}: ${bagian[no].join(' ')}`);
  const ini = ++urut;
  kanvas.toBlob(b => { if (ini === urut) berkas = b; }, 'image/png');
}

/* ---------- dialog ---------- */
const dialog = document.createElement('dialog');
dialog.className = 'kartu'; dialog.setAttribute('aria-label', 'Bagikan');
dialog.innerHTML = `<div class="pratinjau"></div><div class="atur"><h2 class="cap"></h2>
<div class="pilih"><button type="button" class="tombol" data-magnet aria-label="Bagian sebelumnya"><span>&#8249;</span></button><span role="status"></span><button type="button" class="tombol" data-magnet aria-label="Bagian berikutnya"><span>&#8250;</span></button></div>
<div class="jalan"><button type="button" class="tombol" data-magnet data-a="gambar"><span>Bagikan gambar</span></button><button type="button" class="tombol" data-magnet data-a="unduh"><span>Unduh gambar</span></button><a class="tombol" data-magnet target="_blank" rel="noopener"><span>WhatsApp</span></a><button type="button" class="tombol" data-magnet data-a="salin"><span>Salin tautan</span></button></div>
<button type="button" class="tutup">Tutup</button></div>`;
$('main').append(dialog); $('.pratinjau', dialog).append(kanvas); kanvas.setAttribute('role', 'img');
const [mundur, maju] = $$('.pilih button', dialog), tGambar = $('[data-a=gambar]', dialog), tSalin = $('[data-a=salin]', dialog);
mundur.addEventListener('click', () => { no--; gambar(); }); maju.addEventListener('click', () => { no++; gambar(); });
$('.tutup', dialog).addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('keydown', e => e.stopPropagation());   // panah di sini bukan untuk pindah kertas

const alamat = () => $('link[rel=canonical]').href + '#' + p.slug;
const jadiFile = () => new File([berkas], `${p.slug}-${no + 1}.png`, { type: 'image/png' });
// Komputer umumnya tidak bisa membagikan gambar langsung, jadi di sana Unduh menjadi tombol pertama.
if (!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] })) tGambar.remove();
tGambar.addEventListener('click', () => { if (berkas) navigator.share({ files: [jadiFile()], text: p.judul + '\n' + alamat() }).catch(() => {}); });
$('[data-a=unduh]', dialog).addEventListener('click', () => {
  if (!berkas) return;
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(berkas), download: jadiFile().name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
});
tSalin.addEventListener('click', async () => {
  const kata = $('span', tSalin);
  try { await navigator.clipboard.writeText(alamat()); kata.textContent = 'Tautan disalin'; } catch { prompt('Salin tautan ini:', alamat()); }
  setTimeout(() => { kata.textContent = 'Salin tautan'; }, 2500);
});

return (tulisan, naskah, palet) => {
  p = tulisan; warna = palet; no = 0; bagian = pecah(naskah); if (!bagian.length) return;
  $('h2', dialog).textContent = `Bagikan ${JENIS} ini`; $('.jalan a', dialog).href = 'https://wa.me/?text=' + encodeURIComponent(p.judul + '\n' + alamat());
  gambar(); dialog.showModal();
  Promise.all([document.fonts.load(`300 60px ${HURUF}`), document.fonts.load(`400 60px ${HURUF}`), daun.decode()]).then(gambar, gambar);
};
})();
