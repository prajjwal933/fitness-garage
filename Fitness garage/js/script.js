(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const intro = document.querySelector('.intro-screen');
  const skipIntro = document.querySelector('.intro-skip');
  const introKey = 'iron-house-intro-seen';

  function finishIntro() {
    if (!intro || intro.classList.contains('is-done')) return;
    intro.classList.add('is-done');
    document.body.classList.add('intro-finished');
    try { sessionStorage.setItem(introKey, '1'); } catch (_) { /* Storage can be disabled by the browser. */ }
    window.setTimeout(() => intro.remove(), 900);
  }

  let hasSeenIntro = false;
  try { hasSeenIntro = sessionStorage.getItem(introKey) === '1'; } catch (_) { /* Play once for this visit if storage is unavailable. */ }
  if (intro && (hasSeenIntro || reducedMotion)) finishIntro();
  else if (intro) window.setTimeout(finishIntro, 2600);
  skipIntro?.addEventListener('click', finishIntro);

  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.scroll-progress');
  const backTop = document.querySelector('.back-to-top');
  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.main-nav');
  const hero = document.querySelector('.hero');
  let scrollQueued = false;

  function updateScrollState() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const amount = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    if (progress) progress.style.width = `${amount * 100}%`;
    header?.classList.toggle('scrolled', window.scrollY > 20);
    backTop?.classList.toggle('visible', window.scrollY > 500);
    const heroImage = document.querySelector('.hero-image');
    if (heroImage && !reducedMotion && window.scrollY < window.innerHeight) {
      heroImage.style.backgroundPosition = `center calc(45% + ${Math.min(window.scrollY * 0.12, 85)}px)`;
    }
    scrollQueued = false;
  }

  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateScrollState);
  }, { passive: true });
  updateScrollState();
  backTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }));

  menuButton?.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Open menu' : 'Close menu');
    menu?.classList.toggle('open', !isOpen);
    document.body.classList.toggle('menu-open', !isOpen);
  });

  function closeMenu() {
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', 'Open menu');
    menu?.classList.remove('open');
    document.body.classList.remove('menu-open');
  }

  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    closeMenu();
    if (link.hash && link.hash.length > 1) {
      const overlay = document.querySelector('.page-transition');
      overlay?.classList.add('is-active');
      window.setTimeout(() => overlay?.classList.remove('is-active'), 300);
    }
  }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

  if ('IntersectionObserver' in window && !reducedMotion) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.13, rootMargin: '0px 0px -35px 0px' });
    document.querySelectorAll('.reveal, .stagger-grid').forEach(element => revealObserver.observe(element));
  } else {
    document.querySelectorAll('.reveal, .stagger-grid').forEach(element => element.classList.add('is-visible'));
  }

  const counters = document.querySelectorAll('[data-count]');
  const animateCounter = element => {
    const target = Number(element.dataset.count);
    const suffix = element.dataset.suffix || '';
    if (!Number.isFinite(target) || reducedMotion) { element.textContent = `${target}${suffix}`; return; }
    const duration = 950;
    const start = performance.now();
    const tick = now => {
      const progress = Math.min((now - start) / duration, 1);
      element.textContent = `${Math.round(target * (1 - Math.pow(1 - progress, 3)))}${suffix}`;
      if (progress < 1) window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      counterObserver.unobserve(entry.target);
    }), { threshold: 0.75 });
    counters.forEach(counter => counterObserver.observe(counter));
  } else counters.forEach(animateCounter);

  document.querySelectorAll('img[loading="lazy"]').forEach(image => {
    const parent = image.closest('.gallery-item, .coach-photo, .program-photo, .about-image');
    if (!parent) return;
    const ready = () => parent.classList.add('image-loaded');
    if (image.complete) ready();
    else {
      image.addEventListener('load', ready, { once: true });
      image.addEventListener('error', ready, { once: true });
    }
  });

  // Desktop-only hero cursor. The dot tracks quickly and the halo follows on its own RAF loop.
  if (hero && !coarsePointer && !reducedMotion) {
    const dot = hero.querySelector('.custom-cursor');
    const halo = hero.querySelector('.cursor-follower');
    let targetX = 0, targetY = 0, dotX = 0, dotY = 0, haloX = 0, haloY = 0;
    let cursorFrame = 0;
    const cursorLoop = () => {
      dotX += (targetX - dotX) * 0.42;
      dotY += (targetY - dotY) * 0.42;
      haloX += (targetX - haloX) * 0.13;
      haloY += (targetY - haloY) * 0.13;
      if (dot) dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
      if (halo) halo.style.transform = `translate3d(${haloX}px, ${haloY}px, 0) translate(-50%, -50%)`;
      cursorFrame = window.requestAnimationFrame(cursorLoop);
    };
    hero.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      const bounds = hero.getBoundingClientRect();
      targetX = dotX = haloX = event.clientX - bounds.left;
      targetY = dotY = haloY = event.clientY - bounds.top;
      hero.classList.add('cursor-active');
      if (!cursorFrame) cursorFrame = window.requestAnimationFrame(cursorLoop);
    });
    hero.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const bounds = hero.getBoundingClientRect();
      targetX = event.clientX - bounds.left;
      targetY = event.clientY - bounds.top;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      hero.classList.remove('cursor-active', 'cursor-hover');
      if (cursorFrame) window.cancelAnimationFrame(cursorFrame);
      cursorFrame = 0;
    });
    hero.querySelectorAll('a, button').forEach(item => {
      item.addEventListener('pointerenter', () => hero.classList.add('cursor-hover'));
      item.addEventListener('pointerleave', () => hero.classList.remove('cursor-hover'));
    });
  }

  // Small magnetic pull on primary calls to action; it resets as soon as the pointer leaves.
  if (!coarsePointer && !reducedMotion) {
    document.querySelectorAll('.magnetic').forEach(button => {
      let frame = 0;
      button.addEventListener('pointermove', event => {
        const rect = button.getBoundingClientRect();
        const dx = (event.clientX - rect.left - rect.width / 2) * 0.09;
        const dy = (event.clientY - rect.top - rect.height / 2) * 0.12;
        window.cancelAnimationFrame(frame);
        frame = window.requestAnimationFrame(() => { button.style.transform = `translate3d(${dx}px, ${dy}px, 0)`; });
      }, { passive: true });
      button.addEventListener('pointerleave', () => {
        window.cancelAnimationFrame(frame);
        button.style.transform = '';
      });
    });
  }

  const filterButtons = document.querySelectorAll('.gallery-filters button');
  const galleryItems = document.querySelectorAll('.gallery-item');
  filterButtons.forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach(item => item.classList.toggle('active', item === button));
    galleryItems.forEach(item => {
      const show = filter === 'all' || item.dataset.category === filter;
      item.hidden = !show;
      if (show) {
        item.classList.remove('filter-in');
        void item.offsetWidth;
        item.classList.add('filter-in');
      }
    });
  }));

  const lightbox = document.querySelector('.lightbox');
  const lightboxImage = lightbox?.querySelector('img');
  const lightboxCaption = lightbox?.querySelector('p');
  const lightboxClose = lightbox?.querySelector('.lightbox-close');
  function closeLightbox() {
    lightbox?.classList.remove('open');
    lightbox?.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    window.setTimeout(() => { if (lightboxImage) lightboxImage.src = ''; }, 250);
  }
  galleryItems.forEach(item => item.addEventListener('click', () => {
    if (!lightbox || !lightboxImage) return;
    const image = item.querySelector('img');
    lightboxImage.src = item.dataset.full || image?.src || '';
    lightboxImage.alt = image?.alt || 'Iron House Fitness gallery image';
    if (lightboxCaption) lightboxCaption.textContent = `${item.querySelector('span')?.textContent || 'IRON HOUSE'} · IRON HOUSE FITNESS`;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-open');
    lightboxClose?.focus();
  }));
  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && lightbox?.classList.contains('open')) closeLightbox(); });

  const comparison = document.querySelector('[data-compare]');
  if (comparison) {
    const range = comparison.querySelector('input[type="range"]');
    const before = comparison.querySelector('.compare-before');
    const divider = comparison.querySelector('.compare-divider');
    const beforeImage = before?.querySelector('img');
    const updateCompare = () => {
      if (!range || !before || !divider) return;
      before.style.width = `${range.value}%`;
      divider.style.left = `${range.value}%`;
    };
    range?.addEventListener('input', updateCompare);
    updateCompare();
    if (beforeImage) {
      const resizeCompareImage = () => { beforeImage.style.width = `${comparison.clientWidth}px`; };
      resizeCompareImage();
      window.addEventListener('resize', resizeCompareImage, { passive: true });
    }
  }

  // A low-cost particle canvas runs only while the hero is visible and the tab is active.
  const canvas = document.querySelector('.hero-atmosphere');
  const context = canvas?.getContext('2d', { alpha: true });
  if (canvas && context && !reducedMotion) {
    let particles = [];
    let canvasFrame = 0;
    let heroVisible = true;
    const resizeCanvas = () => {
      const bounds = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(bounds.width * dpr);
      canvas.height = Math.round(bounds.height * dpr);
      canvas.style.width = `${bounds.width}px`;
      canvas.style.height = `${bounds.height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = Array.from({ length: Math.min(24, Math.floor(bounds.width / 55)) }, () => ({
        x: Math.random() * bounds.width,
        y: Math.random() * bounds.height,
        radius: Math.random() * 1.5 + .5,
        speed: Math.random() * .22 + .08,
        alpha: Math.random() * .35 + .12
      }));
    };
    const drawParticles = () => {
      if (!heroVisible || document.hidden) { canvasFrame = 0; return; }
      const bounds = hero.getBoundingClientRect();
      context.clearRect(0, 0, bounds.width, bounds.height);
      particles.forEach(particle => {
        particle.y -= particle.speed;
        if (particle.y < -5) { particle.y = bounds.height + 5; particle.x = Math.random() * bounds.width; }
        context.beginPath();
        context.fillStyle = `rgba(215, 25, 32, ${particle.alpha})`;
        context.shadowBlur = 9;
        context.shadowColor = '#d71920';
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();
      });
      context.shadowBlur = 0;
      canvasFrame = window.requestAnimationFrame(drawParticles);
    };
    resizeCanvas();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        heroVisible = entries[0].isIntersecting;
        if (heroVisible && !canvasFrame && !document.hidden) canvasFrame = window.requestAnimationFrame(drawParticles);
      }, { threshold: 0.01 }).observe(hero);
    }
    window.addEventListener('resize', resizeCanvas, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && canvasFrame) { window.cancelAnimationFrame(canvasFrame); canvasFrame = 0; }
      else if (!document.hidden && heroVisible && !canvasFrame) canvasFrame = window.requestAnimationFrame(drawParticles);
    });
    canvasFrame = window.requestAnimationFrame(drawParticles);
  }

  // Keep the section currently in view reflected in the navigation without scroll polling.
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const link = document.querySelector(`.main-nav a[href="#${entry.target.id}"]`);
        document.querySelectorAll('.main-nav a').forEach(item => item.classList.toggle('current', item === link));
      });
    }, { rootMargin: '-35% 0px -55% 0px' });
    document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));
  }
})();
