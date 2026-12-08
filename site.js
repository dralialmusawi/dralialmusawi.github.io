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

const viewer = document.querySelector('.image-viewer');
if (viewer && typeof viewer.showModal === 'function') {
  const title = viewer.querySelector('#viewer-title');
  const image = viewer.querySelector('[data-image]');
  const caption = viewer.querySelector('[data-caption]');
  const count = viewer.querySelector('[data-count]');
  const controls = viewer.querySelector('.viewer-controls');
  let gallery = [];
  let current = 0;
  let opener;

  function showImage(index) {
    current = (index + gallery.length) % gallery.length;
    const photo = gallery[current];
    image.src = photo.src;
    caption.textContent = photo.alt;
    count.textContent = `${current + 1} / ${gallery.length}`;
  }

  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.querySelector('[data-prev]').addEventListener('click', () => showImage(current - 1));
  viewer.querySelector('[data-next]').addEventListener('click', () => showImage(current + 1));
  viewer.addEventListener('keydown', (event) => {
    if (gallery.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showImage(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  viewer.addEventListener('close', () => opener?.focus());

  for (const card of document.querySelectorAll('.case')) {
    const body = card.querySelector('.case-body');
    const photos = Array.from(body.querySelectorAll('img'));
    const caseName = card.querySelector('.case-number').textContent;
    const caseTitle = card.querySelector('.case-title').textContent;
    const images = document.createElement('div');
    images.className = 'case-images';
    body.append(images);

    photos.forEach((photo, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'case-image-button';
      button.setAttribute('aria-label', `Enlarge ${caseName}, image ${index + 1}`);
      button.addEventListener('click', () => {
        opener = button;
        gallery = photos;
        title.textContent = `${caseName} · ${caseTitle}`;
        controls.hidden = photos.length < 2;
        showImage(index);
        viewer.showModal();
      });
      button.append(photo);
      images.append(button);
    });
  }
}
