// The Starfault city, live. Path-traced pictures of one street (lit by sky, by street lamps, by windows, and wrecked)
// are relit and combined here every frame, with real sky photos behind and simulated fire on top.

const PLATE = 16 / 9;
const CAMERA = {x: 1.2, y: -14, z: 21, pitch: (3.6 * Math.PI) / 180, yaw: (0.4 * Math.PI) / 180, zoom: 27 / 36, shift: 0.03};
export const IMPACT_Y = 98;
const FAR = 40;

/** A spot in the city, in meters, to its place in the picture (0 to 1, from the bottom left) and its distance. */
export function project(x, y, z) {
  const dx = x - CAMERA.x;
  const dy = y - CAMERA.y;
  const dz = z - CAMERA.z;
  const ahead = -Math.sin(CAMERA.yaw) * dx + Math.cos(CAMERA.yaw) * dy;
  const side = Math.cos(CAMERA.yaw) * dx + Math.sin(CAMERA.yaw) * dy;
  const deep = ahead * Math.cos(CAMERA.pitch) + dz * Math.sin(CAMERA.pitch);
  const up = -ahead * Math.sin(CAMERA.pitch) + dz * Math.cos(CAMERA.pitch);
  return {u: 0.5 + (side / deep) * CAMERA.zoom, v: 0.5 + ((up / deep) * CAMERA.zoom - CAMERA.shift) * PLATE, deep, m: CAMERA.zoom / deep};
}
const near = (deep) => 0.08 + 0.92 / (1 + deep / FAR);

const VERT = `attribute vec2 p;varying vec2 s;void main(){s=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

const scene = (soon) => `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 s;
uniform sampler2D tSky,tStreet,tWin,tIds,tDepth,tBloom,tClouds,tStars,tNoise,tMoon;
uniform vec4 uMap,uMoon;uniform vec2 uReg,uDrift,uRes;uniform float uT,uMinute,uStreet,uStars,uGrain,uTail;
uniform vec3 uTop,uLow,uAmb,uHaze,uCloud;
${soon ? `uniform sampler2D tAfter,tDepthB;uniform vec2 uImp;uniform vec4 uRock;uniform vec2 uDir;uniform float uSince,uWords,uFalling,uHeat;` : ''}
vec3 dec(sampler2D t,vec2 p,float k){vec3 e=texture2D(t,p).rgb;e*=e;return e/(1.03-e)/k;}
float ns(vec2 p){return texture2D(tNoise,p).r;}
float fbm(vec2 p){float a=0.;float w=.5;for(int i=0;i<5;i++){a+=w*texture2D(tNoise,p).r;p=p*2.03+vec2(.17,.31);w*=.5;}return a;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 hot(float h){return vec3(pow(h,1.1)*5.2,pow(h,2.3)*2.9,pow(h,4.2)*1.7);}
void main(){
  vec2 uv=uMap.xy+s*uMap.zw;
  vec2 q=vec2((uv.x-uReg.x)/uReg.y,uv.y);
  float d=texture2D(tDepth,q).r;
  vec2 mv=uDrift*(d-.2);
  uv+=mv;q=vec2((uv.x-uReg.x)/uReg.y,uv.y);d=texture2D(tDepth,q).r;
  float land=smoothstep(.015,.06,d);
  float haze=pow(clamp(1.-d*1.12,0.,1.),2.6);
  vec2 wide=vec2(uv.x*${PLATE.toFixed(4)},uv.y);

  // sky: photographed clouds and stars
  float up=clamp((uv.y-.34)/.66,0.,1.);
  vec3 sky=mix(uLow,uTop,pow(up,.62));
  vec2 cp=vec2(uv.x*.84+uT*.0011,.05+up*.86);
  float cl=texture2D(tClouds,cp).r;
  vec3 st=texture2D(tStars,vec2(uv.x*.86+.07,.02+uv.y*.96)).rgb;st=pow(st,vec3(2.2));
  float tw=.72+.56*ns(wide*2.1+vec2(uT*.021,-uT*.013));
  sky+=max(st-.012,0.)*uStars*tw*(1.-cl*.92)*smoothstep(.05,.5,up)*1.5;
  vec2 mp=(gl_FragCoord.xy-uMoon.xy)/uMoon.z;
  float md=length(mp);
  sky+=(vec3(.62,.60,.80)*(.11/(1.+md*md*.55))+vec3(.5,.46,.75)*.05*exp(-md*.16))*uMoon.w;
  vec4 mo=texture2D(tMoon,mp*.4926+.5);
  float disc=mo.a*step(md,1.02);
  sky=mix(sky,sky*.4+pow(mo.rgb,vec3(1.7))*vec3(1.5,1.42,1.36),disc*uMoon.w);
  sky=mix(sky,uCloud*(.5+cl*.8)+sky*.15,cl*(.70-.45*disc)*smoothstep(1.,.45,up*.8));
  sky+=uMoon.w*cl*vec3(.30,.29,.38)*.55/(1.+md*md*.28);

  // the street, light by light
  float id=texture2D(tIds,q).r;
  vec3 w=dec(tWin,q,1.6);
  float has=step(.01,id);
  float off=30.+pow(id,.75)*380.;float on=500.+fract(id*91.7)*170.;
  float lit=max(1.-clamp((uMinute-off)/3.,0.,1.),clamp((uMinute-on)/3.,0.,1.));
  if(id>.998)lit=1.;
  float all=max(1.-clamp((uMinute-60.)/330.,0.,1.),clamp((uMinute-520.)/150.,0.,1.));
  vec3 bl=texture2D(tBloom,q).rgb;bl*=bl;
  vec3 amb=dec(tSky,q,1.4);
  vec3 col=amb*uAmb+dec(tStreet,q,1.2)*uStreet+w*mix(mix(.10,1.,all),mix(.015,1.,lit),has)*.85;
  vec3 glow=vec3(1.,.66,.36)*bl.r*all*.55+vec3(1.,.55,.34)*bl.g*uStreet*.62;
  col=mix(col,uHaze*(1.+bl.r*all*1.4+bl.g*1.2),haze*.80);
  col=mix(sky,col,land)+glow*(.35+.65*land);
${soon ? `
  // the light it throws while it falls
  vec2 fp=(gl_FragCoord.xy-uRock.xy)/uRock.z;
  float far2=dot(fp,fp);
  if(uFalling>0.){
    float k=uFalling;
    col+=land*amb*vec3(5.2,2.1,.7)*k*k*(1.+4./(1.+far2*.02));
    col+=(1.-land)*(cl*.9+.10)*vec3(1.5,.55,.17)*k*18./(18.+far2);
    col+=vec3(1.,.42,.13)*k*(1.5/(1.+far2*.55)+.25*exp(-sqrt(far2)*.13));
    float al=dot(fp,uDir),pe=dot(fp,vec2(-uDir.y,uDir.x));
    if(al>-2.2&&al<60.){
      float a=max(al,0.);
      float wob=fbm(vec2(a*.030-uT*1.1,pe*.045+.3));
      float fine=fbm(vec2(a*.085-uT*2.6,pe*.16));
      float wd=.95+a*.105;
      float body=1.-abs(pe+(wob-.48)*wd*1.5)/wd;
      body-=max(-al,0.)*max(-al,0.)*.9;
      float fl=smoothstep(.0,.9,body*(.45+fine*1.35))*exp(-a*.058);
      float sm=smoothstep(.0,.8,(1.-abs(pe+(wob-.48)*wd*2.2)/(wd*1.7)))*smoothstep(4.,16.,a)*exp(-a*.025);
      col=mix(col,vec3(.10,.07,.075)+vec3(.9,.32,.09)*exp(-a*.09),sm*.72*k*smoothstep(.25,.75,fine+.12));
      col+=hot(clamp(fl*1.15,0.,1.25))*k;
    }
    col+=vec3(6.,4.4,2.9)*exp(-far2*1.7)*k;
  }
  // the wave of dust leaves the wreck behind it
  if(uSince>0.){
    vec2 g=(uv-uImp)*vec2(${PLATE.toFixed(4)},1.);g.y*=g.y>0.?.80:2.2;
    float n1=fbm(wide*.55+vec2(uT*.012,-uT*.03));
    float n2=fbm(wide*1.3+vec2(-uT*.02,-uT*.05)+n1*.35);
    float r=length(g)+(n2-.48)*.22;
    float reach=uSince*.62-.02;
    float k=smoothstep(reach,reach-.10,r);
    float dB=texture2D(tDepthB,q).r;
    float landB=smoothstep(.015,.06,dB);
    float hB=pow(clamp(1.-dB*1.05,0.,1.),2.);
    float fk=.90+.16*ns(vec2(uT*.13,.2))+.10*ns(vec2(uT*.71,.7));
    vec3 ruin=dec(tAfter,q,1.3)*(1.05*fk+uHeat*2.2)+vec3(1.,.40,.13)*bl.b*(.75*fk+uHeat);
    float smoke=smoothstep(.36,.66,fbm(vec2(wide.x*.42+uT*.004+n1*.22,wide.y*.30-uT*.016))+.10*smoothstep(.75,.0,abs(uv.x-.5)));
    vec3 fireSky=mix(vec3(.62,.185,.075),vec3(.045,.024,.036),pow(clamp((uv.y-.24)/.62,0.,1.),.55));
    vec3 skyB=fireSky*(.55+.75*n2)*fk+max(st-.02,0.)*.5*(1.-smoke)*up+sky*.10;
    skyB=mix(skyB,mix(vec3(.17,.066,.040),vec3(.016,.012,.017),smoothstep(.28,.85,uv.y)),smoke*.88);
    ruin=mix(ruin,vec3(.30,.105,.055)*(.5+n1*.95)*fk,hB*.66);
    float low=smoothstep(.42,.05,uv.y+(n2-.5)*.18);
    ruin=mix(ruin,vec3(.20,.085,.055)*(.35+n2*1.1),low*.30*smoothstep(.35,.7,n1+.06));
    vec3 aft=mix(skyB,ruin,landB)+vec3(1.,.40,.13)*bl.b*.30*(1.-landB);
    col=mix(col,aft,k);
    // rolling dust
    float bandy=exp(-pow((r-reach+.06)/.17,2.))*exp(-uSince*.42);
    float left=k*exp(-uSince*.36);
    float tall=smoothstep(.62+.18*n1,.10,uv.y-uImp.y*.5);
    vec2 dp=wide*.9+vec2(-uT*.02,-uT*.045);float n4=fbm(dp+n1*.10);
    float dn=clamp((bandy*2.1+left*1.25)*tall*smoothstep(.22,.62,n4+.08),0.,1.);
    float sh=clamp(.40+(n4-fbm(dp+vec2(.020,-.034)+n1*.10))*3.6,0.,1.);
    vec3 dc=mix(vec3(.050,.036,.036),vec3(.19,.125,.095),sh)+vec3(1.6,.56,.16)*exp(-length(g)*3.4)*(uHeat*1.6+.12);
    col=mix(col,dc,dn*.96);
    col+=vec3(3.4,2.5,1.7)*smoothstep(.035,0.,abs(r-reach-.05))*exp(-uSince*3.2)*.5;
  }
  float sd=uWords*smoothstep(.30,.62,uv.y)*.52;col*=1.-sd;
` : `vec2 tx=(s-vec2(.5,.58))*vec2(1.5,2.1);col*=1.-.50*exp(-dot(tx,tx)*2.2);`}
  vec2 vg=s-.5;col*=1.-dot(vg,vg)*.75;
  col=pow(aces(col*1.12),vec3(.4545));
${soon ? `col=1.-(1.-col)*(1.-vec3(1.,.93,.82)*clamp(exp(-uSince*3.6)*1.7,0.,1.)*step(0.,uSince));` : ''}
  float gr=fract(sin(dot(gl_FragCoord.xy+fract(uGrain)*91.,vec2(12.9898,78.233)))*43758.5453)-.5;
  gl_FragColor=vec4(col+gr*.034,1.);
}`;

const SPRITE_V = `attribute vec4 p;attribute vec4 a;attribute vec4 b;varying vec2 c;varying vec4 A;varying vec4 B;varying vec2 w;uniform vec4 uMap;
void main(){c=p.zw;A=a;B=b;w=p.xy;gl_Position=vec4((p.xy-uMap.xy)/uMap.zw*2.-1.,0.,1.);}`;
// kind 0: a cell of a picture sheet, 1: a glow, 2: a flying chunk
const SPRITE_F = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 c;varying vec4 A;varying vec4 B;varying vec2 w;uniform sampler2D tSheet,tDepth,tNoise;uniform vec2 uReg,uCell;uniform float uKind,uSoft;uniform vec3 uTint;
void main(){
  float d=texture2D(tDepth,vec2((w.x-uReg.x)/uReg.y,w.y)).r;
  vec4 o;
  if(uKind<.5){
    vec2 q=clamp(c,.004,.996)*uCell;
    vec4 x=mix(texture2D(tSheet,A.xy+q),texture2D(tSheet,A.zw+q),B.x);
    o=x*B.y;o.a*=B.w;o.rgb*=mix(uTint,vec3(1.),smoothstep(.45,.75,x.r));
    o*=1.-smoothstep(B.z,B.z+uSoft,d);
  }else if(uKind<1.5){
    vec2 q=c*2.-1.;float r=dot(q,q);float g=max(0.,1.-r);
    o=vec4(A.rgb*(g*g*g*A.a+pow(g,24.)*B.x),0.);
    o*=1.-smoothstep(B.z,B.z+uSoft,d);
  }else{
    vec2 q=c*2.-1.;float n=texture2D(tNoise,c*.22+A.zw).r;float n3=texture2D(tNoise,c*.9+A.zw).r;
    float m=smoothstep(.0,.34,(.62+n*.55)-length(q));
    vec3 k=vec3(.040,.028,.028)+vec3(.16,.085,.055)*smoothstep(.35,.8,n3+q.y*.25)+vec3(1.,.38,.09)*A.y*(.5+n3*.9);
    o=vec4(k,1.)*m*A.x;o*=1.-smoothstep(B.z,B.z+uSoft,d);
  }
  gl_FragColor=o;
}`;

function program(gl, vert, frag) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const {name} = gl.getActiveUniform(p, i);
    at[name] = gl.getUniformLocation(p, name);
  }
  return {p, at};
}

/** Soft repeating noise, made once in the browser. */
function noisePixels(n = 256) {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out = new Float32Array(n * n);
  for (const [cells, weight] of [[8, 0.5], [16, 0.3], [32, 0.2]]) {
    const grid = Float32Array.from({length: cells * cells}, rand);
    const k = n / cells;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const gx = Math.floor(x / k);
        const gy = Math.floor(y / k);
        let fx = x / k - gx;
        let fy = y / k - gy;
        fx = fx * fx * (3 - 2 * fx);
        fy = fy * fy * (3 - 2 * fy);
        const at = (i, j) => grid[(j % cells) * cells + (i % cells)];
        out[y * n + x] += weight * ((at(gx, gy) * (1 - fx) + at(gx + 1, gy) * fx) * (1 - fy) + (at(gx, gy + 1) * (1 - fx) + at(gx + 1, gy + 1) * fx) * fy);
      }
    }
  }
  return Uint8Array.from(out, (v) => Math.min(255, Math.max(0, (v - 0.5) * 1.5 * 255 + 128)));
}

const load = (src) =>
  new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => fail(new Error(`Could not load ${src}`));
    img.src = src;
  });

const DIR = '/img/scene/';

/** Loads everything and returns {draw, sprites, resize, destroy}, or throws if this browser can't show it. */
export async function createCity(canvas, {soon = false, alive = () => true} = {}) {
  const gl = canvas.getContext('webgl', {alpha: false, antialias: false, depth: false, powerPreference: 'high-performance'});
  if (!gl) throw new Error('No WebGL');
  const box = canvas.getBoundingClientRect();
  const small = Math.min(screen.width, screen.height) < 700 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
  // Tall screens only ever see the middle of the picture, so they get just that part.
  const set = box.width / box.height < 0.62 && small ? {dir: `${DIR}tall/`, reg: [0.31, 0.38]} : {dir: `${DIR}wide/`, reg: [0, 1]};
  const files = {
    tSky: `${set.dir}sky.webp`, tStreet: `${set.dir}street.webp`, tWin: `${set.dir}win.webp`, tIds: `${set.dir}ids.webp`, tDepth: `${set.dir}depth.webp`,
    tBloom: `${set.dir}bloom.webp`, tClouds: `${DIR}clouds.webp`, tStars: `${DIR}stars.webp`, tMoon: `${DIR}moon.webp`,
    ...(soon
      ? {tAfter: `${set.dir}after.webp`, tDepthB: `${set.dir}depth-after.webp`, fire: `${DIR}fire.webp`, blast: `${DIR}blast${small ? '-s' : ''}.webp`}
      : {cars: `${DIR}cars.webp`}),
  };
  const names = Object.keys(files);
  const images = await Promise.all(names.map((k) => load(files[k])));
  if (!alive()) return null;

  const tex = {};
  const upload = (name, img, i) => {
    const t = (tex[name] = {t: gl.createTexture(), unit: i, w: img.width, h: img.height});
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t.t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    const alpha = ['tMoon', 'fire', 'blast', 'cars'].includes(name) ? gl.RGBA : gl.RGB;
    gl.texImage2D(gl.TEXTURE_2D, 0, alpha, alpha, gl.UNSIGNED_BYTE, img);
    const f = name === 'tIds' ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  // Drawing sheets sit on the same slots as pictures the sprites don't use, to stay inside 16 slots.
  names.forEach((k, i) => upload(k, images[i], i));
  const nUnit = names.length;
  gl.activeTexture(gl.TEXTURE0 + nUnit);
  const noise = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, noise);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noisePixels());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  const main = program(gl, VERT, scene(soon));
  const spr = program(gl, SPRITE_V, SPRITE_F);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loose = gl.createBuffer();
  const pool = new Float32Array(12 * 6 * 420);

  const map = [0, 0, 1, 1];
  const frame = (focusV, shake = [0, 0]) => {
    const a = canvas.width / canvas.height;
    let w = a > PLATE ? 1 : a / PLATE;
    let h = a > PLATE ? PLATE / a : 1;
    w *= 0.965;
    h *= 0.965;
    w = Math.min(w, set.reg[1] * 0.97);
    map[0] = 0.5 - w / 2 + shake[0];
    map[1] = Math.max(0.004, Math.min(0.996 - h, focusV - h / 2)) + shake[1];
    map[2] = w;
    map[3] = h;
  };

  return {
    gl, map, small, frame,
    /** Picture place to canvas pixels. */
    px: (u, v) => [((u - map[0]) / map[2]) * canvas.width, ((v - map[1]) / map[3]) * canvas.height],
    draw(set3) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(main.p);
      for (const [name, t] of Object.entries(tex)) if (main.at[name]) gl.uniform1i(main.at[name], t.unit);
      gl.uniform1i(main.at.tNoise, nUnit);
      gl.uniform4fv(main.at.uMap, map);
      gl.uniform2fv(main.at.uReg, set.reg);
      for (const [k, v] of Object.entries(set3)) {
        const at = main.at[k];
        if (!at) continue;
        if (typeof v === 'number') gl.uniform1f(at, v);
        else gl[`uniform${v.length}fv`](at, v);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const p = gl.getAttribLocation(main.p, 'p');
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
    /**
     * Draws flat pieces standing in the city. Each is {u, v, w, h, turn, a, b} in picture units,
     * where v is the middle, w and h are sizes as a share of the picture's width.
     */
    sprites(kind, list, {sheet, cell = [1, 1], wrecked = false, soft = 0.02, tint = [1, 1, 1]} = {}) {
      if (!list.length) return;
      let n = 0;
      for (const q of list.slice(0, 420)) {
        const c = Math.cos(q.turn || 0);
        const s = Math.sin(q.turn || 0);
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) {
          const x = (i - 0.5) * q.w;
          const y = (j - 0.5) * q.h;
          pool.set([q.u + x * c - y * s, q.v + (x * s + y * c) * PLATE, i, j, ...q.a, ...q.b], n);
          n += 12;
        }
      }
      gl.useProgram(spr.p);
      gl.uniform4fv(spr.at.uMap, map);
      gl.uniform2fv(spr.at.uReg, set.reg);
      gl.uniform1f(spr.at.uKind, kind);
      gl.uniform1f(spr.at.uSoft, soft);
      gl.uniform2fv(spr.at.uCell, cell);
      gl.uniform3fv(spr.at.uTint, tint);
      gl.uniform1i(spr.at.tSheet, sheet ? tex[sheet].unit : nUnit);
      gl.uniform1i(spr.at.tDepth, tex[wrecked ? 'tDepthB' : 'tDepth'].unit);
      gl.uniform1i(spr.at.tNoise, nUnit);
      gl.bindBuffer(gl.ARRAY_BUFFER, loose);
      gl.bufferData(gl.ARRAY_BUFFER, pool.subarray(0, n), gl.DYNAMIC_DRAW);
      ['p', 'a', 'b'].forEach((k, i) => {
        const at = gl.getAttribLocation(spr.p, k);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 48, i * 16);
      });
      gl.drawArrays(gl.TRIANGLES, 0, n / 12);
    },
    destroy() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}

export {near};
