'use strict';
/* Settings that belong to the published website: right-click and visitor statistics. */
(function () {
  // The context menu is turned off, except in text boxes where people need Paste.
  // This only discourages casual copying; it does not protect the code.
  document.addEventListener('contextmenu', (e) => {
    if (!e.target.closest?.('input, textarea')) e.preventDefault();
  });

  // Vercel Web Analytics exists only on the hosted site, not on a local copy.
  const host = location.hostname;
  if (host === 'localhost' || /^[\d.]+$/.test(host) || host.startsWith('[')) return;
  window.va = window.va || function va(...args) { (window.vaq = window.vaq || []).push(args); };
  const script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  document.head.append(script);
})();
