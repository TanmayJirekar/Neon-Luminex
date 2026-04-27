// ─── Obstacle types and manager ───────────────────────────────────────────────
import { GROUND_Y, CANVAS_W, CANVAS_H } from './constants.js';

// ── Barrier — jump over ───────────────────────────────────────────────────────
class Barrier {
  constructor(x) {
    this.w = 28; this.h = 100;
    this.x = x;  this.y = GROUND_Y - this.h;
    this.type = 'barrier';
    this.pulse = Math.random() * Math.PI * 2;
    this._hit = false;
  }
  update(dt, speed) { this.x -= speed * dt; this.pulse += dt * 0.08; }
  getHitBox()       { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  isOffScreen()     { return this.x + this.w < -30; }

  render(ctx) {
    const glow = 12 + Math.sin(this.pulse) * 6;
    ctx.save();
    ctx.shadowBlur = glow; ctx.shadowColor = '#ff0066';
    // Body
    ctx.fillStyle = '#1a000f';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = '#ff0066'; ctx.lineWidth = 2;
    ctx.strokeRect(this.x, this.y, this.w, this.h);
    // Danger stripes
    for (let i = 0; i < this.h; i += 20) {
      ctx.fillStyle = `rgba(255,0,102,${0.22 + Math.sin(this.pulse + i) * 0.1})`;
      ctx.fillRect(this.x + 3, this.y + i, this.w - 6, 10);
    }
    // Top cap
    ctx.fillStyle = '#ff0066';
    ctx.shadowBlur = 18;
    ctx.fillRect(this.x - 5, this.y - 5, this.w + 10, 8);
    // WARNING text
    ctx.font = 'bold 7px Courier New';
    ctx.fillStyle = '#ff0066';
    ctx.textAlign = 'center';
    ctx.shadowBlur = 6;
    ctx.fillText('JUMP', this.x + this.w / 2, this.y + 14);
    ctx.restore();
  }
}

// ── Laser Wall — slide under ──────────────────────────────────────────────────
const LASER_GAP = 36; // gap height at ground for sliding through

class LaserWall {
  constructor(x) {
    this.x = x; this.w = 22;
    this.gapY = GROUND_Y - LASER_GAP; // top edge of gap (= bottom edge of solid wall)
    this.y = 0; this.h = this.gapY;
    this.type = 'laser';
    this.pulse = Math.random() * Math.PI * 2;
    this._hit = false;
    this._beams = [this.gapY - 2, this.gapY - 7, this.gapY - 13];
  }
  update(dt, speed) { this.x -= speed * dt; this.pulse += dt * 0.12; }
  getHitBox()       { return { x: this.x, y: 0, w: this.w, h: this.gapY }; }
  isOffScreen()     { return this.x + this.w < -30; }

  render(ctx) {
    ctx.save();
    ctx.shadowBlur = 18; ctx.shadowColor = '#00ff88';
    // Wall body
    ctx.fillStyle = '#001a0f';
    ctx.fillRect(this.x, 0, this.w, this.gapY - 2);
    ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 2;
    ctx.strokeRect(this.x, 0, this.w, this.gapY - 2);
    // Circuit pattern
    ctx.strokeStyle = 'rgba(0,255,136,0.25)'; ctx.lineWidth = 1;
    for (let cy = 18; cy < this.gapY - 18; cy += 28) {
      ctx.beginPath();
      ctx.moveTo(this.x + 4, cy); ctx.lineTo(this.x + this.w - 4, cy);
      ctx.stroke();
    }
    // Laser beams
    const alpha = 0.55 + Math.sin(this.pulse) * 0.45;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#00ff88'; ctx.shadowBlur = 14;
    for (const by of this._beams) {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(this.x - 8, by); ctx.lineTo(this.x + this.w + 8, by);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.font = 'bold 7px Courier New'; ctx.textAlign = 'center';
    ctx.fillStyle = '#00ff88'; ctx.shadowBlur = 6;
    ctx.fillText('SLIDE', this.x + this.w / 2, this.gapY - 18);
    ctx.restore();
  }
}

// ── Drone — hover at body height, jump or slide ───────────────────────────────
class Drone {
  constructor(x) {
    this.x = x; this.w = 56; this.h = 26;
    // 50% mid-height (310-335) — jump OR slide; 50% low (358-375) — must jump
    const t = Math.random();
    this.baseY = t < 0.5 ? 310 + Math.random() * 25 : 358 + Math.random() * 18;
    this.y = this.baseY;
    this.type = 'drone';
    this._hit = false;
    this._timer = Math.random() * Math.PI * 2;
    this._hoverAmp = 18 + Math.random() * 14;
    this._hoverSpd = 0.04 + Math.random() * 0.04;
    this._propAngle = 0;
  }
  update(dt, speed) {
    this.x -= speed * dt * 1.14;
    this._timer += dt * this._hoverSpd;
    this.y = this.baseY + Math.sin(this._timer) * this._hoverAmp;
    this._propAngle += dt * 0.55;
  }
  getHitBox() { return { x: this.x + 7, y: this.y + 3, w: this.w - 14, h: this.h - 6 }; }
  isOffScreen() { return this.x + this.w < -30; }

  render(ctx) {
    const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
    ctx.save();
    ctx.shadowBlur = 16; ctx.shadowColor = '#ff6600';
    // Body
    ctx.fillStyle = '#1a0d00';
    ctx.beginPath();
    ctx.ellipse(cx, cy, this.w / 2, this.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff6600'; ctx.lineWidth = 2;
    ctx.stroke();
    // Propellers (4 arms)
    ctx.strokeStyle = '#ffaa00'; ctx.lineWidth = 2;
    const pa = this._propAngle;
    for (let i = 0; i < 4; i++) {
      const arm = (Math.PI / 2) * i;
      const ax = cx + Math.cos(arm) * 22, ay = cy + Math.sin(arm) * 10;
      ctx.beginPath();
      ctx.moveTo(ax + Math.cos(pa + arm) * 9, ay + Math.sin(pa + arm) * 5);
      ctx.lineTo(ax - Math.cos(pa + arm) * 9, ay - Math.sin(pa + arm) * 5);
      ctx.stroke();
    }
    // Scanner eye
    const eyeFlash = (Math.sin(this._timer * 3) > 0.5) ? '#ff2200' : '#ff6600';
    ctx.fillStyle = eyeFlash; ctx.shadowColor = eyeFlash; ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(cx + 6, cy, 5, 0, Math.PI * 2);
    ctx.fill();
    // Thruster glow
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#ff8800';
    ctx.beginPath();
    ctx.arc(cx - this.w / 2 + 5, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ── Rotating Saw — on ground, jump over ──────────────────────────────────────
class RotatingSaw {
  constructor(x) {
    this.size = 22;
    this.x = x; this.cx = x + this.size;
    this.cy = GROUND_Y - this.size;
    this.y = this.cy - this.size;
    this.w = this.size * 2; this.h = this.size * 2;
    this.type = 'saw';
    this._hit = false;
    this._angle = 0;
    this._blades = 6;
  }
  update(dt, speed) {
    this.x -= speed * dt;
    this.cx = this.x + this.size;
    this.cy = GROUND_Y - this.size;
    this.y = this.cy - this.size;
    this._angle += dt * 0.13;
  }
  getHitBox() {
    const r = this.size * 0.72;
    return { x: this.cx - r, y: this.cy - r, w: r * 2, h: r * 2 };
  }
  isOffScreen() { return this.x + this.w < -30; }

  render(ctx) {
    ctx.save();
    ctx.translate(this.cx, this.cy);
    ctx.rotate(this._angle);
    ctx.shadowBlur = 18; ctx.shadowColor = '#aa00ff';
    ctx.strokeStyle = '#aa00ff'; ctx.lineWidth = 3;
    for (let i = 0; i < this._blades; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / this._blades);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -this.size);
      ctx.lineTo(-5, -this.size * 0.65);
      ctx.lineTo(5, -this.size * 0.65);
      ctx.closePath();
      ctx.fillStyle = 'rgba(170,0,255,0.45)';
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#aa00ff';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ── ObstacleManager ───────────────────────────────────────────────────────────
export class ObstacleManager {
  constructor() { this.reset(); }

  reset() {
    this.obstacles = [];
    this._timer = 0;
    this._nextSpawn = 90;
  }

  _calcInterval(distance) { return Math.max(32, 92 - distance * 0.048); }

  _spawn(zoneId, distance) {
    const x = CANVAS_W + 70;
    const r = Math.random();
    const mixes = [
      [Barrier, Barrier, LaserWall, LaserWall, Drone, RotatingSaw],              // Zone 0
      [LaserWall, LaserWall, Drone, RotatingSaw, RotatingSaw, Barrier],          // Zone 1
      [Drone, Drone, Barrier, RotatingSaw, LaserWall, Drone],                    // Zone 2
      [RotatingSaw, RotatingSaw, LaserWall, Drone, Barrier, RotatingSaw, Drone], // Zone 3 – Void Realm (more saws)
      [Drone, LaserWall, RotatingSaw, Drone, Barrier, LaserWall, RotatingSaw],   // Zone 4 – Data Stream (drone-heavy)
    ];
    const pool = mixes[Math.min(zoneId, mixes.length - 1)];
    const Cls = pool[Math.floor(r * pool.length)];
    this.obstacles.push(new Cls(x));
  }

  update(dt, speed, distance, zoneId) {
    this._timer += dt;
    this._nextSpawn = this._calcInterval(distance);
    if (this._timer >= this._nextSpawn) {
      this._timer = 0;
      this._spawn(zoneId, distance);
    }
    for (const o of this.obstacles) o.update(dt, speed);
    this.obstacles = this.obstacles.filter(o => !o.isOffScreen() && !o._hit);
  }

  render(ctx) {
    for (const o of this.obstacles) o.render(ctx);
  }
}
