// The skill page hero: a glyph from each agent's own terminal (an original pixel creature for Claude Code, Codex's boxed >_, Gemini CLI's
// four-point star) drawn in the same rounded tiles as Health's heart, with the agent's terminal adding plans to
// KRNL0 over it. The tiles move from one glyph to the next. Copy buttons copy their command.
(() => {
  const hero = document.querySelector('.sk-hero');
  const art = hero && hero.querySelector('.agent-art');
  if (art) {
    const svg = art.querySelector('.agent-tiles'), term = art.querySelector('.term'), body = art.querySelector('.term-body');
    const bar = art.querySelector('.term-bar span'), result = art.querySelector('.sk-result');
    const buttons = [...hero.querySelectorAll('.sk-agents button')];
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const W = 17, H = 15, CX = 8, CY = 7;
    const EYES = [[6, 4], [6, 5], [10, 4], [10, 5]];

    // which tiles each glyph uses
    const seg = (px, py, ax, ay, bx, by) => {
      const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
      return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
    };
    const SHAPES = {
      claude: (x, y) => {               // an original little creature: antennae, a body with two eyes, arms and feet
        if (EYES.some(([ex, ey]) => ex === x && ey === y)) return false;
        if ((x === 6 || x === 10) && y === 0) return true;
        if ((x === 7 || x === 9) && y === 1) return true;
        if (y >= 2 && y <= 8 && x >= 4 && x <= 12) return !((x === 4 || x === 12) && (y === 2 || y === 8));
        if ((x === 2 || x === 3 || x === 13 || x === 14) && y === 5) return true;
        if ((x === 2 || x === 14) && y === 4) return true;
        if ((x === 5 || x === 6 || x === 10 || x === 11) && (y === 9 || y === 10)) return true;
        return false;
      },
      codex: (x, y) => {                // >_ in a box, as at the top of Codex's terminal
        const edge = (y === 0 || y === 9) && x >= 1 && x <= 15 || (x === 1 || x === 15) && y >= 0 && y <= 9;
        if (edge) return !((x === 1 || x === 15) && (y === 0 || y === 9));
        return [[3,2],[4,3],[5,4],[4,5],[3,6]].some(([cx, cy]) => cx === x && cy === y) || (y === 6 && x >= 8 && x <= 12);
      },
      gemini: (x, y) => {               // a four-point star
        const dx = Math.abs(x - CX) / 7.4, dy = Math.abs(y - CY) / 7.4;
        return Math.sqrt(dx) + Math.sqrt(dy) <= 1.02;
      },
    };
    const COLORS = {
      claude: ['#ff593f', '#ff7059', '#ff836c', '#f3604a', '#ff9079', '#ff654d'],
      codex: ['#f4f4f2', '#e2e2df', '#d0d0cc', '#ffffff', '#bdbdb8', '#ececea'],
      gemini: ['#ab94fc', '#9b82f7', '#bca9ff', '#8f74f2', '#c9b9ff', '#a58cfa'],
    };
    const tiles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const r = document.createElementNS(svg.namespaceURI, 'rect');
      r.setAttribute('x', 20 * x + 1); r.setAttribute('y', 20 * y + 1); r.setAttribute('rx', 3.6);
      r.setAttribute('width', 18); r.setAttribute('height', 18);
      r.style.transitionDelay = (Math.hypot(x - CX, y - CY) * 22) + 'ms';
      r.classList.add('off'); svg.append(r); tiles.push({ r, x, y });
    }
    let blink = 0;
    const blinkLoop = () => {
      clearTimeout(blink);
      if (current !== 'claude' || still.matches) return;
      blink = setTimeout(() => {
        const eyes = tiles.filter(({ x, y }) => EYES.some(([ex, ey]) => ex === x && ey === y));
        eyes.forEach(({ r }) => { r.style.transitionDelay = '0ms'; r.setAttribute('fill', COLORS.claude[0]); r.classList.remove('off'); });
        setTimeout(() => { eyes.forEach(({ r }) => r.classList.add('off')); blinkLoop(); }, 160);
      }, 2600 + Math.random() * 2200);
    };
    const draw = (agent) => tiles.forEach(({ r, x, y }) => {
      const on = SHAPES[agent](x, y);
      r.classList.toggle('off', !on);
      if (on) r.setAttribute('fill', COLORS[agent][(x * 17 + y * 23 + x * y) % 6]);
    });

    const PLAN = '<div class="plan"><span><em>09:00</em>Write the methods chapter<small>2 h</small></span><span><em>11:15</em>Fix the citation list<small>45 min</small></span><span><em>14:00</em>Run the statistics again<small>90 min</small></span></div>';
    const ADD = 'krnl todo add &quot;Write the methods chapter today 09:00 2h&quot;';
    const SCRIPTS = {
      claude: { bar: 'claude · ~/thesis', lines: [
        ['you', '> Plan my day around this project.', 500, true],
        ['', '<span class="hi">●</span> Three pieces fit today:' + PLAN, 1000],
        ['', '<span class="hi">●</span> <b>Bash</b>(' + ADD + ')\n  <span class="dim">⎿  Added, and 2 more</span>', 1000, false, true],
      ]},
      codex: { bar: 'codex · ~/thesis', lines: [
        ['you', '› Plan my day around this project.', 500, true],
        ['', '<span class="hi">•</span> Three pieces fit today:' + PLAN, 1000],
        ['', '<span class="hi">•</span> Ran <b>' + ADD + '</b>\n  <span class="dim">└ Added, and 2 more</span>', 1000, false, true],
      ]},
      gemini: { bar: 'gemini · ~/thesis', lines: [
        ['you', '> Plan my day around this project.', 500, true],
        ['', '<span class="hi">✦</span> Three pieces fit today:' + PLAN, 1000],
        ['', '<span class="ok">✓</span> <b>Shell</b> ' + ADD + '\n  <span class="dim">Added, and 2 more</span>', 1000, false, true],
      ]},
    };
    const ORDER = ['claude', 'codex', 'gemini'];
    let run = 0, auto = true, timer = 0, visible = true, current = 'claude';
    const wait = (ms) => new Promise((r) => { timer = setTimeout(r, ms); });
    const line = (cls, html, animate) => {
      const p = document.createElement('div');
      p.className = [cls, animate ? 'in' : ''].filter(Boolean).join(' ');
      p.innerHTML = html; body.append(p); return p;
    };
    const play = async (agent) => {
      const id = ++run; clearTimeout(timer); current = agent;
      hero.dataset.agent = agent; art.dataset.agent = agent; term.dataset.skin = agent;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.agent === agent)));
      current = agent; draw(agent); blinkLoop(); bar.textContent = SCRIPTS[agent].bar; body.textContent = ''; result.classList.remove('on');
      const s = SCRIPTS[agent];
      if (still.matches) { s.lines.forEach(([c, h]) => line(c, h.replace(/^> /, '&gt; '), false)); result.classList.add('on'); return; }
      for (const [cls, html, delay, typed, added] of s.lines) {
        await wait(delay); if (id !== run) return;
        if (typed) {
          const p = line(cls, '', true);
          for (let i = 2; i <= html.length; i++) { p.textContent = html.slice(0, i); await wait(26); if (id !== run) return; }
        } else line(cls, html, true);
        if (added) setTimeout(() => { if (id === run) result.classList.add('on'); }, 300);
      }
      await wait(4600); if (id !== run || !auto || !visible) return;
      play(ORDER[(ORDER.indexOf(agent) + 1) % ORDER.length]);
    };
    buttons.forEach((b) => b.addEventListener('click', () => { auto = false; play(b.dataset.agent); }));
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
      const was = visible; visible = e.isIntersecting;
      if (visible && !was && auto) play(current);
    }, { threshold: 0.2 }).observe(art);
    requestAnimationFrame(() => play('claude'));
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
