import { FULL_VERT, NOISE, bindTex, getGL, isSmall, loadTex, prefersStill, program, startLoop } from "@/lib/gl";
import { createShirt } from "./shirt";

/**
 * The home stage in one canvas: the room, the rail of seven, the mist, the
 * liquid that carries you to the wet road, and the shirt's night out.
 */

const IMG = "/images/sinful-white/";
export const SINFUL_INDEX = 3;
const COUNT = 7;
/** From the rod to the top of the shirt, in pixels. sinful.css pads the photo by this plus 14. */
const HANG = 30;
/** Shape of each reveal film, and the shirt's centre and height when its lamp dies, as fractions of the picture. */
const FILM = { wide: { ratio: 16 / 9, y: 0.478, size: 0.82 }, tall: { ratio: 9 / 16, y: 0.486, size: 0.583 } };

const WORLD = `
in vec2 uv;out vec4 o;
uniform sampler2D uA,uB,uC;uniform vec3 uAspect;uniform vec2 uSize,uFrom,uDrift;uniform float uT,uOpen,uDawn,uRatio,uRod,uDark,uLamp;
${NOISE}
vec2 cover(vec2 p,float a){float v=uSize.x/uSize.y;vec2 s=v>a?vec2(1.,a/v):vec2(v/a,1.);return (p-.5)*s*.96+.5+uDrift*.012;}
float streak(vec2 p,float k){p.x+=p.y*.07;vec2 g=vec2(30.*k,210.*k);p.y-=uT*1150.*k;vec2 i=floor(p/g),f=fract(p/g);float h=hash(i+k*13.);
  return smoothstep(1.2,0.,abs(f.x-.2-.6*h)*g.x)*smoothstep(0.,.4,f.y)*smoothstep(1.,.5,f.y)*step(.66,h);}
void main(){
  vec2 px=uv*uSize;float dia=length(uSize);
  vec3 c=vec3(0.);
  float n=fbm(px*.0042+vec2(uT*.10,-uT*.07));
  // Liquid front: spreads from the shirt that was touched.
  vec2 dv=px-uFrom;float d=length(dv)/dia;vec2 dir=dv/(length(dv)+1.);
  float e=uOpen*1.32-d-n*.24+.02;
  float in1=smoothstep(0.,.006,e);float lip=exp(-abs(e)*34.)*step(.001,uOpen)*step(uOpen,.999);
  if(in1<1.){
    vec2 q=uv-dir*lip*.055;c=texture(uA,cover(q,uAspect.x)).rgb*uLamp;
    // the rod the shirts hang from
    float ry=px.y-uRod;c=mix(c,vec3(0.),.35*smoothstep(20.,0.,abs(ry-16.)));
    c=mix(c,mix(vec3(.34,.35,.36),vec3(.03),smoothstep(-3.,4.,ry))*(.10+.9*exp(-pow((uv.x-.5)*4.2,2.)))*uLamp,smoothstep(5.,4.,abs(ry)));
  }
  if(in1>0.&&uDawn<.999){
    vec2 q=uv;q+=dir*(sin(e*95.-uT*5.)*exp(-e*7.)*.010*(1.-uOpen*.6)+lip*.05);
    float wet=smoothstep(.55,.75,q.y);
    q.x+=wet*(vn(vec2(px.x*.02,px.y*.09-uT*1.1))-.5)*.011;q.y+=wet*(vn(vec2(px.x*.03+9.,px.y*.12+uT*.9))-.5)*.010;
    vec3 r=texture(uB,cover(q,uAspect.y)).rgb;
    r+=vec3(.44,.42,.40)*(streak(px,1.)+.6*streak(px+70.,.6))*(.05+.22*dot(r,vec3(.4)));
    c=mix(c,r,in1);
  }
  // A wet rim that catches the lamp.
  c+=vec3(.62,.50,.36)*pow(max(lip,0.),5.)*(.35+.65*n)*.6;c*=1.-.35*lip*(1.-lip);
  // Dawn comes up out of the puddles.
  if(uDawn>0.){
    float e2=uDawn*1.42-(1.-uv.y)-n*.34;float in2=smoothstep(0.,.05,e2);float lip2=exp(-abs(e2)*20.)*step(uDawn,.999);
    vec2 q=uv+vec2(0.,lip2*.045)+vec2(sin(uv.y*60.+uT*3.),0.)*lip2*.006;
    float wet=smoothstep(.72,.9,q.y);q.x+=wet*(vn(vec2(px.x*.02,px.y*.1-uT*.5))-.5)*.005;
    c=mix(c,texture(uC,cover(q,uAspect.z)).rgb,in2);
    c+=vec3(.55,.60,.66)*pow(lip2,4.)*.16;
  }
  // After the reveal the room comes on lamp by lamp, middle first.
  if(uDark>0.){float mid=1.-smoothstep(.0,.35,uDark-.62),side=1.-smoothstep(.0,.35,uDark-.28),rest=1.-smoothstep(0.,.45,uDark);
    float a=exp(-pow((uv.x-.5)*6.,2.)),b=exp(-pow((abs(uv.x-.5)-.27)*7.,2.));c*=max(rest,max(a*mid,b*side)*.9);}
  c+=(hash(px+fract(uT)*37.)-.5)*.022;
  o=vec4(c,1.);
}`;

/** A quad in CSS pixels, swinging from its hook. */
const QUAD_VERT = `
uniform vec4 uBox;uniform vec2 uView,uHook;uniform float uSwing;out vec2 uv;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);uv=q;vec2 p=uBox.xy+q*uBox.zw-uHook;
float c=cos(uSwing),s=sin(uSwing);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+uHook;gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,0.,1.);}`;
const VEIL_FRAG = `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec4 uCol;uniform float uKeep;
void main(){vec4 t=texture(uTex,uv);float a=smoothstep(.15,.85,t.a)*uCol.a;o=vec4(mix(uCol.rgb,t.rgb*uCol.rgb,uKeep)*a,a);}`;
/** Hook over the rod, stem down into the collar, arms out under the shoulders. uAt: where the arms meet, where they end. */
const HOOK_FRAG = `in vec2 uv;out vec4 o;uniform vec2 uPx,uAt;uniform float uAlpha,uLit;
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
void main(){vec2 p=(uv-vec2(.5,0.))*uPx;float r=9.;vec2 c=vec2(0.,r+2.);
  float ring=abs(length(p-c)-r);if(p.y>c.y&&p.x<0.)ring=9.;
  float d=min(ring,seg(p,vec2(0.,c.y+r),vec2(0.,uAt.x)));
  d=min(d,seg(vec2(abs(p.x),p.y),vec2(0.,uAt.x),vec2(uPx.x*.5-4.,uAt.y))-.6);
  float a=smoothstep(2.1,1.1,d)*uAlpha;o=vec4(mix(vec3(.42,.43,.44),vec3(.09),smoothstep(-.4,1.5,d))*uLit*a,a);}`;

/** The crow sits still on the rod and watches. Its eye wakes red when a hidden shirt is touched. */
const CROW_FRAG = `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uAlpha,uEye,uLit;
void main(){vec4 t=texture(uTex,uv);vec3 c=t.rgb*(.55+1.1*(1.-uv.x)*(1.-.5*uv.y))*uLit;
  float d=length((uv-vec2(.169,.111))*uPx);c=mix(c,vec3(.82,.04,.07),(.35+.65*uEye)*smoothstep(1.9+uEye,.7,d));
  o=vec4(c,1.)*t.a*uAlpha;}`;

const MIST = `
in vec2 uv;out vec4 o;
uniform vec2 uSize;uniform vec4 uShirt[${COUNT}];uniform vec4 uPtr;uniform float uT,uAll,uUnit;uniform vec3 uCol;
${NOISE}
void main(){
  vec2 px=uv*uSize;vec2 p=px/uUnit;
  // Fingers part it; it closes again behind them.
  vec2 dp=(px-uPtr.xy)/uUnit;float hole=exp(-dot(dp,dp)*7.)*uPtr.z;
  p-=dp*hole*.5;
  float a=0.;vec2 swirl=vec2(0.);
  for(int i=0;i<${COUNT};i++){vec2 d=(px-uShirt[i].xy)/uUnit;d.y*=.82;float g=exp(-dot(d,d)*2.3);a+=g*uShirt[i].z;
    float s=uShirt[i].w*g;swirl+=vec2(-d.y,d.x)*s*1.6;}
  p+=swirl;
  vec2 w=vec2(fbm(p*1.25+vec2(uT*.05,uT*.02)),fbm(p*1.25+vec2(4.7-uT*.04,1.3)));
  float f=fbm(p*1.7+w*1.9+vec2(-uT*.045,uT*.03));
  float dens=clamp(a*(.42+1.05*f)+uAll*smoothstep(.25,.75,f+uAll*.55),0.,1.);
  dens*=1.-.72*hole;
  dens=min(dens,.965);
  vec3 c=uCol*(.55+.75*f)*(1.12-.35*uv.y);
  o=vec4(c*dens,dens);
}`;

/** The mist is soft, so it is worked out small and spread over the screen. */
const SPREAD = `in vec2 uv;out vec4 o;uniform sampler2D uTex;${NOISE}
void main(){vec4 c=texture(uTex,vec2(uv.x,1.-uv.y));o=c+(hash(gl_FragCoord.xy)-.5)/255.*step(.002,c.a);}`;
const MIST_SCALE = 0.3;

export interface HomeScene {
  /** Tap a shirt that is still hidden. */
  surge(index: number): void;
  open(on: boolean, fromIndex?: number): void;
  /** Hold the shirt alone in the dark, exactly where the reveal film leaves it. */
  hold(): void;
  /** Let it go back to the rail while the lamps come on. */
  enter(): void;
  drag(dx: number): void;
  release(): void;
  stop(): void;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

interface Hosts {
  root: HTMLElement;
  stage: HTMLElement;
  rail: HTMLElement;
}

export async function homeScene({ root, stage, rail }: Hosts, lost: () => void): Promise<HomeScene | null> {
  const canvas = document.createElement("canvas");
  canvas.className = "sw-canvas";
  const gl = getGL(canvas, lost, false, true);
  if (!gl) return null;
  const small = isSmall();
  const still = prefersStill();
  const m = small ? "-m.webp" : ".webp";

  const world = program(gl, FULL_VERT, WORLD);
  const veiled = program(gl, QUAD_VERT, VEIL_FRAG);
  const hook = program(gl, QUAD_VERT, HOOK_FRAG);
  const bird = program(gl, QUAD_VERT, CROW_FRAG);
  const mist = program(gl, FULL_VERT, MIST);
  const spread = program(gl, FULL_VERT, SPREAD);
  const [room, veil, shirt, crow] = await Promise.all([
    loadTex(gl, `${IMG}room${m}`),
    loadTex(gl, `${IMG}veiled.webp`),
    createShirt(gl),
    loadTex(gl, `${IMG}crow.webp`),
  ]);
  // The other two worlds load behind the first frame.
  let road = room;
  let dawnTex = room;
  let ready = false;
  // One after the other, so two big pictures never land on the same frame.
  const later = (async () => {
    const b = await loadTex(gl, `${IMG}road${m}`);
    const c = await loadTex(gl, `${IMG}banyan${m}`);
    road = b;
    dawnTex = c;
    ready = true;
  })();

  await Promise.all([world, veiled, hook, bird, mist, spread].map((p) => p.ready));
  const none = gl.createVertexArray();
  const soft = { tex: gl.createTexture()!, fbo: gl.createFramebuffer(), w: 0, h: 0 };
  gl.bindTexture(gl.TEXTURE_2D, soft.tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, soft.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, soft.tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  stage.prepend(canvas);

  const items = Array.from(rail.querySelectorAll<HTMLElement>("[data-shirt]"));
  const box = { w: 1, h: 1, ratio: 1, rod: 80, size: 300, y: 300, xs: [] as number[], film: { y: 0, size: 1 } };
  const layout = (w: number, h: number, ratio: number) => {
    soft.w = Math.max(1, Math.round(w * MIST_SCALE));
    soft.h = Math.max(1, Math.round(h * MIST_SCALE));
    gl.bindTexture(gl.TEXTURE_2D, soft.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, soft.w, soft.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const r = rail.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const size = items[0].offsetWidth * 0.94;
    const rod = r.top - s.top + 14;
    // The film covers the window, so work out how tall its picture is on this screen.
    const cut = window.innerWidth < window.innerHeight ? FILM.tall : FILM.wide;
    const tall = Math.max(window.innerHeight, window.innerWidth / cut.ratio);
    Object.assign(box, {
      film: { y: window.innerHeight / 2 + (cut.y - 0.5) * tall - Math.max(0, s.top), size: cut.size * tall },
      w, h, ratio, size, rod,
      y: rod + HANG + size / 2,
      xs: items.map((el) => el.offsetLeft + el.offsetWidth / 2 + rail.offsetLeft),
    });
  };

  const st = {
    open: 0, to: 0, from: [0, 0] as [number, number], intro: still ? 0 : 1, dark: 0, held0: false,
    pos: 0, last: rail.scrollLeft, yaw: 0, spin: 0, held: false,
    dx: 0, dy: 0, px: 0, py: 0,
  };
  const swing = items.map(() => ({ a: 0, v: 0 }));
  const surge = items.map(() => 0);
  let eye = 0;
  const ptr = { x: -999, y: -999, on: 0, to: 0 };
  const where = (i: number) => (box.xs[i] ?? 0) - rail.scrollLeft;

  const move = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    const x = e.clientX - r.left;
    if (ptr.to && Math.abs(e.clientY - r.top - box.y) < box.size * 0.6) {
      items.forEach((_, i) => {
        if (Math.abs(where(i) - x) < box.size * 0.45) swing[i].v += Math.max(-1, Math.min(1, (x - ptr.x) / 50)) * 0.5;
      });
    }
    ptr.x = x;
    ptr.y = e.clientY - r.top;
    ptr.to = 1;
    st.px = x / box.w - 0.5;
    st.py = ptr.y / box.h - 0.5;
  };
  const leave = () => { ptr.to = 0; };
  stage.addEventListener("pointermove", move, { passive: true });
  stage.addEventListener("pointerleave", leave);

  const quad = (p: typeof veiled, x: number, y: number, w: number, h: number, hx: number, hy: number, a: number) => {
    gl.uniform4f(p.u("uBox"), x, y, w, h);
    gl.uniform2f(p.u("uView"), box.w, box.h);
    gl.uniform2f(p.u("uHook"), hx, hy);
    gl.uniform1f(p.u("uSwing"), a);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const hang = (x: number, a: number, alpha: number, lit: number) => {
    const { size, rod } = box;
    const top = rod - 9; // the quad starts just above the rod
    const w = size * 0.52;
    const collar = rod + HANG - top;
    hook.use();
    gl.uniform2f(hook.u("uPx"), w, collar + size * 0.24);
    gl.uniform2f(hook.u("uAt"), collar + size * 0.12, collar + size * 0.2);
    gl.uniform1f(hook.u("uAlpha"), alpha);
    gl.uniform1f(hook.u("uLit"), lit);
    quad(hook, x - w / 2, top, w, collar + size * 0.24, x, rod, a);
  };

  const loop = startLoop(gl, {
    dpr: small ? 1.5 : 1.4,
    resize: layout,
    frame(now, dt) {
      const t = still ? 8 : now % 3600;
      const ease = (k: number) => (still ? 1 : 1 - Math.exp(-dt * k));
      const target = ready ? st.to : 0;
      // The liquid leaves slowly, then runs.
      st.open = still ? target : target > st.open ? Math.min(1, st.open + dt * (0.32 + st.open * 0.75)) : Math.max(0, st.open - dt * 1.15);
      st.pos += ((st.to ? 1 : 0) * (ready ? 1 : 0) - st.pos) * ease(3.4);
      if (!st.held0) {
        st.intro = Math.max(0, st.intro - dt / 2.1);
        st.dark = Math.max(0, st.dark - dt / 2.4);
      }
      const solo = ramp(st.dark, 0.25, 1);
      st.dx += (st.px - st.dx) * ease(3);
      st.dy += (st.py - st.dy) * ease(3);
      ptr.on += (ptr.to - ptr.on) * ease(4);

      const span = root.offsetHeight - stage.offsetHeight;
      const story = Math.min(1, Math.max(0, (window.scrollY - root.offsetTop + 64) / Math.max(1, span)));
      const dawn = ready ? ramp(story, 0.6, 0.82) : 0;
      const inStory = ramp(story, 0.03, 0.12);

      // One lamp left, and it is going: a slow sag every few seconds, never a strobe.
      const sag = Math.max(0, Math.sin(t * 0.83) * Math.sin(t * 0.31 + 1.3) - 0.62) / 0.38;
      const power = still ? 1 : 1 - 0.5 * sag - 0.03 * Math.sin(t * 7.3);

      const scroll = rail.scrollLeft;
      const push = scroll - st.last;
      st.last = scroll;

      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(none);
      world.use();
      bindTex(gl, 0, room.tex, world.u("uA"));
      bindTex(gl, 1, road.tex, world.u("uB"));
      bindTex(gl, 2, dawnTex.tex, world.u("uC"));
      gl.uniform3f(world.u("uAspect"), room.w / room.h, road.w / road.h, dawnTex.w / dawnTex.h);
      gl.uniform2f(world.u("uSize"), box.w, box.h);
      gl.uniform2f(world.u("uFrom"), ...st.from);
      gl.uniform2f(world.u("uDrift"), st.dx, st.dy);
      gl.uniform1f(world.u("uT"), t);
      gl.uniform1f(world.u("uOpen"), st.open);
      gl.uniform1f(world.u("uDawn"), dawn);
      gl.uniform1f(world.u("uRatio"), box.ratio);
      gl.uniform1f(world.u("uRod"), box.rod);
      gl.uniform1f(world.u("uDark"), st.dark);
      gl.uniform1f(world.u("uLamp"), power);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const gone = Math.max(ramp(st.pos, 0, 0.7), ramp(st.dark, 0.1, 0.6));
      const size = box.size;
      const spots = new Float32Array(COUNT * 4);

      items.forEach((_, i) => {
        const sw = swing[i];
        sw.v += (-push * 0.011 - sw.a * 26) * (still ? 0 : dt) * 6 * 0.35;
        sw.v *= Math.exp(-dt * 1.5);
        sw.a = Math.max(-0.3, Math.min(0.3, sw.a + sw.v * dt * 2.2));
        surge[i] *= Math.exp(-dt * 0.75);
        const away = Math.sign(i - SINFUL_INDEX) * gone * size * 1.1;
        const x = where(i) + away;
        const hidden = i !== SINFUL_INDEX;
        spots.set([x, box.y, hidden ? (0.92 + surge[i] * 0.9) * (1 - gone) : 0, surge[i]], i * 4);
        if (gone > 0.99 || x < -size || x > box.w + size) return;
        const a = sw.a + (still ? 0 : Math.sin(t * 0.9 + i * 1.7) * 0.008);
        veiled.use();
        bindTex(gl, 0, veil.tex, veiled.u("uTex"));
        gl.uniform1f(veiled.u("uKeep"), 0);
        gl.uniform4f(veiled.u("uCol"), 0.03, 0.02, 0.015, 0.34 * (1 - gone));
        quad(veiled, x - size / 2 + 16, box.y - size / 2 + 26, size, size * 0.985, x, box.rod, a);
        if (hidden) {
          hang(x, a, 1 - gone, 0.7);
          veiled.use();
          bindTex(gl, 0, veil.tex, veiled.u("uTex"));
          const g = 0.085 + 0.03 * Math.sin(i * 2.4);
          gl.uniform4f(veiled.u("uCol"), g * 0.94, g, g * 1.08, 0.96 * (1 - gone));
          quad(veiled, x - size / 2, box.y - size / 2, size, size * 0.985, x, box.rod, a);
        }
      });

      if (gone < 0.99) {
        const cw = Math.min(118, items[0].offsetWidth * 0.4);
        const ch = (cw * 250) / 420;
        const cx = box.w / 2 + items[0].offsetWidth * 0.5 - cw * 0.42;
        eye += (Math.max(...surge) - eye) * ease(5);
        bird.use();
        bindTex(gl, 0, crow.tex, bird.u("uTex"));
        gl.uniform2f(bird.u("uPx"), cw, ch);
        gl.uniform1f(bird.u("uAlpha"), 1 - gone);
        gl.uniform1f(bird.u("uEye"), Math.max(0, Math.min(1, eye)));
        gl.uniform1f(bird.u("uLit"), power);
        quad(bird, cx, box.rod - ch - 1, cw, ch, cx, box.rod, 0);
      }

      // The one that shows itself.
      const wide = box.w >= 900;
      const big = wide ? Math.min(box.h * 0.8, box.w * 0.44) : Math.min(box.w * 0.82, box.h * 0.42);
      const heroX = wide ? box.w * 0.34 : box.w / 2;
      const storyX = wide ? box.w * 0.67 : box.w / 2;
      const heroY = wide ? box.h * 0.51 : box.h * 0.235;
      const storyY = wide ? box.h * 0.5 : box.h * 0.36;
      const go = ramp(st.pos, 0, 1);
      if (!st.held) {
        st.yaw += st.spin * dt;
        st.spin *= Math.exp(-dt * 2.4);
        st.spin += -st.yaw * dt * 5;
      }
      const white = ramp(story, 0.03, 0.1) * (1 - ramp(story, 0.56, 0.72));
      const fresh = white * (1 - ramp(story, 0.3, 0.43));
      const lamp = go * (1 - dawn);
      // Slide it out from under the lamp and it goes dark like the others.
      const off = (where(SINFUL_INDEX) - box.w / 2) / (box.w * 0.26);
      const lit = lerp(power * lerp(0.34, 1, Math.exp(-off * off)), 1, go);
      shirt.draw([box.w, box.h], {
        // The collar sits a little left of the middle of the mesh; on the rail it goes under the hook.
        x: lerp(lerp(where(SINFUL_INDEX) + size * 0.034, lerp(heroX, storyX, inStory), go), box.w / 2, solo),
        y: lerp(lerp(box.y, lerp(heroY, storyY, inStory), go) - Math.sin(go * Math.PI) * 24, box.film.y, solo),
        size: lerp(lerp(size, big, go), box.film.size, solo),
        yaw: Math.max(-0.62, Math.min(0.62, st.yaw + st.dx * 0.42 * go + (still ? 0 : Math.sin(t * 0.55) * 0.09 * go) + lerp(0, -0.22, inStory * (1 - dawn)))),
        pitch: st.dy * 0.1 * go,
        swing: swing[SINFUL_INDEX].a * (1 - go * 0.6),
        wind: still ? 0 : lerp(0.35, 1.1, go),
        time: t,
        white,
        mud: ramp(story, 0.3, 0.55) * (1 - ramp(story, 0.6, 0.76)),
        alpha: 1,
        tint: [lerp(lerp(0.86, 0.84, lamp), 1, fresh) * lit, lerp(lerp(0.86, 0.79, lamp), 0.99, fresh) * lit, lerp(lerp(0.86, 0.71, lamp), 0.965, fresh) * lit],
      });

      gl.bindVertexArray(none);
      // Through the middle of the shirt: the front of the cloth covers it, the back of the collar does not.
      if (gone < 0.99) {
        gl.enable(gl.DEPTH_TEST);
        hang(where(SINFUL_INDEX), swing[SINFUL_INDEX].a, 1 - ramp(gone, 0, 0.35), lit);
        gl.disable(gl.DEPTH_TEST);
      }
      const all = Math.max(ramp(st.intro, 0, 1) * 1.15 * (1 - solo), Math.sin(Math.min(1, st.pos) * Math.PI) * 0.12, 0.34 * Math.sin(Math.PI * Math.min(1, Math.max(0, dawn))));
      if (gone < 0.995 || all > 0.01) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, soft.fbo);
        gl.viewport(0, 0, soft.w, soft.h);
        gl.disable(gl.BLEND);
        mist.use();
        gl.uniform2f(mist.u("uSize"), box.w, box.h);
        gl.uniform4fv(mist.u("uShirt"), spots);
        gl.uniform4f(mist.u("uPtr"), ptr.x, ptr.y, ptr.on * (1 - go), 0);
        gl.uniform1f(mist.u("uT"), t);
        gl.uniform1f(mist.u("uAll"), all);
        gl.uniform1f(mist.u("uUnit"), size);
        gl.uniform3f(mist.u("uCol"), lerp(0.17, 0.42, dawn), lerp(0.185, 0.46, dawn), lerp(0.205, 0.5, dawn));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.enable(gl.BLEND);
        spread.use();
        bindTex(gl, 0, soft.tex, spread.u("uTex"));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      canvas.dataset.on = "";
      stage.dataset.live = "";
    },
  });

  // With reduced motion there is no loop, so each change draws one still frame.
  const poke = () => loop.poke();
  if (still) {
    window.addEventListener("scroll", poke, { passive: true });
    rail.addEventListener("scroll", poke, { passive: true });
  }
  later.then(poke, () => {});

  return {
    surge(i) {
      surge[i] = 1;
      swing[i].v += 0.9;
      poke();
    },
    open(on, i = SINFUL_INDEX) {
      if (on && !st.to) st.from = [where(i), box.y];
      st.to = on ? 1 : 0;
      st.spin = on ? 2.2 : 0;
      poke();
    },
    hold() {
      if (still) return;
      st.held0 = true;
      st.dark = 1;
      st.intro = 0.55;
    },
    enter() {
      st.held0 = false;
    },
    drag(dx) {
      st.held = true;
      st.yaw = Math.max(-0.62, Math.min(0.62, st.yaw + dx * 0.006));
      st.spin = dx * 0.12;
    },
    release() {
      st.held = false;
    },
    stop() {
      loop.stop();
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", poke);
      rail.removeEventListener("scroll", poke);
      delete stage.dataset.live;
      canvas.remove();
    },
  };
}
