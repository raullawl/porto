// Video hanya diunduh dan diputar saat terlihat di layar.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) target.play().catch(() => {});
        else target.pause();
    }), { threshold: 0.5 });
    document.querySelectorAll('video').forEach(video => observer.observe(video));
}
