(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;

  root.classList.remove('no-js');
  root.classList.add('js');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (selector, scope = doc) => scope.querySelector(selector);
  const $$ = (selector, scope = doc) => Array.from(scope.querySelectorAll(selector));

  /* Preloader */

  const preloader = $('#preloader');
  const bootTime = performance.now();
  let pageRevealed = false;

  const revealPage = () => {
    if (pageRevealed) return;
    pageRevealed = true;
    body.classList.add('is-loaded');

    if (!preloader) return;

    const removePreloader = () => preloader.remove();
    preloader.addEventListener('transitionend', removePreloader, { once: true });
    window.setTimeout(removePreloader, 950);
  };

  const finishBoot = () => {
    const wait = Math.max(0, 620 - (performance.now() - bootTime));
    window.setTimeout(revealPage, wait);
  };

  if (doc.readyState === 'complete') {
    finishBoot();
  } else {
    window.addEventListener('load', finishBoot, { once: true });
  }
  window.setTimeout(revealPage, 2800);

  /* Footer year */

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* Header, scroll progress, active navigation */

  const header = $('#site-header');
  const progressBar = $('#scroll-progress-bar');
  const toTop = $('#to-top');
  const navLinks = $$('.nav a[href^="#"]');
  const sections = navLinks
    .map((link) => ({ link, el: doc.getElementById(link.getAttribute('href').slice(1)) }))
    .filter((item) => item.el);

  let scrollTicking = false;
  let activeSection = null;

  const updateScrollState = () => {
    scrollTicking = false;

    const y = window.scrollY || window.pageYOffset;
    const max = Math.max(0, root.scrollHeight - window.innerHeight);

    if (progressBar) {
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (toTop) toTop.classList.toggle('is-visible', y > 640);

    if (!sections.length) return;

    const marker = y + Math.min(window.innerHeight * 0.36, 280);
    let current = sections[0];

    if (max - y < 4) {
      current = sections[sections.length - 1];
    } else {
      for (const section of sections) {
        if (section.el.offsetTop <= marker) current = section;
      }
    }

    if (current === activeSection) return;
    activeSection = current;

    for (const section of sections) {
      const isActive = section === current;
      section.link.classList.toggle('is-active', isActive);
      if (isActive) {
        section.link.setAttribute('aria-current', 'location');
      } else {
        section.link.removeAttribute('aria-current');
      }
    }
  };

  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollState);
  };

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });
  updateScrollState();

  /* Mobile navigation */

  const navToggle = $('#nav-toggle');
  const nav = $('#primary-nav');

  const setNavOpen = (open, restoreFocus = true) => {
    if (!navToggle) return;

    const wasOpen = body.classList.contains('nav-open');
    body.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');

    if (open && !wasOpen) {
      const firstLink = nav ? nav.querySelector('a') : null;
      if (firstLink) {
        window.setTimeout(() => firstLink.focus({ preventScroll: true }), 60);
      }
    } else if (!open && wasOpen && restoreFocus && nav && nav.contains(doc.activeElement)) {
      navToggle.focus({ preventScroll: true });
    }
  };

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      setNavOpen(!body.classList.contains('nav-open'));
    });
  }

  if (nav) {
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setNavOpen(false, false);
    });
  }

  doc.addEventListener('click', (event) => {
    if (!body.classList.contains('nav-open')) return;
    if (header && !header.contains(event.target)) setNavOpen(false);
  });

  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && body.classList.contains('nav-open')) {
      setNavOpen(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 900 && body.classList.contains('nav-open')) {
      setNavOpen(false, false);
    }
  });

  /* Typing effect */

  const typedRole = $('#typed-role');
  const roles = [
    'Cyber Security Researcher',
    'Bug Finder',
    'Vulnerability Researcher',
    'OSINT Researcher',
    'Web Security Learner',
    'Founder of ANSH AFT Mail'
  ];

  if (typedRole) {
    if (reduceMotion.matches) {
      typedRole.textContent = roles[0];
    } else {
      let roleIndex = 0;
      let charIndex = 0;
      let deleting = false;

      const typeNext = () => {
        if (reduceMotion.matches) {
          typedRole.textContent = roles[0];
          return;
        }

        const role = roles[roleIndex];

        if (!deleting) {
          charIndex += 1;
          typedRole.textContent = role.slice(0, charIndex);

          if (charIndex === role.length) {
            deleting = true;
            window.setTimeout(typeNext, 1500);
          } else {
            window.setTimeout(typeNext, 58 + Math.random() * 42);
          }
          return;
        }

        charIndex -= 1;
        typedRole.textContent = role.slice(0, charIndex);

        if (charIndex === 0) {
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          window.setTimeout(typeNext, 320);
        } else {
          window.setTimeout(typeNext, 26 + Math.random() * 20);
        }
      };

      window.setTimeout(typeNext, 950);
    }
  }

  /* Scroll reveal */

  const revealElements = $$('.reveal');

  if (revealElements.length) {
    if (reduceMotion.matches || !('IntersectionObserver' in window)) {
      revealElements.forEach((el) => el.classList.add('is-visible'));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
      );

      revealElements.forEach((el) => revealObserver.observe(el));

      if (typeof reduceMotion.addEventListener === 'function') {
        reduceMotion.addEventListener('change', (event) => {
          if (event.matches) {
            revealElements.forEach((el) => el.classList.add('is-visible'));
          }
        });
      }
    }
  }

  /* Skills filter */

  const filterButtons = $$('.filter__btn');
  const skillCards = $$('.skill-card');
  const skillGroups = $$('.skills__group');
  const skillsStatus = $('#skills-status');

  if (filterButtons.length && skillCards.length) {
    const counts = {
      all: skillCards.length,
      cyber: skillCards.filter((card) => card.dataset.category === 'cyber').length,
      tech: skillCards.filter((card) => card.dataset.category === 'tech').length
    };

    const applyFilter = (filter) => {
      const nextFilter = Object.prototype.hasOwnProperty.call(counts, filter) ? filter : 'all';

      filterButtons.forEach((button) => {
        const isActive = button.dataset.filter === nextFilter;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });

      skillCards.forEach((card) => {
        card.hidden = nextFilter !== 'all' && card.dataset.category !== nextFilter;
      });

      skillGroups.forEach((group) => {
        group.hidden = !group.querySelector('.skill-card:not([hidden])');
      });

      $$('.skills__groups .reveal').forEach((el) => el.classList.add('is-visible'));

      if (skillsStatus) {
        if (nextFilter === 'all') {
          skillsStatus.textContent = `Showing all ${counts.all} skills`;
        } else {
          const label = nextFilter === 'cyber' ? 'cybersecurity' : 'technology';
          skillsStatus.textContent = `Showing ${counts[nextFilter]} ${label} skills`;
        }
      }
    };

    filterButtons.forEach((button) => {
      button.addEventListener('click', () => applyFilter(button.dataset.filter));
    });
  }

  /* Hero particle network */

  const canvas = $('#hero-canvas');
  const hero = $('#home');

  if (canvas && hero && !reduceMotion.matches) {
    const ctx = canvas.getContext('2d');

    if (ctx) {
      let width = 0;
      let height = 0;
      let particles = [];
      let rafId = null;
      let heroVisible = true;
      const pointer = { x: -999, y: -999, active: false };

      const resizeCanvas = () => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const targetCount = Math.round((width * height) / 24000);
        const count = Math.min(52, Math.max(16, targetCount));

        particles = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.5) * 0.24,
          r: 0.6 + Math.random() * 1.2
        }));
      };

      const scheduleFrame = () => {
        if (!heroVisible || doc.hidden || rafId !== null) return;
        rafId = window.requestAnimationFrame(drawFrame);
      };

      const drawFrame = () => {
        rafId = null;
        if (!width || !height) return;

        ctx.clearRect(0, 0, width, height);

        const linkDistance = Math.min(150, Math.max(96, width * 0.13));

        for (let i = 0; i < particles.length; i += 1) {
          const p = particles[i];

          p.x += p.vx;
          p.y += p.vy;

          if (p.x < -24) p.x = width + 24;
          if (p.x > width + 24) p.x = -24;
          if (p.y < -24) p.y = height + 24;
          if (p.y > height + 24) p.y = -24;

          for (let j = i + 1; j < particles.length; j += 1) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const dist = Math.hypot(dx, dy);

            if (dist < linkDistance) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = `rgba(0, 255, 65, ${(1 - dist / linkDistance) * 0.17})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);

            if (dist < 170) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.strokeStyle = `rgba(0, 255, 65, ${(1 - dist / 170) * 0.26})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0, 255, 65, 0.52)';
          ctx.fill();
        }

        scheduleFrame();
      };

      resizeCanvas();
      scheduleFrame();

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          resizeCanvas();
          scheduleFrame();
        }, 160);
      }, { passive: true });

      if ('IntersectionObserver' in window) {
        const heroObserver = new IntersectionObserver((entries) => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) scheduleFrame();
        }, { threshold: 0.02 });
        heroObserver.observe(hero);
      }

      hero.addEventListener('pointermove', (event) => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
        pointer.active = true;
      }, { passive: true });

      hero.addEventListener('pointerleave', () => {
        pointer.active = false;
        pointer.x = -999;
        pointer.y = -999;
      }, { passive: true });

      doc.addEventListener('visibilitychange', () => {
        if (!doc.hidden) scheduleFrame();
      });

      if (typeof reduceMotion.addEventListener === 'function') {
        reduceMotion.addEventListener('change', (event) => {
          if (event.matches) {
            if (rafId !== null) window.cancelAnimationFrame(rafId);
            rafId = null;
            ctx.clearRect(0, 0, width, height);
          } else {
            scheduleFrame();
          }
        });
      }
    }
  }
})();
