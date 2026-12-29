// The shadow library. Each scene draws one everyday moment at time t (seconds).
(function () {
  const S = window.Shadows.scenes, FLOOR = 338;
  const sin = Math.sin, abs = Math.abs, PI = Math.PI;
  const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  // 0 → 1 → hold → 0 over one period
  const lift = (t, period, up = 0.2, hold = 0.3) => { const p = (t % period) / period; return p < up ? ease(p / up) : p < up + hold ? 1 : ease(1 - (p - up - hold) / up); };
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const hash = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const floor = p => p.box(0, FLOOR + 4, 320, 30, 0);
  const chair = (p, x, back = 1) => { p.box(x - 26, 284, 56, 8); p.line([[x - 22, 288], [x - 25, FLOOR + 3]], 6); p.line([[x + 26, 288], [x + 28, FLOOR + 3]], 6); if (back) p.line([[x - 24, 286], [x - 32, 196]], 7); };
  const table = (p, x1, x2, y) => { p.box(x1, y, x2 - x1, 8); p.line([[x2 - 10, y + 4], [x2 - 8, FLOOR + 3]], 7); p.line([[x1 + 14, y + 4], [x1 + 12, FLOOR + 3]], 7); };
  const seated = (x, o = {}) => Object.assign({ hip: [x, 266], neck: [x + 6, 178], feet: [[x + 74, FLOOR - 5], [x + 60, FLOOR - 5]] }, o);

  S.sleep = (p, t) => {
    floor(p); const b = sin(t * 1.5) * 4;
    p.box(22, 176, 11, 164); p.box(26, 276, 272, 26, 6); p.box(290, 240, 10, 100); p.line([[32, 300], [32, FLOOR + 3]], 9);
    p.oval(72, 262, 38, 16, -0.12);
    p.head(82, 234, { tilt: -PI / 2 + 0.12 });
    p.cut(() => { const c = p.c; c.beginPath(); c.moveTo(112, 280); c.bezierCurveTo(108, 232 - b, 150, 222 - b, 180, 236 - b); c.bezierCurveTo(215, 248, 238, 244, 258, 222); c.bezierCurveTo(276, 214, 292, 240, 292, 282); c.closePath(); c.fill(); if (p.grow) { c.lineWidth = 6; c.stroke(); } }, 3);
    for (let i = 0; i < 3; i++) { const k = (t * 0.22 + i / 3) % 1; p.soft(sin(k * PI) * 0.9, () => p.text('Z', 112 + k * 70 + sin(k * 6) * 6, 196 - k * 120, 20 + k * 26, 0.15)); }
  };

  S.tea = (p, t) => {
    floor(p); chair(p, 92); table(p, 186, 306, 250);
    p.oval(262, 226, 25, 21); p.box(250, 200, 24, 6); p.oval(262, 197, 5); p.line([[240, 232], [222, 222], [216, 208]], 8); p.curve([284, 214], [308, 224], [282, 240], 6);
    const k = lift(t, 5, 0.18, 0.3), h = mix([168, 226], [140, 168], k);
    p.person(seated(92, { tilt: -0.22 * k, hands: [[166, 246], h], elbow: [-1, 1] }));
    p.cut(() => { p.c.save(); p.c.translate(h[0] + 12, h[1] - 6); p.c.rotate(-0.45 * k); p.poly([[-14, -13], [16, -13], [11, 13], [-9, 13]]); p.curve([14, -7], [27, 0], [11, 8], 4); p.c.restore(); }, 2);
    p.steam(h[0] + 16, h[1] - 24, t, 3, 0.95);
  };

  S.cook = (p, t) => {
    floor(p); p.box(186, 246, 126, 96, 2); p.hole(() => { p.box(202, 268, 72, 52, 4); }); p.box(202, 292, 72, 3);
    p.box(204, 238, 84, 8);
    p.box(208, 196, 76, 42, 6); p.line([[200, 208], [292, 208]], 7); 
    p.line([[226, 34], [310, 34]], 5); p.line([[244, 34], [244, 62]], 4); p.oval(244, 78, 17); p.line([[284, 34], [284, 58]], 4); p.box(276, 58, 16, 34, 4);
    const a = t * 3, h = [196 + Math.cos(a) * 9, 158 + sin(a) * 4];
    p.person({ hip: [104, 214], neck: [112, 126], tilt: 0.16, feet: [[118, 333], [88, 333]], hands: [[184, 200], h], elbow: [-1, 1] });
    p.cut(() => p.line([h, [232 + Math.cos(a) * 16, 200]], 6), 2);
    p.steam(250, 186, t, 4, 1.35);
  };

  S.eat = (p, t) => {
    floor(p); chair(p, 84); table(p, 156, 308, 250);
    p.poly([[186, 226], [252, 226], [238, 250], [200, 250]]); p.soft(0.95, () => p.oval(219, 226, 30, 9));
    p.poly([[276, 212], [296, 212], [293, 250], [279, 250]]);
    const k = lift(t, 3, 0.25, 0.14), h = mix([196, 200], [150, 172], k);
    p.person(seated(84, { neck: [94 + 4 * k, 180], tilt: 0.1, hands: [[180, 238], h], elbow: [-1, 1] }));
    const tip = mix([214, 222], [130, 162], k);
    p.cut(() => { p.line([h, tip], 4); p.oval(tip[0], tip[1], 8, 5, 0.5); }, 2);
    p.steam(222, 212, t, 3, 0.8);
  };

  S.laptop = (p, t) => {
    floor(p); table(p, 150, 310, 248);
    p.box(60, 280, 58, 10, 5); p.line([[88, 288], [88, 322]], 7); p.line([[62, 330], [88, 320], [114, 330]], 6); p.oval(62, 335, 5); p.oval(114, 335, 5); p.curve([62, 282], [40, 240], [50, 190], 9);
    p.line([[190, 244], [250, 244]], 7); p.line([[250, 244], [278, 178]], 7);
    p.person(seated(88, { neck: [98, 178], tilt: 0.1, hands: [[212 + sin(t * 13) * 3, 232 + sin(t * 17) * 4], [198 + sin(t * 11) * 3, 232 + sin(t * 15 + 2) * 4]], elbow: [-1, -1] }));
    return { x: 0.72, y: 0.55 };
  };

  S.read = (p, t) => {
    floor(p);
    p.box(42, 178, 30, 146, 14); p.box(46, 282, 108, 42, 10); p.box(56, 322, 8, 18); p.box(138, 322, 8, 18);
    p.line([[284, FLOOR], [284, 92]], 5); p.box(262, 334, 44, 7); p.poly([[266, 50], [302, 50], [316, 98], [252, 98]]);
    p.person(seated(98, { hip: [98, 268], neck: [94, 180], tilt: 0.2, hands: [[176, 202], [150, 216]], elbow: [1, 1] }));
    const k = (t % 4) / 4, fl = k > 0.75 ? ease((k - 0.75) * 4) : 0;
    p.c.save(); p.c.translate(-22, -4);
    p.cut(() => { p.poly([[178, 220], [140 + 6, 176], [150, 168], [184, 208]]); p.poly([[178, 220], [218, 168], [226, 176], [184, 226]]); }, 2);
    if (fl) p.line([[181, 212], [150 + 70 * (1 - fl), 168 - sin(fl * PI) * 22]], 3);
    p.c.restore();
    p.cut(() => p.hand([130, 236], [152, 217]), 2);
    return { x: 0.85, y: 0.3 };
  };

  S.call = (p, t) => {
    floor(p); const w = sin(t * 0.9) * 4, nod = sin(t * 2.1) * 0.06;
    p.person({ front: true, hip: [160 + w * 0.4, 214], neck: [160 + w, 126], tilt: 0.12 + nod, feet: [[140, 333], [182, 333]], knee: [1, -1], hands: [[133 + w * 0.4, 204], [197 + w, 106]], elbow: [1, 1] });
    p.cut(() => { p.c.save(); p.c.translate(191 + w, 96); p.c.rotate(0.2); p.box(-7, -28, 14, 54, 4); p.c.restore(); }, 2.5);
    p.cut(() => p.oval(198 + w, 104, 7, 10, 0.2), 1.5);
    p.line([[190 + w, 100], [180 + w, 97]], 4);
    for (let i = 0; i < 3; i++) p.soft(Math.max(0, sin(t * 4 - i * 0.9)) * 0.8, () => { const c = p.c; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(200 + w, 78, 14 + i * 11, -1.15, 0.15); c.stroke(); });
    p.soft(0.85, () => { p.box(34, 34, 88, 46, 16); p.poly([[96, 74], [118, 74], [130, 94]]); });
    p.hole(() => { for (let i = 0; i < 3; i++) p.oval(56 + i * 22, 57 - Math.max(0, sin(t * 5 - i)) * 5, 6); });
  };

  S.scroll = (p, t) => {
    floor(p);
    p.box(20, 196, 36, 130, 14); p.box(24, 284, 150, 40, 12); p.box(32, 322, 8, 18); p.box(156, 322, 8, 18);
    const h = [150, 212 + sin(t * 2.5) * 1.5];
    p.person(seated(94, { hip: [96, 268], neck: [84, 184], head: [98, 160], tilt: 0.38, hands: [[156, 216], h], elbow: [1, 1], feet: [[176, 333], [156, 333]] }));
    p.cut(() => { p.c.save(); p.c.translate(165, 192); p.c.rotate(0.22); p.box(-6, -32, 11, 58, 4); p.c.restore(); }, 2);
    const s = (t * 0.9) % 1; p.cut(() => p.hand([128, 236], h), 2); p.line([[152, 206], [158, 197 - ease(s) * 12]], 5);
    for (let i = 0; i < 2; i++) { const k = (t * 0.4 + i / 2) % 1; p.soft(sin(k * PI), () => { const x = 206 + i * 22, y = 180 - k * 70; p.oval(x - 5, y, 6.5); p.oval(x + 5, y, 6.5); p.poly([[x - 11, y + 3], [x + 11, y + 3], [x, y + 16]]); }); }
    return { x: 0.62, y: 0.5 };
  };

  S.guitar = (p, t) => {
    floor(p); p.box(128, 272, 64, 9, 4); p.line([[138, 276], [124, FLOOR + 3]], 6); p.line([[182, 276], [196, FLOOR + 3]], 6);
    const st = sin(t * 7) * 11, sw = sin(t * 1.75) * 3;
    const r = p.person({ front: true, hip: [160, 262], neck: [160 + sw, 160], tilt: sw * 0.03, feet: [[116, 333], [206, 333]], knee: [1, -1] });
    p.cut(() => { p.c.save(); p.c.translate(178, 236); p.c.rotate(0.32); p.oval(24, 0, 36, 33); p.oval(-14, 0, 27, 25); p.box(-138, -5, 126, 10, 2); p.box(-160, -9, 26, 18, 3); for (const x of [-154, -145]) { p.line([[x, -14], [x, 14]], 4); } p.c.restore(); }, 3);
    p.hole(() => p.oval(181, 237, 9));
    const arm = (a, m, b) => p.cut(() => { p.limb(a, m, 10, 8); p.limb(m, b, 8, 6); p.oval(b[0], b[1], 8); }, 2.5);
    arm([134 + sw, 176], [84, 214], [84 + sin(t * 1.75) * 8, 204]);
    arm([186 + sw, 176], [236, 206], [200, 236 + st]);
    for (let i = 0; i < 3; i++) { const k = (t * 0.3 + i / 3) % 1; p.soft(sin(k * PI), () => p.text(i % 2 ? '♪' : '♫', 236 + sin(k * 5 + i) * 14 + i * 14, 160 - k * 110, 34)); }
  };

  S.dance = (p, t) => {
    floor(p); const b = t * 5, s = sin(b), u = abs(sin(b)) * 9;
    const swing = d => { const a = 0.75 + s * d * 0.6; return [160 - s * 9 + d * 24 + d * 90 * Math.cos(a), 140 + u - 90 * sin(a)]; };
    p.person({ front: true, hip: [160 + s * 16, 212 + u], neck: [160 - s * 9, 126 + u], tilt: s * 0.22, feet: [[126 - (s > 0 ? 0 : 6), 333 - Math.max(0, s) * 26], [196, 333 - Math.max(0, -s) * 26]], knee: [1, -1], hands: [swing(-1), swing(1)], elbow: [-1, 1] });
    for (let i = 0; i < 4; i++) { const k = (t * 0.35 + i / 4) % 1, x = [20, 300, 24, 296][i]; p.soft(sin(k * PI), () => p.text(i % 2 ? '♫' : '♪', x + sin(k * 7) * 9, 220 - k * 160, 42, sin(k * 6) * 0.2)); }
    p.oval(160, 26, 19); p.line([[160, 0], [160, 10]], 3); p.hole(() => { for (let a = -1; a < 2; a++) { p.line([[143, 26 + a * 9], [177, 26 + a * 9]], 1.3); p.line([[160 + a * 9, 9], [160 + a * 9, 43]], 1.3); } });
  };

  S.lift = (p, t) => {
    floor(p); const k = lift(t, 3.2, 0.25, 0.25), y = 142 - k * 92, q = (1 - k) * 12;
    p.person({ front: true, hip: [160, 214 + q], neck: [160, 126 + q], feet: [[120, 333], [200, 333]], knee: [1, -1], hands: [[112, y], [208, y]], elbow: [-1, 1] });
    p.line([[26, y], [294, y]], 6); for (const [x, h] of [[44, 78], [58, 56], [276, 78], [262, 56]]) p.box(x - 6, y - h / 2, 12, h, 4);
  };

  S.pray = (p, t) => {
    floor(p); const b = sin(t * 1.2) * 2;
    p.poly([[58, 335], [214, 335], [220, 343], [52, 343]]);
    p.limb([116, 268], [168, 326], 16, 11); p.limb([168, 326], [96, 328], 11, 8); p.limb([96, 328], [84, 332], 7, 5);
    p.person({ hip: [116, 266], neck: [124, 178 + b], head: [137, 155 + b], tilt: 0.42, legs: false, feet: [[0, 0], [0, 0]], hands: [[180, 208 + b], [180, 210 + b]], elbow: [1, 1] });
    p.cut(() => p.limb([180, 210 + b], [187, 178 + b], 8, 3.5), 2);
    p.box(262, 286, 16, 54, 3); p.line([[270, 286], [270, 278]], 3); const f = sin(t * 9) * 2; p.poly([[270 + f, 248], [279, 270], [270, 281], [261, 270]]);
    return { x: 0.82, y: 0.7 };
  };

  S.brush = (p, t) => {
    floor(p); const x = sin(t * 14) * 7;
    p.poly([[212, 232], [312, 232], [294, 262], [234, 262]]); p.box(254, 260, 20, 80, 3); p.line([[290, 232], [290, 204], [266, 204], [266, 214]], 7);
    const c = p.c; p.box(224, 60, 74, 108, 8); p.hole(() => p.box(231, 67, 60, 94, 5));
   
    p.person({ hip: [104, 214], neck: [112, 126], head: [122, 100], tilt: 0.04, feet: [[118, 333], [88, 333]], hands: [[200, 224], [186 + x, 124]], elbow: [-1, 1] });
    p.cut(() => { p.line([[196 + x, 118], [140 + x, 112]], 6); for (let i = 0; i < 4; i++) p.box(137 + x + i * 6, 98, 4, 14, 1); }, 2);
    p.c.save(); p.c.translate(238, 206); p.c.rotate(-0.12); p.poly([[-9, -26], [9, -26], [6, 18], [-6, 18]]); p.box(-5, 18, 10, 7, 1); p.c.restore();
    for (let i = 0; i < 4; i++) { const k = (t * 0.8 + i / 4) % 1; p.soft(1 - k, () => p.oval(148 + sin(i * 9) * 7 + k * 6, 122 + k * 34, 4.5 - k * 2)); }
  };

  S.shower = (p, t) => {
    floor(p); p.line([[0, 22], [320, 22]], 5);
    p.line([[292, FLOOR], [292, 50], [190, 50]], 6); p.poly([[176, 50], [204, 50], [222, 68], [158, 68]]);
    for (let i = 0; i < 6; i++) p.poly([[4 + i * 9, 22], [14 + i * 9, 22], [16 + i * 9 + sin(t + i) * 1.5, 326], [2 + i * 9, 326]]);
    const s = sin(t * 8) * 8;
    p.person({ front: true, hip: [190, 214], neck: [190, 130], feet: [[172, 333], [210, 333]], knee: [1, -1], hands: [[164 + s * 0.7, 92], [216 + s * 0.7, 92]], elbow: [-1, 1] });
    for (let i = 0; i < 5; i++) p.oval(174 + i * 8 + s * 0.4, 82 - (i % 2) * 6, 7);
    for (let i = 0; i < 34; i++) { const k = (t * 1.7 + hash(i)) % 1, x0 = hash(i + 50) * 64 - 32, x = 190 + x0 * (1 + k * 1.5); p.soft(0.75, () => p.line([[x, 72 + k * 262], [x + x0 * 0.03, 84 + k * 262]], 2.6)); }
  };

  S.tv = (p, t) => {
    floor(p);
    p.box(14, 196, 34, 130, 14); p.box(18, 286, 122, 40, 12); p.box(26, 322, 8, 18); p.box(124, 322, 8, 18);
    p.box(232, 288, 80, 52, 3); p.box(238, 204, 66, 76, 7); p.line([[272, 204], [250, 152]], 4); p.line([[272, 204], [300, 156]], 4); p.box(246, 276, 8, 14); p.box(288, 276, 8, 14);
    const f = 0.16 + 0.13 * sin(t * 7) * sin(t * 3.1);
    p.soft(0.2 + f * 0.5, () => p.hole(() => p.poly([[236, 208], [236, 276], [130, 334], [130, 130]])));
    p.person(seated(74, { hip: [78, 270], neck: [62, 186], head: [70, 160], hands: [[126, 252], [138, 214 + sin(t * 2) * 2]], elbow: [1, 1], feet: [[164, 333], [144, 333]] }));
    p.cut(() => { p.c.save(); p.c.translate(142, 209 + sin(t * 2) * 2); p.c.rotate(-0.25); p.box(-4, -5, 34, 10, 3); p.c.restore(); }, 2);
    p.soft(0.5, () => { for (let i = 0; i < 3; i++) p.line([[230, 218 + i * 22], [212 - f * 40, 212 + i * 28]], 4); });
    return { x: 0.75, y: 0.6, flicker: Math.max(0, f * 0.7) };
  };

  S.sweep = (p, t) => {
    floor(p); const s = sin(t * 2.8), bx = 226 + s * 34;
    const top = [136 + s * 6, 116], base = [bx, 300], a = mix(top, base, 0.2), b = mix(top, base, 0.52);
    p.person({ hip: [98, 216], neck: [112 + s * 4, 130], tilt: 0.25, feet: [[128, 333], [78, 333]], hands: [b, a], elbow: [-1, 1] });
    p.cut(() => p.line([top, base], 6), 2);
    p.cut(() => p.poly([[bx - 9, 294], [bx + 9, 294], [bx + 30 - s * 8, 338], [bx - 26 - s * 8, 338]]), 2);
    p.hole(() => { for (let i = -1; i < 2; i++) p.line([[bx + i * 5, 308], [bx + i * 13 - s * 7, 336]], 1.6); });
    for (let i = 0; i < 7; i++) p.soft(0.75, () => p.oval(274 + i * 6 + Math.max(0, s) * 8, 334 - (i % 3) * 5 - Math.max(0, s) * (i % 4) * 6, 3.4));
  };

  S.dog = (p, t) => {
    floor(p); const w = t * 4.4, st = i => { const a = w + i * PI; return [104 + sin(a) * 34, 333 - Math.max(0, Math.cos(a)) * 16]; };
    const bob = abs(sin(w)) * 4, h = [150 + sin(w) * 5, 214];
    p.person({ hip: [102, 212 + bob], neck: [108, 124 + bob], feet: [st(0), st(1)], hands: [h, [84 - sin(w) * 24, 212]], elbow: [-1, -1] });
    const y = 278 + abs(Math.cos(w)) * 3;
    p.curve(h, [190, 262], [246, y - 14], 3);
    p.limb([208, y], [252, y - 2], 16, 17); p.limb([256, y - 8], [270, y - 28], 11, 10); p.oval(274, y - 34, 15, 13); p.limb([282, y - 31], [298, y - 28], 8, 6); p.poly([[262, y - 44], [270, y - 40], [262, y - 18], [254, y - 24]]);
    p.curve([196, y - 6], [178, y - 18], [180 + sin(t * 14) * 9, y - 42], 7);
    [[204, 0], [216, PI], [248, PI], [260, 0]].forEach(([x, o]) => p.line([[x, y + 8], [x + sin(w * 1.4 + o) * 11, FLOOR]], 8));
  };

  S.bus = (p, t) => {
    const j = sin(t * 9) * 1.6 + sin(t * 23) * 0.8, sw = sin(t * 1.6) * 7;
    for (let i = 0; i < 3; i++) { const x = 360 - ((t * 150 + i * 160) % 480); p.soft(0.3, () => { p.line([[x, 70], [x, 232]], 7); p.line([[x, 72], [x - 22, 72]], 6); }); }
    p.c.save(); p.c.translate(0, j);
    p.box(-4, 240, 330, 7, 0); p.box(-4, 0, 330, 16, 0); p.line([[0, 36], [320, 36]], 6); p.box(152, 16, 9, 224, 0); floor(p);
    for (const x of [44, 206, 292]) { p.line([[x, 36], [x + sw * 0.8, 66]], 4); const c = p.c; c.lineWidth = 5; c.beginPath(); c.arc(x + sw, 78, 12, 0, 7); c.stroke(); }
    p.box(228, 266, 66, 14, 5); p.box(284, 190, 15, 90, 7); p.line([[258, 280], [258, 340]], 9);
    p.cut(() => p.box(50 + sw * 0.5, 140, 30, 66, 10), 1);
    p.person({ hip: [92 + sw * 0.3, 218], neck: [94 + sw * 0.8, 134], head: [98 + sw, 110], feet: [[112, 333], [76, 333]], hands: [[110, 216], [156, 134]], elbow: [-1, -1] });
    p.c.restore();
  };

  S.sad = (p, t) => {
    floor(p); const s = sin(t * 5) * Math.max(0, sin(t * 0.9)) * 2.5;
    p.limb([124, 318], [184, 250], 18, 13); p.limb([184, 250], [200, 328], 12, 8); p.limb([200, 330], [218, 334], 7, 5);
    p.limb([122, 316], [118, 268], 19, 20); p.limb([118, 268], [140, 226 + s], 20, 17);
    p.head(168, 220 + s, { tilt: 0.95 });
    p.cut(() => { p.limb([138, 238 + s], [160, 276], 11, 9); p.limb([160, 276], [206, 262], 9, 7); p.oval(208, 262, 8); }, 2.5);
    for (let i = 0; i < 2; i++) { const k = (t * 0.55 + i / 2) % 1; p.soft(1 - k * k, () => { const y = 250 + k * 84, x = 216 + i * 9; p.oval(x, y, 5, 6); p.poly([[x - 4.5, y - 2], [x + 4.5, y - 2], [x, y - 13]]); }); }
    p.soft(0.7, () => { for (let i = 0; i < 3; i++) p.oval(132 + i * 26, 92 - (i === 1 ? 14 : 0), 26, 20); p.box(116, 92, 84, 20, 10); for (let i = 0; i < 5; i++) { const k = (t * 0.9 + i * 0.23) % 1; p.line([[118 + i * 19, 122 + k * 50], [115 + i * 19, 132 + k * 50]], 3); } });
  };

  S.gift = (p, t) => {
    floor(p); table(p, 142, 312, 250); const k = lift(t, 3.4, 0.25, 0.2), bow = [198, 184];
    p.box(156, 194, 84, 56, 2); p.hole(() => { p.box(194, 194, 8, 56, 0); p.box(156, 217, 84, 7, 0); });
    p.box(256, 214, 42, 36, 2); p.hole(() => p.box(275, 214, 5, 36, 0)); p.oval(269, 208, 9, 6, 0.4); p.oval(286, 208, 9, 6, -0.4);
    const a = mix([184, 182], [166, 152], k), b = mix([190, 180], [186, 140], k);
    p.person({ hip: [82, 216], neck: [100, 130], tilt: 0.28, feet: [[104, 333], [70, 333]], hands: [a, b], elbow: [1, 1] });
    p.cut(() => { p.oval(bow[0] - 14, bow[1] - 2, 15, 9 - k * 2, 0.5); p.oval(bow[0] + 14, bow[1] - 2, 15, 9 - k * 2, -0.5); p.oval(bow[0], bow[1] + 3, 6); }, 2);
    p.curve(bow, [bow[0] - 6, a[1] - 4], a, 3.4); p.curve(bow, [bow[0] + 10, b[1] + 10], b, 3.4);
  };

  S.tree = (p, t) => {
    floor(p); const k = lift(t, 4.5, 0.25, 0.3), h = mix([150, 236], [166, 136], k);
    p.box(217, 292, 20, 50); p.box(200, 322, 54, 20, 3);
    p.poly([[227, 66], [184, 146], [270, 146]]); p.poly([[227, 108], [166, 218], [288, 218]]); p.poly([[227, 168], [148, 300], [306, 300]]);
    p.poly(Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 8 : 20; return [227 + Math.cos(a) * r, 52 + sin(a) * r]; }));
    p.hole(() => [[226, 118], [206, 178], [246, 192], [222, 208], [190, 268], [226, 250], [262, 274], [214, 286], [246, 232]].forEach(([x, y], i) => p.oval(x, y, 4.6 + sin(t * 3 + i * 2.1) * 2.2)));
    p.person({ hip: [84, 214], neck: [92, 126], tilt: -0.12 * k, feet: [[98, 333], [68, 333]], hands: [[106, 212], h], elbow: [-1, 1] });
    p.line([[h[0] + 8, h[1]], [h[0] + 10, h[1] + 12]], 2.4); p.cut(() => p.oval(h[0] + 10, h[1] + 22, 11), 2);
  };

  S.cat = (p, t) => {
    floor(p); chair(p, 84); p.box(164, 292, 104, 46, 9);
    const k = (sin(t * 1.7) + 1) / 2, h = mix([172, 206], [184, 238], k), n = sin(t * 1.7) * 2;
    p.curve([236, 282], [292, 288], [282 + sin(t * 2.3) * 9, 226], 9);
    p.oval(220, 262, 27, 32); p.limb([206, 246], [202, 288], 12, 8); p.limb([210, 224 + n], [216, 250], 14, 20); p.oval(236, 280, 22, 13);
    p.oval(204, 214 + n, 19, 16); p.poly([[188, 208 + n], [190, 184 + n], [204, 200 + n]]); p.poly([[204, 199 + n], [219, 184 + n], [221, 208 + n]]);
    for (const y of [-2, 3]) p.line([[190, 218 + n], [170, 216 + n + y * 2]], 1.6);
    p.person(seated(84, { neck: [96, 180], tilt: 0.24, hands: [[146, 262], h], elbow: [-1, 1], feet: [[138, 333], [120, 333]] }));
  };

  S.game = (p, t) => {
    floor(p); chair(p, 76); table(p, 134, 312, 250); p.box(150, 243, 150, 8, 1);
    const k = lift(t, 4, 0.22, 0.12), h = [158 + k * 12, 206 - k * 34];
    const pawn = (x, y, s = 1) => { p.oval(x, y - 32 * s, 8 * s); p.poly([[x - 4 * s, y - 27 * s], [x + 4 * s, y - 27 * s], [x + 9 * s, y - 5 * s], [x - 9 * s, y - 5 * s]]); p.box(x - 12 * s, y - 6 * s, 24 * s, 6 * s, 2); };
    pawn(214, 244); pawn(240, 244);
    p.box(258, 238, 26, 6, 2); p.poly([[262, 238], [280, 238], [277, 200], [265, 200]]); p.box(259, 190, 24, 11, 1); p.hole(() => { p.box(265, 189, 3.5, 5, 0); p.box(274, 189, 3.5, 5, 0); });
    p.box(284, 238, 24, 6, 2); p.poly([[288, 238], [304, 238], [300, 190], [292, 190]]); p.oval(296, 184, 10, 8); p.line([[296, 178], [296, 162]], 4); p.line([[290, 168], [302, 168]], 4);
    p.person(seated(76, { neck: [90, 180], tilt: 0.22, hands: [[118, 246], h], elbow: [-1, 1], feet: [[150, 333], [128, 333]] }));
    p.cut(() => pawn(h[0] + 17, h[1] + 36), 2);
  };

  S.draw = (p, t) => {
    floor(p); const a = t * 2.2, h = [176 + sin(a) * 9, 146 + sin(a * 1.7) * 20];
    p.line([[256, 58], [214, FLOOR]], 6); p.line([[256, 58], [300, FLOOR]], 6); p.box(196, 214, 116, 8, 1);
    p.box(202, 76, 104, 138, 2); p.hole(() => p.box(209, 83, 90, 124, 0));
    p.oval(274, 112, 13); p.poly([[209, 207], [209, 178], [234, 150], [256, 176], [272, 160], [299, 190], [299, 207]]);
    p.person({ hip: [88, 214], neck: [96, 126], tilt: 0.05, feet: [[106, 333], [72, 333]], hands: [[136, 208], h], elbow: [-1, 1] });
    p.cut(() => p.oval(152, 206, 25, 11, -0.25), 2); p.hole(() => { for (let i = 0; i < 3; i++) p.oval(142 + i * 10, 207 - i * 3, 3); });
    p.cut(() => { p.line([[h[0] - 10, h[1] + 7], [h[0] + 26, h[1] - 7]], 4); p.oval(h[0] + 28, h[1] - 8, 7, 3.6, -0.35); }, 2);
  };

  S.gaze = (p, t) => {
    const b = sin(t * 1.1) * 2, n = sin(t * 0.5) * 0.07;
    for (let i = 0; i < 22; i++) { const k = (t * 0.07 * (0.6 + hash(i)) + hash(i + 30)) % 1; p.soft(0.5, () => p.oval(hash(i + 60) * 320 + sin(t * 0.8 + i) * 8, k * 268, 2.6 + hash(i + 9) * 2.4)); }
    p.box(0, 268, 320, 14, 0); p.box(0, 290, 320, 70, 0);
    p.poly([[112, 270], [116, 220 + b], [136, 204 + b], [184, 204 + b], [204, 220 + b], [208, 270]]); p.limb([160, 206 + b], [160, 182 + b], 10);
    p.head(162, 158 + b, { front: true, tilt: 0.16 + n });
    const arm = (s, e, w) => p.cut(() => { p.limb(s, e, 12, 9); p.limb(e, w, 9, 7); p.oval(w[0], w[1], 9); }, 2.5);
    arm([122, 222 + b], [92, 260], [146, 262]); arm([200, 222 + b], [222, 262], [185, 178 + b]);
    p.box(258, 236, 26, 32, 3); p.curve([283, 242], [298, 250], [283, 260], 4); p.steam(270, 226, t, 2, 0.9);
    p.poly([[28, 240], [62, 240], [57, 268], [33, 268]]); for (const [x, y] of [[26, 196], [46, 180], [66, 200]]) { p.curve([45, 240], [45, 214], [x, y], 4); p.oval(x, y, 7, 13, (x - 46) * 0.03); }
    return { x: 0.55, y: 0.3 };
  };

  // Only shown for a moment, when someone waves back
  // A candle left on the sill: somebody lives here, and there is no shadow to show
  S.candle = (p, t) => {
    const c = p.c, w = sin(t * 7) * 0.8 + sin(t * 12.7) * 0.6, h = 34 + sin(t * 5.3) * 2.5;
    p.box(0, 306, 320, 60, 0); p.poly([[118, 306], [202, 306], [190, 296], [130, 296]]); p.curve([198, 300], [222, 290], [204, 280], 5);
    c.save(); c.fillStyle = '#ffeec4'; c.beginPath(); c.roundRect(145, 214, 30, 83, 4); c.fill(); c.fillStyle = '#f3c983'; c.fillRect(166, 220, 9, 77); c.beginPath(); c.moveTo(145, 216); c.quadraticCurveTo(149, 238, 153, 216); c.fill();
    const g = c.createRadialGradient(160, 188, 4, 160, 188, 92); g.addColorStop(0, '#fff3c8ee'); g.addColorStop(0.3, '#ffcf7488'); g.addColorStop(1, '#ffb84a00'); c.fillStyle = g; c.fillRect(60, 90, 200, 200);
    c.fillStyle = '#fffbe6'; c.beginPath(); c.moveTo(160 + w * 2.4, 206 - h); c.bezierCurveTo(176, 188, 173, 208, 160, 209); c.bezierCurveTo(147, 208, 145, 188, 160 + w * 2.4, 206 - h); c.fill(); c.restore();
    p.line([[160, 214], [160, 203]], 3);
    return { x: 0.5, y: 0.52 };
  };
  S.wave = (p, t) => {
    floor(p); const w = sin(t * 9) * 20, b = sin(t * 2) * 2;
    p.person({ front: true, hip: [160, 216], neck: [160, 128 + b], tilt: sin(t * 2) * 0.05, feet: [[140, 333], [182, 333]], knee: [1, -1], hands: [[122, 208], [232 + w, 58 + abs(w) * 0.25]], elbow: [1, 1] });
  };

  S.party = (p, t) => {
    floor(p); const j = abs(sin(t * 4)) * 30, w = sin(t * 8) * 8;
    p.person({ front: true, hip: [160, 218 - j], neck: [160, 132 - j], feet: [[128, 333 - j * 1.1], [192, 333 - j * 1.1]], knee: [1, -1], hands: [[80 + w, 62 - j * 0.7], [240 + w, 62 - j * 0.7]], elbow: [1, -1] });
    p.poly([[142, 84 - j], [178, 84 - j], [160, 40 - j]]); p.oval(160, 38 - j, 6);
    for (let i = 0; i < 26; i++) { const k = (t * 0.3 + hash(i)) % 1, x = hash(i + 80) * 316 + sin(t * 2 + i) * 7; p.c.save(); p.c.translate(x, k * 335); p.c.rotate(t * 3 + i); p.box(-4, -2.5, 9, 5, 1); p.c.restore(); }
    for (const [x, y] of [[36, 150], [62, 118], [286, 138]]) { const b = y + sin(t * 1.4 + x) * 5; p.oval(x, b, 19, 24); p.poly([[x - 5, b + 29], [x + 5, b + 29], [x, b + 21]]); p.curve([x, b + 27], [x + 12, b + 90], [x < 160 ? 50 : 284, FLOOR], 2.4); }
  };
})();
