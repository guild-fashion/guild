import { NOISE, bindTex, loadTex, program, type GL } from "@/lib/gl";

/**
 * Sinful White as cloth: the same simulated shirt as the launch film, one thin
 * layer you can see into, with ripples running down it. All the way round: the
 * yoke and the pleat on the back follow the Guild measurement drawings.
 */

const VERT = `
in vec3 p,r,n;in vec2 u,ao;in float m;
out vec3 R,N,Q;out vec2 U,A;flat out float M;
uniform vec4 uAt;uniform vec2 uView;uniform float uYaw,uPitch,uSwing,uT,uWind;
void main(){
  vec3 q=p,nn=normalize(n);
  // Held at the collar, free at the hem and the cuffs.
  float low=smoothstep(.36,-.42,q.y);
  float gust=.72+.28*sin(uT*.63)+.16*sin(uT*1.37+1.);
  float a=uWind*low*gust*.025;
  vec3 k1=vec3(12.,5.,6.),k2=vec3(-19.,8.,11.),k3=vec3(7.,-3.,-15.);
  float f1=dot(q,k1)+uT*2.5,f2=dot(q,k2)+uT*3.7,f3=dot(q,k3)+uT*1.9;
  float w=sin(f1)+.42*sin(f2)+.6*sin(f3);
  vec3 g=(k1*cos(f1)+.42*k2*cos(f2)+.6*k3*cos(f3))*a;
  // Pushed out from the middle, not along the normal: both sides of a seam move together.
  vec3 out_=normalize(vec3(q.x*.6,0.,q.z+.001));g*=dot(nn,out_);
  q+=out_*w*a;nn=normalize(nn-(g-nn*dot(g,nn)));
  float sway=uWind*low*low*gust;
  q.z+=sway*(.030*sin(uT*1.25-q.y*2.2)+.018);q.x+=sway*.022*sin(uT*.9+q.y*2.6);
  float c=cos(uYaw),s=sin(uYaw);
  q=vec3(q.x*c+q.z*s,q.y,q.z*c-q.x*s);nn=vec3(nn.x*c+nn.z*s,nn.y,nn.z*c-nn.x*s);
  float d=cos(uPitch),b=sin(uPitch);q=vec3(q.x,q.y*d-q.z*b,q.y*b+q.z*d);nn=vec3(nn.x,nn.y*d-nn.z*b,nn.y*b+nn.z*d);
  // Hangs from the hook, a little above the collar.
  vec2 h=vec2(q.x,q.y-.62);float k=cos(uSwing),l=sin(uSwing);q.xy=vec2(h.x*k-h.y*l,h.x*l+h.y*k+.62);
  float f=1./(1.-q.z*.42);vec2 px=uAt.xy+vec2(q.x,-q.y)*uAt.z*f;
  R=r;N=nn;Q=q;U=u*8.;A=ao;M=m;
  gl_Position=vec4(px.x/uView.x*2.-1.,1.-px.y/uView.y*2.,-q.z*.8,1.);
}`;

const FRAG = `
in vec3 R,N,Q;in vec2 U,A;flat in float M;out vec4 o;
uniform sampler2D uTex,uPrint,uLabel;uniform vec3 uTint;uniform float uWhite,uMud,uAlpha;
${NOISE}
float line(float v,float w){float e=fwidth(v);return smoothstep(w+e,w,abs(v));}
void main(){
  // Metres on the shirt as it was cut: x across, z up.
  float X=R.x*.7666+.01125,Z=R.y*.7666+1.248;bool front=R.z>.02;
  bool inside=!gl_FrontFacing&&M<.5;
  vec3 n=normalize(N);if(inside)n=-n;
  // Glowing white until the first mud lands.
  float fresh=uWhite*(1.-smoothstep(0.,.45,uMud));
  vec3 c;float weave=texture(uTex,U*4.4).r;
  if(M>1.5)c=pow(texture(uLabel,vec2(U.x,1.-U.y)).rgb,vec3(2.2));
  else if(M>.5){
    vec2 b=U*2.-1.;float r=length(b);c=vec3(.60,.52,.39)*(1.-.35*smoothstep(.62,.7,r)*smoothstep(.86,.78,r));
    vec2 h=abs(b)-.17;c*=mix(.25,1.,smoothstep(.07,.12,length(h)));
  }else{
    c=mix(vec3(.60,.515,.37),vec3(.86,.785,.625),weave);
    c*=.95+.10*vn(vec2(U.x*30.,U.y*900.));
    // Creases too fine for the mesh.
    vec2 w=vec2(X*9.,Z*5.+R.z*4.);float f=fbm(w);
    n=normalize(n+.16*vec3(f-fbm(w+vec2(.12,0.)),f-fbm(w+vec2(0.,.12)),0.)/.12*.6);
    float body=step(abs(X),.235),st=0.;
    if(front&&!inside){float x=X-((1.5-Z)*.036-.006);st=max(line(x-.0165,.0006),line(x+.0165,.0006))*step(Z,1.5);}
    if(!front&&!inside){
      st=line(Z-1.445-.012*cos(X*8.),.0007)*step(abs(X),.24);
      float run=smoothstep(1.16,1.42,Z)*step(Z,1.455);
      c*=1.-.30*run*max(line(X-.017,.0012),line(X+.017,.0012));
    }
    st=max(st,line(Z-1.022,.0006)*body);
    c*=1.-.34*st;
    vec2 d=vec2((X-.112)/.044,(Z-1.335)/.088);
    if(front&&!inside&&d.x>0.&&d.x<1.&&d.y>0.&&d.y<1.)c=mix(c,vec3(.006),texture(uPrint,vec2(d.x,1.-d.y),-1.).r);
    float l=dot(c,vec3(.3,.59,.11));c=mix(c,min(vec3(l*1.3)*vec3(.97,.995,1.),1.),uWhite);
    c=mix(c,vec3(.70+.22*smoothstep(.35,.75,l))*mix(.01,1.,smoothstep(.02,.4,l))*vec3(.985,.997,1.),fresh);
    // Mud climbs from the hem and the cuffs, in soaked patches with a few splashes above.
    if(uMud>.001){
    vec2 uv=vec2(R.x+.5+R.z*.4,.5-R.y);
    vec2 g=uv*6.+vec2(fbm(uv*9.),fbm(uv*9.+5.))*1.6;float soak=fbm(g);
    float lift=uMud*1.5-(1.-uv.y)*1.05;
    float m=smoothstep(-.05,.28,lift+(soak-.5)*1.1)*step(.001,uMud);
    float drip=smoothstep(.56,.74,fbm(uv*vec2(48.,38.)+soak*3.))*smoothstep(-.35,.25,lift);
    float dirt=clamp(m*(.55+.75*soak)+drip*.22,0.,1.)*smoothstep(0.,.12,uMud);
    c=mix(c,c*vec3(.12,.05,.018),dirt*.93)*(1.-.16*uMud);}
  }
  // One lamp, high on the left, and what the room gives back.
  vec3 L=normalize(vec3(-.52,.62,.60));float d=dot(n,L),ao=inside?A.y*.55:A.x;
  ao=pow(ao,1.5);float key=max(0.,(d+.12)/1.12);key=mix(key*key,key,.45)*mix(.3,1.,ao);
  float sky=.5+.5*n.y,side=max(0.,dot(n,normalize(vec3(.8,.05,.25))));
  float thin=max(0.,-d)*(inside?.0:.10);
  vec3 lit=vec3(1.,.965,.91)*key*.98+vec3(.80,.90,1.)*(.035+.06*sky+.085*side*side)*ao+vec3(1.,.8,.55)*thin;
  lit+=vec3(.9,.95,1.)*pow(1.-clamp(n.z,0.,1.),3.)*.07*ao;
  // Fresh white throws the street lamp back: it stays bright even where the lamp is not.
  if(M<.5)lit=mix(lit,lit*1.02+vec3(.085,.088,.094)*ao,fresh);
  if(inside)lit*=.55;
  c=pow(clamp(c*lit,0.,1.),vec3(1./2.2));
  o=vec4(c*uTint,1.)*uAlpha;
}`;

export interface ShirtPose {
  x: number;
  y: number;
  /** Height in CSS pixels. */
  size: number;
  yaw: number;
  pitch: number;
  swing: number;
  wind: number;
  time: number;
  white: number;
  mud: number;
  alpha: number;
  tint: [number, number, number];
}

export interface Shirt {
  draw(view: [number, number], pose: ShirtPose): void;
}

const IMG = "/images/sinful-white/";
const STRIDE = 24;

/** Undoes scripts/pack-shirt.mjs, byte for byte. */
function unpack(src: Uint8Array): ArrayBuffer {
  const out = new Uint8Array(src.length);
  out.set(src.subarray(0, 8));
  const [verts, count] = new Uint32Array(out.buffer, 0, 2);
  let at = 8;
  const words = (from: number, step: number, n: number) => {
    let v = 0;
    for (let i = 0, o = from; i < n; i++, o += step) {
      const z = src[at + i] | (src[at + n + i] << 8);
      v = (v + ((z >> 1) ^ -(z & 1))) & 0xffff;
      out[o] = v;
      out[o + 1] = v >> 8;
    }
    at += n * 2;
  };
  for (let f = 0; f < 16; f += 2) words(8 + f, STRIDE, verts);
  for (let f = 16; f < STRIDE; f++) {
    let v = 0;
    for (let i = 0, o = 8 + f; i < verts; i++, o += STRIDE) out[o] = v = (v + src[at++]) & 255;
  }
  words(8 + verts * STRIDE, 2, count);
  return out.buffer;
}

async function loadShirt(): Promise<ArrayBuffer> {
  // Phones from before 2023 cannot unpack it, so they take the plain file.
  const packs = typeof DecompressionStream !== "undefined";
  const file = packs ? "shirt.pack" : "shirt.bin";
  const r = await fetch(IMG + file);
  if (!r.ok || !r.body) throw new Error(`${file} ${r.status}`);
  if (!packs) return r.arrayBuffer();
  return unpack(new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()));
}

export async function createShirt(gl: GL): Promise<Shirt> {
  const prog = program(gl, VERT, FRAG);
  const [bin, weave, print, label] = await Promise.all([
    loadShirt(),
    loadTex(gl, `${IMG}linen.webp`, true),
    loadTex(gl, `${IMG}spider-print.webp`, true),
    loadTex(gl, `${IMG}label.webp`, true),
  ]);
  const [verts, count] = new Uint32Array(bin, 0, 2);
  await prog.ready;
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 8, verts * STRIDE), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(bin, 8 + verts * STRIDE, count), gl.STATIC_DRAW);
  const attrib = (name: string, size: number, type: number, norm: boolean, off: number) => {
    const l = prog.attrib(name);
    if (l < 0) return;
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, size, type, norm, STRIDE, off);
  };
  attrib("p", 3, gl.SHORT, true, 0);
  attrib("r", 3, gl.SHORT, true, 6);
  attrib("u", 2, gl.UNSIGNED_SHORT, true, 12);
  attrib("n", 3, gl.BYTE, true, 16);
  attrib("m", 1, gl.UNSIGNED_BYTE, false, 19);
  attrib("ao", 2, gl.UNSIGNED_BYTE, true, 20);
  gl.bindVertexArray(null);

  return {
    draw([w, h], s) {
      if (s.alpha <= 0.002) return;
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      prog.use();
      gl.bindVertexArray(vao);
      bindTex(gl, 0, weave.tex, prog.u("uTex"));
      bindTex(gl, 1, print.tex, prog.u("uPrint"));
      bindTex(gl, 2, label.tex, prog.u("uLabel"));
      gl.uniform4f(prog.u("uAt"), s.x, s.y, s.size * 0.965, 0);
      gl.uniform2f(prog.u("uView"), w, h);
      gl.uniform1f(prog.u("uYaw"), s.yaw);
      gl.uniform1f(prog.u("uPitch"), s.pitch);
      gl.uniform1f(prog.u("uSwing"), s.swing);
      gl.uniform1f(prog.u("uT"), s.time);
      gl.uniform1f(prog.u("uWind"), s.wind);
      gl.uniform1f(prog.u("uWhite"), s.white);
      gl.uniform1f(prog.u("uMud"), s.mud);
      gl.uniform1f(prog.u("uAlpha"), s.alpha);
      gl.uniform3fv(prog.u("uTint"), s.tint);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      gl.disable(gl.DEPTH_TEST);
    },
  };
}
