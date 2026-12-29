// The first-visit tour: everything goes dim except one thing, and a curved arrow points at it.
// Tour.start([{ at: () => [x, y, width, height], title, text, sides, then }], finished => {}) runs one; the page decides when.
(function () {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const box = document.querySelector('#tour'), [dim, ring, arrow] = box.querySelectorAll('path'), say = box.querySelector('div'), title = box.querySelector('h2'), text = box.querySelector('p'), count = box.querySelector('small'), [next, skip] = box.querySelectorAll('button');
  let steps = null, now = 0, hole = null, done = null, back = null, moving = 0;

  const rounded = ([x, y, w, h], r = 12) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const paint = r => { hole = r; dim.setAttribute('d', `M0 0H${innerWidth}V${innerHeight}H0z` + rounded(r)); ring.setAttribute('d', rounded(r)); };

  // Where the words go: the first side with room for them and for an arrow, or else the side with the most room
  function place([x, y, w, h], sides) {
    const W = innerWidth, H = innerHeight, edge = 16, beside = sides[0] === 'left' ? x - edge - 70 : 0; say.style.width = Math.min(330, W - 2 * edge, beside >= 230 ? beside : 330) + 'px';
    const bw = say.offsetWidth, bh = say.offsetHeight, room = { left: x - edge - bw, right: W - x - w - edge - bw, above: y - edge - bh, below: H - y - h - edge - bh }, need = { left: 60, right: 60, above: 46, below: 46 };
    const side = sides.find(s => room[s] >= need[s]) || Object.keys(room).sort((a, b) => room[b] - room[a])[0], gap = clamp(room[side], 0, side === 'left' || side === 'right' ? 110 : 74);
    const flat = side === 'left' || side === 'right', left = flat ? (side === 'left' ? x - gap - bw : x + w + gap) : clamp(x + w / 2 - bw / 2, edge, W - edge - bw), top = flat ? clamp(y + h / 2 - bh / 2, edge, H - edge - bh) : clamp(side === 'above' ? y - gap - bh : y + h + gap, edge, H - edge - bh);
    say.style.left = left + 'px'; say.style.top = top + 'px';
    const curve = (a, m, b) => { const t = Math.atan2(b[1] - m[1], b[0] - m[0]), wing = k => `M${b[0]} ${b[1]}L${b[0] - 13 * Math.cos(t + k)} ${b[1] - 13 * Math.sin(t + k)}`; arrow.setAttribute('d', `M${a[0]} ${a[1]}Q${m[0]} ${m[1]} ${b[0]} ${b[1]}${wing(0.5)}${wing(-0.5)}`); };
    if (gap < 40) {
      // No room between them: on a phone the arrow can still start beside the title, if the title leaves space there
      const r = document.createRange(); r.selectNodeContents(title); const free = left + bw - r.getBoundingClientRect().right;
      if (side === 'below' && free > 56) curve([left + bw - 14, top + 58], [left + bw - 6, top + 6], [Math.min(x + w - 24, left + bw - 44), y + h + 7]); else arrow.setAttribute('d', '');
      return;
    }
    // From the edge of the words to the edge of the bright part, bending on the way
    const from = flat ? [side === 'left' ? left + bw + 4 : left - 4, top + bh * 0.3] : [left + bw / 2 - 34, side === 'above' ? top + bh + 4 : top - 6];
    const to = flat ? [side === 'left' ? x - 9 : x + w + 9, clamp(top + bh * 0.62, y + Math.min(18, h / 2), y + h - Math.min(18, h / 2))] : [clamp(left + bw / 2 + 10, x + Math.min(20, w / 2), x + w - Math.min(20, w / 2)), side === 'above' ? y - 9 : y + h + 9];
    const dx = to[0] - from[0], dy = to[1] - from[1], long = Math.hypot(dx, dy), turn = flat ? (side === 'left' ? -1 : 1) : side === 'above' ? 1 : -1, mid = [from[0] + dx / 2 - dy / long * long * 0.32 * -turn, from[1] + dy / 2 + dx / long * long * 0.32 * -turn];
    curve(from, mid, to);
  }
  const target = () => { const [x, y, w, h] = steps[now].at(), p = steps[now].pad ?? 8, l = Math.max(4, x - p), t = Math.max(4, y - p); return [l, t, Math.min(innerWidth - 4, x + w + p) - l, Math.min(innerHeight - 4, y + h + p) - t]; };

  function show(quick) {
    const s = steps[now], to = target(), from = hole || to, me = ++moving, t0 = performance.now();
    title.textContent = s.title; text.textContent = typeof s.text === 'function' ? s.text() : s.text; count.textContent = `${now + 1} of ${steps.length}`; next.textContent = now === steps.length - 1 ? 'Start' : 'Next'; skip.hidden = now === steps.length - 1;
    place(to, s.sides); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    const slide = () => { if (me !== moving || !steps) return; const k = calm || quick ? 1 : Math.min(1, (performance.now() - t0) / 380), e = 1 - (1 - k) ** 3; paint(from.map((v, i) => v + (to[i] - v) * e)); if (k < 1) requestAnimationFrame(slide); };
    slide(); if (!quick) next.focus({ preventScroll: true });
  }
  function end(finished) { if (!steps) return; const f = done; steps = null; moving++; hole = null; box.hidden = true; if (finished !== null && back && back.isConnected) back.focus({ preventScroll: true }); f(finished); }
  const step = () => { if (++now < steps.length) show(); else end(true); };
  next.onclick = step; skip.onclick = () => end(false); dim.onclick = step;
  // The bright part is the real page, so it can be pressed. A step may say what happens after that; otherwise the tour is over.
  document.addEventListener('click', e => { if (!steps || box.hidden || box.contains(e.target) || !e.isTrusted) return; const { then, block } = steps[now]; if (block) { e.preventDefault(); e.stopPropagation(); return step(); } if (!then) return end(null); box.hidden = true; then(() => { if (steps) { box.hidden = false; step(); } }); }, true);
  addEventListener('keydown', e => {
    if (!steps || box.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); end(false); } else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === next && !skip.hidden ? skip : next).focus(); }
  }, true);
  addEventListener('resize', () => { if (steps && !box.hidden) requestAnimationFrame(() => { if (steps) show(true); }); });
  window.Tour = { get on() { return !!steps; }, start(list, finished) { if (steps) return; steps = list; done = finished; now = 0; hole = null; back = document.activeElement === document.body ? null : document.activeElement; box.hidden = false; show(); } };
})();
