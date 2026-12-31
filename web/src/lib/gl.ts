/** Small WebGL2 toolkit. No library: the whole site ships about 10 KB of scene code. */

export type GL = WebGL2RenderingContext;

export function getGL(canvas: HTMLCanvasElement, lost: () => void, alpha = false, depth = false): GL | null {
  canvas.addEventListener("webglcontextlost", lost, { once: true });
  return canvas.getContext("webgl2", {
    alpha,
    premultipliedAlpha: true,
    // Only a scene with real geometry has edges to smooth.
    antialias: depth,
    depth,
    stencil: false,
    powerPreference: "low-power",
  });
}

/**
 * Keeps a scene running on a phone. Phones take the graphics away when memory is
 * short or the app has been in the background, and mobile data drops files. Either
 * way the scene is cleared, so the photo under it shows, then started again.
 */
export function keepAlive<T extends { stop(): void }>(
  start: (lost: () => void) => Promise<T | null>,
  changed: (scene: T | null) => void = () => {},
): () => void {
  let end = () => {};
  let timer = 0;
  let tries = 0;
  let over = false;

  const run = () => {
    let scene: T | null = null;
    let ended = false;
    const began = performance.now();
    end = () => {
      if (ended) return;
      ended = true;
      if (scene) changed(null);
      scene?.stop();
    };
    const again = () => {
      if (ended || over) return;
      end();
      // A minute of good running earns a fresh set of tries.
      if (performance.now() - began > 60_000) tries = 0;
      if (tries++ < 3) timer = window.setTimeout(whenSeen, 800 * tries);
    };
    start(again).then(
      (s) => {
        if (ended) return s?.stop();
        scene = s;
        if (s) changed(s);
      },
      (e) => {
        if (process.env.NODE_ENV === "development") console.error("[scene]", e);
        again();
      },
    );
  };
  const whenSeen = () => {
    document.removeEventListener("visibilitychange", whenSeen);
    if (over) return;
    if (document.hidden) document.addEventListener("visibilitychange", whenSeen);
    else run();
  };
  run();

  return () => {
    over = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", whenSeen);
    end();
  };
}

export interface Program {
  /** Resolves when the driver has finished compiling, without blocking the page. */
  ready: Promise<void>;
  use(): void;
  u(name: string): WebGLUniformLocation | null;
  attrib(name: string): number;
  dispose(): void;
}

export function program(gl: GL, vert: string, frag: string): Program {
  const head = "#version 300 es\nprecision highp float;precision highp int;\n";
  const p = gl.createProgram()!;
  const shaders: WebGLShader[] = [];
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, head + src);
    gl.compileShader(s);
    gl.attachShader(p, s);
    shaders.push(s);
  }
  gl.linkProgram(p);
  const par = gl.getExtension("KHR_parallel_shader_compile");
  const check = () => {
    if (gl.isContextLost() || gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const n = gl.getUniformLocation(p, "uNoise");
      if (n) {
        noiseTex(gl);
        gl.useProgram(p);
        gl.uniform1i(n, NOISE_UNIT);
      }
      return;
    }
    throw new Error(shaders.map((s) => gl.getShaderInfoLog(s)).join("") || gl.getProgramInfoLog(p) || "link");
  };
  const ready = new Promise<void>((done, fail) => {
    const look = () => {
      if (par && !gl.isContextLost() && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return void setTimeout(look, 8);
      try {
        check();
        done();
      } catch (e) {
        fail(e);
      }
    };
    look();
  });
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    ready,
    use: () => gl.useProgram(p),
    u(name) {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name));
      return cache.get(name) ?? null;
    },
    attrib: (name) => gl.getAttribLocation(p, name),
    dispose: () => gl.deleteProgram(p),
  };
}

/** One triangle that covers the canvas; `uv` runs 0..1 with y down, like CSS. */
export const FULL_VERT = `out vec2 uv;void main(){vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=vec2(q.x,1.-q.y);gl_Position=vec4(q*2.-1.,0.,1.);}`;

const NOISE_UNIT = 7;
const baked = new WeakMap<GL, WebGLTexture>();

/** Random values baked once: the noise below reads them back instead of working them out for every pixel. */
function noiseTex(gl: GL) {
  if (baked.has(gl)) return;
  const n = 256, d = new Uint8Array(n * n);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 256;
  const tex = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0 + NOISE_UNIT);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  baked.set(gl, tex);
}

export const NOISE = `
uniform sampler2D uNoise;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uNoise,(i+f+.5)/256.,0.).r;}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
`;

export interface Tex {
  tex: WebGLTexture;
  w: number;
  h: number;
}

/** Decodes off the main thread, so a big plate never drops frames. */
export async function loadTex(gl: GL, url: string, mip = false): Promise<Tex> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  const bmp = await createImageBitmap(await res.blob(), { premultiplyAlpha: "none" });
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  const out = { tex, w: bmp.width, h: bmp.height };
  bmp.close();
  return out;
}

export function bindTex(gl: GL, unit: number, tex: WebGLTexture, loc: WebGLUniformLocation | null) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(loc, unit);
}

export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isSmall = () => window.innerWidth < 768;

interface LoopOptions {
  /** Highest pixel ratio used; the loop lowers it by itself on a slow device. */
  dpr: number;
  /** Called at most once per frame while the canvas is on screen. */
  frame: (time: number, dt: number) => void;
  resize?: (cssW: number, cssH: number, ratio: number) => void;
}

export interface Loop {
  /** Draw one frame now (used when motion is reduced, or after a change). */
  poke(): void;
  stop(): void;
}

/**
 * Runs only while the canvas is on screen and the tab is visible, keeps the
 * backing store in step with its CSS size, and trades resolution for speed
 * when frames run long.
 */
export function startLoop(gl: GL, { dpr, frame, resize }: LoopOptions): Loop {
  const canvas = gl.canvas as HTMLCanvasElement;
  const still = prefersStill();
  let raf = 0;
  let seen = false;
  let dead = false;
  let last = 0;
  let scale = 1;
  let slow = 0;
  let count = 0;
  let before = 0; // frame time and scale from before the last drop
  let beforeScale = 1;
  let settled = false;

  const fit = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, dpr) * scale;
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    resize?.(canvas.clientWidth, canvas.clientHeight, ratio);
  };

  const tick = (now: number) => {
    raf = 0;
    if (dead || gl.isContextLost()) return;
    const ms = last ? now - last : 16;
    last = now;
    if (ms < 200) {
      slow += ms;
      if (!settled && ++count === 24) {
        const avg = slow / 24;
        if (before && avg > before * 0.9) {
          // Fewer pixels did not help (a phone capped at 30 fps, say), so give them back.
          scale = beforeScale;
          settled = true;
          fit();
        } else if (avg > 21 && scale > 0.6) {
          before = avg;
          beforeScale = scale;
          scale *= 0.78;
          fit();
        } else before = 0;
        slow = count = 0;
      }
    }
    frame(now / 1000, Math.min(ms, 50) / 1000);
    if (seen && !still && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf && seen && !dead && !document.hidden) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  };

  const io = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    wake();
  }, { rootMargin: "80px" });
  io.observe(canvas);
  const ro = new ResizeObserver(() => {
    fit();
    wake();
  });
  ro.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  fit();

  return {
    poke: wake,
    stop() {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
