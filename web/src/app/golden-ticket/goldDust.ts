/**
 * Gold particles on a 2D canvas: slow dust while waiting, dust pulled into the
 * ticket while it charges, then a burst of tumbling foil when it opens.
 */
export interface GoldDust {
  setPull(on: boolean): void;
  burst(): void;
  destroy(): void;
}

interface Mote { x: number; y: number; vx: number; vy: number; r: number; phase: number }
interface Foil {
  x: number; y: number; vx: number; vy: number;
  w: number; h: number; rot: number; vr: number; flip: number; vf: number;
  age: number; life: number; color: string;
}

const FOIL = ["#ffe9a8", "#f2c14e", "#d4982a", "#a86f16", "#fff6d8", "#c1121f"];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** `getOrigin` returns the ticket centre in canvas CSS pixels. */
export function createGoldDust(
  canvas: HTMLCanvasElement,
  getOrigin: () => { x: number; y: number },
): GoldDust {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setPull() {}, burst() {}, destroy() {} };

  let w = 0;
  let h = 0;
  let raf = 0;
  let last = performance.now();
  let pull = false;
  let motes: Mote[] = [];
  let foils: Foil[] = [];

  const spawn = (): Mote => ({
    x: rand(0, w), y: rand(0, h), vx: rand(-6, 6), vy: rand(-14, -4),
    r: rand(0.5, 1.7), phase: rand(0, 6.28),
  });

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    motes = Array.from({ length: w < 640 ? 46 : 90 }, spawn);
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    ctx.clearRect(0, 0, w, h);
    const o = pull ? getOrigin() : null;

    ctx.fillStyle = "#f6cf73";
    for (const m of motes) {
      if (o) {
        const dx = o.x - m.x;
        const dy = o.y - m.y;
        const d = Math.hypot(dx, dy) || 1;
        m.vx += (dx / d) * 1500 * dt;
        m.vy += (dy / d) * 1500 * dt;
        if (d < 36) Object.assign(m, spawn());
      } else {
        m.vx += (Math.sin(now / 1900 + m.phase) * 7 - m.vx) * dt;
        m.vy += (-9 - m.vy) * dt;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -8) { m.y = h + 6; m.x = rand(0, w); }
      if (m.x < -8) m.x = w + 6;
      else if (m.x > w + 8) m.x = -6;
      ctx.globalAlpha = 0.2 + 0.5 * Math.abs(Math.sin(now / 1100 + m.phase));
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, 6.2832);
      ctx.fill();
    }

    foils = foils.filter((f) => f.age < f.life && f.y < h + 30);
    for (const f of foils) {
      f.age += dt;
      const drag = Math.exp(-1.7 * dt);
      f.vx = f.vx * drag + Math.sin(f.age * 3 + f.flip) * 24 * dt;
      f.vy = f.vy * drag + 300 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
      f.flip += f.vf * dt;
      const face = Math.cos(f.flip);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.scale(1, Math.max(Math.abs(face), 0.08));
      ctx.globalAlpha = Math.min(1, (f.life - f.age) / 0.8);
      // Foil catches the light for a moment as it turns flat to the viewer.
      ctx.fillStyle = face > 0.93 ? "#fffbe8" : f.color;
      ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  raf = requestAnimationFrame(frame);

  return {
    setPull(on) { pull = on; },
    burst() {
      const o = getOrigin();
      const small = w < 640;
      for (const m of motes) {
        const a = rand(0, 6.28);
        m.vx = Math.cos(a) * rand(120, 420);
        m.vy = Math.sin(a) * rand(120, 420);
      }
      for (let i = 0; i < (small ? 130 : 240); i++) {
        const a = rand(0, 6.28);
        const speed = rand(180, small ? 780 : 1250);
        foils.push({
          x: o.x + rand(-60, 60), y: o.y + rand(-20, 20),
          vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 240,
          w: rand(4, 10), h: rand(3, 7), rot: rand(0, 6.28), vr: rand(-7, 7),
          flip: rand(0, 6.28), vf: rand(5, 15), age: 0, life: rand(2.6, 5.2),
          color: FOIL[Math.floor(Math.random() * FOIL.length)],
        });
      }
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
