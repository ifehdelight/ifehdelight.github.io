const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');
const searchToggle = document.querySelector('.search-toggle');
const searchPanel = document.querySelector('#quick-search');
const searchInput = document.querySelector('#section-search');

const closeMenu = () => {
  if (!toggle || !nav) return;
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', 'Open menu');
};

const closeSearch = (returnFocus = false) => {
  if (!searchToggle || !searchPanel) return;
  searchPanel.hidden = true;
  searchToggle.setAttribute('aria-expanded', 'false');
  searchToggle.setAttribute('aria-label', 'Open section search');
  if (searchInput) searchInput.value = '';
  searchPanel.querySelectorAll('[data-search-link]').forEach((link) => {
    link.hidden = false;
  });
  const emptyMessage = searchPanel.querySelector('.search-empty');
  if (emptyMessage) emptyMessage.hidden = true;
  if (returnFocus) searchToggle.focus();
};

if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  window.addEventListener('resize', () => {
    if (window.innerWidth > 700) closeMenu();
  });
}

if (searchToggle && searchPanel && searchInput) {
  searchToggle.addEventListener('click', () => {
    const open = searchPanel.hidden;
    searchPanel.hidden = !open;
    searchToggle.setAttribute('aria-expanded', String(open));
    searchToggle.setAttribute('aria-label', open ? 'Close section search' : 'Open section search');
    if (open) searchInput.focus();
  });

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    const links = [...searchPanel.querySelectorAll('[data-search-link]')];
    let hasMatches = false;
    links.forEach((link) => {
      const matches = link.textContent.toLowerCase().includes(query);
      link.hidden = !matches;
      hasMatches ||= matches;
    });
    const emptyMessage = searchPanel.querySelector('.search-empty');
    if (emptyMessage) emptyMessage.hidden = hasMatches;
  });

  searchPanel.querySelectorAll('[data-search-link]').forEach((link) => {
    link.addEventListener('click', () => closeSearch());
  });

  document.addEventListener('click', (event) => {
    if (searchPanel.hidden) return;
    if (searchPanel.contains(event.target) || searchToggle.contains(event.target)) return;
    closeSearch();
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeMenu();
    if (searchPanel && !searchPanel.hidden) closeSearch(true);
  }

  const typing = event.target instanceof HTMLElement
    && (event.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName));
  if ((event.key === '/' || (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)))
    && !typing && searchToggle && searchPanel) {
    event.preventDefault();
    searchPanel.hidden = false;
    searchToggle.setAttribute('aria-expanded', 'true');
    searchToggle.setAttribute('aria-label', 'Close section search');
    searchInput?.focus();
  }
});

const revealTargets = document.querySelectorAll(
  '.intro-grid > *, .work-heading, .project-card:not(.featured-project), .toolkit-heading, .stack-group, .ribbon-caption, .journey-intro, .timeline-step',
);

if (revealTargets.length && 'IntersectionObserver' in window) {
  document.body.classList.add('js-motion');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });

  revealTargets.forEach((element, index) => {
    element.classList.add('reveal');
    element.style.setProperty('--reveal-delay', `${(index % 4) * 75}ms`);
    revealObserver.observe(element);
  });
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible'));
}

const timelineSteps = document.querySelectorAll('.timeline-step');
if ('IntersectionObserver' in window && timelineSteps.length) {
  const timelineObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle('is-in-view', entry.isIntersecting);
    });
  }, { threshold: 0.35, rootMargin: '-15% 0px -35% 0px' });
  timelineSteps.forEach((step) => timelineObserver.observe(step));
}

const contactForm = document.querySelector('#contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const fields = new FormData(contactForm);
    const subject = String(fields.get('subject'));
    const body = [
      `Name: ${fields.get('name')}`,
      `Email: ${fields.get('email')}`,
      '',
      String(fields.get('message')),
    ].join('\n');
    window.location.href = `mailto:emmanuelifeh28@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}
