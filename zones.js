// ─── Zone backgrounds with parallax (Zone 0) and procedural (Zones 1–4) ──────
import { CANVAS_W, CANVAS_H, GROUND_Y, ZONES } from './constants.js';

const LAYER_URLS = [
  'https://vtelpopqybfytrgzkomj.supabase.co/storage/v1/object/public/game-assets/public/f9083af2-77af-48c5-8779-58014993aa3f/73caa448-9850-4e71-a20e-cd0959129224/62d8e977-d82f-46f3-a625-f94f49dd9604/layer_0.png',
  'https://vtelpopqybfytrgzkomj.supabase.co/storage/v1/object/public/game-assets/public/f9083af2-77af-48c5-8779-58014993aa3f/73caa448-9850-4e71-a20e-cd0959129224/62d8e977-d82f-46f3-a625-f94f49dd9604/layer_1.png',
  'https://vtelpopqybfytrgzkomj.supabase.co/storage/v1/object/public/game-assets/public/f9083af2-77af-48c5-8779-58014993aa3f/73caa448-9850-4e71-a20e-cd0959129224/62d8e977-d82f-46f3-a625-f94f49dd9604/layer_2.png',
];
const LAYER_SPEEDS = [0.05, 0.28, 0.62];

export class ZoneManager {
  constructor() {
    this._layers = LAYER_URLS.map((url, i) => {
      const img = new Image(); img.src = url;
      return { img, offset: 0, speed: LAYER_SPEEDS[i] };
    });

    // Zone 1 – Tunnel lights
    this._tunnelLights = Array.from({ length: 14 }, (_, i) => ({ x: i * 68, p: i * 0.6 }));

    // Zone 2 – Sky Bridge
    this._stars = Array.from({ length: 65 }, () => ({
      x: Math.random() * CANVAS_W, y: Math.random() * CANVAS_H * 0.72,
      r: 0.4 + Math.random() * 1.4, s: 0.12 + Math.random() * 0.25,
    }));

    // Zone 3 – Void Realm portals
    this._voidPortals = Array.from({ length: 7 }, () => ({
      x: Math.random() * CANVAS_W,
      y: 55 + Math.random() * 280,
      r: 18 + Math.random() * 38,
      rotAngle: Math.random() * Math.PI * 2,
      rotSpeed: (0.015 + Math.random() * 0.025) * (Math.random() < 0.5 ? 1 : -1),
      pulsePhase: Math.random() * Math.PI * 2,
      dashCount: 8 + Math.floor(Math.random() * 6),
    }));
    // Void cracks
    this._voidCracks = Array.from({ length: 6 }, () => ({
      x: Math.random() * CANVAS_W,
      len: 30 + Math.random() * 60,
      angle: -Math.PI / 2 + (Math.random() - 0.5) * 0.6,
      pulse: Math.random() * Math.PI * 2,
    }));

    // Zone 4 – Data Stream matrix
    this._matrixCols = Array.from({ length: 22 }, (_, i) => ({
      x: (i / 22) * CANVAS_W + Math.random() * (CANVAS_W / 22),
      y: Math.random() * CANVAS_H,
      speed: 1.8 + Math.random() * 2.8,
      chars: Array.from({ length: 14 }, () => this._rndHex()),
      brightness: 0.3 + Math.random() * 0.65,
      width: 12 + Math.floor(Math.random() * 4),
    }));
    // Data packets (horizontal rectangles)
    this._dataPackets = Array.from({ length: 8 }, () => ({
      x: Math.random() * CANVAS_W,
      y: 30 + Math.random() * (GROUND_Y - 60),
      speed: 2 + Math.random() * 4,
      w: 40 + Math.random() * 80,
      color: Math.random() < 0.5 ? '#00ff88' : '#00ccff',
      alpha: 0.08 + Math.random() * 0.12,
    }));

    this._cloudOff = 0;
    this._gridOff  = 0;
    this._time     = 0;
    this.zoneIndex = 0;
    this.currentZone = ZONES[0];
    this.transitionAlpha = 0;
  }

  _rndHex() {
    return Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, '0');
  }

  reset() {
    this.zoneIndex = 0;
    this.currentZone = ZONES[0];
    this.transitionAlpha = 0;
    this._layers.forEach(l => l.offset = 0);
    this._cloudOff = 0; this._gridOff = 0; this._time = 0;
    // Re-randomise matrix positions
    this._matrixCols.forEach(c => { c.y = Math.random() * CANVAS_H; });
  }

  update(distance, speed, dt) {
    this._time += dt;
    const zi = Math.min(ZONES.length - 1, Math.floor(distance / 500));
    if (zi !== this.zoneIndex) {
      this.zoneIndex = zi;
      this.currentZone = ZONES[zi];
      this.transitionAlpha = 1;
    }
    if (this.transitionAlpha > 0) this.transitionAlpha -= dt * 0.025;

    for (const l of this._layers) l.offset += speed * l.speed * dt;

    for (const lt of this._tunnelLights) {
      lt.x -= speed * 1.2 * dt; lt.p += dt * 0.06;
      if (lt.x < -20) lt.x = CANVAS_W + 20;
    }
    for (const s of this._stars) {
      s.x -= s.s * speed * dt * 0.1;
      if (s.x < 0) s.x = CANVAS_W;
    }
    this._cloudOff += speed * 0.13 * dt;
    this._gridOff  = (this._gridOff + speed * dt) % 40;

    // Void portals drift slowly
    for (const p of this._voidPortals) {
      p.rotAngle += p.rotSpeed * dt;
      p.pulsePhase += dt * 0.06;
      p.x -= speed * 0.04 * dt;
      if (p.x < -p.r - 20) p.x = CANVAS_W + p.r + Math.random() * 100;
    }
    for (const c of this._voidCracks) {
      c.pulse += dt * 0.08;
      c.x -= speed * 0.06 * dt;
      if (c.x < -80) c.x = CANVAS_W + 20;
    }

    // Matrix columns fall downward
    for (const col of this._matrixCols) {
      col.y += col.speed * dt * 1.1;
      if (col.y > CANVAS_H + 180) { col.y = -100; col.x = Math.random() * CANVAS_W; }
      if (Math.random() < 0.07) col.chars[0] = this._rndHex();
    }
    for (const pkt of this._dataPackets) {
      pkt.x -= pkt.speed * dt;
      if (pkt.x + pkt.w < 0) {
        pkt.x = CANVAS_W + 20;
        pkt.y = 30 + Math.random() * (GROUND_Y - 60);
        pkt.speed = 2 + Math.random() * 4;
      }
    }
  }

  render(ctx) {
    const z = this.currentZone;
    if      (z.id === 0) this._drawNeonCity(ctx, z);
    else if (z.id === 1) this._drawTunnel(ctx, z);
    else if (z.id === 2) this._drawSkyBridge(ctx, z);
    else if (z.id === 3) this._drawVoidRealm(ctx, z);
    else                 this._drawDataStream(ctx, z);
    this._drawGround(ctx, z);
    if (this.transitionAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.transitionAlpha) * 0.35;
      ctx.fillStyle = z.themeColor;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.restore();
    }
  }

  // ── Zone 0: Neon City ─────────────────────────────────────────────────────
  _drawNeonCity(ctx, z) {
    const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    g.addColorStop(0, z.bgTop); g.addColorStop(1, z.bgBottom);
    ctx.fillStyle = g; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (const l of this._layers) {
      if (!l.img.complete || !l.img.naturalWidth) continue;
      const s = CANVAS_H / l.img.naturalHeight;
      const dw = l.img.naturalWidth * s;
      const ox = -(l.offset % dw);
      ctx.drawImage(l.img, ox,      0, dw, CANVAS_H);
      ctx.drawImage(l.img, ox + dw, 0, dw, CANVAS_H);
    }
  }

  // ── Zone 1: Cyber Tunnel ──────────────────────────────────────────────────
  _drawTunnel(ctx, z) {
    ctx.fillStyle = z.bgTop; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const wallH = 45;
    ctx.fillStyle = '#0a0515';
    ctx.fillRect(0, 0, CANVAS_W, wallH);
    ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
    ctx.strokeStyle = 'rgba(255,0,170,0.15)'; ctx.lineWidth = 1;
    const vx = CANVAS_W * 0.75, vy = CANVAS_H / 2;
    for (let i = 0; i <= 9; i++) {
      ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(0, (i / 9) * CANVAS_H); ctx.stroke();
    }
    [z.themeColor, z.accentColor].forEach((c, ci) => {
      const yT = wallH - ci * 5, yB = GROUND_Y + ci * 5;
      ctx.save(); ctx.shadowBlur = 12; ctx.shadowColor = c;
      ctx.strokeStyle = c; ctx.lineWidth = 2 - ci * 0.5; ctx.globalAlpha = 1 - ci * 0.3;
      ctx.beginPath(); ctx.moveTo(0, yT); ctx.lineTo(CANVAS_W, yT); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, yB); ctx.lineTo(CANVAS_W, yB); ctx.stroke();
      ctx.restore();
    });
    for (const lt of this._tunnelLights) {
      const b = 0.5 + Math.sin(lt.p) * 0.5;
      ctx.save(); ctx.globalAlpha = b; ctx.shadowBlur = 20 * b; ctx.shadowColor = z.themeColor;
      ctx.fillStyle = z.themeColor;
      ctx.fillRect(lt.x - 3, wallH, 6, 12);
      ctx.globalAlpha = b * 0.12; ctx.fillStyle = z.themeColor;
      ctx.beginPath(); ctx.moveTo(lt.x - 3, wallH + 12); ctx.lineTo(lt.x - 38, GROUND_Y - 10);
      ctx.lineTo(lt.x + 38, GROUND_Y - 10); ctx.lineTo(lt.x + 3, wallH + 12); ctx.fill();
      ctx.restore();
    }
  }

  // ── Zone 2: Sky Bridge ────────────────────────────────────────────────────
  _drawSkyBridge(ctx, z) {
    const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    g.addColorStop(0, '#000320'); g.addColorStop(0.5, '#040518'); g.addColorStop(1, '#08082a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    for (const s of this._stars) {
      const tw = 0.5 + Math.sin(s.x * 0.015 + this._time * 0.04) * 0.5;
      ctx.save(); ctx.globalAlpha = tw; ctx.shadowBlur = 4; ctx.shadowColor = '#8888ff';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = z.themeColor;
    for (let i = 0; i < 4; i++) {
      const cx = (this._cloudOff * 0.28 + i * 215) % (CANVAS_W + 200) - 100;
      ctx.beginPath(); ctx.ellipse(cx, 90 + i * 38, 130, 22, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.save(); ctx.shadowBlur = 8; ctx.shadowColor = z.accentColor;
    ctx.fillStyle = '#0a0820'; ctx.strokeStyle = z.accentColor; ctx.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      const px = ((this._cloudOff * 0.48 + i * 240) % (CANVAS_W + 250)) - 125;
      const py = 170 + i * 45;
      ctx.fillRect(px, py, 110, 13); ctx.strokeRect(px, py, 110, 13);
    }
    ctx.restore();
  }

  // ── Zone 3: Void Realm ────────────────────────────────────────────────────
  _drawVoidRealm(ctx, z) {
    // Deep void gradient
    const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    g.addColorStop(0, '#0a0003'); g.addColorStop(0.5, '#060008'); g.addColorStop(1, '#020005');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Void portals
    for (const p of this._voidPortals) {
      if (p.y >= GROUND_Y - 5) continue;
      const pulse = 0.7 + Math.sin(p.pulsePhase) * 0.3;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotAngle);
      // Outer glow
      ctx.shadowBlur = 28 * pulse;
      ctx.shadowColor = z.themeColor;
      ctx.strokeStyle = z.themeColor;
      ctx.globalAlpha = 0.35 * pulse;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // Dashed ring
      const dashStep = (Math.PI * 2) / p.dashCount;
      for (let i = 0; i < p.dashCount; i++) {
        const a = i * dashStep;
        const da = dashStep * 0.55;
        ctx.moveTo(Math.cos(a) * p.r,         Math.sin(a) * p.r);
        ctx.arc(0, 0, p.r, a, a + da);
      }
      ctx.stroke();
      // Inner void circle
      ctx.globalAlpha = 0.5;
      ctx.shadowBlur = 10;
      const inner = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 0.7);
      inner.addColorStop(0,   'rgba(20,0,10,0.95)');
      inner.addColorStop(0.6, 'rgba(80,0,40,0.4)');
      inner.addColorStop(1,   'rgba(0,0,0,0)');
      ctx.fillStyle = inner;
      ctx.beginPath(); ctx.arc(0, 0, p.r * 0.7, 0, Math.PI * 2); ctx.fill();
      // Accent ring
      ctx.strokeStyle = z.accentColor;
      ctx.globalAlpha = 0.18 * pulse;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(0, 0, p.r * 0.55, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Void cracks on floor
    for (const c of this._voidCracks) {
      const glow = 0.4 + Math.sin(c.pulse) * 0.3;
      ctx.save();
      ctx.globalAlpha = glow * 0.7;
      ctx.strokeStyle = z.accentColor;
      ctx.shadowBlur = 12;
      ctx.shadowColor = z.accentColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const steps = 5;
      let cx = c.x, cy = GROUND_Y - 4;
      ctx.moveTo(cx, cy);
      for (let i = 0; i < steps; i++) {
        const jitter = (Math.random() - 0.5) * 14;
        cx += Math.cos(c.angle) * (c.len / steps) + jitter;
        cy += Math.sin(c.angle) * (c.len / steps);
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Distant dark "void city" silhouette
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = z.themeColor;
    for (let i = 0; i < 10; i++) {
      const bx = ((i * 95 + this._cloudOff * 0.06) % (CANVAS_W + 80)) - 40;
      const bh = 60 + (i % 3) * 40;
      ctx.fillRect(bx, GROUND_Y - bh - 20, 50 + (i % 4) * 15, bh);
    }
    ctx.restore();

    // Eerie red fog near ground
    const fog = ctx.createLinearGradient(0, GROUND_Y - 60, 0, GROUND_Y);
    fog.addColorStop(0, 'rgba(100,0,30,0)');
    fog.addColorStop(1, 'rgba(100,0,30,0.18)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, GROUND_Y - 60, CANVAS_W, 60);
  }

  // ── Zone 4: Data Stream ───────────────────────────────────────────────────
  _drawDataStream(ctx, z) {
    // Pitch black
    ctx.fillStyle = '#000806';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Matrix rain columns
    ctx.font = '12px Courier New';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const col of this._matrixCols) {
      for (let i = 0; i < col.chars.length; i++) {
        const fy = col.y - i * col.width;
        if (fy < -col.width || fy > CANVAS_H) continue;
        const fade = Math.max(0, 1 - i / col.chars.length);
        ctx.globalAlpha = fade * col.brightness;
        if (i === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.shadowBlur = 8; ctx.shadowColor = z.themeColor;
        } else {
          ctx.fillStyle = z.themeColor;
          ctx.shadowBlur = 0;
        }
        ctx.fillText(col.chars[i], col.x, fy);
      }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.textBaseline = 'alphabetic';

    // Hexagonal grid overlay
    ctx.save();
    ctx.globalAlpha = 0.07;
    ctx.strokeStyle = z.themeColor;
    ctx.lineWidth = 0.8;
    const hx = 34, hy = 30;
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 26; col++) {
        const px = col * hx + (row % 2) * (hx / 2) - (this._gridOff % hx);
        const py = row * hy;
        ctx.beginPath();
        for (let v = 0; v < 6; v++) {
          const a = (Math.PI / 3) * v - Math.PI / 6;
          v === 0 ? ctx.moveTo(px + Math.cos(a) * 16, py + Math.sin(a) * 14)
                  : ctx.lineTo(px + Math.cos(a) * 16, py + Math.sin(a) * 14);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();

    // Horizontal data packets
    for (const pkt of this._dataPackets) {
      ctx.save();
      ctx.globalAlpha = pkt.alpha;
      ctx.fillStyle = pkt.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = pkt.color;
      ctx.fillRect(pkt.x, pkt.y, pkt.w, 3);
      ctx.globalAlpha = pkt.alpha * 0.4;
      ctx.fillRect(pkt.x + pkt.w, pkt.y, 8, 3);
      ctx.restore();
    }

    // Scanline overlay (data terminal feel)
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#000';
    for (let y = 0; y < CANVAS_H; y += 4) ctx.fillRect(0, y, CANVAS_W, 2);
    ctx.restore();

    // Green mist near ground
    const fog = ctx.createLinearGradient(0, GROUND_Y - 50, 0, GROUND_Y);
    fog.addColorStop(0, 'rgba(0,80,40,0)');
    fog.addColorStop(1, 'rgba(0,80,40,0.15)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, GROUND_Y - 50, CANVAS_W, 50);
  }

  // ── Ground ────────────────────────────────────────────────────────────────
  _drawGround(ctx, z) {
    ctx.fillStyle = '#080820';
    ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
    ctx.save();
    ctx.shadowBlur = 16; ctx.shadowColor = z.themeColor;
    ctx.strokeStyle = z.themeColor; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(CANVAS_W, GROUND_Y); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = z.themeColor; ctx.lineWidth = 1;
    for (let gx = -this._gridOff % 40; gx < CANVAS_W; gx += 40) {
      ctx.beginPath(); ctx.moveTo(gx, GROUND_Y); ctx.lineTo(gx + 28, CANVAS_H); ctx.stroke();
    }
    ctx.restore();
  }
}
