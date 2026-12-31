// Every surface picture is drawn here in code. No photos, no logos, no real addresses.
import * as THREE from 'three';
const NARROW = '"Arial Narrow","Avenir Next Condensed","Roboto Condensed",Arial,sans-serif';
export function canvas(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '60,35,10' : '255,240,210'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1); } };
export function cardboard(base, top, print) {
  return canvas(512, 512, (g, w, h) => {
    g.scale(w / 384, h / 384); w = h = 384; g.fillStyle = base; g.fillRect(0, 0, w, h); speck(g, w, h, 1700, .08); for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(60,35,10,${.018 + .018 * Math.random()})`; g.fillRect(x, 0, 1.5, h); }
    const e = g.createRadialGradient(w / 2, h / 2, w * .3, w / 2, h / 2, w * .75); e.addColorStop(0, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(50,25,5,.24)'); g.fillStyle = e; g.fillRect(0, 0, w, h);
    if (top) { g.fillStyle = 'rgba(40,20,5,.45)'; g.fillRect(0, h / 2 - 1, w, 2); g.fillStyle = 'rgba(238,214,168,.42)'; g.fillRect(0, h / 2 - 26, w, 52); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, h / 2 - 26, w, 4); }
    else {
      g.fillStyle = 'rgba(238,214,168,.38)'; g.fillRect(w / 2 - 26, 0, 52, 80);
      if (print) { g.strokeStyle = g.fillStyle = 'rgba(45,25,10,.62)'; g.lineWidth = 7; for (const x of [270, 320]) { g.beginPath(); g.moveTo(x, 340); g.lineTo(x, 285); g.stroke(); g.beginPath(); g.moveTo(x - 16, 292); g.lineTo(x, 264); g.lineTo(x + 16, 292); g.fill(); } g.fillRect(250, 350, 92, 6); }
    }
  });
}
export const weave = () => { const t = canvas(256, 256, (g, w, h) => { g.fillStyle = '#d3d6cd'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = '#56655f'; g.beginPath(); g.roundRect(x * 16 + 3, y * 16 + 3, 10, 10, 3); g.fill(); g.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.35)' : 'rgba(40,50,45,.18)'; g.fillRect(x * 16 + 3, y * 16, 10, 2.5); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const oldLabel = i => canvas(240, 160, (g, w, h) => {
  g.fillStyle = '#f7f6f1'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b';
  for (let k = 0; k < 4; k++) g.fillRect(12, 12 + k * 11, 50 + ((i * 37 + k * 29) % 60), 5);
  g.fillRect(12, 62, w - 24, 3); g.fillRect(150, 12, 74, 40); g.fillStyle = '#f7f6f1'; g.fillRect(160, 20, 54, 24); g.fillStyle = '#23262b';
  let x = 14; while (x < w - 16) { const b = 1 + ((x * 7 + i * 13) % 5); g.fillRect(x, 76, b, 66); x += b + 2 + ((x + i) % 3); }
});
export const sortLabel = c => canvas(512, 333, (g, w, h) => {
  g.fillStyle = '#fffef9'; g.fillRect(0, 0, w, h); g.fillStyle = c.color; g.fillRect(0, 0, w, 92);
  g.fillStyle = '#15181c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${c.text.length > 5 ? 142 : 176}px ${NARROW}`; g.fillText(c.text, w / 2, 218, w - 36);
});
export const beltTex = () => { const t = canvas(1280, 256, (g, w, h) => {
  g.fillStyle = '#34383a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '200,205,205'},${Math.random() * .1})`; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 40, 1); }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 3, h); g.fillStyle = 'rgba(210,215,215,.22)'; for (let y = 4; y < h; y += 10) g.fillRect(1, y, 7, 5);
}); t.wrapS = THREE.RepeatWrapping; return t; };
export const floorTex = () => { const t = canvas(512, 512, (g, w, h) => {
  g.fillStyle = '#55595a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const r = 20 + Math.random() * 90, x = Math.random() * w, y = Math.random() * h, e = g.createRadialGradient(x, y, 0, x, y, r), k = Math.random() < .5 ? '20,24,26' : '150,152,148'; e.addColorStop(0, `rgba(${k},.07)`); e.addColorStop(1, `rgba(${k},0)`); g.fillStyle = e; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
}); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 5); return t; };
export const meshTex = () => { const t = canvas(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(0, 0, w, 6); g.fillRect(0, 0, 6, h); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
export const hmi = () => canvas(416, 272, (g, w, h) => { g.fillStyle = '#0e2530'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f7a57'; g.fillRect(0, 0, w, 46); g.fillStyle = '#fff'; g.font = `700 28px ${NARROW}`; g.fillText('RUNNING', 14, 33); for (let i = 0; i < 9; i++) { const k = 30 + (i * 53) % 90; g.fillStyle = i % 4 ? '#58b4d8' : '#f0b81e'; g.fillRect(18 + i * 26, 240 - k, 17, k); } g.fillStyle = '#d8e6ea'; for (let i = 0; i < 5; i++) g.fillRect(278, 76 + i * 34, 60 + (i * 31) % 60, 12); });
export const warn = () => canvas(256, 256, (g, w) => { g.fillStyle = '#f0b81e'; g.fillRect(0, 0, w, w); g.fillStyle = '#15181c'; g.beginPath(); g.moveTo(128, 30); g.lineTo(226, 200); g.lineTo(30, 200); g.fill(); g.fillStyle = '#f0b81e'; g.fillRect(119, 86, 18, 62); g.fillRect(119, 160, 18, 18); g.fillStyle = '#15181c'; g.font = `800 32px ${NARROW}`; g.textAlign = 'center'; g.fillText('ROBOT AREA', 128, 238); });
export const glow = () => canvas(128, 128, (g, w) => { const e = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); e.addColorStop(0, 'rgba(255,255,255,1)'); e.addColorStop(.35, 'rgba(255,255,255,.35)'); e.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = e; g.fillRect(0, 0, w, w); });
export function tag(text, color, small) {
  return canvas(512, 128, (g, w, h) => {
    g.font = `700 50px ${NARROW}`; const tw = Math.min(w - 60, g.measureText(text).width + 62), x = (w - tw) / 2;
    g.fillStyle = 'rgba(14,19,20,.88)'; g.beginPath(); g.roundRect(x, 22, tw, 84, 14); g.fill();
    g.fillStyle = color; g.beginPath(); g.roundRect(x, 22, 14, 84, [14, 0, 0, 14]); g.fill();
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, w / 2 + 6, 66, tw - 40);
  });
}

export const fade = () => canvas(256, 8, (g, w, h) => { const e = g.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(4,6,8,.93)'); e.addColorStop(.45, 'rgba(4,6,8,.72)'); e.addColorStop(1, 'rgba(4,6,8,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h); });
