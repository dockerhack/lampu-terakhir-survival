// particles.js — rain on storm nights, embers at the campfire, moths
// around the lamp, dissolve wisps, and pickup sparkles. All drawn, none
// loaded: the whole game stays file-local.

export function makeParticles() {
  const list = [];
  const sys = {
    list,
    // A burst of golden sparkles where something was picked up.
    pickup(x, y) {
      for (let i = 0; i < 12; i++) {
        list.push({
          kind: 'spark', x, y,
          vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 80,
          life: 0.7, max: 0.7, size: 3 + Math.random() * 3,
        });
      }
    },
    // A pale wisp where a wraith dissolves.
    wisp(x, y) {
      list.push({
        kind: 'wisp', x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 40,
        life: 1.1, max: 1.1, size: 5 + Math.random() * 6,
      });
    },
    // One ember rising from the campfire.
    ember(x, y) {
      list.push({
        kind: 'ember', x: x + (Math.random() - 0.5) * 16, y,
        vx: (Math.random() - 0.5) * 14, vy: -34 - Math.random() * 26,
        life: 1.2, max: 1.2, size: 2 + Math.random() * 2,
      });
    },
    // One raindrop, spawned above the screen on storm nights.
    rainDrop() {
      list.push({
        kind: 'rain', x: Math.random() * 1320 - 20, y: -10,
        vx: -60, vy: 520 + Math.random() * 160,
        life: 1.6, max: 1.6, size: 1,
      });
    },
    // One moth circling the lamp at night.
    moth(x, y) {
      list.push({
        kind: 'moth', x, y,
        vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
        life: 2.5, max: 2.5, size: 2,
      });
    },
  };

  sys.update = function update(dt, S) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'moth') {
        // Moths orbit the lamp: drift back toward it.
        const dx = 640 - p.x;
        const dy = 132 - p.y;
        const d = Math.hypot(dx, dy) || 1;
        p.vx += (dx / d) * 30 * dt;
        p.vy += (dy / d) * 30 * dt;
      }
    }
    // Ambient embers from the campfire, always.
    if (Math.random() < dt * 6) sys.ember(540, 340);
    // Rain on storm nights.
    if (S.storm && S.isNight && Math.random() < dt * 90) sys.rainDrop();
    // Moths around the lamp at night.
    if (S.isNight && Math.random() < dt * 3) sys.moth(640 + (Math.random() - 0.5) * 120, 132 + (Math.random() - 0.5) * 60);
  };

  sys.draw = function draw(ctx) {
    for (const p of list) {
      const a = Math.max(0, p.life / p.max);
      if (p.kind === 'rain') {
        ctx.strokeStyle = `rgba(170, 200, 255, ${0.5 * a})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 4, p.y + 14);
        ctx.stroke();
      } else if (p.kind === 'ember') {
        ctx.fillStyle = `rgba(255, ${140 + Math.floor(60 * a)}, 40, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'wisp') {
        ctx.fillStyle = `rgba(190, 240, 225, ${0.8 * a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - a)), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'moth') {
        ctx.fillStyle = `rgba(230, 220, 180, ${0.9 * a})`;
        ctx.fillRect(p.x - p.size, p.y - 1, p.size * 2, 2);
      } else {
        ctx.fillStyle = `rgba(255, 215, 106, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  return sys;
}
