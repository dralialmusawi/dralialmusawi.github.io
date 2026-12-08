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

const storyCase = document.querySelector('.case--story');
if (storyCase && window.CSS?.supports('position', 'sticky')) {
  const body = storyCase.querySelector('.case-body');
  const buttons = Array.from(body.querySelectorAll('.case-image-button'));
  if (buttons.length > 1) {
    const story = document.createElement('div');
    story.className = 'case-story';
    story.innerHTML = `
      <div class="story-stage" aria-hidden="true">
        <img alt="">
        <div class="story-track"><span></span></div>
      </div>
      <ol class="story-steps" aria-label="Clinical photo sequence"></ol>
    `;
    const stageImage = story.querySelector('.story-stage img');
    const progress = story.querySelector('.story-track span');
    const list = story.querySelector('.story-steps');
    const photos = buttons.map((button) => button.querySelector('img'));
    const steps = buttons.map((button, index) => {
      const step = document.createElement('li');
      const number = document.createElement('span');
      number.className = 'story-number';
      number.textContent = `View ${index + 1} of ${buttons.length}`;
      const caption = document.createElement('p');
      caption.textContent = photos[index].alt;
      button.append('Enlarge photo');
      button.classList.add('story-enlarge');
      step.append(number, caption, button);
      list.append(step);
      return step;
    });

    body.querySelector('.case-images').replaceWith(story);
    storyCase.classList.add('has-story');

    let active = -1;
    let frame = 0;

    function updateStory() {
      frame = 0;
      if (!storyCase.open) return;
      const readingLine = window.innerHeight * 0.72;
      let index = 0;
      for (const [stepIndex, step] of steps.entries()) {
        if (step.getBoundingClientRect().top > readingLine) break;
        index = stepIndex;
      }
      if (index === active) return;
      steps[active]?.classList.remove('is-current');
      steps[index].classList.add('is-current');
      stageImage.src = photos[index].src;
      progress.style.transform = `scaleX(${(index + 1) / steps.length})`;
      active = index;
    }

    function scheduleStory() {
      if (storyCase.open && !frame) frame = requestAnimationFrame(updateStory);
    }

    storyCase.addEventListener('toggle', scheduleStory);
    window.addEventListener('scroll', scheduleStory, { passive: true });
    window.addEventListener('resize', scheduleStory);
    scheduleStory();
  }
}
