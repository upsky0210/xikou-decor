// 材質與公尺 UV 改寫自 ../site/js/blocks.js；只保留繪圖功能，固定使用方塊風。
import * as THREE from '../vendor/three/three.module.js';
const BLOCKY = true;
function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
};

const S = 64;   // 每格 1 公尺 = 64 像素
function canvasTex(draw, seed = 1, size = S, { smooth = true } = {}) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  draw(ctx, rng(seed), size);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
// 柔和的斑駁感：在底色上畫很多半透明小方塊（會繞到另一邊，所以貼起來沒有接縫）
function mottle(c, r, base, { n = 260, amt = 0.06, min = 3, max = 9, alpha = 0.35 } = {}) {
  c.fillStyle = base; c.fillRect(0, 0, S, S);
  c.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    c.fillStyle = shade(base, 1 - amt + r() * amt * 2);
    const w = min + r() * (max - min), x = r() * S, y = r() * S;
    for (const [dx, dy] of [[0, 0], [-S, 0], [0, -S], [-S, -S]]) c.fillRect(x + dx, y + dy, w, w);
  }
  c.globalAlpha = 1;
}

const TEX = {};
function tex(name) {
  if (TEX[name]) return TEX[name];
  const make = {
    grass: () => canvasTex((c, r) => {
      mottle(c, r, '#6fae4f', { amt: 0.08, n: 320 });
      c.globalAlpha = 0.5;
      for (let i = 0; i < 160; i++) {          // 細小的草葉
        c.fillStyle = shade('#8fca63', 0.85 + r() * 0.3);
        c.fillRect(r() * S, r() * S, 1, 2 + r() * 3);
      }
      c.globalAlpha = 1;
    }, 11),
    // 石磚欄杆
    brick: () => canvasTex((c, r) => {
      mottle(c, r, '#bdb8ad', { amt: 0.05 });
      c.fillStyle = 'rgba(80,75,65,.45)';
      for (const y of [0, 16, 32, 48]) c.fillRect(0, y, S, 2);
      for (let row = 0; row < 4; row++) {
        const off = row % 2 ? 16 : 0;
        for (let x = off; x < S + 32; x += 32) c.fillRect(x % S, row * 16, 2, 16);
      }
    }, 14),
    // 木地板：一公尺四片
    planks: () => canvasTex((c, r) => {
      for (let b = 0; b < 4; b++) {
        const base = shade('#c99c64', 0.93 + r() * 0.12);
        c.fillStyle = base; c.fillRect(0, b * 16, S, 16);
        c.globalAlpha = 0.18;
        for (let g = 0; g < 7; g++) { c.fillStyle = shade(base, 0.75); c.fillRect(0, b * 16 + 2 + r() * 12, S, 1); }
        c.globalAlpha = 1;
        c.fillStyle = 'rgba(90,60,30,.45)';
        c.fillRect(0, b * 16 + 15, S, 1);
        c.fillRect(((b * 23) % 48) + 8, b * 16, 1, 16);
      }
    }, 15),
    // 外牆：米色漆面（會再依大樓顏色微調）
    concrete: () => canvasTex((c, r) => {
      mottle(c, r, '#f4f1ea', { amt: 0.025, n: 200, min: 4, max: 14, alpha: 0.5 });
    }, 16),
    // 地磚：一公尺 2x2 塊，細縫
    tile: () => canvasTex((c, r) => {
      mottle(c, r, '#f7f6f2', { amt: 0.025, n: 160 });
      c.fillStyle = 'rgba(0,0,0,.10)';
      for (const v of [0, 32]) { c.fillRect(0, v, S, 1); c.fillRect(v, 0, 1, S); }
    }, 17),
    glass: () => canvasTex((c) => {
      const g = c.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, 'rgba(205,235,255,.55)'); g.addColorStop(1, 'rgba(150,200,235,.45)');
      c.fillStyle = g; c.fillRect(0, 0, S, S);
      c.fillStyle = 'rgba(255,255,255,.35)';
      c.beginPath(); c.moveTo(10, S); c.lineTo(S, 10); c.lineTo(S, 22); c.lineTo(22, S); c.fill();
      c.fillStyle = 'rgba(235,240,245,.95)';                  // 窗框
      c.fillRect(0, 0, S, 3); c.fillRect(0, S - 3, S, 3); c.fillRect(0, 0, 3, S); c.fillRect(S - 3, 0, 3, S);
      c.fillRect(S / 2 - 1, 0, 2, S);
    }, 18),
    log: () => canvasTex((c, r) => {
      mottle(c, r, '#73553a', { amt: 0.08 });
      c.fillStyle = 'rgba(40,25,10,.35)';
      for (let i = 0; i < 9; i++) c.fillRect(r() * S, 0, 2, S);
    }, 19),
    leaves: () => canvasTex((c, r) => {
      c.clearRect(0, 0, S, S);
      for (let i = 0; i < 230; i++) {
        c.fillStyle = shade('#4a9a40', 0.7 + r() * 0.5);
        const x = r() * S, y = r() * S, rad = 2 + r() * 5;
        for (const [dx, dy] of [[0, 0], [-S, 0], [0, -S], [-S, -S]]) { c.beginPath(); c.arc(x + dx, y + dy, rad, 0, Math.PI * 2); c.fill(); }
      }
    }, 20),
    track: () => canvasTex((c, r) => mottle(c, r, '#93414b', { amt: 0.06, n: 400, min: 1, max: 4 }), 21),
    wool: () => canvasTex((c, r) => mottle(c, r, '#f2f2f2', { amt: 0.04, n: 220 }), 22),
    // 磨石子（走廊、教室地板，依照片）：灰白底＋深淺碎石點
    terrazzo: () => canvasTex((c, r) => {
      mottle(c, r, '#d9d8d3', { amt: 0.03, n: 120 });
      for (let i = 0; i < 260; i++) { c.fillStyle = ['#8f8e8a', '#f7f7f4', '#b5b3ad', '#6f6e6a'][i % 4]; c.fillRect(r() * S, r() * S, 1 + r() * 1.6, 1 + r() * 1.6); }
    }, 25),
    // 屋頂：浪板
    roof: () => canvasTex((c, r) => {
      mottle(c, r, '#f0f0ee', { amt: 0.03 });
      for (let x = 0; x < S; x += 8) {
        const g = c.createLinearGradient(x, 0, x + 8, 0);
        g.addColorStop(0, 'rgba(0,0,0,.10)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.10)');
        c.fillStyle = g; c.fillRect(x, 0, 8, S);
      }
    }, 23),
    water: () => canvasTex((c, r) => {
      mottle(c, r, '#4a90c8', { amt: 0.08, n: 200 });
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) { const y = r() * S; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(20, y - 4, 44, y + 4, S, y); c.stroke(); }
    }, 24),
  }[name];
  return (TEX[name] = make());
}

/* ---------- 材質 ---------- */

const MATS = new Map();
/**
 * 取得材質。name 是材質種類，color 用來染色。
 * 簡約風時不貼圖，只用顏色。
 */
export function mat(name, color = '#ffffff', opts = {}) {
  const key = `${name}|${color}|${JSON.stringify(opts)}`;
  if (MATS.has(key)) return MATS.get(key);
  let m;
  if (name === 'glass') {
    m = new THREE.MeshLambertMaterial({
      map: BLOCKY ? tex('glass') : null, color: BLOCKY ? '#ffffff' : '#cfe8ff',
      transparent: true, opacity: BLOCKY ? 0.95 : 0.35, depthWrite: false, side: THREE.DoubleSide,
    });
  } else if (name === 'leaves') {
    m = new THREE.MeshLambertMaterial({ map: BLOCKY ? tex('leaves') : null, color: BLOCKY ? '#ffffff' : '#4f9a4a', alphaTest: 0.5, side: THREE.DoubleSide });
  } else {
    m = new THREE.MeshLambertMaterial({ map: BLOCKY ? tex(name) : null, color, ...opts });
  }
  MATS.set(key, m);
  return m;
}

/* ---------- 幾何：材質會依真實尺寸重複（1 格 = 1 公尺） ---------- */

export function blockBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];   // +x -x +y -y +z -z
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
  }
  return g;
}

