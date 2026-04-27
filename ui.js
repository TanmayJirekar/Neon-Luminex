// ─── All UI screens and HUD ───────────────────────────────────────────────────
import { CANVAS_W, CANVAS_H, ZONES } from './constants.js';

export class UIManager {
  constructor() {
    this._t          = 0;
    this._scanOff    = 0;
    this._glitchTimer = 0;
    this._glitchOn   = false;
    this._glitchX    = 0;
    this._glitchY    = 0;
    this.highScore   = parseInt(localStorage.getItem('nlr_hs') || '0');
    this._comboFlash = 0;
    this._prevCombo  = 1;
  }

  update(dt) {
    this._t       += dt;
    this._scanOff  = (this._scanOff + dt * 0.45) % 4;

    // Occasional glitch burst
    this._glitchTimer += dt;
    if (this._glitchTimer > 90 + Math.random() * 160) {
      this._glitchTimer = 0;
      this._glitchOn = true;
      this._glitchX  = (Math.random() - 0.5) * 10;
      this._glitchY  = (Math.random() - 0.5) * 4;
      setTimeout(() => { this._glitchOn = false; }, 70 + Math.random() * 60);
    }
    if (this._comboFlash > 0) this._comboFlash -= dt;
  }

  notifyCombo(mult) {
    if (mult > this._prevCombo) this._comboFlash = 22;
    this._prevCombo = mult;
  }

  saveHighScore(score) {
    if (score > this.highScore) {
      this.highScore = score;
      localStorage.setItem('nlr_hs', score);
      return true;
    }
    return false;
  }

  // ── Menu ──────────────────────────────────────────────────────────────────
  renderMenu(ctx) {
    const g = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    g.addColorStop(0, '#030315'); g.addColorStop(1, '#0a0830');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    this._grid(ctx, '#00ffff', 0.07);

    // Animated cityscape silhouette
    this._drawMenuCityscape(ctx);

    ctx.save();
    ctx.textAlign = 'center';
    const p = 0.7 + Math.sin(this._t * 0.05) * 0.3;

    // Title with glitch
    ctx.font = 'bold 62px Courier New';
    if (this._glitchOn) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ff0000';
      ctx.fillText('NEON', CANVAS_W / 2 + this._glitchX + 3, 130 + this._glitchY);
      ctx.fillStyle = '#0000ff';
      ctx.fillText('NEON', CANVAS_W / 2 - this._glitchX - 2, 130 - this._glitchY);
      ctx.restore();
    }
    ctx.shadowBlur = 28 * p; ctx.shadowColor = '#ff00ff'; ctx.fillStyle = '#ff00ff';
    ctx.fillText('NEON', CANVAS_W / 2, 130);

    ctx.font = 'bold 52px Courier New';
    if (this._glitchOn) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#ff3300';
      ctx.fillText('LIGHT RUNNER', CANVAS_W / 2 + this._glitchX, 192 - this._glitchY);
      ctx.restore();
    }
    ctx.shadowColor = '#00ffff'; ctx.fillStyle = '#00ffff'; ctx.shadowBlur = 24 * p;
    ctx.fillText('LIGHT RUNNER', CANVAS_W / 2, 192);

    ctx.font = '13px Courier New';
    ctx.fillStyle = '#9966ff'; ctx.shadowBlur = 8; ctx.shadowColor = '#9966ff';
    ctx.fillText('— CYBERPUNK ENDLESS RUNNER —', CANVAS_W / 2, 218);

    // Play button pulse
    const bp = 0.8 + Math.sin(this._t * 0.09) * 0.2;
    ctx.shadowBlur = 18 * bp; ctx.shadowColor = '#00ffff';
    ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 2;
    ctx.fillStyle = `rgba(0,255,255,${0.09 * bp})`;
    ctx.fillRect(CANVAS_W / 2 - 115, 248, 230, 52);
    ctx.strokeRect(CANVAS_W / 2 - 115, 248, 230, 52);
    ctx.font = 'bold 17px Courier New'; ctx.fillStyle = '#00ffff';
    ctx.fillText('▶  SPACE / TAP TO PLAY', CANVAS_W / 2, 281);

    // Controls
    ctx.font = '11px Courier New'; ctx.fillStyle = '#445566'; ctx.shadowBlur = 0;
    ctx.fillText('SPACE/↑ JUMP  •  S/↓ SLIDE  •  A/D DRIFT  •  P PAUSE', CANVAS_W / 2, 335);

    // 5 zones strip
    ctx.font = '9px Courier New';
    ctx.fillStyle = '#334455'; ctx.shadowBlur = 0;
    ctx.fillText('— 5 ZONES —', CANVAS_W / 2, 355);
    const zColors = ['#00ffff', '#ff00aa', '#ffaa00', '#ff0055', '#00ff88'];
    const zLabels = ['NEON\nCITY', 'CYBER\nTUNNEL', 'SKY\nBRIDGE', 'VOID\nREALM', 'DATA\nSTREAM'];
    const zDists  = ['0m', '500m', '1000m', '1500m', '2000m'];
    for (let i = 0; i < 5; i++) {
      const px = CANVAS_W / 2 - 310 + i * 155;
      ctx.font = 'bold 10px Courier New';
      ctx.fillStyle = zColors[i]; ctx.shadowBlur = 5; ctx.shadowColor = zColors[i];
      const lines = zLabels[i].split('\n');
      lines.forEach((l, li) => ctx.fillText(l, px, 370 + li * 12));
      ctx.font = '9px Courier New'; ctx.fillStyle = '#334455'; ctx.shadowBlur = 0;
      ctx.fillText(zDists[i], px, 395);
    }

    ctx.font = 'bold 13px Courier New';
    ctx.fillStyle = '#ffaa00'; ctx.shadowBlur = 9; ctx.shadowColor = '#ffaa00';
    ctx.fillText(`HIGH SCORE: ${this.highScore}`, CANVAS_W / 2, 420);

    ctx.restore();
    this._scanlines(ctx);
  }

  _drawMenuCityscape(ctx) {
    const t = this._t * 0.25;
    ctx.save();
    const buildings = [
      [15,  200, 58, 200], [92,  155, 42, 245], [158, 175, 33, 225], [210, 135, 52, 265],
      [288, 165, 38, 235], [352, 145, 68, 255], [445, 118, 48, 282], [518, 158, 38, 242],
      [585, 128, 62, 272], [668, 152, 42, 248], [730, 142, 54, 258],
    ];
    for (const [bx, by, bw, bh] of buildings) {
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = '#00ffff';
      ctx.fillRect(bx, by, bw, bh);
      // Windows
      for (let wy = by + 10; wy < by + bh - 10; wy += 18) {
        for (let wx = bx + 5; wx < bx + bw - 5; wx += 13) {
          const on = Math.sin(wx * 0.1 + wy * 0.07 + t) > 0.25;
          if (on) {
            ctx.globalAlpha = 0.12 + Math.sin(wx * 0.3 + t) * 0.04;
            ctx.fillRect(wx, wy, 7, 9);
          }
        }
      }
    }
    ctx.restore();
  }

  // ── HUD ───────────────────────────────────────────────────────────────────
  renderHUD(ctx, score, distance, player, zoneId, comboMult, orbStreak) {
    const z = ZONES[Math.min(zoneId, ZONES.length - 1)] || ZONES[0];
    ctx.save();

    // Score / distance (top-left)
    ctx.font = 'bold 16px Courier New'; ctx.textAlign = 'left';
    ctx.shadowBlur = 8; ctx.shadowColor = z.themeColor; ctx.fillStyle = z.themeColor;
    ctx.fillText(`SCORE: ${score}`, 12, 28);
    ctx.fillText(`DIST:  ${Math.floor(distance)}m`, 12, 48);

    // Zone name (top-right)
    ctx.textAlign = 'right'; ctx.font = 'bold 13px Courier New';
    ctx.fillStyle = z.accentColor; ctx.shadowColor = z.accentColor;
    ctx.fillText(z.name, CANVAS_W - 12, 28);

    // Powerup label (top-right second line)
    let speedLabel = 'NORMAL', speedColor = '#446688';
    if (player.powerups.speed  > 0) { speedLabel = '⚡ BOOST'; speedColor = '#ffff00'; }
    if (player.powerups.ghost  > 0) { speedLabel = '👻 GHOST'; speedColor = '#aaffcc'; }
    if (player.powerups.shield > 0) { speedLabel = '🛡 SHIELD'; speedColor = '#00ffff'; }
    ctx.font = '11px Courier New'; ctx.fillStyle = speedColor;
    ctx.shadowBlur = speedLabel !== 'NORMAL' ? 8 : 0; ctx.shadowColor = speedColor;
    ctx.fillText(speedLabel, CANVAS_W - 12, 46);

    // Hearts (top-center)
    ctx.textAlign = 'center'; ctx.font = '20px serif';
    for (let i = 0; i < player.maxHealth; i++) {
      ctx.fillStyle = i < player.health ? '#ff3366' : '#330011';
      ctx.shadowBlur = i < player.health ? 10 : 0; ctx.shadowColor = '#ff3366';
      ctx.fillText('♥', CANVAS_W / 2 - (player.maxHealth - 1) * 13 + i * 26, 30);
    }

    // Combo multiplier display
    if (comboMult > 1) {
      this.notifyCombo(comboMult);
      const scale = this._comboFlash > 0 ? 1.25 : 1.0;
      const cc = comboMult >= 4 ? '#ff4400' : comboMult >= 3 ? '#ff9900' : '#ffff00';
      ctx.textAlign = 'center';
      ctx.font = `bold ${Math.round(18 * scale)}px Courier New`;
      ctx.fillStyle = cc; ctx.shadowBlur = 16; ctx.shadowColor = cc;
      ctx.fillText(`x${comboMult} COMBO`, CANVAS_W / 2, 55);
      ctx.font = '9px Courier New'; ctx.shadowBlur = 4;
      ctx.fillStyle = cc + 'cc';
      ctx.fillText(`streak ${orbStreak}`, CANVAS_W / 2, 68);
    }

    // Power-up timer bars (bottom-left)
    const active = Object.entries(player.powerups).filter(([, v]) => v > 0);
    if (active.length) {
      ctx.textAlign = 'left';
      let px = 12;
      for (const [type, timer] of active) {
        const cMap = { speed: '#ffff00', shield: '#00ffff', slow: '#bb88ff', magnet: '#ff88cc', ghost: '#aaffcc' };
        const c = cMap[type] || '#fff';
        const bw = 62, filled = (timer / 360) * bw;
        ctx.fillStyle = '#111'; ctx.shadowBlur = 0; ctx.fillRect(px, CANVAS_H - 26, bw, 9);
        ctx.fillStyle = c; ctx.shadowBlur = 6; ctx.shadowColor = c;
        ctx.fillRect(px, CANVAS_H - 26, filled, 9);
        ctx.font = '8px Courier New'; ctx.fillStyle = c;
        ctx.fillText(type.toUpperCase(), px, CANVAS_H - 30);
        px += bw + 7;
      }
    }
    ctx.restore();
  }

  // ── Pause ─────────────────────────────────────────────────────────────────
  renderPause(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,18,0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 50px Courier New';
    ctx.shadowBlur = 24; ctx.shadowColor = '#00ffff'; ctx.fillStyle = '#00ffff';
    ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2 - 16);
    ctx.font = '15px Courier New'; ctx.fillStyle = '#6688aa'; ctx.shadowBlur = 0;
    ctx.fillText('PRESS P OR ESC TO RESUME', CANVAS_W / 2, CANVAS_H / 2 + 22);
    ctx.restore();
  }

  // ── Game Over ─────────────────────────────────────────────────────────────
  renderGameOver(ctx, score, distance, totalOrbs, bestCombo, zoneId) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,12,0.9)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    this._grid(ctx, '#ff0066', 0.05);
    ctx.textAlign = 'center';

    // Title
    ctx.font = 'bold 54px Courier New';
    ctx.shadowBlur = 28; ctx.shadowColor = '#ff0066'; ctx.fillStyle = '#ff0066';
    ctx.fillText('GAME OVER', CANVAS_W / 2, 110);

    // Score
    ctx.font = 'bold 24px Courier New';
    ctx.shadowBlur = 14; ctx.shadowColor = '#00ffff'; ctx.fillStyle = '#00ffff';
    ctx.fillText(`SCORE: ${score}`, CANVAS_W / 2, 152);

    // Performance grade (top-right corner of panel)
    const grade = this._calcGrade(score, distance);
    ctx.font = 'bold 44px Courier New';
    ctx.fillStyle = grade.color; ctx.shadowBlur = 22; ctx.shadowColor = grade.color;
    ctx.fillText(grade.letter, CANVAS_W - 65, 148);
    ctx.font = '9px Courier New'; ctx.shadowBlur = 6;
    ctx.fillText(grade.label, CANVAS_W - 65, 162);

    // Stats strip
    const z = ZONES[Math.min(zoneId, ZONES.length - 1)];
    const stats = [
      { label: 'DISTANCE',   val: `${Math.floor(distance)}m`, color: '#9966ff' },
      { label: 'ORBS',       val: `${totalOrbs}`,              color: '#00ffff' },
      { label: 'MAX COMBO',  val: `x${bestCombo}`,             color: '#ffff00' },
      { label: 'ZONE',       val: z.name,                      color: z.themeColor },
    ];
    const sw = CANVAS_W / stats.length;
    // Separator line
    ctx.strokeStyle = '#222244'; ctx.lineWidth = 1; ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.moveTo(20, 170); ctx.lineTo(CANVAS_W - 20, 170); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, 218); ctx.lineTo(CANVAS_W - 20, 218); ctx.stroke();
    for (let i = 0; i < stats.length; i++) {
      const sx = sw * i + sw / 2;
      ctx.font = '9px Courier New'; ctx.fillStyle = '#445566'; ctx.shadowBlur = 0;
      ctx.fillText(stats[i].label, sx, 183);
      ctx.font = 'bold 13px Courier New'; ctx.fillStyle = stats[i].color;
      ctx.shadowBlur = 6; ctx.shadowColor = stats[i].color;
      ctx.fillText(stats[i].val, sx, 202);
    }

    // High score
    const isNew = score > this.highScore;
    ctx.font = isNew ? 'bold 16px Courier New' : 'bold 13px Courier New';
    ctx.fillStyle = '#ffaa00'; ctx.shadowBlur = 12; ctx.shadowColor = '#ffaa00';
    if (isNew) {
      const flash = 0.7 + Math.sin(this._t * 0.22) * 0.3;
      ctx.globalAlpha = flash;
      ctx.fillText(`★ NEW HIGH SCORE: ${score} ★`, CANVAS_W / 2, 237);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillText(`BEST: ${this.highScore}`, CANVAS_W / 2, 237);
    }

    // Retry button
    const bp = 0.8 + Math.sin(this._t * 0.09) * 0.2;
    ctx.shadowBlur = 16 * bp; ctx.shadowColor = '#ff00ff';
    ctx.strokeStyle = '#ff00ff'; ctx.lineWidth = 2;
    ctx.fillStyle = `rgba(255,0,255,${0.09 * bp})`;
    ctx.fillRect(CANVAS_W / 2 - 120, 252, 240, 52);
    ctx.strokeRect(CANVAS_W / 2 - 120, 252, 240, 52);
    ctx.font = 'bold 17px Courier New'; ctx.fillStyle = '#ff00ff';
    ctx.shadowBlur = 12;
    ctx.fillText('↺  SPACE / TAP TO RETRY', CANVAS_W / 2, 285);

    // Tip based on performance
    ctx.font = '11px Courier New'; ctx.fillStyle = '#334455'; ctx.shadowBlur = 0;
    const tips = [
      distance < 200  ? 'TIP: Stay left to react faster to obstacles' : null,
      bestCombo < 2   ? 'TIP: Collect orbs in streaks for combo bonuses!' : null,
      distance >= 500 ? `ZONE ${Math.min(4, Math.floor(distance / 500) + 1) + 1} awaits at ${Math.min(4, Math.floor(distance / 500) + 1) * 500}m` : null,
    ].filter(Boolean);
    if (tips.length) ctx.fillText(tips[0], CANVAS_W / 2, 326);
    ctx.restore();
    this._scanlines(ctx);
  }

  _calcGrade(score, dist) {
    if (dist >= 2000 || score >= 30000) return { letter: 'S', color: '#ffff00', label: 'LEGEND' };
    if (dist >= 1500 || score >= 20000) return { letter: 'A', color: '#00ffcc', label: 'ELITE'  };
    if (dist >= 1000 || score >= 12000) return { letter: 'B', color: '#00aaff', label: 'RUNNER' };
    if (dist >= 500  || score >= 6000)  return { letter: 'C', color: '#ff9900', label: 'ROOKIE' };
    return                                     { letter: 'D', color: '#ff4444', label: 'NOVICE' };
  }

  // ── Zone banner ───────────────────────────────────────────────────────────
  renderZoneBanner(ctx, name, color, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, alpha);
    // Backdrop
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, CANVAS_H / 2 - 46, CANVAS_W, 72);
    // Border lines
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.shadowBlur = 10; ctx.shadowColor = color;
    ctx.beginPath(); ctx.moveTo(0, CANVAS_H / 2 - 46); ctx.lineTo(CANVAS_W, CANVAS_H / 2 - 46); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, CANVAS_H / 2 + 26); ctx.lineTo(CANVAS_W, CANVAS_H / 2 + 26); ctx.stroke();
    ctx.font = 'bold 34px Courier New'; ctx.shadowBlur = 22; ctx.shadowColor = color; ctx.fillStyle = color;
    ctx.fillText(`— ${name} —`, CANVAS_W / 2, CANVAS_H / 2 - 8);
    ctx.font = '12px Courier New'; ctx.fillStyle = color; ctx.shadowBlur = 8;
    ctx.fillText('NEW ZONE UNLOCKED', CANVAS_W / 2, CANVAS_H / 2 + 16);
    ctx.restore();
  }

  // ── Milestone banner ──────────────────────────────────────────────────────
  renderMilestoneBanner(ctx, name, alpha) {
    if (alpha <= 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.font = 'bold 16px Courier New';
    ctx.shadowBlur = 14; ctx.shadowColor = '#ffff00'; ctx.fillStyle = '#ffff00';
    ctx.fillText(`✦ ${name} ✦`, CANVAS_W / 2, 88);
    ctx.restore();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  _grid(ctx, color, alpha) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1;
    for (let x = 0; x < CANVAS_W; x += 50) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke(); }
    for (let y = 0; y < CANVAS_H; y += 50) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke(); }
    ctx.restore();
  }

  _scanlines(ctx) {
    ctx.save(); ctx.globalAlpha = 0.04; ctx.fillStyle = '#000';
    for (let y = 0; y < CANVAS_H; y += 3) ctx.fillRect(0, y + this._scanOff, CANVAS_W, 1.5);
    ctx.restore();
  }
}
