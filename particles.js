// ─── Particle system for trails, explosions, and collect effects ──────────────
import { CANVAS_W, CANVAS_H } from './constants.js';

class Particle {
  constructor(x, y, vx, vy, color, life, size, type) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.type = type;
    this.gravity = (type === 'explode') ? 0.35 : (type === 'spark' ? 0.15 : 0);
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.life -= dt;
  }

  get alive() { return this.life > 0; }

  render(ctx) {
    const t = Math.max(0, this.life / this.maxLife);
    const sz = this.type === 'trail' ? this.size * t : this.size * t;
    if (sz < 0.5) return;
    ctx.save();
    ctx.globalAlpha = t * (this.type === 'trail' ? 0.55 : 0.85);
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;
    if (this.type === 'spark' || this.type === 'collect') {
      ctx.beginPath();
      ctx.arc(this.x, this.y, sz * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(this.x - sz * 0.5, this.y - sz * 0.5, sz, sz);
    }
    ctx.restore();
  }
}

export class ParticleSystem {
  constructor() { this.particles = []; }

  reset() { this.particles = []; }

  addTrail(x, y, color) {
    this.particles.push(new Particle(
      x + (Math.random() - 0.5) * 8,
      y + (Math.random() - 0.5) * 8,
      -1.5 - Math.random() * 2,
      (Math.random() - 0.5) * 1.2,
      color, 22, 9 + Math.random() * 6, 'trail'
    ));
  }

  addExplosion(x, y) {
    const palette = ['#ff3300', '#ff6600', '#ffaa00', '#ff0066', '#00ffff', '#ffffff'];
    for (let i = 0; i < 28; i++) {
      const a = (Math.PI * 2 * i) / 28 + Math.random() * 0.25;
      const spd = 3 + Math.random() * 6;
      this.particles.push(new Particle(
        x, y, Math.cos(a) * spd, Math.sin(a) * spd,
        palette[i % palette.length],
        45 + Math.random() * 25, 7 + Math.random() * 7, 'explode'
      ));
    }
    // White flash sparks
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      this.particles.push(new Particle(x, y, Math.cos(a) * 9, Math.sin(a) * 9, '#ffffff', 18, 4, 'spark'));
    }
  }

  addCollect(x, y, color) {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const spd = 2 + Math.random() * 3.5;
      this.particles.push(new Particle(
        x, y, Math.cos(a) * spd, Math.sin(a) * spd - 1,
        color, 32, 4 + Math.random() * 4, 'collect'
      ));
    }
  }

  addZoneTransition(color) {
    for (let i = 0; i < 55; i++) {
      this.particles.push(new Particle(
        Math.random() * CANVAS_W, Math.random() * CANVAS_H,
        (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5,
        color, 60, 5 + Math.random() * 10, 'collect'
      ));
    }
  }

  update(dt) {
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter(p => p.alive);
    if (this.particles.length > 350) this.particles.splice(0, this.particles.length - 350);
  }

  render(ctx) {
    for (const p of this.particles) p.render(ctx);
  }
}
