// Theme toggle for the Posts pages (shares the saved choice with the home page).
(() => {
  const root = document.documentElement, btn = document.getElementById('pTheme');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#f8f6f3' : '#121212');
  });
})();

// Copy buttons: <button data-copy="id of the text">
document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', async () => {
  const text = document.getElementById(btn.dataset.copy);
  try {
    await navigator.clipboard.writeText(text.textContent);
    btn.textContent = 'Copied';
  } catch (e) { // no clipboard access: select the text so it can be copied by hand
    getSelection().selectAllChildren(text);
    btn.textContent = 'Selected';
  }
  setTimeout(() => { btn.textContent = 'Copy'; }, 2000);
}));
