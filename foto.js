// Klik foto: foto itu maju, yang lain mundur. Klik foto yang sedang maju: gantian. Klik di luar atau Esc: kembali semula.
const foto = [...document.querySelectorAll('.moments button')];
const majukan = (pilih) => foto.forEach(f => f.setAttribute('aria-pressed', f === pilih));

document.addEventListener('click', ({ target }) => {
    const klik = target.closest('.moments button');
    const maju = klik?.getAttribute('aria-pressed') === 'true';
    majukan(maju ? foto[(foto.indexOf(klik) + 1) % foto.length] : klik);
});
document.addEventListener('keydown', ({ key }) => { if (key === 'Escape') majukan(); });
