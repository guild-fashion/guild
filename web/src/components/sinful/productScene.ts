import { getGL, prefersStill, startLoop } from "@/lib/gl";
import { createShirt } from "./shirt";

export async function productScene(host: HTMLElement, lost: () => void): Promise<{ stop(): void } | null> {
  const canvas = document.createElement("canvas");
  const gl = getGL(canvas, lost, true, true);
  if (!gl) return null;
  const shirt = await createShirt(gl);
  host.appendChild(canvas);
  const still = prefersStill();
  const s = { yaw: 0, spin: 0, px: 0, look: 0, from: null as number | null, w: 1, h: 1 };

  const down = (e: PointerEvent) => { s.from = e.clientX; };
  const move = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    s.px = (e.clientX - r.left) / r.width - 0.5;
    if (s.from === null) return;
    s.yaw += (e.clientX - s.from) * 0.009;
    s.spin = (e.clientX - s.from) * 0.22;
    s.from = e.clientX;
    loop.poke();
  };
  const up = () => { s.from = null; };
  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);

  const loop = startLoop(gl, {
    dpr: 2,
    resize(w, h) {
      s.w = w;
      s.h = h;
    },
    frame(now, dt) {
      const t = still ? 0 : now % 3600;
      s.look += (s.px - s.look) * (1 - Math.exp(-dt * 3));
      if (s.from === null) {
        s.yaw += s.spin * dt;
        s.spin *= Math.exp(-dt * 1.6);
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const turn = s.yaw + (still ? 0 : s.look * 0.3 + Math.sin(t * 0.5) * 0.08);
      shirt.draw([s.w, s.h], {
        x: s.w / 2, y: s.h * 0.5, size: Math.min(s.w, s.h) * 0.86,
        yaw: turn, pitch: 0, swing: still ? 0 : Math.sin(t * 0.8) * 0.008,
        wind: still ? 0 : 1, time: t, white: 0, mud: 0, alpha: 1, tint: [1, 0.985, 0.95],
      });
      host.dataset.live = "";
    },
  });

  return { stop() {
    loop.stop();
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    delete host.dataset.live;
    canvas.remove();
  } };
}
