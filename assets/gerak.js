// Gerak: daun yang bisa disentuh, tepi tinta, warna yang merembes, tombol magnet, dan coretan.
// Semua di berkas ini tambahan. Kalau gagal atau pengunjung memilih gerak minimal, halamannya tetap utuh.
(() => {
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
if (halus && !minim) {
  const magnet = $$('[data-magnet]').map(el => ({ el, x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, tx: 0, ty: 0 }));
  const tarik = dt => {
    let hidup = false;
    for (const m of magnet) {
      if (!m.tx && !m.ty && diam(m.x) && diam(m.y)) { if (m.x.x) { m.x.x = m.y.x = 0; m.el.style.cssText = ''; } continue; }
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

/* ---------- coretan di kotak huruf yang masih kosong ---------- */
if (halus) {
  const ket = $('.coret'), hapus = $('#hapus'), kanvas = [];
  ket.hidden = false;
  $$('.abjad li:not(:has(a))').forEach(li => {
    const k = li.appendChild(document.createElement('canvas')); k.setAttribute('aria-hidden', 'true'); kanvas.push(k);
    let x, y, w = 2;
    k.addEventListener('pointerdown', e => {
      if (!k.width || k.width === 300) { k.width = k.clientWidth * 2; k.height = k.clientHeight * 2; }
      k.setPointerCapture(e.pointerId); x = e.offsetX * 2; y = e.offsetY * 2; e.preventDefault();
    });
    k.addEventListener('pointermove', e => {
      if (!e.buttons || x === undefined) return;
      const c = k.getContext('2d'); c.lineCap = 'round';
      for (const p of e.getCoalescedEvents?.() || [e]) {
        const nx = p.offsetX * 2, ny = p.offsetY * 2;
        w += (jepit(7 - Math.hypot(nx - x, ny - y) * .12, 2.4, 7) - w) * .3;
        c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny;
      }
      hapus.hidden = false;
    });
  });
  hapus.addEventListener('click', () => { kanvas.forEach(k => k.getContext('2d').clearRect(0, 0, k.width, k.height)); hapus.hidden = true; });
}

/* ---------- geser gambar besar: ikut jari, lalu terlempar sesuai kecepatannya ---------- */
{
  let mulai = null, v = 0, tx = 0, akhir = 0; const s = { x: 0, v: 0 };
  const pasang = () => { besar.style.transform = s.x ? `translateX(${s.x}px) rotate(${s.x * .012}deg)` : ''; };
  const balik = dt => { pegas(s, 0, dt, 260, 26); if (diam(s, 0, .4)) { s.x = s.v = 0; pasang(); return false; } pasang(); };
  besar.addEventListener('pointerdown', e => { if (e.button) return; mulai = e.clientX - s.x; tx = e.clientX; akhir = e.timeStamp; v = 0; kerja.delete(balik); besar.setPointerCapture(e.pointerId); });
  besar.addEventListener('pointermove', e => {
    if (mulai === null) return;
    const dt = Math.max(1, e.timeStamp - akhir) / 1000; v += ((e.clientX - tx) / dt - v) * .5; tx = e.clientX; akhir = e.timeStamp;
    s.x = e.clientX - mulai; pasang();
  });
  const lepas = e => {
    if (mulai === null) return; mulai = null;
    if (e.timeStamp - akhir > 90) v = 0;
    const jatuh = s.x + v * .18, lebar = innerWidth;
    s.v = v;
    if (e.type === 'pointerup' && Math.abs(jatuh) > Math.min(160, lebar * .22)) { isi(ke + (jatuh < 0 ? 1 : -1)); s.x = -Math.sign(jatuh) * lebar * .45; s.v = v * .4; }
    if (minim) { s.x = s.v = 0; pasang(); } else gerakkan(balik);
  };
  besar.addEventListener('pointerup', lepas); besar.addEventListener('pointercancel', lepas);
}

if (minim) return;

/* ---------- kecepatan gulir dan tepi tinta tiap lembar ---------- */
const laju = { x: 0, v: 0 }; let yLalu = scrollY, fase = 0;
const angin = [];
function tepi(l, i) {
  const atas = l.getBoundingClientRect().top; if (atas > innerHeight || atas < -200) { if (l.style.clipPath) l.style.clipPath = ''; return; }
  const kuat = jepit(atas / (innerHeight * .25)) * jepit(.42 + Math.abs(laju.x) * .016, 0, 1), t = l.tepian, n = 56; let p = '';
  for (let k = 0; k <= n; k++) {
    const u = k / n * 9 + i * 7.3;
    const o = .5 + .24 * Math.sin(u + fase) + .16 * Math.sin(u * 2.3 - fase * 1.4) + .1 * Math.sin(u * 5.7 + fase * 2.1);
    p += `,${k / n * 100}% ${(o * kuat * t).toFixed(1)}px`;
  }
  l.style.clipPath = `polygon(${p.slice(1)},100% 100%,0 100%)`;
}
const arus = dt => {
  const d = scrollY - yLalu; yLalu = scrollY;
  pegas(laju, d, dt, 90, 15); fase += dt * (.35 + Math.abs(laju.x) * .05);
  lembar.forEach(tepi); angin.forEach(f => f(laju.x));
  return !(d === 0 && diam(laju, 0, .15));
};
const ukurTepi = () => lembar.forEach(l => { l.tepian = -parseFloat(getComputedStyle(l).marginTop); });
ukurTepi(); for (const n of ['resize', 'lembar-baru']) addEventListener(n, () => { ukurTepi(); gerakkan(arus); });
addEventListener('scroll', () => gerakkan(arus), { passive: true }); gerakkan(arus);

/* ---------- WebGL ---------- */
const VS = '#version 300 es\nin vec2 a;out vec2 uv;void main(){uv=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0,1);}';
const DERAU = `float h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}
float d(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){return d(p)*.5+d(p*2.1+3.)*.28+d(p*4.7+9.)*.15+d(p*11.)*.07;}`;
function pabrik(FS) {
  const k = document.createElement('canvas'), gl = k.getContext('webgl2', { alpha: true, premultipliedAlpha: true }); if (!gl) return null;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;' + DERAU + FS]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null; }
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const lok = {}, u = n => lok[n] ??= gl.getUniformLocation(pr, n);
  const tekstur = (unit, saring = gl.LINEAR) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [p, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, saring], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    return t;
  };
  return { k, gl, u, tekstur };
}

/* ---------- daun sampul: jala pegas kecil yang ditarik kursor ---------- */
const wadah = $('.daun'), gbrDaun = $('img', wadah);
gbrDaun.decode().then(() => {
  const P = pabrik(`uniform sampler2D g,m;uniform float tumbuh,ayun,lebih;uniform vec4 warna;
  void main(){vec2 p=uv*(1.+2.*lebih)-lebih;vec2 s=texture(m,uv).rg;float y=max(p.y,0.);p-=s;p.x-=ayun*y*y;p.y-=abs(ayun)*y*.12;
  if(p.x<0.||p.y<0.||p.x>1.||p.y>1.){o=vec4(0);return;}
  float t=texture(g,p,-.6).a;float f=tumbuh*1.35-.15;t*=smoothstep(f+.05,f-.05,p.y+(fbm(p*vec2(9.,14.))-.5)*.34);o=vec4(warna.rgb*t,t);}`);
  if (!P) return;
  const { gl, k, u, tekstur } = P, X = 22, Y = 32, LEBIH = .14;
  const dx = new Float32Array(X * Y), dy = new Float32Array(X * Y), vx = new Float32Array(X * Y), vy = new Float32Array(X * Y), kirim = new Float32Array(X * Y * 2);
  tekstur(0, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gbrDaun); gl.generateMipmap(gl.TEXTURE_2D);
  tekstur(1); gl.uniform1i(u('g'), 0); gl.uniform1i(u('m'), 1); gl.uniform1f(u('lebih'), LEBIH); gl.uniform4f(u('warna'), 0, 0, 0, 1);
  const ayun = { x: .0, v: .55 }; let umur = 0, px, py, pt;
  k.setAttribute('aria-hidden', 'true'); wadah.append(k); wadah.classList.add('hidup');
  const ukuran = () => { const d = Math.min(devicePixelRatio, 2); k.width = k.clientWidth * d; k.height = k.clientHeight * d; };
  ukuran(); new ResizeObserver(() => { ukuran(); gerakkan(hidup); }).observe(wadah);
  function hidup(dt) {
    umur += dt; let besarGerak = 0;
    for (let n = 0; n < 2; n++) {
      const h = dt / 2;
      for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
        const q = j * X + i, a = q - (j > 0) * X, b = q + (j < Y - 1) * X, l = q - (i > 0), r = q + (i < X - 1);
        vx[q] += (-70 * dx[q] + 420 * (dx[a] + dx[b] + dx[l] + dx[r] - 4 * dx[q]) - 5.5 * vx[q]) * h;
        vy[q] += (-70 * dy[q] + 420 * (dy[a] + dy[b] + dy[l] + dy[r] - 4 * dy[q]) - 5.5 * vy[q]) * h;
      }
      for (let q = 0; q < X * Y; q++) { dx[q] += vx[q] * h; dy[q] += vy[q] * h; besarGerak = Math.max(besarGerak, Math.abs(dx[q]), Math.abs(vx[q]) * .05, Math.abs(dy[q])); }
    }
    pegas(ayun, 0, dt, 9, 1.5);
    for (let q = 0; q < X * Y; q++) { kirim[q * 2] = dx[q]; kirim[q * 2 + 1] = dy[q]; }
    gl.viewport(0, 0, k.width, k.height); gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, X, Y, 0, gl.RG, gl.FLOAT, kirim);
    gl.uniform1f(u('ayun'), ayun.x); gl.uniform1f(u('tumbuh'), 1 - Math.pow(1 - jepit(umur / 2.6), 2.2));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return umur < 2.7 || besarGerak > .0004 || !diam(ayun, 0, .0015);
  }
  addEventListener('pointermove', e => {
    const r = k.getBoundingClientRect(); if (scrollY > innerHeight) return;
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, t = e.timeStamp;
    if (px !== undefined && t - pt < 120 && x > -.2 && x < 1.2 && y > -.2 && y < 1.2) {
      const h = Math.max(4, t - pt) / 1000, kx = jepit((x - px) / h, -4, 4), ky = jepit((y - py) / h, -4, 4);
      for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
        const a = i / (X - 1) - x, b = (j / (Y - 1) - y) * 1.5, w = Math.exp(-(a * a + b * b) / .016); if (w < .01) continue;
        vx[j * X + i] += kx * w * .16; vy[j * X + i] += ky * w * .1;
      }
      gerakkan(hidup);
    }
    px = x; py = y; pt = t;
  }, { passive: true });
  angin.push(v => { if (scrollY < innerHeight && Math.abs(v) > .5) { ayun.v += jepit(v, -40, 40) * .0016; gerakkan(hidup); } });
  gerakkan(hidup);
}).catch(() => {});

/* ---------- karya: garis sketsa, lalu warnanya merembes ---------- */
// Rambatannya memakai persamaan Fisher-KPP: menyebar ke tetangga sambil menebal sendiri, seperti tinta di kertas basah.
const N = 40, G = pabrik(`uniform sampler2D g,m;uniform vec3 latar,garis;uniform float rasio,benih;uniform vec2 titik;
float l(vec2 p){return dot(texture(g,p).rgb,vec3(.3,.59,.11));}
void main(){vec2 p=rasio<1.?vec2(uv.x,.5+(uv.y-.5)*rasio):vec2(.5+(uv.x-.5)/rasio,uv.y);float a=texture(m,uv).r;
float n=fbm(uv*7.+benih)-.47;float k=smoothstep(.40,.56,a+n*.9*(1.-abs(2.*a-1.)));
vec2 q=titik*1.3;float gx=l(p+vec2(q.x,0))-l(p-vec2(q.x,0)),gy=l(p+vec2(0,q.y))-l(p-vec2(0,q.y));
float s=smoothstep(.05,.24,length(vec2(gx,gy)));vec3 sketsa=mix(latar,garis,s*.92),foto=texture(g,p).rgb;
float bibir=k*(1.-k)*4.;vec3 c=mix(sketsa,foto,k);c=mix(c,c*.35,bibir*.55);o=vec4(c,1);}`);
if (G) {
  const { gl, k: papan, u, tekstur } = G; tekstur(1); gl.uniform1i(u('g'), 0); gl.uniform1i(u('m'), 1); papan.width = papan.height = 960;
  const semua = new Set();
  gl.canvas.addEventListener('webglcontextlost', () => semua.forEach(s => s.selesai()));
  const rgb = v => { const c = document.createElement('canvas').getContext('2d'); c.fillStyle = v; const h = c.fillStyle; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  function siapkan(a, no) {
    const img = $('img', a), k = document.createElement('canvas'), c = k.getContext('2d'), gaya = a.closest('.lembar').style;
    const latar = rgb(gaya.getPropertyValue('--latar')), garis = rgb(gaya.getPropertyValue('--fg'));
    let m = new Float32Array(N * N), b = new Float32Array(N * N), gbr, umur = 0, tunda = (no % 3) * .28, tanam = false;
    k.setAttribute('aria-hidden', 'true');
    const s = { mulai: false, selesai() { k.remove(); if (gbr) gl.deleteTexture(gbr); gbr = null; semua.delete(s); kerja.delete(langkahTinta); a.removeEventListener('pointermove', kuas); } };
    const cat = (x, y, r, w) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const e = Math.hypot(i / N - x, j / N - y); if (e < r) m[j * N + i] = Math.min(1, m[j * N + i] + w * (1 - e / r)); } };
    const kuas = e => { const r = k.getBoundingClientRect(); cat((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, .16, .5); s.mulai = true; gerakkan(langkahTinta); };
    function gambar() {
      const d = Math.min(960, Math.round(k.clientWidth * Math.min(devicePixelRatio, 2))); if (!d) return; if (k.width !== d) k.width = k.height = d;
      gl.viewport(0, 0, d, d); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gbr);
      gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, N, N, 0, gl.RED, gl.FLOAT, m);
      gl.uniform3fv(u('latar'), latar); gl.uniform3fv(u('garis'), garis); gl.uniform1f(u('rasio'), img.naturalWidth / img.naturalHeight); gl.uniform1f(u('benih'), no * 3.7);
      gl.uniform2f(u('titik'), 1 / img.naturalWidth, 1 / img.naturalHeight);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); c.drawImage(papan, 0, papan.height - d, d, d, 0, 0, d, d);
    }
    function langkahTinta(dt) {
      if (!gbr) return false; umur += dt; if (umur < tunda) return;
      if (!tanam) { tanam = true; cat(.35 + (no * .37 % .3), .4 + (no * .53 % .25), .1, .9); }
      let kecil = 1;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const q = j * N + i, x = m[q], t = m[j ? q - N : q] + m[j < N - 1 ? q + N : q] + m[i ? q - 1 : q] + m[i < N - 1 ? q + 1 : q] - 4 * x;
        b[q] = jepit(x + (7 * t + 11 * x * (1 - x)) * dt); if (b[q] < kecil) kecil = b[q];
      }
      [m, b] = [b, m]; gambar();
      if (kecil > .97 || umur > 7) { s.selesai(); return false; }
    }
    s.siap = img.decode().then(() => {
      gbr = tekstur(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      a.append(k); semua.add(s); gambar(); a.addEventListener('pointermove', kuas, { passive: true });
      if (s.mulai) gerakkan(langkahTinta);
    }).catch(() => {});
    s.jalan = () => { s.mulai = true; if (gbr) gerakkan(langkahTinta); };
    a.addEventListener('click', () => s.selesai(), { capture: true });
    return s;
  }
  const catatan = new Map();
  const dekat = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; dekat.unobserve(e.target); const no = karya.indexOf(e.target); $('img', e.target).loading = 'eager'; catatan.set(e.target, siapkan(e.target, no)); tampak.observe(e.target); }), { rootMargin: '60% 0px' });
  const tampak = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { tampak.unobserve(e.target); catatan.get(e.target).jalan(); } }), { threshold: .35 });
  const amati = a => { if (!catatan.has(a)) dekat.observe(a); };
  karya.forEach(amati); addEventListener('lembar-baru', () => karya.forEach(amati));
}
})();
