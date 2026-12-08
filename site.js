// Content stays visible even if JavaScript or IntersectionObserver is unavailable.
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15 });

  document.querySelectorAll('[data-reveal]').forEach((section) => {
    observer.observe(section);
  });
}
