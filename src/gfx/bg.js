// Animierte Hintergründe als Fragment-Shader.
// Szenen: 0 Karopapier · 1 Edding-Wut · 2 Tafel · 3 Nichts · 4 leeres Blatt · 5 Terminal
export const BG = (() => {
  const cv = document.getElementById('bg');
  const FALLBACK = ['#f1f4f7', '#f6dfe2', '#17362b', '#12062b', '#fafafa', '#020a05'];
  let gl = null, prog, U = {}, a = 5, b = 5, m = 0, t0 = 0, dur = 0;
  const api = { rage: 0, resize, render, to };

  const FRAG = `
precision highp float;
uniform vec2 R;uniform float T,A,B,M,RAGE;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float am=.5,s=0.;for(int i=0;i<5;i++){s+=am*n(p);p=p*2.03+vec2(1.7,9.2);am*=.5;}return s;}
float grid(vec2 px,float cell,float w){vec2 g=abs(fract(px/cell-.5)-.5)*cell;return 1.-smoothstep(0.,w,min(g.x,g.y));}
vec3 paper(vec2 px,vec2 uv,float wob){
  px+=wob*vec2(n(px*.006+T*.4)-.5,n(px*.006-T*.4+7.)-.5);
  vec3 c=vec3(.955,.965,.975)-fbm(px*.035)*.04;
  c=mix(c,vec3(.50,.68,.90),grid(px,R.y/26.,max(1.,R.y*.0016))*.55);
  float mg=1.-smoothstep(0.,max(1.5,R.y*.003),abs(px.x-R.x*.075));
  c=mix(c,vec3(.93,.30,.42),mg*.7);
  c*=.96+.04*sin(T*.5+uv.x*2.);
  return c;
}
vec3 scene(float id,vec2 px){
  vec2 uv=px/R.y;vec2 q=(px-.5*R)/R.y;
  if(id<.5)return paper(px,uv,5.);
  if(id<1.5){
    vec3 c=paper(px,uv,18.+34.*RAGE);
    float v=fbm(uv*2.6+vec2(T*.03,-T*.02)+fbm(uv*5.+T*.05));
    float ink=smoothstep(.02+.03*RAGE,0.,abs(v-.5))+smoothstep(.014,0.,abs(v-.38))*RAGE;
    vec3 red=vec3(.91,.13,.26);
    c=mix(c,red,clamp(ink,0.,1.)*(.3+.65*RAGE));
    c=mix(c,red,smoothstep(.35,.95,length(q))*(.12+.38*RAGE)*(.8+.2*sin(T*3.)));
    return c;
  }
  if(id<2.5){
    vec3 c=vec3(.075,.21,.16);
    c+=fbm(uv*3.+T*.02)*.07;
    c+=n(vec2(uv.x*3.,uv.y*60.))*.025;
    c+=smoothstep(.6,.8,fbm(uv*6.-vec2(T*.05,0.)))*.05;
    c*=1.-.5*dot(q,q);
    return c;
  }
  if(id<3.5){
    float r=length(q),an=atan(q.y,q.x);
    vec2 w=q*2.+vec2(fbm(q*3.+T*.1),fbm(q*3.-T*.12+4.));
    float f=fbm(w+T*.05);
    vec3 c=mix(vec3(.05,.01,.13),vec3(.45,.08,.55),f);
    c=mix(c,vec3(.05,.55,.65),smoothstep(.55,.9,fbm(w*1.7-T*.07))*.6);
    c+=.12*sin(14.*log(r+.02)-T*2.5+an*3.)*smoothstep(0.,.6,r)*vec3(.9,.3,1.);
    vec2 sp=px/(R.y/90.);float st=h(floor(sp));
    c+=step(.992,st)*(.5+.5*sin(T*3.+st*90.))*(1.-smoothstep(0.,.5,length(fract(sp)-.5)));
    c*=1.-.6*r*r;
    return c;
  }
  if(id<4.5){
    vec3 c=vec3(.985);
    c=mix(c,vec3(.6,.75,.92),grid(px,R.y/26.,max(1.,R.y*.0016))*.18);
    return c;
  }
  float sl=.5+.5*sin(px.y*1.5708);
  vec3 c=vec3(0.,.035,.012)+vec3(0.,.05,.02)*sl;
  c+=vec3(0.,.07,.03)*fbm(uv*2.+T*.1);
  return c*(1.-.7*dot(q,q));
}
void main(){
  vec2 px=gl_FragCoord.xy;
  vec3 c=scene(A,px);
  if(M>0.){
    vec3 d=scene(B,px);
    float nn=fbm(px/R.y*3.5);
    float k=smoothstep(nn-.06,nn+.06,M*1.3-.15);
    c=mix(c,d,k);
    c=mix(c,vec3(.04,.03,.08),k*(1.-k)*4.*.85);
  }
  gl_FragColor=vec4(c,1.);
}`;

  function setup() {
    try { gl = cv.getContext('webgl', { antialias: false }) || cv.getContext('experimental-webgl'); } catch (e) { gl = null; }
    if (!gl) return;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn('Shader kaputt, Horst war es nicht:', e); gl = null; return; }
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const u of ['R', 'T', 'A', 'B', 'M', 'RAGE']) U[u] = gl.getUniformLocation(prog, u);
  }

  function resize() {
    cv.width = innerWidth; cv.height = innerHeight;
    if (gl) gl.viewport(0, 0, cv.width, cv.height);
  }

  // Überblenden zu Szene id. Ist sie schon Ziel (oder bereits zu sehen), passiert nichts.
  function to(id, ms = 1200) {
    if (id === b && (dur || a === b)) return;
    if (dur) a = b;
    if (ms <= 20) { a = b = id; m = 0; dur = 0; return; }
    b = id; m = 0.0001; t0 = performance.now(); dur = ms;
  }

  function render(t) {
    if (dur) {
      m = Math.min(1, (performance.now() - t0) / dur);
      if (m >= 1) { a = b; m = 0; dur = 0; }
    }
    if (!gl) { cv.style.background = FALLBACK[m > .5 ? b : a]; return; }
    gl.uniform2f(U.R, cv.width, cv.height);
    gl.uniform1f(U.T, t % 10000);
    gl.uniform1f(U.A, a); gl.uniform1f(U.B, b); gl.uniform1f(U.M, m);
    gl.uniform1f(U.RAGE, api.rage);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  setup();
  return api;
})();
