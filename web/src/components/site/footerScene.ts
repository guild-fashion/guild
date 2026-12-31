import { FULL_VERT, NOISE, bindTex, getGL, isSmall, loadTex, prefersStill, program, startLoop } from "@/lib/gl";

/**
 * The footer: a flooded street at night. Scrolling paints the street in grain
 * by grain, then the rain itself falls into place as the Guild name, hanging
 * over the water with the spider on its thread. Every light in it is a lamp.
 */

const IMG = "/images/sinful-white/";
/** Where things sit in flood.webp, as fractions of the picture. */
const WATERLINE = 0.827;
const CROW_EYE: [number, number] = [0.84, 0.184];
const LETTERS_RATIO = 171 / 640;

const SCENE = `
in vec2 uv;out vec4 o;
uniform sampler2D uPic;uniform vec2 uSize;uniform vec4 uPlate;uniform float uT,uRise,uEye,uRatio;uniform vec3 uRing[5];
${NOISE}
float streak(vec2 p,float k){p=vec2(p.x+p.y*.06,p.y);vec2 g=vec2(26.*k,190.*k);p.y-=uT*(900.+300.*k)*k;vec2 i=floor(p/g),f=fract(p/g);float h=hash(i+k*17.);
  float x=abs(f.x-.2-.6*h)*g.x;return smoothstep(1.1,.0,x)*smoothstep(0.,.35,f.y)*smoothstep(1.,.5,f.y)*step(.62,h);}
void main(){
  vec2 px=uv*uSize,q=(px-uPlate.xy)/uPlate.zw;
  float wl=uPlate.y+uPlate.w*${WATERLINE};float below=max(px.y-wl,0.);
  float h=hash(floor(px*uRatio/2.)*.017+3.);
  float order=.34*q.y+.5*h+.16*vn(q*9.);
  float show=smoothstep(order,order+.16,uRise*1.2);
  // Grains that have not landed yet are still falling.
  vec2 s=q-vec2((h-.5)*.02,.09*(.4+h))*(1.-show);
  if(below>0.){
    float amp=(.0016+.0000190*below)*smoothstep(0.,14.,below);
    float a=vn(vec2(px.x*.012+uT*.18,px.y*.11-uT*.9))-.5,b=vn(vec2(px.x*.03-uT*.25,px.y*.2+uT*1.3))-.5;
    s+=vec2(a*3.2+b*1.4,(a+b)*1.2)*amp;
    for(int i=0;i<5;i++){float age=uRing[i].z;if(age<4.){vec2 d=(px-uRing[i].xy)*vec2(1.,2.7);float r=length(d),w=r-age*150.;
      s+=normalize(d+.01)*sin(w*.13)*exp(-w*w*.0011)*exp(-age*1.1)*.011;}}
    // Past the bottom of the picture the lamp streaks simply run on.
    if(s.y>.985)s.y=.985-(s.y-.985)*.12;
  }
  s.y=max(s.y,.012);
  vec3 c=texture(uPic,s).rgb;
  float sky=smoothstep(.62,.2,q.y);
  c*=mix(1.,.62+.8*fbm(q*vec2(2.2,3.4)+vec2(uT*.018,0.)),sky);
  // The tube light on the left bank is on its way out.
  vec2 tube=(q-vec2(.102,.69))*vec2(1.,1.35);float bad=step(.86,vn(vec2(uT*9.,2.)))*step(.45,vn(vec2(uT*.35,7.)));
  c*=1.-.55*bad*smoothstep(.13,.0,length(tube));
  float rain=streak(px,1.)+.6*streak(px+91.,.62);
  c+=vec3(.46,.49,.53)*rain*(.045+.10*dot(c,vec3(.4)))*step(below,0.);
  c+=vec3(.34,.33,.32)*smoothstep(.9,1.,vn(px*.35+floor(uT*7.)*3.7))*.12*step(1.,below)*smoothstep(0.,200.,below)*.5;
  // The crow's eye. One red point, the size of a reflection.
  vec2 e=(q-vec2(${CROW_EYE[0]},${CROW_EYE[1]}))*uPlate.zw;float er=length(e);
  c=mix(c,vec3(.80,.05,.08),(.25+.75*uEye)*smoothstep(1.7,.6,er/(1.+.35*uEye)));
  c*=1.-.62*smoothstep(0.,420.,below)-.0*h;
  c*=smoothstep(-.35,.28,q.y+.22*uRise);
  c+=(hash(px+fract(uT)*61.)-.5)*.028;
  o=vec4(mix(vec3(.024,.024,.027),c,show),1.);
}`;

const GRAIN_VERT = `
in vec4 a; // x, y (letter widths), seed, kind: 0 letter, 1 thread, 2 spider
uniform vec2 uSize;uniform vec3 uLogo,uPointer;uniform vec2 uHang;uniform float uT,uRise,uFlip,uWater,uRatio,uSwing,uBurst,uForce;
out vec4 c;
float h1(float n){return fract(sin(n)*43758.5453);}
void main(){
  float r1=h1(a.z*91.7),r2=h1(a.z*47.3+2.),r3=h1(a.z*13.1+5.);
  float t=uRise*1.5-(a.w>.5?.42:.12*a.x);
  float land=smoothstep(a.z*.55,a.z*.55+.42,t);land=1.-pow(1.-land,3.);
  vec2 p;
  if(a.w<.5)p=uLogo.xy+a.xy*uLogo.z;
  else{ // the spider swings from the last letter
    float g=uSwing+.05*sin(uT*.9);vec2 l=a.xy*uLogo.z;l.y*=mix(.2,1.,smoothstep(.35,1.,uRise));
    p=uLogo.xy+uHang*uLogo.z+vec2(l.x*cos(g)-l.y*sin(g),l.x*sin(g)+l.y*cos(g));
  }
  float z=r1-.5;p+=(uPointer.xy/uSize-.5)*z*uLogo.z*.022*uForce;
  p+=vec2(sin(uT*1.1+a.z*50.),cos(uT*.9+a.z*70.))*.55;
  vec2 d=p-uPointer.xy;float f=exp(-dot(d,d)/(uLogo.z*uLogo.z*.012))*uPointer.z;
  p+=(normalize(d+.001)*(.35+r3)+vec2(-d.y,d.x)/(length(d)+1.)*.5)*f*uLogo.z*.075;
  float b=uBurst*(.4+r2);p+=vec2(cos(r1*6.283),sin(r1*6.283)-.4)*b*uLogo.z*.30;
  // Before it lands, a grain is rain.
  vec2 from=p+vec2((r1-.35)*uLogo.z*.22,-uSize.y*(.35+.6*r2));p=mix(from,p,land);
  float dim=1.;
  if(uFlip>.5){float up=uWater-p.y;p.y=uWater+up*.62;p.x+=sin(p.y*.11-uT*2.1+r3*.8)*(1.+up*.022)+sin(p.y*.31+uT*3.)*1.3;dim=.30*smoothstep(1.,.15,up/uSize.y*2.2)*(.45+.55*r2);if(up<0.)dim=0.;}
  float beat=.82+.18*sin(uT*(.6+r2*2.)+a.z*80.);
  // Lit from below by the street lamps: amber underneath, bone on top.
  float low=clamp(a.y/${LETTERS_RATIO.toFixed(4)},0.,1.);
  vec3 k=mix(vec3(.74,.75,.76),vec3(.80,.56,.32),low*.62)*mix(.74,1.1,r2*.5+low*.5);
  if(a.w>1.5)k=mix(vec3(.80,.07,.11),vec3(.45,.03,.06),r2);else if(a.w>.5)k=vec3(.62,.12,.12);
  c=vec4(k*beat,1.)*dim*smoothstep(0.,.25,land);
  gl_PointSize=max(1.,uRatio*(a.w>.5&&a.w<1.5?1.1:mix(1.,1.9,r3))*clamp(uLogo.z/560.,1.,1.6));
  gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0.,1.);
}`;
const GRAIN_FRAG = `in vec4 c;out vec4 o;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.32,r);o=c*a;}`;

async function mask(url: string, w: number) {
  const bmp = await createImageBitmap(await (await fetch(url)).blob());
  const h = Math.round((w * bmp.height) / bmp.width);
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const cx = cv.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const d = cx.getImageData(0, 0, w, h).data;
  return { w, h, on: (x: number, y: number) => {
    const i = ((y | 0) * w + (x | 0)) * 4;
    return d[i + 3] > 128 && d[i + 1] > 120;
  } };
}

/** Random points inside the letters, down the thread, and inside the spider. */
async function grains(small: boolean) {
  const [L, S] = await Promise.all([mask(IMG + "letters.webp", 640), mask(IMG + "spider-mask.png", 160)]);
  const nL = small ? 21000 : 56000, nT = small ? 260 : 500, nS = small ? 2600 : 6000;
  const out = new Float32Array((nL + nT + nS) * 4);
  let i = 0;
  const put = (x: number, y: number, k: number) => {
    out[i++] = x; out[i++] = y; out[i++] = Math.random(); out[i++] = k;
  };
  const fill = (m: typeof L, n: number, set: (x: number, y: number) => void) => {
    for (let c = 0, guard = 0; c < n && guard < n * 12; guard++) {
      const x = Math.random() * m.w, y = Math.random() * m.h;
      if (m.on(x, y)) { set(x / m.w, y / m.w); c++; }
    }
  };
  const drop = 0.17, size = 0.115;
  fill(L, nL, (x, y) => put(x, y, 0));
  for (let c = 0; c < nT; c++) put((Math.random() - 0.5) * 0.0012, Math.random() * (drop + 0.01), 1);
  fill(S, nS, (x, y) => put((x - 0.502) * size, drop + y * size, 2));
  return { data: out.subarray(0, i), count: i / 4 };
}

export async function footerScene(host: HTMLElement, footer: HTMLElement, lost: () => void): Promise<{ stop(): void } | null> {
  const canvas = document.createElement("canvas");
  canvas.className = "foot-canvas";
  const gl = getGL(canvas, lost);
  if (!gl) return null;
  host.appendChild(canvas);

  const small = isSmall();
  const still = prefersStill();
  let stopped = false;
  let stopLoop = () => {};

  const water = footer.querySelector<HTMLElement>("[data-foot-water]")!;
  const sky = footer.querySelector<HTMLElement>("[data-foot-sky]")!;
  const crow = footer.querySelector<HTMLButtonElement>("[data-foot-crow]")!;

  const box = { w: 1, h: 1, ratio: 1, plate: [0, 0, 1, 1], logo: [0, 0, 1], wl: 1 };
  const layout = (w: number, h: number, ratio: number) => {
    const wl = water.offsetTop;
    // Cover the width, and reach high enough that only plain cloud is above.
    const ph = Math.max(w / 1.5205, (wl * (small ? 0.8 : 0.97)) / WATERLINE);
    const pw = ph * 1.5205;
    const focus = small ? 0.74 : 0.5;
    const x = Math.min(0, Math.max(w - pw, w / 2 - focus * pw));
    const lw = Math.min(sky.clientWidth, (sky.clientHeight * 0.62) / LETTERS_RATIO);
    Object.assign(box, {
      w, h, ratio, wl,
      plate: [x, wl - ph * WATERLINE, pw, ph],
      logo: [sky.offsetLeft + (sky.clientWidth - lw) / 2, sky.offsetTop + sky.clientHeight * 0.08, lw],
    });
    crow.style.left = `${x + CROW_EYE[0] * pw + 0.018 * pw}px`;
    crow.style.top = `${box.plate[1] + CROW_EYE[1] * ph + 0.02 * ph}px`;
  };

  const ptr = { x: -999, y: -999, on: 0, target: 0, swing: 0, vs: 0, eye: 0, eyeTo: 0, burst: 0, lastRing: 0 };
  const rings = Array.from({ length: 5 }, () => [0, 0, 99]);
  const ring = (x: number, y: number) => {
    rings.pop();
    rings.unshift([x, y, 0]);
  };
  const at = (e: PointerEvent) => {
    const r = footer.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const move = (e: PointerEvent) => {
    const [x, y] = at(e);
    if (y < box.wl) ptr.vs += Math.max(-1, Math.min(1, (x - ptr.x) / 60)) * 0.04 * (ptr.x > -900 ? 1 : 0);
    ptr.x = x;
    ptr.y = y;
    ptr.target = 1;
    const now = performance.now();
    if (y > box.wl && now - ptr.lastRing > 220) {
      ptr.lastRing = now;
      ring(x, y);
    }
  };
  const leave = () => { ptr.target = 0; };
  const down = (e: PointerEvent) => {
    const [x, y] = at(e);
    if (y > box.wl) ring(x, y);
  };
  const wake = () => { ptr.eyeTo = 1; };
  const sleep = () => { ptr.eyeTo = 0; };
  const caw = () => {
    ptr.burst = 1;
    ptr.vs += 0.35;
    ptr.eyeTo = 1;
  };
  footer.addEventListener("pointermove", move, { passive: true });
  footer.addEventListener("pointerleave", leave);
  footer.addEventListener("pointerdown", down, { passive: true });
  crow.addEventListener("pointerenter", wake);
  crow.addEventListener("pointerleave", sleep);
  crow.addEventListener("focus", wake);
  crow.addEventListener("blur", sleep);
  crow.addEventListener("click", caw);

  (async () => {
    const [pic, pts] = await Promise.all([loadTex(gl, IMG + (small ? "flood-m.webp" : "flood.webp")), grains(small)]);
    if (stopped) return;
    const scene = program(gl, FULL_VERT, SCENE);
    const dots = program(gl, GRAIN_VERT, GRAIN_FRAG);
    await Promise.all([scene.ready, dots.ready]);
    if (stopped) return;
    const none = gl.createVertexArray();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, pts.data, gl.STATIC_DRAW);
    const loc = dots.attrib("a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let rise = still ? 1 : 0;
    let name = rise;
    const loop = startLoop(gl, {
      dpr: small ? 1.6 : 1.5,
      resize: layout,
      frame(now, dt) {
        const t = still ? 12 : now % 3600;
        const r = footer.getBoundingClientRect();
        const reach = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height * 0.97)));
        // The name is whole by the time it reaches the middle of the screen, however tall the footer is.
        const mid = r.top + box.logo[1] + (box.logo[2] * LETTERS_RATIO) / 2;
        const near = Math.min(1, Math.max(reach, (window.innerHeight - mid) / (window.innerHeight * 0.45), 0));
        const k = 1 - Math.exp(-dt * 3.2);
        name = still ? 1 : name + (near - name) * k;
        rise = still ? 1 : rise + (reach - rise) * k;
        ptr.on += (ptr.target - ptr.on) * (1 - Math.exp(-dt * 6));
        ptr.eye += (ptr.eyeTo - ptr.eye) * k;
        ptr.burst *= Math.exp(-dt * 1.9);
        ptr.vs += -ptr.swing * 14 * dt;
        ptr.vs *= Math.exp(-dt * 0.9);
        ptr.swing += ptr.vs * dt * 4;
        rings.forEach((x) => { x[2] += dt; });

        gl.disable(gl.BLEND);
        gl.bindVertexArray(none);
        scene.use();
        bindTex(gl, 0, pic.tex, scene.u("uPic"));
        gl.uniform2f(scene.u("uSize"), box.w, box.h);
        gl.uniform4fv(scene.u("uPlate"), box.plate);
        gl.uniform1f(scene.u("uT"), t);
        gl.uniform1f(scene.u("uRise"), Math.min(1, rise * 1.55));
        gl.uniform1f(scene.u("uEye"), ptr.eye);
        gl.uniform1f(scene.u("uRatio"), box.ratio);
        gl.uniform3fv(scene.u("uRing"), rings.flat());
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.enable(gl.BLEND);
        gl.bindVertexArray(vao);
        dots.use();
        gl.uniform2f(dots.u("uSize"), box.w, box.h);
        gl.uniform3fv(dots.u("uLogo"), box.logo);
        gl.uniform2f(dots.u("uHang"), 0.935, LETTERS_RATIO * 0.93);
        gl.uniform3f(dots.u("uPointer"), ptr.x, ptr.y, ptr.on);
        gl.uniform1f(dots.u("uForce"), ptr.on);
        gl.uniform1f(dots.u("uT"), t);
        gl.uniform1f(dots.u("uRise"), name);
        gl.uniform1f(dots.u("uWater"), box.wl);
        gl.uniform1f(dots.u("uRatio"), box.ratio);
        gl.uniform1f(dots.u("uSwing"), ptr.swing);
        gl.uniform1f(dots.u("uBurst"), ptr.burst);
        for (const flip of [1, 0]) {
          gl.uniform1f(dots.u("uFlip"), flip);
          gl.drawArrays(gl.POINTS, 0, pts.count);
        }
        canvas.dataset.on = "";
      },
    });
    stopLoop = loop.stop;
  })().catch((e) => {
    // The still picture underneath stays; the links never depend on this.
    if (process.env.NODE_ENV === "development") console.error("[footer]", e);
    lost();
  });

  return { stop() {
    stopped = true;
    stopLoop();
    footer.removeEventListener("pointermove", move);
    footer.removeEventListener("pointerleave", leave);
    footer.removeEventListener("pointerdown", down);
    crow.removeEventListener("pointerenter", wake);
    crow.removeEventListener("pointerleave", sleep);
    crow.removeEventListener("focus", wake);
    crow.removeEventListener("blur", sleep);
    crow.removeEventListener("click", caw);
    canvas.remove();
  } };
}
