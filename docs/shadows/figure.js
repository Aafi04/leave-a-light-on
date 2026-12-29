// A jointed paper-puppet figure, drawn as a shadow on a curtain.
// Scene units: 320 wide, 360 tall, floor at y = 338.
(function () {
  const TAU = Math.PI * 2;

  function joint(a, b, l1, l2, bend) {
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 0.001;
    const r = Math.min(Math.max(d, Math.abs(l1 - l2) + 1), l1 + l2 - 0.5);
    dx /= d; dy /= d;
    const k = (l1 * l1 - l2 * l2 + r * r) / (2 * r);
    const h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * bend;
    return { mid: [a[0] + dx * k - dy * h, a[1] + dy * k + dx * h], end: [a[0] + dx * r, a[1] + dy * r] };
  }

  class Pen {
    constructor(ctx) { this.c = ctx; }
    // Everything passed to cut() first clears a thin gap, so overlapping parts stay readable.
    cut(draw, gap = 3) {
      const c = this.c;
      c.save();
      c.globalCompositeOperation = 'destination-out';
      this.grow = gap; draw(); this.grow = 0;
      c.restore();
      draw();
    }
    limb(a, b, r1, r2 = r1) {
      const c = this.c, g = this.grow || 0; r1 += g; r2 += g;
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      c.beginPath();
      c.arc(a[0], a[1], r1, ang + Math.PI / 2, ang - Math.PI / 2);
      c.arc(b[0], b[1], r2, ang - Math.PI / 2, ang + Math.PI / 2);
      c.closePath(); c.fill();
    }
    line(pts, w = 4) {
      const c = this.c; c.lineWidth = w + 2 * (this.grow || 0); c.lineCap = c.lineJoin = 'round';
      c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    }
    curve(a, q, b, w = 4) {
      const c = this.c; c.lineWidth = w + 2 * (this.grow || 0); c.lineCap = 'round';
      c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(...q, ...b); c.stroke();
    }
    poly(pts) {
      const c = this.c; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
      c.closePath(); c.fill();
      if (this.grow) { c.lineWidth = 2 * this.grow; c.lineJoin = 'round'; c.stroke(); }
    }
    box(x, y, w, h, r = 3) {
      const c = this.c, g = this.grow || 0;
      c.beginPath(); c.roundRect(x - g, y - g, w + 2 * g, h + 2 * g, r); c.fill();
    }
    oval(x, y, rx, ry = rx, rot = 0) {
      const c = this.c, g = this.grow || 0;
      c.beginPath(); c.ellipse(x, y, rx + g, ry + g, rot, 0, TAU); c.fill();
    }
    soft(alpha, draw) { const c = this.c; c.save(); c.globalAlpha *= alpha; draw(); c.restore(); }
    hole(draw) { const c = this.c; c.save(); c.globalCompositeOperation = 'destination-out'; draw(); c.restore(); }
    steam(x, y, t, n = 3, size = 1) {
      for (let i = 0; i < n; i++) {
        const p = (t * 0.35 + i / n) % 1, sx = x + (i - (n - 1) / 2) * 11 * size;
        this.soft(0.55 * Math.sin(p * Math.PI), () => {
          const pts = [];
          for (let k = 0; k <= 8; k++) pts.push([sx + Math.sin(k * 0.8 + t * 2 + i) * 4 * size, y - p * 34 * size - k * 3.4 * size]);
          this.line(pts, 4 * size);
        });
      }
    }
    text(s, x, y, size, rot = 0) {
      const c = this.c; c.save(); c.translate(x, y); c.rotate(rot);
      c.font = `700 ${size}px Georgia, serif`; c.textAlign = 'center'; c.fillText(s, 0, 0); c.restore();
    }
    head(x, y, { face = 1, tilt = 0, front = false, hair = true } = {}) {
      const c = this.c;
      c.save(); c.translate(x, y); c.rotate(tilt);
      if (front) {
        this.oval(0, 0, 19, 23);
        if (hair) { this.oval(0, -8, 22, 18); this.oval(-19, 1, 4, 6); this.oval(19, 1, 4, 6); }
      } else {
        c.scale(face, 1);
        c.beginPath();
        c.moveTo(-8, 22);
        c.bezierCurveTo(-26, 12, -26, -24, 0, -25);
        c.bezierCurveTo(12, -25, 18, -17, 18, -8);
        c.lineTo(19, -4); c.lineTo(26, 5); c.quadraticCurveTo(25, 8, 19, 8);
        c.lineTo(20, 12); c.lineTo(18, 15); c.quadraticCurveTo(18, 23, 8, 23);
        c.closePath(); c.fill();
        if (hair) {
          c.beginPath(); c.moveTo(20, -13);
          c.bezierCurveTo(22, -34, -4, -36, -18, -25); c.bezierCurveTo(-32, -12, -26, 8, -18, 16);
          c.lineTo(-6, 0); c.closePath(); c.fill();
        }
      }
      c.restore();
    }
    // A mitten hand that follows the forearm, with a thumb on one side.
    hand(from, at, side = 1) {
      const a = Math.atan2(at[1] - from[1], at[0] - from[0]), u = [Math.cos(a), Math.sin(a)], v = [u[1] * side, -u[0] * side];
      this.oval(at[0] + u[0] * 3, at[1] + u[1] * 3, 10, 6.5, a);
      this.limb([at[0] - u[0] * 2, at[1] - u[1] * 2], [at[0] + u[0] * 4 + v[0] * 9, at[1] + u[1] * 4 + v[1] * 9], 3.5, 2.8);
    }
    // Hands and feet are targets; elbows and knees are worked out from them.
    person(o) {
      const p = Object.assign({ face: 1, front: false, tilt: 0, elbow: [1, 1], knee: [-1, -1], nearArm: true, hair: true, legs: true }, o);
      const f = p.face, n = p.neck, h = p.hip;
      const sh = p.front ? [[n[0] - 24, n[1] + 14], [n[0] + 24, n[1] + 14]] : [[n[0] + 2 * f, n[1] + 14], [n[0] - 2 * f, n[1] + 14]];
      const hp = p.front ? [[h[0] - 11, h[1]], [h[0] + 11, h[1]]] : [h, h];
      const leg = i => {
        const k = joint(hp[i], p.feet[i], 62, 60, p.knee[i] * (p.front ? 1 : f));
        this.limb(hp[i], k.mid, 15, 11); this.limb(k.mid, k.end, 11, 7);
        const fx = p.front ? (i ? 1 : -1) * 8 : 15 * f, fy = p.toe || 0;
        this.limb(k.end, [k.end[0] + fx, k.end[1] + 2 + fy], 7, 5);
      };
      const arms = [0, 1].map(i => p.hands && p.hands[i] && joint(sh[i], p.hands[i], 50, 48, p.elbow[i] * (p.front ? 1 : f)));
      const arm = i => {
        const a = arms[i]; if (!a) return;
        this.limb(sh[i], a.mid, 11, 8.5); this.limb(a.mid, a.end, 8.5, 6); this.hand(a.mid, a.end, i === 0 && p.front ? -1 : 1);
      };
      const hd = p.head || [n[0] + 5 * (p.front ? 0 : f), n[1] - 26];
      if (p.legs) leg(0);
      if (!p.front) arm(0);
      if (p.legs) p.front ? leg(1) : this.cut(() => leg(1), 2);
      if (p.front) this.poly([[n[0] - 28, n[1] + 6], [n[0] + 28, n[1] + 6], [n[0] + 24, n[1] + 48], [h[0] + 24, h[1] + 8], [h[0] - 24, h[1] + 8], [n[0] - 24, n[1] + 48]]);
      if (p.front) this.limb([n[0] - 24, n[1] + 12], [n[0] + 24, n[1] + 12], 10);
      else { this.limb([n[0], n[1] + 16], [(n[0] + h[0]) / 2, (n[1] + h[1]) / 2], 20, 19); this.limb([(n[0] + h[0]) / 2, (n[1] + h[1]) / 2], h, 19, 18); }
      this.limb([n[0], n[1] + 6], [hd[0] - (p.front ? 0 : 4 * f), hd[1] + 12], 8.5);
      this.head(hd[0], hd[1], p);
      if (p.front) { arm(0); arm(1); }
      else if (p.nearArm) this.cut(() => arm(1), 2.5);
      return { hands: arms.map(a => a && a.end), head: hd, arm };
    }
  }

  const layer = document.createElement('canvas');

  // Draws one lit window with the shadow behind its curtain.
  function drawWindow(canvas, scene, t, { glow = ['#ffe9b8', '#f5b65a', '#c9772b'] } = {}) {
    const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, s = w / 320;
    layer.width = w; layer.height = h;
    const l = layer.getContext('2d'); l.scale(s, s); l.fillStyle = l.strokeStyle = '#2a1408';
    const pen = new Pen(l); const light = scene(pen, t) || {};
    c.setTransform(1, 0, 0, 1, 0, 0);
    const g = c.createRadialGradient(w * (light.x || 0.5), h * (light.y || 0.42), 0, w / 2, h / 2, h * 0.72);
    g.addColorStop(0, glow[0]); g.addColorStop(0.55, glow[1]); g.addColorStop(1, glow[2]);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (light.flicker) { c.fillStyle = `rgba(255,255,255,${light.flicker})`; c.fillRect(0, 0, w, h); }
    c.save(); c.globalAlpha = 0.93; c.filter = `blur(${0.7 * s}px)`; c.drawImage(layer, 0, 0); c.restore();
    for (let i = 0; i < 16; i++) {
      const x = (i / 16) * w, f = c.createLinearGradient(x, 0, x + w / 16, 0);
      f.addColorStop(0, 'rgba(90,40,10,.13)'); f.addColorStop(0.5, 'rgba(255,240,200,.07)'); f.addColorStop(1, 'rgba(90,40,10,.13)');
      c.fillStyle = f; c.fillRect(x, 0, w / 16 + 1, h);
    }
  }

  window.Shadows = { drawWindow, scenes: {} };
})();
