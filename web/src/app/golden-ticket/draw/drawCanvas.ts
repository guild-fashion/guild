import { formatPhone, formatTicket, type DrawEntry } from "./drawData";

export interface DrawWall {
  start(): void;
  celebrate(): void;
  reset(): void;
  destroy(): void;
}

type Foil = {
  x: number; y: number; vx: number; vy: number;
  w: number; h: number; rot: number; vr: number;
  flip: number; vf: number; age: number; life: number; color: string;
};

const FOIL = ["#ffe9a8", "#f2c14e", "#d4982a", "#a86f16", "#fff6d8", "#c1121f"];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Thousands of ticket/phone pairs race behind the machine, then foil erupts. */
export function createDrawWall(
  canvas: HTMLCanvasElement,
  entries: DrawEntry[],
  reducedMotion: boolean,
): DrawWall {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { start() {}, celebrate() {}, reset() {}, destroy() {} };

  let w = 0;
  let h = 0;
  let raf = 0;
  let last = performance.now();
  let scroll = rand(0, 10000);
  let mode: "idle" | "drawing" | "celebrating" = "idle";
  let started = 0;
  let foils: Foil[] = [];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const burst = () => {
    if (reducedMotion) return;
    const small = w < 640;
    for (let i = 0; i < (small ? 170 : 380); i++) {
      const a = rand(-Math.PI, 0);
      const speed = rand(180, small ? 760 : 1300);
      foils.push({
        x: w / 2 + rand(-90, 90), y: h * 0.46 + rand(-30, 30),
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 120,
        w: rand(4, 12), h: rand(3, 8), rot: rand(0, 6.28), vr: rand(-8, 8),
        flip: rand(0, 6.28), vf: rand(5, 16), age: 0, life: rand(3, 6),
        color: FOIL[Math.floor(Math.random() * FOIL.length)],
      });
    }
  };

  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.04);
    last = now;
    let speed = reducedMotion ? 0 : mode === "idle" ? 13 : 4;
    if (mode === "drawing" && !reducedMotion) {
      const elapsed = now - started;
      const slowing = Math.max(0, Math.min(1, (elapsed - 3500) / 5500));
      speed = elapsed < 3500 ? 1450 : 35 + 1415 * Math.pow(1 - slowing, 3);
    }
    scroll += speed * dt;
    ctx.clearRect(0, 0, w, h);

    const columns = w < 560 ? 2 : w < 1050 ? 4 : 6;
    const columnWidth = w / columns;
    const rowHeight = w < 560 ? 28 : 32;
    const fontSize = w < 560 ? 10 : 12;
    ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.textBaseline = "middle";

    for (let column = 0; column < columns; column++) {
      const offset = column * 197;
      const first = Math.floor((scroll + offset) / rowHeight);
      const shift = mod(scroll + offset, rowHeight);
      for (let row = -1; row < Math.ceil(h / rowHeight) + 2; row++) {
        const index = mod(first + row + column * 43, entries.length);
        const entry = entries[index];
        const y = row * rowHeight - shift + rowHeight / 2;
        const shimmer = 0.24 + 0.14 * Math.abs(Math.sin(now / 1700 + index));
        ctx.fillStyle = `rgba(242, 193, 78, ${shimmer})`;
        ctx.fillText(`#${formatTicket(entry.number)}  ${formatPhone(entry.phone)}`, column * columnWidth + 14, y);
        ctx.fillStyle = "rgba(242, 193, 78, 0.035)";
        ctx.fillRect(column * columnWidth + 12, y + rowHeight / 2, columnWidth - 24, 1);
      }
      ctx.fillStyle = "rgba(242, 193, 78, 0.045)";
      ctx.fillRect(column * columnWidth, 0, 1, h);
    }

    foils = foils.filter((f) => f.age < f.life && f.y < h + 35);
    for (const f of foils) {
      f.age += dt;
      const drag = Math.exp(-1.55 * dt);
      f.vx = f.vx * drag + Math.sin(f.age * 3 + f.flip) * 25 * dt;
      f.vy = f.vy * drag + 310 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
      f.flip += f.vf * dt;
      const face = Math.cos(f.flip);
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.scale(1, Math.max(Math.abs(face), 0.08));
      ctx.globalAlpha = Math.min(1, (f.life - f.age) / 0.9);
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
    start() {
      started = performance.now();
      mode = "drawing";
      foils = [];
    },
    celebrate() {
      mode = "celebrating";
      burst();
    },
    reset() {
      mode = "idle";
      foils = [];
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
