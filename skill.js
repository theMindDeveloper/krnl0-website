// The skill page's stage: the same request in Claude Code, Codex or Gemini CLI. Lines appear one by one, and when
// the agent adds the plans, the KRNL0 window beside it shows them. Copy buttons copy their command.
(() => {
  const stage = document.querySelector('.sk-stage');
  if (stage) {
    const term = stage.querySelector('.term'), body = stage.querySelector('.term-body'), bar = stage.querySelector('.term-bar span');
    const prompt = stage.querySelector('.term-input b'), toast = stage.querySelector('.sk-toast');
    const buttons = [...stage.querySelectorAll('.sk-agents button')];
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const ADD = 'krnl todo add &quot;Write the methods chapter today 09:00 2h&quot;';
    const PLAN = '<div class="plan"><span><em>09:00</em>Write the methods chapter<small>2 h</small></span><span><em>11:15</em>Fix the citation list<small>45 min</small></span><span><em>14:00</em>Run the statistics again<small>90 min</small></span></div>';
    const SCRIPTS = {
      claude: { bar: 'claude · ~/thesis', mark: '&gt;', lines: [
        ['box', '<span class="hi">✻</span> <b>Welcome to Claude Code!</b>\n\n  <span class="dim">/help for help, /status for your current setup\n\n  cwd: ~/thesis</span>', 0],
        ['you', '&gt; Plan my day around this project.', 700, true],
        ['', '<span class="hi">●</span> I&#39;ll check what you already have today in KRNL0.', 900],
        ['', '<span class="hi">●</span> <b>Bash</b>(krnl cal show --json)\n  <span class="dim">⎿  Free today: 09:00–12:00 and 14:00–17:00</span>', 1000],
        ['', '<span class="hi">●</span> The thesis folder has three open pieces that fit:' + PLAN, 1200],
        ['', '<span class="hi">●</span> <b>Bash</b>(' + ADD + ')\n  <span class="dim">⎿  Added (task: 7f3a…) · and 2 more</span>', 1100, false, 'added'],
        ['', '<span class="hi">●</span> Done. All three are on your calendar in KRNL0.', 900],
      ]},
      codex: { bar: 'codex · ~/thesis', mark: '›', lines: [
        ['box', '<span class="hi">&gt;_</span> <b>OpenAI Codex</b>\n\n  <span class="dim">directory: ~/thesis</span>', 0],
        ['you', '› Plan my day around this project.', 700, true],
        ['', '<span class="hi">•</span> Ran <b>krnl cal show --json</b>\n  <span class="dim">└ Free today: 09:00–12:00 and 14:00–17:00</span>', 1100],
        ['', '<span class="hi">•</span> Read the thesis folder. Three open pieces fit today:' + PLAN, 1200],
        ['', '<span class="hi">•</span> Ran <b>' + ADD + '</b>\n  <span class="dim">└ Added (task: 7f3a…) · and 2 more</span>', 1100, false, 'added'],
        ['', '<span class="hi">•</span> All three plans are in KRNL0 now. Want a break between them?', 900],
      ]},
      gemini: { bar: 'gemini · ~/thesis', mark: '&gt;', lines: [
        ['box banner', '<b>GEMINI</b> CLI', 0],
        ['dim', 'Tips: ask questions, edit files, or run commands.', 0],
        ['you', '&gt; Plan my day around this project.', 700, true],
        ['', '<span class="ok">✓</span> <b>Shell</b> krnl cal show --json\n  <span class="dim">Free today: 09:00–12:00 and 14:00–17:00</span>', 1100],
        ['', '<span class="hi">✦</span> Three open pieces of your thesis fit today:' + PLAN, 1200],
        ['', '<span class="ok">✓</span> <b>Shell</b> ' + ADD + '\n  <span class="dim">Added (task: 7f3a…) · and 2 more</span>', 1100, false, 'added'],
        ['', '<span class="hi">✦</span> Your day is planned. The three plans are in KRNL0.', 900],
      ]},
    };
    const ORDER = ['claude', 'codex', 'gemini'];
    let run = 0, auto = true, timer = 0, visible = true, current = 'claude';

    const wait = (ms) => new Promise((r) => { timer = setTimeout(r, ms); });
    const line = (cls, html, animate) => {
      const p = document.createElement('div');
      p.className = (cls ? cls + ' ' : '') + (animate ? 'in' : '');
      p.innerHTML = html;
      body.append(p);
      return p;
    };
    const show = (agent) => {
      current = agent;
      stage.dataset.agent = agent; term.dataset.skin = agent;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.agent === agent)));
      const s = SCRIPTS[agent];
      bar.textContent = s.bar; prompt.innerHTML = s.mark;
    };
    const play = async (agent) => {
      const id = ++run; clearTimeout(timer);
      show(agent); body.textContent = ''; toast.classList.remove('on');
      const s = SCRIPTS[agent];
      if (still.matches) { s.lines.forEach(([c, h]) => line(c, h, false)); toast.classList.add('on'); return; }
      for (const [cls, html, delay, typed, mark] of s.lines) {
        await wait(delay); if (id !== run) return;
        if (typed) {
          const p = line(cls, '', true), text = html.replace(/&gt;/g, '>'), head = text.slice(0, 2);
          p.textContent = head;
          for (let i = 2; i <= text.length; i++) { await wait(28); if (id !== run) return; p.textContent = text.slice(0, i); }
        } else line(cls, html, true);
        if (mark === 'added') setTimeout(() => { if (id === run) toast.classList.add('on'); }, 350);
      }
      await wait(5200); if (id !== run || !auto) return;
      if (visible) play(ORDER[(ORDER.indexOf(agent) + 1) % ORDER.length]);
    };
    buttons.forEach((b) => b.addEventListener('click', () => { auto = false; play(b.dataset.agent); }));
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        const was = visible; visible = e.isIntersecting;
        if (visible && !was && auto) play(current);
      }, { threshold: 0.25 }).observe(stage);
    }
    play('claude');
  }

  document.querySelectorAll('.sk-copy').forEach((btn) => btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.append(t); t.select(); try { document.execCommand('copy'); } catch (__) {} t.remove();
    }
    btn.classList.add('copied');
    setTimeout(() => btn.classList.remove('copied'), 1800);
  }));
})();
