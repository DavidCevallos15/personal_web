// Mount the standalone guide ahead of the release notes after the existing
// launcher app renders. Keep the compiled bundle unchanged.
const template = document.querySelector('#launcher-demo-template');
const root = document.querySelector('#root');

function mountDemo() {
  if (!root || !template) return false;
  if (document.getElementById('demostracion')) return true;
  const releaseNotes = root.querySelector('#novedades')?.closest('section');
  if (!releaseNotes) return false;
  releaseNotes.before(template.content.cloneNode(true));
  const nav = root.querySelector('nav[aria-label="Principal"]');
  const install = nav?.querySelector('a[href="#instalar"]:last-child');
  if (install) {
    const link = document.createElement('a');
    link.href = '#demostracion';
    link.className = 'launcher-demo-nav';
    link.textContent = 'Video';
    install.before(link);
  }
  if (location.hash === '#demostracion') {
    requestAnimationFrame(() => document.getElementById('demostracion')?.scrollIntoView({block: 'start', behavior: 'instant'}));
  }
  return true;
}

if (!mountDemo() && root && template) {
  const observer = new MutationObserver(() => {
    if (mountDemo()) observer.disconnect();
  });
  observer.observe(root, {childList: true, subtree: true});
}
