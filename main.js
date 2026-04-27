// ─── Neon Light Runner — Main game controller ─────────────────────────────────
import { CANVAS_W, CANVAS_H, ZONES } from './constants.js';
import { Player }            from './player.js';
import { ObstacleManager }   from './obstacles.js';
import { CollectibleManager } from './collectibles.js';
import { ParticleSystem }    from './particles.js';
import { ZoneManager }       from './zones.js';
import { UIManager }         from './ui.js';

const ST = { MENU: 0, PLAYING: 1, PAUSED: 2, GAMEOVER: 3 };

class Game {
  constructor() {
    const canvas = document.getElementById('gameCanvas');
    this.ctx = canvas.getContext('2d');
    canvas.width = CANVAS_W; canvas.height = CANVAS_H;
    this._canvas = canvas;

    this.player       = new Player();
    this.obstacles    = new ObstacleManager();
    this.collectibles = new CollectibleManager();
    this.particles    = new ParticleSystem();
    this.zones        = new ZoneManager();
    this.ui           = new UIManager();

    this.state    = ST.MENU;
    this.score    = 0;
    this.distance = 0;
    this.speed    = 5;
    this.keys     = {};

    this._bannerA    = 0;
    this._lastZone   = 0;

    // Combo
    this.orbStreak   = 0;
    this.comboMult   = 1;
    this._comboTimer = 0;
    this._orbScore   = 0;

    // Screen shake
    this._shakeAmt  = 0;
    this._shakeTime = 0;

    // Floating texts
    this._floats = [];

    // Milestones
    this._nextMilestone = 250;
    this._milestoneA    = 0;
    this._milestoneName = '';

    // Per-run stats
    this._totalOrbs = 0;
    this._bestCombo = 1;

    this._audio();
    this._input();
    this._touchUI();
    this._resize();
    window.addEventListener('resize', () => this._resize());

    let last = 0;
    const loop = ts => {
      const dt = Math.min((ts - last) / 16.667, 3.5);
      last = ts;
      this._update(dt);
      this._render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ── Setup ────────────────────────────────────────────────────────────────
  _resize() {
    const s = Math.min(window.innerWidth / CANVAS_W, (window.innerHeight - 80) / CANVAS_H);
    this._canvas.style.width  = CANVAS_W * s + 'px';
    this._canvas.style.height = CANVAS_H * s + 'px';
  }

  _audio() {
    const base = 'https://vtelpopqybfytrgzkomj.supabase.co/storage/v1/object/public/game-assets/public/f9083af2-77af-48c5-8779-58014993aa3f/73caa448-9850-4e71-a20e-cd0959129224/';
    this._bgm = Object.assign(new Audio(base + '0daaa498-c242-477d-afec-17213b72cc0c.mp3'), { loop: true });
    this._bgm.volume = 0.28;
    this._sfx = {
      jump:    new Audio(base + '035eba8c-a48a-4317-9341-2efe972e47c9.mp3'),
      collect: new Audio(base + 'c7b24bf4-02c6-4ddc-b123-962fd059b79c.mp3'),
      hit:     new Audio(base + 'dd5fb1c5-b34f-4f00-9020-1059713630fa.mp3'),
    };
    Object.values(this._sfx).forEach(a => a.volume = 0.5);
  }

  _play(name) {
    try {
      const a = this._sfx[name];
      if (a) { a.currentTime = 0; a.play().catch(() => {}); }
    } catch (_) {}
  }
  _startBGM() { this._bgm.play().catch(() => {}); }

  _input() {
    window.addEventListener('keydown', e => {
      if (!this.keys[e.code]) { this.keys[e.code] = true; this._press(e.code); }
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', e => {
      this.keys[e.code] = false;
      if ((e.code === 'ArrowDown' || e.code === 'KeyS') && this.state === ST.PLAYING) this.player.stopSlide();
    });
  }

  _press(code) {
    if (this.state === ST.MENU || this.state === ST.GAMEOVER) {
      if (['Space','Enter','ArrowUp'].includes(code)) { this._start(); return; }
    }
    if (code === 'KeyP' || code === 'Escape') {
      if      (this.state === ST.PLAYING) this.state = ST.PAUSED;
      else if (this.state === ST.PAUSED)  this.state = ST.PLAYING;
      return;
    }
    if (this.state !== ST.PLAYING) return;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') this.player.jump(() => this._play('jump'));
    if (code === 'ArrowDown' || code === 'KeyS') this.player.slide();
  }

  _touchUI() {
    const tc = document.getElementById('touch-controls');
    let ty0 = 0;

    this._canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      ty0 = e.touches[0].clientY;
      if (this.state === ST.MENU || this.state === ST.GAMEOVER) { this._start(); return; }
      if (this.state === ST.PAUSED) { this.state = ST.PLAYING; return; }
    }, { passive: false });

    this._canvas.addEventListener('touchend', e => {
      e.preventDefault();
      if (this.state !== ST.PLAYING) return;
      const dy = e.changedTouches[0].clientY - ty0;
      if      (dy < -25) { this.player.jump(() => this._play('jump')); }
      else if (dy > 25)  { this.player.slide(); setTimeout(() => { if (this.state === ST.PLAYING) this.player.stopSlide(); }, 600); }
      else               { this.player.jump(() => this._play('jump')); }
    }, { passive: false });

    const btn = (id, fn, fn2) => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener('touchstart', e => { e.stopPropagation(); fn && fn(); }, { passive: true });
      if (fn2) el.addEventListener('touchend', e => { e.stopPropagation(); fn2(); }, { passive: true });
    };
    btn('btn-jump',  () => { if (this.state === ST.PLAYING) this.player.jump(() => this._play('jump')); });
    btn('btn-slide', () => { if (this.state === ST.PLAYING) this.player.slide(); },
                     () => { if (this.state === ST.PLAYING) this.player.stopSlide(); });
    btn('btn-left',  () => { this.keys['KeyA'] = true; }, () => { this.keys['KeyA'] = false; });
    btn('btn-right', () => { this.keys['KeyD'] = true; }, () => { this.keys['KeyD'] = false; });

    window.addEventListener('touchstart', () => { if (tc) tc.classList.add('visible'); }, { once: true });
  }

  // ── Game state ────────────────────────────────────────────────────────────
  _start() {
    this.state    = ST.PLAYING;
    this.score    = 0;
    this.distance = 0;
    this.speed    = 5;
    this._bannerA = 0;
    this._lastZone = 0;

    this.orbStreak    = 0;
    this.comboMult    = 1;
    this._comboTimer  = 0;
    this._orbScore    = 0;

    this._shakeAmt  = 0;
    this._shakeTime = 0;
    this._floats    = [];

    this._nextMilestone = 250;
    this._milestoneA    = 0;
    this._totalOrbs     = 0;
    this._bestCombo     = 1;

    this.player.reset();
    this.obstacles.reset();
    this.collectibles.reset();
    this.particles.reset();
    this.zones.reset();
    this._startBGM();
  }

  _getZoneIndex(dist) {
    let zi = 0;
    for (let i = ZONES.length - 1; i >= 0; i--) {
      if (dist >= ZONES[i].dist) { zi = i; break; }
    }
    return zi;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  _shake(amt) { this._shakeAmt = amt; this._shakeTime = amt * 2.5; }

  _addFloat(x, y, text, color) {
    this._floats.push({ x, y, text, color, life: 60, maxLife: 60, vy: -1.3 });
  }

  // ── Update ────────────────────────────────────────────────────────────────
  _update(dt) {
    this.ui.update(dt);
    if (this.state !== ST.PLAYING) return;

    const slow  = this.player.powerups.slow  > 0 ? 0.5 : 1;
    const boost = this.player.powerups.speed > 0 ? 1.6 : 1;
    const eff   = dt * slow;

    this.distance += this.speed * eff * 0.08;
    this.speed = Math.min(5 * boost + this.distance * 0.002, 18 * boost);

    // Zone transition
    const zi = this._getZoneIndex(this.distance);
    if (zi !== this._lastZone) {
      this._lastZone = zi;
      this._bannerA  = 2.6;
      this.particles.addZoneTransition(this.zones.currentZone.themeColor);
      this._play('collect');
      // Ramp BGM pitch with zone
      try { this._bgm.playbackRate = 1.0 + zi * 0.05; } catch (_) {}
    }
    if (this._bannerA > 0) this._bannerA -= dt * 0.022;

    // Milestones
    if (this.distance >= this._nextMilestone) {
      this._milestoneA    = 2.2;
      const suffix = this._nextMilestone >= 2000 ? ' — LEGEND!' :
                     this._nextMilestone >= 1500 ? ' — VOID WALKER' :
                     this._nextMilestone >= 1000 ? ' — SKY RUNNER' : '';
      this._milestoneName = `${this._nextMilestone}m${suffix}`;
      this._nextMilestone += 250;
    }
    if (this._milestoneA > 0) this._milestoneA -= dt * 0.030;

    // Combo decay
    if (this.orbStreak > 0) {
      this._comboTimer -= dt;
      if (this._comboTimer <= 0) {
        this.orbStreak = 0;
        this.comboMult = 1;
      }
    }

    // Screen shake cooldown
    if (this._shakeTime > 0) {
      this._shakeTime -= dt;
      if (this._shakeTime <= 0) this._shakeAmt = 0;
    }

    // Floating texts
    for (const f of this._floats) { f.y += f.vy * dt; f.life -= dt; }
    this._floats = this._floats.filter(f => f.life > 0);

    this.zones.update(this.distance, this.speed, eff);
    this.player.update(eff, this.keys);
    this.obstacles.update(eff, this.speed, this.distance, zi);
    this.collectibles.update(eff, this.speed, this.distance, this.player);
    this.particles.update(eff);

    // Trail particles
    if (Math.random() < 0.38) {
      this.particles.addTrail(
        this.player.x + (this.player.sliding ? 14 : 2),
        this.player.y + this.player.h * 0.62,
        this.zones.currentZone.trailColor
      );
    }

    // Obstacle collision
    if (this.player.stunned <= 0 && !this.player.shielded && !this.player.ghosted) {
      for (const o of this.obstacles.obstacles) {
        if (this.player.collidesWith(o)) { this._hit(o); break; }
      }
    }

    // Collectible collision
    for (const c of this.collectibles.collectibles) {
      if (!c.collected && this.player.collidesWith(c)) {
        c.collected = true;
        if (c.type === 'orb') {
          this.collectibles.orbsCollected++;
          this._totalOrbs++;
          // Build combo
          this.orbStreak++;
          this._comboTimer  = 180; // ~3 seconds
          this.comboMult    = Math.min(4, 1 + Math.floor(this.orbStreak / 5));
          if (this.comboMult > this._bestCombo) this._bestCombo = this.comboMult;
          const pts = 15 * this.comboMult;
          this._orbScore += pts;
          this.particles.addCollect(c.x, c.y, '#00ffff');
          const floatColor = this.comboMult >= 4 ? '#ff4400' : this.comboMult >= 3 ? '#ff9900' : this.comboMult >= 2 ? '#ffff00' : '#00ffff';
          this._addFloat(c.x, c.y - 10, `+${pts}`, floatColor);
          this._play('collect');
        } else {
          this.player.applyPowerup(c.type);
          this.particles.addCollect(c.x, c.y, c.color);
          this._addFloat(c.x, c.y - 10, c.label || c.type.toUpperCase(), c.color);
          this._play('collect');
        }
      }
    }

    this.score = Math.floor(this.distance * 8) + this._orbScore;
  }

  _hit(obs) {
    obs._hit = true;
    this.particles.addExplosion(this.player.x + this.player.w / 2, this.player.y + this.player.h / 2);
    this._play('hit');
    this._shake(10);
    // Break combo
    if (this.orbStreak > 0) {
      this._addFloat(this.player.x + 18, this.player.y - 10, 'COMBO LOST', '#ff4444');
    }
    this.orbStreak   = 0;
    this.comboMult   = 1;
    this._comboTimer = 0;

    this.player.health--;
    if (this.player.health <= 0) {
      this.state = ST.GAMEOVER;
      this.ui.saveHighScore(this.score);
      try { this._bgm.pause(); this._bgm.currentTime = 0; } catch (_) {}
    } else {
      this.player.stunned = 90;
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (this.state === ST.MENU) { this.ui.renderMenu(ctx); return; }

    // Screen shake
    let shaking = false;
    if (this._shakeAmt > 0) {
      shaking = true;
      ctx.save();
      ctx.translate(
        (Math.random() - 0.5) * this._shakeAmt,
        (Math.random() - 0.5) * this._shakeAmt
      );
    }

    this.zones.render(ctx);
    this.collectibles.render(ctx);
    this.particles.render(ctx);
    this.obstacles.render(ctx);
    this.player.render(ctx, this.zones.currentZone.themeColor);

    // Speed lines overlay during boost
    if (this.player.powerups.speed > 0) this._renderSpeedLines(ctx);

    // Ghost overlay
    if (this.player.powerups.ghost > 0) this._renderGhostOverlay(ctx);

    if (shaking) ctx.restore();

    // HUD (never shakes)
    this.ui.renderHUD(ctx, this.score, this.distance, this.player, this._lastZone, this.comboMult, this.orbStreak);

    // Floating score texts
    this._renderFloats(ctx);

    // Banners
    if (this._bannerA > 0)
      this.ui.renderZoneBanner(ctx, this.zones.currentZone.name, this.zones.currentZone.themeColor, Math.min(1, this._bannerA));
    if (this._milestoneA > 0)
      this.ui.renderMilestoneBanner(ctx, this._milestoneName, Math.min(1, this._milestoneA));

    if (this.state === ST.PAUSED)   this.ui.renderPause(ctx);
    if (this.state === ST.GAMEOVER) this.ui.renderGameOver(ctx, this.score, this.distance, this._totalOrbs, this._bestCombo, this._lastZone);
  }

  _renderSpeedLines(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#ffff44';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) {
      const angle = Math.PI + (Math.random() - 0.5) * 1.2;
      const r1    = 70 + Math.random() * 100;
      const r2    = r1 + 40 + Math.random() * 80;
      const ox    = this.player.x + this.player.w * 0.5;
      const oy    = this.player.y + this.player.h * 0.4;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(angle) * r1, oy + Math.sin(angle) * r1);
      ctx.lineTo(ox + Math.cos(angle) * r2, oy + Math.sin(angle) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderGhostOverlay(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#aaffcc';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }

  _renderFloats(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    for (const f of this._floats) {
      const t = f.life / f.maxLife;
      ctx.globalAlpha = Math.min(1, t * 2);  // fade out in second half
      ctx.fillStyle   = f.color;
      ctx.shadowBlur  = 8;
      ctx.shadowColor = f.color;
      ctx.font = 'bold 13px Courier New';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
}

document.addEventListener('DOMContentLoaded', () => new Game());
