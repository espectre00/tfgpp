document.addEventListener('DOMContentLoaded', () => {
  window.setTimeout(() => {
    document.querySelectorAll('.alert').forEach((element) => {
      element.style.opacity = '0';
      element.style.transform = 'translateY(-4px)';
      element.style.transition = 'opacity 0.2s ease, transform 0.2s ease';

      window.setTimeout(() => {
        element.remove();
      }, 200);
    });
  }, 4000);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    return;
  }

  const isPrimaryClick = (event) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (!isPrimaryClick(event)) {
        return;
      }

      const href = link.getAttribute('href');

      if (!href || href.startsWith('#') || href.startsWith('javascript:') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return;
      }

      if (link.target && link.target.toLowerCase() !== '_self') {
        return;
      }

      const destination = new URL(href, window.location.href);

      if (destination.origin !== window.location.origin) {
        return;
      }

      if (destination.pathname === window.location.pathname && destination.search === window.location.search) {
        return;
      }

      event.preventDefault();
      document.body.classList.add('page-leaving');

      window.setTimeout(() => {
        window.location.href = destination.href;
      }, 0);
    });
  });
});
