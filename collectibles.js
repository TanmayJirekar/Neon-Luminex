// ─── Orbs and power-up collectibles ──────────────────────────────────────────
import { GROUND_Y, CANVAS_W } from './constants.js';

const POWERUP_DATA = {
  speed:  { icon: '⚡', color: '#ffff00', label: 'SPEED'  },
  shield: { icon: '🛡', color: '#00ffff', label: 'SHIELD' },
  slow:   { icon: '🕒', color: '#bb88ff', label: 'SLOW'   },
  magnet: { icon: '🧲', color: '#ff88cc', label: 'MAGNET' },
  ghost:  { icon: '👻', color: '#aaffcc', label: 'GHOST'  },
};

// ── Neon Orb ──────────────────────────────────────────────────────────────────
class Orb {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.w = 16; this.h = 16;
    this.type = 'orb';
    this.collected = false;
    this._pulse = Math.random() * Math.PI * 2;
    this._baseY = y;
  }

  update(dt, speed, magnetActive, px, py) {
    this.x -= speed * dt;
    this._pulse += dt * 0.08;
    this.y = this._baseY + Math.sin(this._pulse) * 5;

    if (magnetActive) {
      const dx = px - this.x, dy = py - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 220 && dist > 1) {
        const pull = (5 * (220 - dist)) / 220;
        this.x += (dx / dist) * pull * dt;
        this.y += (dy / dist) * pull * dt;
      }
    }
  }

  getHitBox() { return { x: this.x - 9, y: this.y - 9, w: 18, h: 18 }; }
  isOffScreen() { return this.x < -30; }

  render(ctx) {
    if (this.collected) return;
    const g = 8 + Math.sin(this._pulse) * 4;
    ctx.save();
    ctx.shadowBlur = g; ctx.shadowColor = '#00ffff';
    // Outer ring
    ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(this.x, this.y, 7, 0, Math.PI * 2); ctx.stroke();
    // Core gradient
    const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 6);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#00ffff');
    grad.addColorStop(1, 'rgba(0,200,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(this.x, this.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ── Power-up pickup ───────────────────────────────────────────────────────────
class PowerUp {
  constructor(x, y, type) {
    this.x = x; this.y = y;
    this.w = 28; this.h = 28;
    this.type = type;
    this.collected = false;
    this._pulse = Math.random() * Math.PI * 2;
    this._baseY = y;
    this._angle = 0;
    const d = POWERUP_DATA[type] || { icon: '?', color: '#fff', label: type };
    this.color = d.color;
    this.icon = d.icon;
    this.label = d.label;
  }

  update(dt, speed) {
    this.x -= speed * dt;
    this._pulse += dt * 0.08;
    this.y = this._baseY + Math.sin(this._pulse) * 6;
    this._angle += dt * 0.05;
  }

  getHitBox() { return { x: this.x - 14, y: this.y - 14, w: 28, h: 28 }; }
  isOffScreen() { return this.x < -30; }

  render(ctx) {
    if (this.collected) return;
    const glow = 14 + Math.sin(this._pulse) * 7;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.shadowBlur = glow; ctx.shadowColor = this.color;

    // Rotating hexagon
    ctx.rotate(this._angle);
    ctx.strokeStyle = this.color; ctx.lineWidth = 2;
    ctx.fillStyle = this.color + '22';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      i === 0 ? ctx.moveTo(Math.cos(a) * 15, Math.sin(a) * 15)
              : ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Icon (counter-rotate to keep upright)
    ctx.rotate(-this._angle);
    ctx.shadowBlur = 0;
    ctx.font = '14px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(this.icon, 0, 0);

    // Label
    ctx.font = 'bold 7px Courier New';
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 6; ctx.shadowColor = this.color;
    ctx.fillText(this.label, 0, 22);

    ctx.restore();
  }
}

// ── CollectibleManager ────────────────────────────────────────────────────────
export class CollectibleManager {
  constructor() { this.reset(); }

  reset() {
    this.collectibles = [];
    this._orbTimer = 0;
    this._orbInterval = 36;
    this._puTimer = 0;
    this._puInterval = 600 + Math.random() * 200;
    this.orbsCollected = 0;
  }

  update(dt, speed, distance, player) {
    // Spawn orbs in patterns
    this._orbTimer += dt;
    this._orbInterval = Math.max(18, 36 - distance * 0.006);
    if (this._orbTimer >= this._orbInterval) {
      this._orbTimer = 0;
      // Cluster of 3 orbs in a line or arc
      const baseY = GROUND_Y - 30 - Math.random() * 90;
      const patternRoll = Math.random();
      if (patternRoll < 0.5) {
        // Horizontal line
        for (let i = 0; i < 3; i++) {
          this.collectibles.push(new Orb(CANVAS_W + 20 + i * 30, baseY));
        }
      } else if (patternRoll < 0.8) {
        // Arc
        for (let i = 0; i < 5; i++) {
          const arc = Math.sin((i / 4) * Math.PI) * 40;
          this.collectibles.push(new Orb(CANVAS_W + 20 + i * 24, baseY - arc));
        }
      } else if (patternRoll < 0.92) {
        // Zigzag pattern
        for (let i = 0; i < 4; i++) {
          const zig = (i % 2 === 0 ? -22 : 22);
          this.collectibles.push(new Orb(CANVAS_W + 20 + i * 28, baseY + zig));
        }
      } else {
        this.collectibles.push(new Orb(CANVAS_W + 20, baseY));
      }
    }

    // Spawn power-ups
    this._puTimer += dt;
    if (this._puTimer >= this._puInterval) {
      this._puTimer = 0;
      this._puInterval = 480 + Math.random() * 300;
      const types = ['speed', 'shield', 'slow', 'magnet', 'ghost'];
      const type = types[Math.floor(Math.random() * types.length)];
      this.collectibles.push(new PowerUp(CANVAS_W + 20, GROUND_Y - 60 - Math.random() * 60, type));
    }

    const magnet = player.powerups.magnet > 0;
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;

    for (const c of this.collectibles) {
      if (c instanceof Orb) c.update(dt, speed, magnet, px, py);
      else c.update(dt, speed);
    }

    this.collectibles = this.collectibles.filter(c => !c.isOffScreen() && !c.collected);
  }

  render(ctx) {
    for (const c of this.collectibles) c.render(ctx);
  }
}
