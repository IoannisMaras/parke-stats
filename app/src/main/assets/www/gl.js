// Μικρή μηχανή WebGL2: πλέγματα, σκιές, αντανάκλαση παρκέ, κερκίδα, σωματίδια.
(function () {
'use strict';
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};
const M = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3];
    return o;
  },
  basis: (x, y, z, p) => new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, p[0], p[1], p[2], 1]),
  t: (x, y, z) => M.basis([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, y, z]),
  s: (x, y, z) => M.basis([x, 0, 0], [0, y, 0], [0, 0, z], [0, 0, 0]),
  ts: (p, s) => M.basis([s[0], 0, 0], [0, s[1], 0], [0, 0, s[2]], p),
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return M.basis([1, 0, 0], [0, c, s], [0, -s, c], [0, 0, 0]); },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return M.basis([c, 0, -s], [0, 1, 0], [s, 0, c], [0, 0, 0]); },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return M.basis([c, s, 0], [-s, c, 0], [0, 0, 1], [0, 0, 0]); },
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  // Άκρο από το a στο b με ακτίνα r (το πλέγμα είναι κατά μήκος του y, 0..1)
  limb(a, b, rx, rz) {
    const d = V.sub(b, a), y = V.norm(d);
    let x = V.cross(y, Math.abs(y[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]); x = V.norm(x);
    const z = V.cross(x, y);
    return M.basis(V.mul(x, rx), d, V.mul(z, rz === undefined ? rx : rz), a);
  },
  look(e, c, up) {
    const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
  },
  persp(px, py, sx, sy, n, f) {
    return new Float32Array([px, 0, 0, 0, 0, py, 0, 0, -sx, -sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  },
  ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); }
};

// ---- Πλέγματα: {p,n,u,i}
const Geo = {
  lathe(prof, seg, sx = 1, sz = 1) {
    const g = { p: [], n: [], u: [], i: [] }, N = prof.length;
    const y0 = prof[0][1], y1 = prof[N - 1][1];
    for (let j = 0; j < N; j++) {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(N - 1, j + 1)];
      const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      for (let k = 0; k <= seg; k++) {
        const t = -Math.PI + 2 * Math.PI * k / seg, s = Math.sin(t), c = Math.cos(t);
        g.p.push(s * prof[j][0] * sx, prof[j][1], c * prof[j][0] * sz);
        const n = V.norm([s * dy / l / sx, -dr / l, c * dy / l / sz]); g.n.push(n[0], n[1], n[2]);
        g.u.push(k / seg, (prof[j][1] - y0) / (y1 - y0));
      }
    }
    const w = seg + 1;
    for (let j = 0; j < N - 1; j++) for (let k = 0; k < seg; k++) {
      const a = j * w + k; g.i.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
    }
    return g;
  },
  sphere(seg = 20, rings = 12) {
    const g = { p: [], n: [], u: [], i: [] }, w = seg + 1;
    for (let j = 0; j <= rings; j++) for (let k = 0; k <= seg; k++) {
      const f = Math.PI * j / rings, t = -Math.PI + 2 * Math.PI * k / seg;
      const x = Math.sin(f) * Math.sin(t), y = -Math.cos(f), z = Math.sin(f) * Math.cos(t);
      g.p.push(x, y, z); g.n.push(x, y, z); g.u.push(k / seg, j / rings);
    }
    for (let j = 0; j < rings; j++) for (let k = 0; k < seg; k++) { const a = j * w + k; g.i.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    return g;
  },
  box() {
    const g = { p: [], n: [], u: [], i: [] };
    [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]],
     [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]].forEach(([n, a, b]) => {
      const o = g.p.length / 3;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t]) => {
        for (let k = 0; k < 3; k++) g.p.push((n[k] + a[k] * s + b[k] * t) / 2);
        g.n.push(...n); g.u.push((s + 1) / 2, (t + 1) / 2);
      });
      g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    return g;
  },
  plane() { return { p: [-.5, 0, .5, .5, 0, .5, .5, 0, -.5, -.5, 0, -.5], n: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], u: [0, 0, 1, 0, 1, 1, 0, 1], i: [0, 1, 2, 0, 2, 3] }; },
  quad() { return { p: [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], u: [0, 0, 1, 0, 1, 1, 0, 1], i: [0, 1, 2, 0, 2, 3] }; },
  torus(R, r, a = 32, b = 10) {
    const g = { p: [], n: [], u: [], i: [] };
    for (let j = 0; j <= a; j++) for (let k = 0; k <= b; k++) {
      const t = 2 * Math.PI * j / a, f = 2 * Math.PI * k / b, c = Math.cos(t), s = Math.sin(t);
      g.p.push((R + r * Math.cos(f)) * c, r * Math.sin(f), (R + r * Math.cos(f)) * s);
      g.n.push(Math.cos(f) * c, Math.sin(f), Math.cos(f) * s); g.u.push(j / a, k / b);
    }
    const w = b + 1;
    for (let j = 0; j < a; j++) for (let k = 0; k < b; k++) { const q = j * w + k; g.i.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
    return g;
  }
};

const LIGHT = `
vec3 shade(vec3 base, vec3 n, vec3 v, float spec, float sh){
  vec3 l=normalize(vec3(.42,1.,.55)); vec3 l2=normalize(vec3(-.7,.45,.35));
  float d=max(dot(n,l),0.)*sh; float d2=max(dot(n,l2),0.);
  vec3 amb=mix(vec3(.20,.15,.13),vec3(.30,.40,.46),n.y*.5+.5);
  vec3 h=normalize(l+v); float s=pow(max(dot(n,h),0.),mix(12.,70.,spec))*spec*sh;
  float rim=pow(1.-max(dot(n,v),0.),3.);
  return base*(amb+d*vec3(1.75,1.6,1.4)+d2*vec3(.18,.34,.42))+s*vec3(1.,.95,.85)+rim*vec3(.10,.24,.28)*(.35+spec);
}
uniform float fog;
vec3 fin(vec3 c,float dist){
  c=mix(c,vec3(.010,.043,.058),smoothstep(12.,34.,dist)*fog);
  c=c*(1.+c*.12)/(1.+c*.62)*1.18; return pow(c,vec3(1./2.2));
}`;
const VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 u;
uniform mat4 VP,W,LVP; uniform mat3 N; uniform float mir; uniform vec4 uvx;
out vec3 vP,vN; out vec2 vU; out vec4 vL;
void main(){ vec4 w=W*vec4(p,1.); vP=w.xyz; vN=N*n; vU=u*uvx.xy+uvx.zw; vL=LVP*w; if(mir>.5) w.y=-w.y; gl_Position=VP*w; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP,vN; in vec2 vU; in vec4 vL; out vec4 o;
uniform vec4 col; uniform sampler2D tex; uniform sampler2DShadow shm; uniform float useT,spec,em,mir; uniform vec3 eye;
${LIGHT}
float shadow(){ vec3 q=vL.xyz/vL.w*.5+.5; if(q.x<.01||q.x>.99||q.y<.01||q.y>.99||q.z>1.) return 1.;
  float s=0.; q.z-=.0022; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++) s+=texture(shm,q+vec3(float(i),float(j),0.)*.0011); return s/9.; }
void main(){
  if(mir>.5&&vP.y<0.) discard;
  vec4 c=vec4(pow(col.rgb,vec3(2.2)),col.a);
  if(useT>.5){ vec4 t=texture(tex,vU); t.rgb=pow(t.rgb,vec3(2.2)); c*=t; if(c.a<.04) discard; }
  vec3 v=normalize(eye-vP); vec3 n=normalize(vN); if(mir<.5&&dot(n,v)<0.) n=-n;
  vec3 r=mix(shade(c.rgb,n,v,spec,shadow()),c.rgb*1.6,em);
  o=vec4(fin(r,distance(eye,vP)),c.a);
}`;
const SVS = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 LVP,W; void main(){ gl_Position=LVP*W*vec4(p,1.); }`;
const SFS = `#version 300 es
precision mediump float; void main(){}`;
const CVS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 u;
layout(location=3) in vec4 ip; layout(location=4) in vec4 ic;
uniform mat4 VP; uniform float T,E; out vec3 vP,vN,vC;
void main(){ float ph=ic.w*6.283; vec3 q=p; float c=cos(ip.w),s=sin(ip.w);
  float j=E*max(0.,sin(T*(7.+ic.w*3.)+ph))*.32+sin(T*1.1+ph)*.012;
  q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z); vN=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
  vP=q+ip.xyz+vec3(sin(T*.7+ph)*.02,j,0.); vC=u.y>1.5?mix(vec3(.62,.42,.30),vec3(.85,.66,.52),fract(ic.w*7.)):(u.y>.5?vec3(.10,.07,.06):ic.rgb);
  gl_Position=VP*vec4(vP,1.); }`;
const CFS = `#version 300 es
precision highp float; in vec3 vP,vN,vC; out vec4 o; uniform vec3 eye; ${LIGHT}
void main(){ vec3 b=pow(vC,vec3(2.2)); vec3 r=shade(b,normalize(vN),normalize(eye-vP),0.,1.)*.42; o=vec4(fin(r,distance(eye,vP)*1.1),1.); }`;
const PVS = `#version 300 es
layout(location=0) in vec4 p; layout(location=1) in vec4 c; uniform mat4 VP; uniform float px; out vec4 vC;
void main(){ gl_Position=VP*vec4(p.xyz,1.); gl_PointSize=p.w*px/gl_Position.w; vC=c; }`;
const PFS = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); if(d>.5) discard; o=vec4(vC.rgb,vC.a*smoothstep(.5,.36,d)); }`;

class Engine {
  constructor(cv) {
    this.cv = cv;
    const gl = this.gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.pm = this.prog(VS, FS); this.ps = this.prog(SVS, SFS); this.pc = this.prog(CVS, CFS); this.pp = this.prog(PVS, PFS);
    this.white = this.tex(null);
    const S = this.SH = 1024;
    this.sht = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sht);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.shf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shf);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sht, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.pv = gl.createVertexArray(); gl.bindVertexArray(this.pv); this.pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); gl.bindVertexArray(null);
    this.list = []; this.parts = [];
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  mesh(g, dyn) {
    const gl = this.gl, m = { vao: gl.createVertexArray(), n: g.i.length, b: [] };
    gl.bindVertexArray(m.vao);
    [[g.p, 3], [g.n, 3], [g.u, 2]].forEach(([d, s], i) => {
      const b = gl.createBuffer(); m.b.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.i), gl.STATIC_DRAW);
    gl.bindVertexArray(null); return m;
  }
  setPos(m, arr) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, m.b[0]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr); }
  tex(src, old, repeat) {
    const gl = this.gl, t = old || gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (!repeat) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  crowd(g, inst) {
    const gl = this.gl, m = this.mesh(g); gl.bindVertexArray(m.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
    for (const k of [3, 4]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, (k - 3) * 16); gl.vertexAttribDivisor(k, 1); }
    gl.bindVertexArray(null); m.count = inst.length / 8; this.cr = m;
  }
  add(mesh, W, mat) { this.list.push({ mesh, W, mat }); }
  one(d, u) {
    const gl = this.gl, W = d.W, m = d.mat, N = new Float32Array(9);
    for (let c = 0; c < 3; c++) { const l = W[c * 4] ** 2 + W[c * 4 + 1] ** 2 + W[c * 4 + 2] ** 2 || 1; for (let r = 0; r < 3; r++) N[c * 3 + r] = W[c * 4 + r] / l; }
    gl.uniformMatrix4fv(u.W, false, W); gl.uniformMatrix3fv(u.N, false, N);
    gl.uniform4f(u.col, m.c[0], m.c[1], m.c[2], m.a === undefined ? 1 : m.a);
    gl.uniform1f(u.spec, m.spec || 0); gl.uniform1f(u.em, m.em || 0); gl.uniform1f(u.useT, m.tex ? 1 : 0);
    const x = m.uv; gl.uniform4f(u.uvx, x ? x[0] : 1, x ? x[1] : 1, x ? x[2] : 0, x ? x[3] : 0);
    if (m.tex) gl.bindTexture(gl.TEXTURE_2D, m.tex);
    gl.bindVertexArray(d.mesh.vao); gl.drawElements(gl.TRIANGLES, d.mesh.n, gl.UNSIGNED_SHORT, 0);
  }
  render(o) { // {VP,eye,focus,floor,T,E}
    const gl = this.gl, L = this.list;
    const lp = V.add(o.focus, V.mul(V.norm([.42, 1, .55]), 14));
    const LVP = M.mul(M.ortho(6.5, 1, 30), M.look(lp, o.focus, [0, 0, -1]));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shf); gl.viewport(0, 0, this.SH, this.SH); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.ps.p); gl.uniformMatrix4fv(this.ps.u.LVP, false, LVP);
    for (const d of L) if (!d.mat.ns) { gl.uniformMatrix4fv(this.ps.u.W, false, d.W); gl.bindVertexArray(d.mesh.vao); gl.drawElements(gl.TRIANGLES, d.mesh.n, gl.UNSIGNED_SHORT, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.clearColor(.105, .235, .275, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = this.pm.u; gl.useProgram(this.pm.p);
    gl.uniformMatrix4fv(u.VP, false, o.VP); gl.uniformMatrix4fv(u.LVP, false, LVP); gl.uniform3fv(u.eye, o.eye); gl.uniform1f(u.fog, o.fog);
    gl.uniform1i(u.tex, 0); gl.uniform1i(u.shm, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sht); gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.white);
    gl.uniform1f(u.mir, 1); for (const d of L) if (!d.mat.nm) { const a = d.mat.a; if (a !== undefined && a < 1) continue; this.one(d, u); }
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(u.mir, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const f of o.floor) this.one(f, u);
    const tr = [];
    for (const d of L) { if (d.mat.mo) continue; if (d.mat.a !== undefined && d.mat.a < 1 || d.mat.blend) tr.push(d); else this.one(d, u); }
    if (this.cr) { const c = this.pc.u; gl.useProgram(this.pc.p); gl.uniformMatrix4fv(c.VP, false, o.VP); gl.uniform3fv(c.eye, o.eye); gl.uniform1f(c.fog, o.fog); gl.uniform1f(c.T, o.T); gl.uniform1f(c.E, o.E); gl.bindVertexArray(this.cr.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.cr.n, gl.UNSIGNED_SHORT, 0, this.cr.count); }
    gl.useProgram(this.pm.p); gl.depthMask(false);
    for (const d of tr) { if (d.mat.nd) gl.disable(gl.DEPTH_TEST); this.one(d, u); gl.enable(gl.DEPTH_TEST); }
    if (this.parts.length) {
      gl.useProgram(this.pp.p); gl.uniformMatrix4fv(this.pp.u.VP, false, o.VP); gl.uniform1f(this.pp.u.px, o.px);
      gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.parts), gl.DYNAMIC_DRAW); gl.drawArrays(gl.POINTS, 0, this.parts.length / 8);
    }
    gl.depthMask(true); gl.bindVertexArray(null); this.list = []; this.parts = [];
  }
}
window.GL3 = { V, M, Geo, Engine };
})();
