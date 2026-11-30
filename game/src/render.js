// Everything the eye sees: the meadow, the pond and the trees, the survivor and
// the wolves, firelight and night, rain and fireflies, and the HUD in the same
// hand-drawn art — health and hunger, the inventory strip, the clock dial, the
// crafting menu, and the title, victory and game-over screens.

import { VIEW, WORLD, PALETTE, FONT, RECIPES, LIGHT, DUSK_AT, DAWN_AT } from './config.js';
import { clamp, smoothstep } from './random.js';
import { darkness, dayFraction, clockLabel, dialAngle, isNight } from './daynight.js';
import { canAfford, ITEM_COLORS, ITEM_LABELS } from './craft.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WON = 'won';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grassColor(state) {
  const t = dayFraction(state);
  if (t < 0.42) return PALETTE.grassDay;
  if (t < DUSK_AT) return PALETTE.grassDusk;
  if (t < DAWN_AT) return PALETTE.grassNight;
  return PALETTE.grassDawn;
}

function skyColor(state) {
  const t = dayFraction(state);
  if (t < 0.42) return '#8fc3e8';
  if (t < DUSK_AT) return '#e8a06b';
  if (t < DAWN_AT) return '#0d1530';
  return '#c9a06b';
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function camera(state) {
    const p = state.player;
    return {
      x: clamp(p.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
      y: clamp(p.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
    };
  }

  function drawGround(state, cam) {
    ctx.fillStyle = grassColor(state);
    ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
    for (const patch of state.patches) {
      if (patch.x + patch.r < cam.x || patch.x - patch.r > cam.x + VIEW.width) continue;
      if (patch.y + patch.r < cam.y || patch.y - patch.r > cam.y + VIEW.height) continue;
      ctx.fillStyle = patch.shade;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(patch.x, patch.y, patch.r, patch.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The pond, ringed with sand.
    const pond = state.pond;
    ctx.fillStyle = '#c9b078';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx + 14, pond.ry + 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNight(state) ? PALETTE.pondNight : PALETTE.pond;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(pond.x - 20, pond.y - 10, pond.rx * 0.55, pond.ry * 0.4, 0, Math.PI * 1.1, Math.PI * 1.6);
    ctx.stroke();
    for (const f of state.flowers) {
      if (f.x < cam.x || f.x > cam.x + VIEW.width || f.y < cam.y || f.y > cam.y + VIEW.height) continue;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTree(ctx, node, dark) {
    const sway = Math.sin(node.sway + performance.now() / 1400) * 2;
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(node.x - 5, node.y - 8, 10, 26);
    ctx.fillStyle = dark ? PALETTE.treeLeafDark : PALETTE.treeLeaf;
    ctx.beginPath();
    ctx.arc(node.x + sway, node.y - 26, 30, 0, Math.PI * 2);
    ctx.arc(node.x - 18 + sway, node.y - 10, 20, 0, Math.PI * 2);
    ctx.arc(node.x + 18 + sway, node.y - 10, 20, 0, Math.PI * 2);
    ctx.fill();
    if (node.amount <= 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(node.x, node.y - 26, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawRock(ctx, node) {
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.ellipse(node.x, node.y + 4, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.ellipse(node.x - 3, node.y, 22, 15, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(node.x - 8, node.y - 5, 9, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBush(ctx, node, dark) {
    ctx.fillStyle = dark ? '#2c5a2e' : '#3f7d38';
    ctx.beginPath();
    ctx.arc(node.x - 14, node.y, 15, 0, Math.PI * 2);
    ctx.arc(node.x + 14, node.y, 15, 0, Math.PI * 2);
    ctx.arc(node.x, node.y - 10, 17, 0, Math.PI * 2);
    ctx.fill();
    if (node.amount > 0) {
      ctx.fillStyle = PALETTE.berry;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + 0.6;
        ctx.beginPath();
        ctx.arc(node.x + Math.cos(a) * 13, node.y - 6 + Math.sin(a) * 9, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawHerb(ctx, node) {
    ctx.strokeStyle = PALETTE.herb;
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(node.x + i * 8, node.y + 4);
      ctx.quadraticCurveTo(node.x + i * 8 + 4, node.y - 10, node.x + i * 8 + 8, node.y - 18);
      ctx.stroke();
    }
  }

  function drawBuilding(ctx, b, dark) {
    if (b.kind === 'campfire' || b.kind === 'signal') {
      const big = b.kind === 'signal';
      const flame = 1 + Math.sin(b.flame * 9) * 0.12;
      ctx.fillStyle = '#6b6b72';
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * 16, b.y + Math.sin(a) * 10, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(b.x - 14, b.y - 4, 28, 6);
      ctx.fillRect(b.x - 14, b.y + 2, 28, 5);
      if (b.lit) {
        const h = (big ? 46 : 30) * flame;
        ctx.fillStyle = PALETTE.fireOuter;
        ctx.beginPath();
        ctx.moveTo(b.x - 12, b.y);
        ctx.quadraticCurveTo(b.x - 8, b.y - h, b.x, b.y - h * 1.25);
        ctx.quadraticCurveTo(b.x + 8, b.y - h, b.x + 12, b.y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.fireCore;
        ctx.beginPath();
        ctx.moveTo(b.x - 6, b.y);
        ctx.quadraticCurveTo(b.x - 4, b.y - h * 0.6, b.x, b.y - h * 0.8);
        ctx.quadraticCurveTo(b.x + 4, b.y - h * 0.6, b.x + 6, b.y);
        ctx.closePath();
        ctx.fill();
      }
      if (big) {
        ctx.fillStyle = PALETTE.text;
        ctx.font = 'bold 15px ' + FONT;
        ctx.textAlign = 'center';
        ctx.fillText('SIGNAL FIRE', b.x, b.y - 62);
      }
    } else if (b.kind === 'wall') {
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(b.x + i * 18, b.y + 16);
        ctx.lineTo(b.x + i * 18 + 6, b.y - 22);
        ctx.stroke();
      }
      ctx.strokeStyle = '#5d3d22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(b.x - 24, b.y + 2);
      ctx.lineTo(b.x + 24, b.y + 2);
      ctx.stroke();
      if (b.health < b.maxHealth) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(b.x - 22, b.y - 34, 44, 6);
        ctx.fillStyle = PALETTE.danger;
        ctx.fillRect(b.x - 22, b.y - 34, 44 * (b.health / b.maxHealth), 6);
      }
    }
  }

  function drawWolf(ctx, wolf, dark, playerX) {
    const body = wolf.flash > 0 ? '#c9c9c9' : dark ? '#4a4d57' : '#6b6f7a';
    ctx.save();
    ctx.translate(wolf.x, wolf.y);
    const faceLeft = wolf.x > playerX;
    ctx.scale(faceLeft ? -1 : 1, 1);
    // Body, head, ears, tail.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-24, -4, 12, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(20, -8, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -16);
    ctx.lineTo(17, -26);
    ctx.lineTo(21, -16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(22, -17);
    ctx.lineTo(26, -26);
    ctx.lineTo(29, -16);
    ctx.closePath();
    ctx.fill();
    // Legs, mid-stride.
    ctx.strokeStyle = body;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const stride = Math.sin(wolf.howl * 6 + performance.now() / 90) * 6;
    for (const [lx, off] of [[-14, stride], [-6, -stride], [8, -stride], [16, stride]]) {
      ctx.beginPath();
      ctx.moveTo(lx, 8);
      ctx.lineTo(lx + off, 18);
      ctx.stroke();
    }
    // Eyes: they glow at night, and always read as a threat.
    ctx.fillStyle = dark ? PALETTE.wolfEye : '#3a2c14';
    ctx.beginPath();
    ctx.arc(24, -10, 2.6, 0, Math.PI * 2);
    ctx.arc(16, -10, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (dark) {
      ctx.fillStyle = 'rgba(255, 210, 63, 0.35)';
      ctx.beginPath();
      ctx.arc(24, -10, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer(ctx, p, dark) {
    const bob = p.moving ? Math.sin(performance.now() / 110) * 3 : 0;
    ctx.save();
    ctx.translate(p.x, p.y + bob * 0.3);
    if (p.hurtFlash > 0 && Math.floor(p.hurtFlash * 12) % 2 === 0) ctx.globalAlpha = 0.55;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 16, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak.
    ctx.fillStyle = PALETTE.playerCloak;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(14, -6, 13, 14);
    ctx.lineTo(-13, 14);
    ctx.quadraticCurveTo(-14, -6, 0, -20);
    ctx.closePath();
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = PALETTE.playerHood;
    ctx.beginPath();
    ctx.arc(0, -16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerSkin;
    ctx.beginPath();
    ctx.arc(Math.cos(p.facing) * 3, -15 + Math.sin(p.facing) * 2, 7, 0, Math.PI * 2);
    ctx.fill();
    // Torch glow in hand.
    if (p.hasTorch) {
      ctx.strokeStyle = '#6b4a26';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(12, 2);
      ctx.lineTo(18, -8);
      ctx.stroke();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(19, -11, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Spear over the shoulder.
    if (p.hasSpear) {
      ctx.strokeStyle = '#8a6b4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, 10);
      ctx.lineTo(10, -24);
      ctx.stroke();
      ctx.fillStyle = '#c9c9c9';
      ctx.beginPath();
      ctx.moveTo(10, -24);
      ctx.lineTo(15, -30);
      ctx.lineTo(13, -20);
      ctx.closePath();
      ctx.fill();
    }
    // Swing arc.
    if (p.swing > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 52, p.swingAngle - 0.9, p.swingAngle + 0.9);
      ctx.stroke();
    }
    ctx.restore();
    // Gather progress ring.
    if (p.gather) {
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 34, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.good;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 34, 14, -Math.PI / 2, -Math.PI / 2 + p.gather.progress * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawNight(state, cam) {
    const dark = darkness(state);
    if (dark <= 0.02) return;
    // Already inside the camera-translated context: draw in world coordinates.
    ctx.fillStyle = `rgba(10, 16, 46, ${dark * 0.62})`;
    ctx.fillRect(cam.x, cam.y, VIEW.width, VIEW.height);
    // Firelight and torchlight punch holes in the dark.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lights = [];
    for (const b of state.buildings) {
      if ((b.kind === 'campfire' || b.kind === 'signal') && b.lit) lights.push({ x: b.x, y: b.y, r: b.kind === 'signal' ? LIGHT.campfire * 1.5 : LIGHT.campfire });
    }
    if (state.player.hasTorch) lights.push({ x: state.player.x, y: state.player.y, r: LIGHT.torch });
    lights.push({ x: state.player.x, y: state.player.y, r: LIGHT.ember });
    for (const l of lights) {
      const g = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, l.r);
      g.addColorStop(0, 'rgba(255, 176, 66, 0.55)');
      g.addColorStop(0.5, 'rgba(255, 140, 50, 0.22)');
      g.addColorStop(1, 'rgba(255, 140, 50, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWeather(state, cam) {
    const dark = darkness(state);
    // Clouds drift over the meadow, darker as night falls.
    ctx.fillStyle = dark > 0.5 ? 'rgba(180,190,210,0.10)' : 'rgba(255,255,255,0.55)';
    for (const c of state.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 90 * c.scale, 26 * c.scale, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 50 * c.scale, c.y + 8, 60 * c.scale, 20 * c.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rain, when it comes.
    if (state.rain > 0.05) {
      ctx.strokeStyle = `rgba(180, 200, 220, ${0.35 * state.rain})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 40; i += 1) {
        const rx = cam.x + ((i * 173 + state.elapsed * 500) % (VIEW.width + 40)) - 20;
        const ry = cam.y + ((i * 97 + state.elapsed * 900) % (VIEW.height + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 18);
        ctx.stroke();
      }
    }
    // Fireflies after dark.
    if (dark > 0.4) {
      for (const f of state.fireflies) {
        const a = (Math.sin(f.phase) * 0.5 + 0.5) * 0.8 * (dark - 0.3);
        ctx.fillStyle = `rgba(190, 255, 140, ${a})`;
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(f.phase * 0.7) * 12, f.y + Math.cos(f.phase * 0.5) * 10, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Fog at dawn.
    const t = dayFraction(state);
    if (t > DAWN_AT || t < 0.08) {
      const fog = t > DAWN_AT ? smoothstep(DAWN_AT, 1, t) : smoothstep(0.08, 0, t);
      ctx.fillStyle = `rgba(220, 225, 230, ${fog * 0.16})`;
      ctx.fillRect(cam.x, cam.y + VIEW.height * 0.55, VIEW.width, VIEW.height * 0.45);
    }
  }

  function bar(ctx, x, y, w, h, frac, fill, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x, y, w, h, 5);
    ctx.fill();
    ctx.fillStyle = fill;
    if (frac > 0.01) {
      roundRect(ctx, x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4, 4);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 8, y + h - 6);
  }

  function drawHud(state, best) {
    const p = state.player;
    // Top-left: health and hunger.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 14, 12, 268, 78, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    bar(ctx, 26, 22, 244, 20, p.health / 100, p.health < 30 ? PALETTE.danger : '#c94f4f', `♥ ${Math.ceil(p.health)}`);
    bar(ctx, 26, 50, 244, 20, p.hunger / 100, p.hunger < 30 ? '#e8a13c' : '#d9a441', `🍖 ${Math.ceil(p.hunger)}`);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '12px ' + FONT;
    ctx.fillText('Q — eat berries', 26, 84);

    // Top-right: the day-night dial and score.
    const cx = VIEW.width - 62;
    const cy = 52;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, VIEW.width - 236, 12, 222, 78, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = skyColor(state);
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    const a = dialAngle(state);
    const sunX = Math.cos(a) * 18;
    const sunY = Math.sin(a) * 18;
    ctx.fillStyle = isNight(state) ? '#e8e4d0' : '#ffd23f';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(clockLabel(state), VIEW.width - 218, 34);
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Score ${state.score}  •  Best ${best}`, VIEW.width - 218, 56);
    ctx.fillText(
      `Nights ${state.nightsSurvived}/3  •  Wolves ${state.stats.wolvesSlain}`,
      VIEW.width - 218, 76,
    );

    // Bottom-left: the inventory strip.
    const items = ['wood', 'stone', 'berry', 'fibre', 'meat'];
    const iw = 58;
    const ix = 14;
    const iy = VIEW.height - 66;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, ix, iy, items.length * iw + 12, 52, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    items.forEach((item, i) => {
      const x = ix + 10 + i * iw;
      ctx.fillStyle = ITEM_COLORS[item];
      ctx.beginPath();
      ctx.arc(x + 12, iy + 18, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 16px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(String(state.inv[item]), x + 26, iy + 24);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      ctx.fillText(ITEM_LABELS[item], x, iy + 44);
    });

    // Bottom-right: crafting buttons (also keys 1-5).
    if (state.craftOpen) drawCraftMenu(state);
    else {
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, VIEW.width - 214, VIEW.height - 66, 200, 52, 10);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 14px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('C — Crafting  [1-5]', VIEW.width - 114, VIEW.height - 36);
    }

    // A message line, when the game has something to say.
    if (state.message && state.elapsed < state.messageUntil) {
      ctx.font = 'bold 15px ' + FONT;
      const w = ctx.measureText(state.message).width + 28;
      ctx.fillStyle = PALETTE.panel;
      roundRect(ctx, (VIEW.width - w) / 2, VIEW.height - 122, w, 32, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, VIEW.height - 100);
    }

    // Controls hint, first day only.
    if (state.day === 1 && state.elapsed < 14 && state.screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(20,24,18,0.7)';
      roundRect(ctx, 330, VIEW.height - 66, 560, 52, 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = '13px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('WASD move  •  E gather  •  Click a wolf to strike  •  Q eat  •  C craft  •  P pause', 610, VIEW.height - 36);
    }
  }

  /** The crafting menu, and where each button sits (for clicks). */
  function drawCraftMenu(state) {
    const w = 300;
    const h = 34 + RECIPES.length * 46;
    const x = VIEW.width - w - 14;
    const y = VIEW.height - h - 14;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Crafting  —  C to close', x + 14, y + 24);
    RECIPES.forEach((recipe, i) => {
      const by = y + 34 + i * 46;
      const afford = canAfford(state, recipe);
      ctx.fillStyle = afford ? 'rgba(127,176,105,0.18)' : 'rgba(0,0,0,0.3)';
      roundRect(ctx, x + 8, by, w - 16, 40, 7);
      ctx.fill();
      ctx.fillStyle = afford ? PALETTE.text : PALETTE.muted;
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillText(`[${recipe.key}] ${recipe.name}`, x + 18, by + 16);
      ctx.font = '12px ' + FONT;
      ctx.fillStyle = PALETTE.muted;
      const cost = Object.entries(recipe.cost)
        .map(([item, n]) => `${n} ${ITEM_LABELS[item].toLowerCase()}`)
        .join(' + ');
      ctx.fillText(`${cost}  —  ${recipe.hint}`, x + 18, by + 33);
    });
  }

  /** Screen-space rectangles of the clickable crafting buttons. */
  function craftButtonRects(state) {
    if (!state.craftOpen) return [];
    const w = 300;
    const h = 34 + RECIPES.length * 46;
    const x = VIEW.width - w - 14;
    const y = VIEW.height - h - 14;
    return RECIPES.map((recipe, i) => ({
      id: recipe.id,
      x: x + 8,
      y: y + 34 + i * 46,
      w: w - 16,
      h: 40,
    }));
  }

  /** The "open crafting" button rectangle when the menu is closed. */
  function craftOpenRect(state) {
    if (state.craftOpen) return null;
    return { x: VIEW.width - 214, y: VIEW.height - 66, w: 200, h: 52 };
  }

  function drawOverlay(state, screen, best) {
    if (screen === SCREEN_PLAY) return;
    ctx.fillStyle = 'rgba(10, 14, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 64px ' + FONT;
      ctx.fillText('EMBERFALL HOLLOW', VIEW.width / 2, 190);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '24px ' + FONT;
      ctx.fillText('A lone survivor. Three nights. One signal fire.', VIEW.width / 2, 240);
      ctx.font = '17px ' + FONT;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Gather wood, stone and berries by day. Build a campfire before dark.', VIEW.width / 2, 300);
      ctx.fillText('Wolves hunt at night — they fear firelight and fall to a spear.', VIEW.width / 2, 328);
      ctx.fillText('Survive 3 nights, then light the signal fire to win.', VIEW.width / 2, 356);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 20px ' + FONT;
      ctx.fillText('WASD move  •  E gather  •  Click to strike  •  Q eat  •  C craft', VIEW.width / 2, 420);
      ctx.fillStyle = '#ffb347';
      ctx.fillText('Press SPACE or click to begin', VIEW.width / 2, 480);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '14px ' + FONT;
      ctx.fillText(`Best score ${best}`, VIEW.width / 2, 520);
    } else if (screen === SCREEN_OVER) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 56px ' + FONT;
      ctx.fillText('THE HOLLOW KEEPS YOU', VIEW.width / 2, 260);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px ' + FONT;
      ctx.fillText(`You survived ${state.nightsSurvived} night${state.nightsSurvived === 1 ? '' : 's'}  •  Score ${state.score}`, VIEW.width / 2, 320);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '17px ' + FONT;
      ctx.fillText('Press R or click to try again', VIEW.width / 2, 380);
    } else if (screen === SCREEN_WON) {
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 56px ' + FONT;
      ctx.fillText('RESCUED AT DAWN', VIEW.width / 2, 240);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px ' + FONT;
      ctx.fillText(`Three nights survived — the signal fire brought help home.`, VIEW.width / 2, 300);
      ctx.fillText(`Score ${state.score}  •  Best ${best}`, VIEW.width / 2, 340);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '17px ' + FONT;
      ctx.fillText('Press R or click to play again', VIEW.width / 2, 400);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 48px ' + FONT;
      ctx.fillText('PAUSED', VIEW.width / 2, 320);
      ctx.font = '18px ' + FONT;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Press P or click to keep going', VIEW.width / 2, 370);
    }
  }

  /** Paint one frame: the world through the camera, then the HUD and overlays. */
  function draw(state, screen, best) {
    // Fit the 1280x720 view to the canvas.
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = skyColor(state);
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const cam = camera(state);
    const dark = darkness(state) > 0.5;

    ctx.save();
    ctx.translate(-cam.x, -cam.y);
    drawGround(state, cam);
    // Everything that stands in the meadow, drawn back to front by depth.
    const drawables = [];
    for (const node of state.nodes) drawables.push({ y: node.y, draw: () => {
      if (node.kind === 'tree') drawTree(ctx, node, dark);
      else if (node.kind === 'rock') drawRock(ctx, node);
      else if (node.kind === 'bush') drawBush(ctx, node, dark);
      else drawHerb(ctx, node);
    } });
    for (const b of state.buildings) drawables.push({ y: b.y, draw: () => drawBuilding(ctx, b, dark) });
    for (const drop of state.drops) drawables.push({ y: drop.y, draw: () => {
      ctx.fillStyle = '#d97b6c';
      ctx.beginPath();
      ctx.arc(drop.x, drop.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 11px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('meat', drop.x, drop.y - 12);
    } });
    for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, dark, state.player.x) });
    drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state.player, dark) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();
    drawWeather(state, cam);
    drawNight(state, cam);
    ctx.restore();

    // A red flash at the screen edge when the survivor is hurt.
    if (state.player.hurtFlash > 0) {
      ctx.fillStyle = `rgba(229, 83, 75, ${state.player.hurtFlash * 0.5})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    drawHud(state, best);
    drawOverlay(state, screen, best);
  }

  return { draw, camera, craftButtonRects, craftOpenRect };
}
