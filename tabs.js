/* Tabs (the Docker / Linux switches) and the Copy buttons on code blocks. */
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  $$('[data-tabs]').forEach((box, n) => {
    const tabs = $$('[role="tab"]', box), panels = $$(':scope > [role="tabpanel"]', box);
    // each tab names its panel and each panel its tab, so a screen reader can go from one to the other
    tabs.forEach((t, j) => {
      const p = panels[j]; if (!p) return;
      t.id = t.id || 'tab-' + n + '-' + j; p.id = p.id || 'panel-' + n + '-' + j;
      t.setAttribute('aria-controls', p.id); p.setAttribute('aria-labelledby', t.id);
    });
    const sel = (k) => {
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === k)); t.tabIndex = j === k ? 0 : -1; });
      panels.forEach((p, j) => { p.hidden = j !== k; });
    };
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => sel(k));
      t.addEventListener('keydown', (e) => {
        const to = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
        if (to === null) return;
        e.preventDefault(); const i = (to + tabs.length) % tabs.length; sel(i); tabs[i].focus();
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
