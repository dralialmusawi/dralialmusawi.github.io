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
        opener = document.activeElement;
        gallery = photos;
        title.textContent = `${caseName} · ${caseTitle}`;
        controls.hidden = photos.length < 2;
        showImage(index);
        viewer.showModal();
      });
      const label = document.createElement('span');
      label.className = 'enlarge-label';
      label.textContent = 'Enlarge photo';
      button.append(photo, label);
      images.append(button);
    });
  }
}

for (const storyCase of document.querySelectorAll('.case--story')) {
  if (!window.CSS?.supports('position', 'sticky')) break;
  const body = storyCase.querySelector('.case-body');
  const buttons = Array.from(body.querySelectorAll('.case-image-button'));
  if (buttons.length > 1) {
    const story = document.createElement('div');
    story.className = 'case-story';
    story.innerHTML = `
      <div class="story-stage">
        <img alt="">
        <button class="stage-enlarge" type="button">Enlarge photo</button>
        <div class="story-track" aria-hidden="true"><span></span></div>
      </div>
      <ol class="story-steps" aria-label="Clinical photo sequence"></ol>
    `;
    const stageImage = story.querySelector('.story-stage img');
    const progress = story.querySelector('.story-track span');
    const list = story.querySelector('.story-steps');
    const photos = buttons.map((button) => button.querySelector('img'));
    const crossfade = storyCase.classList.contains('case--crossfade');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const layers = [stageImage];
    if (crossfade) {
      for (let index = 1; index < photos.length; index += 1) {
        const layer = document.createElement('img');
        layer.alt = '';
        layer.className = 'story-overlay';
        layer.style.opacity = '0';
        layers.at(-1).after(layer);
        layers.push(layer);
      }
    }
    const steps = buttons.map((button, index) => {
      const step = document.createElement('li');
      const number = document.createElement('span');
      number.className = 'story-number';
      number.textContent = `View ${index + 1} of ${buttons.length}`;
      const caption = document.createElement('p');
      caption.textContent = photos[index].alt;
      button.classList.add('story-enlarge');
      step.append(number, caption, button);
      list.append(step);
      return step;
    });

    body.querySelector('.case-images').replaceWith(story);
    storyCase.classList.add('has-story');

    let active = -1;
    let frame = 0;
    const stageButton = story.querySelector('.stage-enlarge');
    stageButton.addEventListener('click', () => (buttons[active] ?? buttons[0]).click());

    function updateStory() {
      frame = 0;
      if (!storyCase.open) return;
      const readingLine = window.innerHeight * 0.76;
      let index = 0;
      for (const [stepIndex, step] of steps.entries()) {
        if (step.getBoundingClientRect().top > readingLine) break;
        index = stepIndex;
      }
      if (crossfade) {
        const base = index;
        const next = Math.min(base + 1, steps.length - 1);
        const top = steps[base].getBoundingClientRect().top;
        const distance = Math.max(1, steps[next].getBoundingClientRect().top - top);
        const position = next === base ? 0 : (readingLine - top) / distance;
        const fade = Math.max(0, Math.min(1, (position - 0.28) / 0.58));
        const blend = fade * fade * (3 - 2 * fade);
        index = blend >= 0.5 ? next : base;
        layers.forEach((layer, layerIndex) => {
          if (active < 0) layer.src = photos[layerIndex].src;
          const visible = motion.matches ? index : base;
          layer.style.opacity = String(layerIndex === visible ? 1 :
            !motion.matches && layerIndex === next ? blend : 0);
        });
        progress.style.transform = `scaleX(${(base + 1 + position) / steps.length})`;
      }
      if (index === active) return;
      steps[active]?.classList.remove('is-current');
      steps[index].classList.add('is-current');
      if (!crossfade) {
        stageImage.src = photos[index].src;
        progress.style.transform = `scaleX(${(index + 1) / steps.length})`;
      }
      active = index;
    }

    function scheduleStory() {
      if (storyCase.open && !frame) frame = requestAnimationFrame(updateStory);
    }

    if (crossfade) motion.addEventListener('change', scheduleStory);
    storyCase.addEventListener('toggle', scheduleStory);
    window.addEventListener('scroll', scheduleStory, { passive: true });
    window.addEventListener('resize', scheduleStory);
    scheduleStory();
  }
}

// Keep one photo visible at a time in the regular case cards.
for (const card of document.querySelectorAll('.case:not(.has-story)')) {
  const gallery = card.querySelector('.case-images');
  if (!gallery || gallery.children.length < 2) continue;

  const photos = Array.from(gallery.children);
  const navigation = document.createElement('div');
  navigation.className = 'viewer-bar case-navigation';
  navigation.innerHTML = `
    <button type="button">Previous</button>
    <span aria-live="polite" aria-atomic="true"></span>
    <button type="button">Next</button>
  `;
  gallery.after(navigation);
  const [previous, count, next] = navigation.children;
  let current = 0;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    photos.forEach((photo, position) => { photo.hidden = position !== current; });
    count.textContent = `Image ${current + 1} of ${photos.length}`;
  }

  previous.addEventListener('click', () => showPhoto(current - 1));
  next.addEventListener('click', () => showPhoto(current + 1));
  showPhoto(current);
}

// Move to the selected case as soon as it opens.
for (const card of document.querySelectorAll('.case')) {
  card.addEventListener('toggle', () => {
    if (!card.open) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    card.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
  });
}
