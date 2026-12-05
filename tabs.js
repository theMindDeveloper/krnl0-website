/* Tabs (the Docker / Linux switches) and the Copy buttons on code blocks. */
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  $$('[data-tabs]').forEach((box) => {
    const tabs = $$('[role="tab"]', box), panels = $$(':scope > [role="tabpanel"]', box);
    const sel = (k) => {
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === k)); t.tabIndex = j === k ? 0 : -1; });
      panels.forEach((p, j) => { p.hidden = j !== k; });
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => sel(k));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault(); const n = (k + d + tabs.length) % tabs.length; sel(n); tabs[n].focus();
      });
    });
    sel(0);
  });
  $$('.s-copy').forEach((btn) => {
    const label = btn.querySelector('span'); let t = 0;
    btn.addEventListener('click', async () => {
      let ok = false;
      try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(btn.dataset.copy); ok = true; } } catch (e) { ok = false; }
      btn.classList.toggle('is-done', ok); label.textContent = ok ? 'Copied' : 'Select and copy';
      clearTimeout(t); t = setTimeout(() => { btn.classList.remove('is-done'); label.textContent = 'Copy'; }, 1800);
    });
  });
})();
