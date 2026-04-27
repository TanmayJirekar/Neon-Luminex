// ─── Player entity ────────────────────────────────────────────────────────────
import { GROUND_Y, STANDING_H, SLIDING_H, PLAYER_W } from './constants.js';

const MIN_X = 80, MAX_X = 200;
const GRAVITY = 0.82;
const JUMP_VY = -16.5;
const TRAIL_LEN = 20;

export class Player {
  constructor() {
    this.w = PLAYER_W;
    this._img = null;
    this._loadImg();
    this.reset();
  }

  _loadImg() {
    this._img = new Image();
    this._img.src = 'https://vtelpopqybfytrgzkomj.supabase.co/storage/v1/object/public/game-assets/public/f9083af2-77af-48c5-8779-58014993aa3f/73caa448-9850-4e71-a20e-cd0959129224/dbc6ddc5-f07a-4319-8f29-979502f85fb2.png';
  }

  reset() {
    this.x = 140;
    this.h = STANDING_H;
    this.y = GROUND_Y - this.h;
    this.vy = 0;
    this.vx = 0;
    this.onGround = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.jumpCount = 0;
    this.maxJumps = 2;
    this.health = 3;
    this.maxHealth = 3;
    this.stunned = 0;
    this.shielded = false;
    this.trail = [];
    this.runCycle = 0;
    this.powerups = { speed: 0, shield: 0, slow: 0, magnet: 0, ghost: 0 };
    this.ghosted  = false;
    this._coyote = 0;
  }

  // ── Actions ─────────────────────────────────────────────────────────────────
  jump(onJump) {
    const canJump = this.onGround || this._coyote > 0 || this.jumpCount < this.maxJumps;
    if (!canJump) return;
    if (!this.onGround && this._coyote <= 0 && this.jumpCount >= this.maxJumps) return;
    this.vy = JUMP_VY;
    this.onGround = false;
    this.jumpCount++;
    this._coyote = 0;
    if (this.sliding) {
      this.sliding = false;
      this.h = STANDING_H;
      this.y = GROUND_Y - this.h;
    }
    if (onJump) onJump();
  }

  slide() {
    if (!this.onGround) return;
    this.sliding = true;
    this.h = SLIDING_H;
    this.y = GROUND_Y - this.h;
    this.slideTimer = 58;
  }

  stopSlide() {
    if (!this.sliding) return;
    this.sliding = false;
    this.h = STANDING_H;
    this.y = GROUND_Y - this.h;
    this.slideTimer = 0;
  }

  applyPowerup(type) {
    this.powerups[type] = 360;
    if (type === 'shield') this.shielded = true;
    if (type === 'ghost')  this.ghosted  = true;
  }

  // ── Collision ────────────────────────────────────────────────────────────────
  getHitBox() {
    return { x: this.x + 5, y: this.y + 5, w: this.w - 10, h: this.h - 5 };
  }

  collidesWith(obs) {
    if (this.stunned > 0 || this.shielded) return false;
    const a = this.getHitBox();
    const b = obs.getHitBox ? obs.getHitBox() : obs;
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ── Update ───────────────────────────────────────────────────────────────────
  update(dt, keys) {
    // Horizontal drift
    const left = keys['ArrowLeft'] || keys['KeyA'];
    const right = keys['ArrowRight'] || keys['KeyD'];
    if (left) this.vx = -3.5;
    else if (right) this.vx = 3.5;
    else this.vx *= 0.75;
    this.x = Math.max(MIN_X, Math.min(MAX_X, this.x + this.vx * dt));

    // Coyote time
    this._coyote = this.onGround ? 8 : Math.max(0, this._coyote - dt);

    // Gravity
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
    }

    // Land
    const floorY = GROUND_Y - this.h;
    if (this.y >= floorY) {
      this.y = floorY;
      this.vy = 0;
      this.onGround = true;
      this.jumpCount = 0;
    }

    // Slide timer
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.stopSlide();
    }

    // Invincibility countdown
    if (this.stunned > 0) this.stunned -= dt;

    // Power-up timers
    for (const k in this.powerups) {
      if (this.powerups[k] > 0) {
        this.powerups[k] -= dt;
        if (this.powerups[k] <= 0) {
          this.powerups[k] = 0;
          if (k === 'shield') this.shielded = false;
          if (k === 'ghost')  this.ghosted  = false;
        }
      }
    }

    // Trail
    this.trail.push({ x: this.x + this.w * 0.1, y: this.y + this.h * 0.55 });
    if (this.trail.length > TRAIL_LEN) this.trail.shift();

    // Run animation
    if (this.onGround) this.runCycle += dt * 0.26;
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  render(ctx, zoneColor = '#00ffff') {
    // Neon trail
    for (let i = 1; i < this.trail.length; i++) {
      const t = i / this.trail.length;
      const sz = t * 18;
      ctx.save();
      ctx.globalAlpha = t * 0.45;
      ctx.fillStyle = zoneColor;
      ctx.shadowBlur = 10;
      ctx.shadowColor = zoneColor;
      ctx.fillRect(this.trail[i].x - sz / 2, this.trail[i].y - sz / 2, sz, sz);
      ctx.restore();
    }

    // Blink during invincibility
    if (this.stunned > 0 && Math.floor(this.stunned / 4) % 2 === 0) return;

    ctx.save();

    // Ghost effect — semi-transparent with teal tint
    if (this.ghosted) {
      ctx.globalAlpha = 0.52 + Math.sin(Date.now() * 0.008) * 0.18;
      ctx.shadowBlur  = 22;
      ctx.shadowColor = '#aaffcc';
    }

    // Shield bubble
    if (this.shielded) {
      const pulse = 0.6 + Math.sin(Date.now() * 0.006) * 0.25;
      ctx.beginPath();
      ctx.arc(this.x + this.w / 2, this.y + this.h / 2, 38, 0, Math.PI * 2);
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#00ffff';
      ctx.globalAlpha = pulse;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    this._drawBody(ctx, zoneColor);
    ctx.restore();
  }

  _drawBody(ctx, tc) {
    const { x, y, w, h } = this;
    ctx.shadowBlur = 14;
    ctx.shadowColor = tc;

    if (this.sliding) {
      const sw = w + 24, sh = h;
      ctx.fillStyle = '#0d0d1a';
      ctx.fillRect(x - 12, y, sw, sh);
      ctx.strokeStyle = tc;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 12, y, sw, sh);
      // Visor slit
      ctx.fillStyle = tc;
      ctx.fillRect(x + w - 4, y + sh / 2 - 4, 14, 8);
      // Speed lines
      ctx.strokeStyle = '#ff00ff';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const ly = y + 5 + i * (sh / 3);
        ctx.beginPath();
        ctx.moveTo(x - 28, ly);
        ctx.lineTo(x - 14, ly);
        ctx.stroke();
      }
    } else {
      // Body
      ctx.fillStyle = '#0d0d1a';
      ctx.fillRect(x, y, w, h);
      // Neon border
      ctx.strokeStyle = '#ff00ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      // Visor
      ctx.fillStyle = tc;
      ctx.shadowBlur = 10;
      ctx.fillRect(x + 4, y + 5, w - 8, 16);
      // Eye glint
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.fillRect(x + w - 11, y + 8, 5, 5);
      // Chest stripe
      ctx.fillStyle = '#ff00ff';
      ctx.shadowBlur = 8;
      ctx.fillRect(x + 4, y + 28, w - 8, 5);
      // Arm
      const armSwing = Math.sin(this.runCycle * 2) * 5;
      ctx.fillStyle = '#1a1a3a';
      ctx.fillRect(x - 6, y + 23 + armSwing, 8, 16);
      ctx.strokeStyle = tc;
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 6, y + 23 + armSwing, 8, 16);
      // Legs
      const leg = Math.sin(this.runCycle) * 10;
      ctx.fillStyle = '#141428';
      ctx.fillRect(x + 4,      y + h - 22, 12, 22 + leg);
      ctx.fillRect(x + w - 16, y + h - 22, 12, 22 - leg);
      ctx.strokeStyle = tc;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 4,      y + h - 22, 12, 22 + leg);
      ctx.strokeRect(x + w - 16, y + h - 22, 12, 22 - leg);
      // Center spine line
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 23);
      ctx.lineTo(x + w / 2, y + h - 24);
      ctx.stroke();
    }
  }
}
