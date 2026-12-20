const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const angka = (n) => n.toLocaleString('id-ID', { maximumFractionDigits: 1 });

/* ---------- Data tersimpan di perangkat ---------- */

let data = { pilih: {}, cek: [], riwayat: [] };
try {
    const lama = JSON.parse(localStorage.getItem('hikely'));
    if (Array.isArray(lama?.riwayat) && Array.isArray(lama.cek) && lama.pilih) data = lama;
} catch { /* penyimpanan diblokir atau rusak: mulai dari kosong */ }

function simpan() {
    try { localStorage.setItem('hikely', JSON.stringify(data)); } catch { /* tetap jalan tanpa simpanan */ }
}

/* ---------- Aturan checklist, dari MLEngine.js di aplikasi Hikely ---------- */

function daftarBarang({ level, durasi, cuaca }) {
    const b = [['Air minum', 1], ['Makanan ringan', 1], ['Sepatu hiking', 1], ['Tas ransel', 1]];
    if (level !== 'ringan') b.push(['Headlamp', 1], ['Trekking pole', 0]);
    if (durasi === 'menginap') b.push(['Tenda', 1], ['Sleeping bag', 1]);
    if (cuaca === 'hujan') b.push(['Jas hujan', 1], ['Cover bag', 1]);
    if (cuaca === 'dingin') b.push(['Jaket hangat', 1], ['Sarung tangan', 0]);
    b.push(['Obat-obatan', 0, 1], ['Power bank', 0, 1], ['Sunblock', 0, 1], ['Topi', 0, 1]);
    return b.map(([nama, wajib, lupa]) => ({ nama, wajib, lupa }));
}

const skor = (h) => ({ ringan: 1, sedang: 3, berat: 5 })[h.level] + (h.durasi === 'menginap' ? 3 : 0) + ({ cerah: 0, dingin: 1, hujan: 2 })[h.cuaca];

function profil(riwayat) {
    const n = riwayat.length;
    const rata = n ? riwayat.reduce((t, h) => t + skor(h), 0) / n : 0;
    const level = rata > 7 && n > 10 ? 'Mahir' : rata > 4 && n > 5 ? 'Menengah' : 'Pemula';
    return { n, level, kesiapan: Math.min(100, 50 + { Pemula: 0, Menengah: 15, Mahir: 30 }[level] + Math.min(n * 2, 20)) };
}

function saran({ level, durasi, cuaca }) {
    if (cuaca === 'hujan') return 'Hujan meningkatkan risiko hipotermia. Jaga badan dan baju ganti tetap kering.';
    if (durasi === 'menginap') return 'Malam di gunung butuh persiapan ekstra. Pastikan headlamp berfungsi sebelum berangkat.';
    if (cuaca === 'dingin') return 'Pakai baju berlapis, supaya mudah dilepas saat mulai berkeringat.';
    if (level === 'berat') return 'Mulai lebih pagi dan tentukan jam balik, sampai puncak atau belum.';
    return 'Beri tahu keluarga jalur yang kamu ambil dan jam berapa kamu kembali.';
}

/* ---------- Adegan gunung ---------- */

const scene = $('.scene');
const trail = $('.trail');
const panjang = trail.getTotalLength();
const TINGGI = { ringan: 0.66, sedang: 0.84, berat: 1 };

$('.rain').innerHTML = Array.from({ length: 46 }, (_, i) => {
    const x = 420 + (i * 211) % 1000, y = (i * 137) % 760;
    return `<path d="M${x} ${y}l-9 34"/>`;
}).join('');
$('.snow').innerHTML = Array.from({ length: 50 }, (_, i) => `<circle cx="${420 + (i * 223) % 980}" cy="${(i * 149) % 780}" r="${3 + i % 4}"/>`).join('');

function gambar(bagian) {
    const s = TINGGI[data.pilih.level] ?? 0.84;
    const taruh = (el, p) => { $(el).style.transform = `translate(${p.x}px, ${800 - (800 - p.y) * s}px)`; };
    scene.dataset.cuaca = data.pilih.cuaca ?? 'cerah';
    scene.classList.toggle('camp', data.pilih.durasi === 'menginap');
    $('.mount').style.transform = `scaleY(${s})`;
    taruh('.flag', trail.getPointAtLength(panjang));
    taruh('.tent', { x: 800, y: 575 });
    // Mulai sedikit di atas kaki jalur supaya pendaki tidak tertutup bukit depan.
    taruh('.hiker', trail.getPointAtLength(panjang * (0.14 + bagian * 0.83)));
}

/* ---------- Checklist ---------- */

const form = $('.picker');
let barang = [];

function tampil() {
    const { level, durasi, cuaca } = data.pilih;
    const lengkap = level && durasi && cuaca;
    $('.result').hidden = !lengkap;
    $('.hint').hidden = !!lengkap;
    barang = lengkap ? daftarBarang(data.pilih) : [];
    $('.items').innerHTML = barang.map((b) => `
        <li><label>
            <input type="checkbox" value="${b.nama}" ${data.cek.includes(b.nama) ? 'checked' : ''}>
            <span class="box"><svg class="ikon"><use href="#i-centang"/></svg></span>
            <span class="name">${b.nama}</span>
            ${b.wajib ? '<span class="tag">Wajib</span>' : b.lupa ? '<span class="tag tag-lupa">Sering terlupa</span>' : ''}
        </label></li>`).join('');
    if (lengkap) $('.tip').textContent = saran(data.pilih);
    hitung();
}

function hitung() {
    const masuk = barang.filter((b) => data.cek.includes(b.nama)).length;
    const penuh = barang.length && masuk === barang.length;
    $('.status').textContent = !barang.length ? '' : penuh ? 'Semua masuk tas. Siap berangkat!' : `${masuk} dari ${barang.length} barang masuk tas`;
    $('#simpan').disabled = !masuk;
    gambar(barang.length ? masuk / barang.length : 0);
}

form.addEventListener('change', (e) => {
    data.pilih[e.target.name] = e.target.value;
    $('.saved').textContent = '';
    simpan();
    tampil();
});
form.addEventListener('submit', (e) => e.preventDefault());

$('.items').addEventListener('change', (e) => {
    data.cek = data.cek.filter((n) => n !== e.target.value);
    if (e.target.checked) data.cek.push(e.target.value);
    simpan();
    hitung();
});

$('#simpan').addEventListener('click', () => {
    data.riwayat = [...data.riwayat, data.pilih].slice(-50);
    data.pilih = {};
    data.cek = [];
    simpan();
    form.reset();
    tampil();
    catatan();
    $('.saved').textContent = `Pendakian ke-${data.riwayat.length} tersimpan. Selamat mendaki!`;
    form.scrollIntoView({ block: 'center' });
    $('input', form).focus({ preventScroll: true });
});

function catatan() {
    const p = profil(data.riwayat);
    $('#kesiapan').textContent = p.kesiapan + '%';
    $('#level').textContent = p.level;
    $('#jumlah').textContent = p.n;
    $('#reset').hidden = !p.n;
    $('#saran').textContent = !p.n ? 'Simpan checklist pertamamu, nanti level dan kesiapanmu ikut naik.'
        : p.level === 'Pemula' ? 'Mulai dari jalur yang mudah, dan mendakilah bersama yang sudah berpengalaman.'
        : 'Pengalamanmu bertambah. Tetap cek cuaca dan jalur setiap kali berangkat.';
}

$('#reset').addEventListener('click', () => {
    if (!confirm('Hapus semua catatan pendakian di perangkat ini?')) return;
    data.riwayat = [];
    simpan();
    catatan();
});

/* ---------- Cuaca ---------- */

const GUNUNG = [
    ['Arjuno', 3339, -7.765, 112.589], ['Penanggungan', 1653, -7.615, 112.62], ['Lawu', 3265, -7.625, 111.192],
    ['Merbabu', 3145, -7.455, 110.44], ['Prau', 2590, -7.187, 109.923], ['Rinjani', 3726, -8.411, 116.457],
];
const gunung = $('#gunung');
gunung.innerHTML = GUNUNG.map(([n, t], i) => `<option value="${i}">Gunung ${n}, ${t.toLocaleString('id-ID')} mdpl</option>`).join('');

// Kode cuaca WMO: https://open-meteo.com/en/docs
function bacaCuaca(kode, suhu, angin) {
    const nama = kode >= 95 ? 'Badai petir' : kode >= 80 ? 'Hujan deras sesaat' : kode >= 71 && kode <= 77 ? 'Salju'
        : kode >= 61 ? 'Hujan' : kode >= 51 ? 'Gerimis' : kode >= 45 ? 'Berkabut' : kode === 3 ? 'Mendung' : kode >= 1 ? 'Berawan' : 'Cerah';
    const pesan = kode >= 95 ? 'Tidak disarankan mendaki sekarang.' : kode >= 51 ? 'Siapkan jas hujan dan sepatu anti selip.'
        : angin >= 40 ? 'Angin di puncak sangat kencang. Tunda dulu ke puncak.' : kode >= 45 && kode <= 48 ? 'Jarak pandang pendek. Bawa peta dan kompas.'
        : suhu < 12 ? 'Cuacanya aman, tapi dingin. Bawa jaket hangat.' : 'Cuacanya mendukung untuk mendaki.';
    return { nama, pesan, pilihan: kode >= 51 ? 'hujan' : suhu < 12 ? 'dingin' : 'cerah' };
}

let minta = 0;
let cuacaKini;
async function ambilCuaca() {
    const ini = ++minta;
    const [, tinggi, lat, lon] = GUNUNG[gunung.value];
    const kotak = $('.weather-now');
    $('#pakai').hidden = true;
    kotak.innerHTML = '<p>Mengambil data cuaca</p>';
    try {
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&elevation=${tinggi}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`, { signal: AbortSignal.timeout(10000) });
        if (!r.ok) throw new Error(r.status);
        const c = (await r.json()).current;
        if (ini !== minta) return;
        cuacaKini = bacaCuaca(c.weather_code, c.temperature_2m, c.wind_speed_10m);
        kotak.innerHTML = `
            <p class="temp">${Math.round(c.temperature_2m)}°C<span>${cuacaKini.nama}</span></p>
            <p>Kelembapan ${Math.round(c.relative_humidity_2m)}%, angin ${Math.round(c.wind_speed_10m)} km/jam</p>
            <p><b>${cuacaKini.pesan}</b></p>`;
        $('#pakai').textContent = `Pakai cuaca ${cuacaKini.pilihan} di checklist`;
        $('#pakai').hidden = false;
    } catch {
        if (ini === minta) kotak.innerHTML = '<p><b>Data cuaca belum bisa diambil.</b></p><p>Cek koneksi internetmu, lalu pilih gunungnya lagi.</p>';
    }
}
gunung.addEventListener('change', ambilCuaca);
$('#pakai').addEventListener('click', () => {
    $(`input[name=cuaca][value=${cuacaKini.pilihan}]`).click();
    $('#beranda').scrollIntoView();
});

/* ---------- Kalkulator ---------- */

const baris = (isi) => isi.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');

function jamMenit(jam) {
    const m = Math.round(jam * 12) * 5;
    return [Math.floor(m / 60) && `${Math.floor(m / 60)} jam`, m % 60 && `${m % 60} mnt`].filter(Boolean).join(' ');
}
function kalori() {
    const j = +$('#jam').value;
    $('#jam-teks').textContent = `${j} jam`;
    $('#kalori').innerHTML = baris([['Energi', `${angka(j * 300)} kkal`], ['Air', `${angka(j * 0.5)} liter`], ['Energy bar', `${Math.ceil(j / 2)} buah`], ['Buah kering', `${Math.ceil(j / 4)} porsi`]]);
}
function waktu() {
    const km = +$('#km').value;
    $('#km-teks').textContent = `${km} km`;
    $('#waktu').innerHTML = baris([['Pemula', 2], ['Menengah', 2.5], ['Mahir', 3]].map(([n, laju]) => [n, jamMenit(km / laju * 1.3)]));
}
$('#jam').addEventListener('input', kalori);
$('#km').addEventListener('input', waktu);

/* ---------- Panduan ---------- */

const PANDUAN = {
    'Keselamatan pendakian': ['Selalu mendaki bersama tim, jangan sendirian', 'Bawa perlengkapan P3K dan obat-obatan pribadi', 'Gunakan pakaian dan sepatu yang sesuai', 'Bawa senter atau headlamp dengan baterai cadangan', 'Informasikan rencana pendakian kepada keluarga'],
    'Persiapan fisik': ['Latihan kardio minimal 2 minggu sebelum pendakian', 'Pemanasan dan pendinginan yang cukup', 'Istirahat yang cukup sebelum mendaki', 'Konsumsi makanan bergizi seimbang'],
    'Cuaca dan kondisi alam': ['Cek prakiraan cuaca sebelum berangkat', 'Siap mengubah rencana jika cuaca buruk', 'Pahami tanda-tanda hipotermia dan heat stroke', 'Waspadai jalur licin saat hujan', 'Hindari mendaki saat musim hujan ekstrem'],
    'Navigasi': ['Pelajari peta dan jalur sebelum mendaki', 'Bawa kompas dan GPS atau smartphone', 'Tandai titik-titik penting dalam perjalanan', 'Jangan memaksakan diri jika tersesat', 'Minta bantuan pemandu lokal jika diperlukan'],
    'Etika pendakian': ['Hormati pendaki lain dan masyarakat lokal', 'Jaga ketenangan, hindari suara keras', 'Bantu pendaki lain yang membutuhkan', 'Patuhi aturan dan jam operasional gunung', 'Daftar di pos pendakian resmi'],
    'Pelestarian lingkungan': ['Bawa turun semua sampah', 'Jangan memetik tanaman atau mengambil batu', 'Gunakan jalur yang sudah ada', 'Jangan membuat api unggun sembarangan', 'Buang air jauh dari sumber air'],
};
$('.guides').innerHTML = Object.entries(PANDUAN).map(([judul, isi], i) => `
    <details name="panduan" ${i ? '' : 'open'}><summary>${judul}</summary><ul>${isi.map((t) => `<li>${t}</li>`).join('')}</ul></details>`).join('');

/* ---------- Mulai ---------- */

for (const [nama, nilai] of Object.entries(data.pilih)) {
    const el = $$(`input[type=radio]`, form).find((r) => r.name === nama && r.value === nilai);
    if (el) el.checked = true; else delete data.pilih[nama];
}
tampil();
catatan();
kalori();
waktu();
ambilCuaca();

// Cek mandiri: buka dengan #tes, lihat console.
if (location.hash === '#tes') {
    const isi = (l, d, c) => daftarBarang({ level: l, durasi: d, cuaca: c }).map((b) => b.nama);
    console.assert(isi('ringan', 'sehari', 'cerah').length === 8, 'ringan');
    console.assert(isi('berat', 'menginap', 'hujan').length === 14 && isi('berat', 'menginap', 'hujan').includes('Tenda'), 'berat');
    const h = (n, o) => Array(n).fill(o);
    console.assert(profil([]).kesiapan === 50, 'kosong');
    console.assert(profil(h(1, { level: 'ringan', durasi: 'sehari', cuaca: 'cerah' })).kesiapan === 52, 'satu');
    console.assert(profil(h(11, { level: 'berat', durasi: 'menginap', cuaca: 'hujan' })).level === 'Mahir', 'mahir');
    console.assert(profil(h(50, { level: 'berat', durasi: 'menginap', cuaca: 'hujan' })).kesiapan === 100, 'penuh');
    console.assert(jamMenit(5.2) === '5 jam 10 mnt' && jamMenit(1) === '1 jam', 'jam');
    console.assert(bacaCuaca(95, 10, 5).pilihan === 'hujan' && bacaCuaca(0, 8, 5).pilihan === 'dingin' && bacaCuaca(0, 20, 5).pilihan === 'cerah', 'cuaca');
    console.log('tes selesai');
}
