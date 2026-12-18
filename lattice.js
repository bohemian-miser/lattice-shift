// Shared geometry and drawing for the circle lattice, used by index.html and film.html.
// World coordinates are maths-style: y points up. Unit circles sit at v + i·a + j·b,
// with a and b 60° apart and of length 2, so neighbouring circles touch.
const Lattice = (() => {
  const S3 = Math.sqrt(3);
  const A = [S3, 1], B = [S3, -1];

  // World point <-> lattice coordinates (u, w) where point = u·a + w·b.
  const toUV = (x, y) => { const s = x / S3; return [(s + y) / 2, (s - y) / 2]; };
  const fromUV = (u, w) => [S3 * (u + w), u - w];

  // Every shift is equivalent to exactly one point of the parallelogram 0 ≤ u, w < 1.
  const wrapCell = (x, y) => { const [u, w] = toUV(x, y); return fromUV(u - Math.floor(u), w - Math.floor(w)); };

  // Squared distance to the nearest lattice point. The cell is two equilateral
  // triangles, so the nearest lattice point is one of its 4 corners.
  function nearestD2(x, y) {
    const [u, w] = toUV(x, y);
    const i0 = Math.floor(u), j0 = Math.floor(w);
    let best = Infinity;
    for (let di = 0; di < 2; di++) for (let dj = 0; dj < 2; dj++) {
      const [px, py] = fromUV(i0 + di, j0 + dj);
      best = Math.min(best, (x - px) ** 2 + (y - py) ** 2);
    }
    return best;
  }
  // Dot p is covered by the circles shifted by v when p − v is within 1 of a lattice point.
  const covers = (v, p) => nearestD2(p[0] - v[0], p[1] - v[1]) < 1;

  // The video's palette.
  const C = {
    circleFill: 'rgb(11,27,30)', circleEdge: '#58c4dd', grid: 'rgba(88,196,221,.10)',
    yellow: '#ffff00', red: [252, 98, 85], green: '#83c167',
  };

  // A view maps world to CSS pixels. cam = { cx, cy, s } (s = pixels per unit).
  function view(ctx, W, H, cam) {
    return {
      ctx, W, H, cam,
      X: x => W / 2 + (x - cam.cx) * cam.s,
      Y: y => H / 2 - (y - cam.cy) * cam.s,
      toWorld: (sx, sy) => [cam.cx + (sx - W / 2) / cam.s, cam.cy - (sy - H / 2) / cam.s],
    };
  }

  // Centres of every circle that may be on screen, for circles at off + lattice.
  function visibleCentres(V, off) {
    const corners = [[0, 0], [V.W, 0], [0, V.H], [V.W, V.H]].map(([sx, sy]) => {
      const [x, y] = V.toWorld(sx, sy); return toUV(x - off[0], y - off[1]);
    });
    const us = corners.map(c => c[0]), ws = corners.map(c => c[1]);
    const out = [];
    const i0 = Math.floor(Math.min(...us)) - 1, i1 = Math.ceil(Math.max(...us)) + 1;
    const j0 = Math.floor(Math.min(...ws)) - 1, j1 = Math.ceil(Math.max(...ws)) + 1;
    if ((i1 - i0) * (j1 - j0) > 40000) return out;   // zoomed far out: skip
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const [x, y] = fromUV(i, j); out.push([x + off[0], y + off[1]]);
    }
    return out;
  }

  // Hexagon around the unit circle at (x, y): flat sides face the six neighbours.
  function hexPath(V, x, y, path = new Path2D()) {
    const hr = 2 / S3;
    for (let k = 0; k <= 6; k++) {
      const t = k * Math.PI / 3;
      const hx = V.X(x + hr * Math.cos(t)), hy = V.Y(y + hr * Math.sin(t));
      k ? path.lineTo(hx, hy) : path.moveTo(hx, hy);
    }
    return path;
  }

  // Black background, hexagon "Y" lines in the gaps, circle fills, grid, circle outlines.
  // alpha fades the whole lattice; grid stays (it is the background of the scene).
  function drawLattice(V, off, alpha = 1) {
    const { ctx, W, H, cam } = V, s = cam.s;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const centres = alpha > 0 ? visibleCentres(V, off) : [];
    if (centres.length) {
      ctx.globalAlpha = alpha;
      const hex = new Path2D();
      for (const [x, y] of centres) hexPath(V, x, y, hex);
      ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 1; ctx.stroke(hex);
      const circ = new Path2D();
      for (const [x, y] of centres) { circ.moveTo(V.X(x) + s, V.Y(y)); circ.arc(V.X(x), V.Y(y), s, 0, 2 * Math.PI); }
      ctx.fillStyle = C.circleFill; ctx.fill(circ);
      ctx.globalAlpha = 1;
      drawGrid(V);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = C.circleEdge; ctx.lineWidth = 1.6; ctx.stroke(circ);
      ctx.globalAlpha = 1;
    } else drawGrid(V);
  }

  // Faint square grid, spacing ¼ unit (thinned when zoomed out, refined when zoomed in).
  function drawGrid(V) {
    const { ctx, W, H, cam } = V;
    let g = .25;
    while (g * cam.s < 14) g *= 2;
    while (g * cam.s > 120) g /= 4;
    const [x0, y1] = V.toWorld(0, 0), [x1, y0] = V.toWorld(W, H);
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath();
    for (let k = Math.ceil(x0 / g); k * g <= x1; k++) { ctx.moveTo(V.X(k * g), 0); ctx.lineTo(V.X(k * g), H); }
    for (let k = Math.ceil(y0 / g); k * g <= y1; k++) { ctx.moveTo(0, V.Y(k * g)); ctx.lineTo(W, V.Y(k * g)); }
    ctx.stroke();
  }

  function drawAxes(V, alpha = .75) {
    const { ctx, W, H } = V, ox = V.X(0), oy = V.Y(0);
    ctx.strokeStyle = ctx.fillStyle = `rgba(255,255,255,${alpha})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(6, oy); ctx.lineTo(W - 6, oy); ctx.moveTo(ox, 6); ctx.lineTo(ox, H - 6); ctx.stroke();
    for (const [ax, ay, dx, dy] of [[W - 4, oy, 1, 0], [4, oy, -1, 0], [ox, 4, 0, -1], [ox, H - 4, 0, 1]]) {
      ctx.beginPath(); ctx.moveTo(ax, ay);
      ctx.lineTo(ax - 10 * dx - 5 * dy, ay - 10 * dy - 5 * dx);
      ctx.lineTo(ax - 10 * dx + 5 * dy, ay - 10 * dy + 5 * dx); ctx.closePath(); ctx.fill();
    }
  }

  function arrow(ctx, x1, y1, x2, y2, col, width = 3, head = 13) {
    const len = Math.hypot(x2 - x1, y2 - y1); if (len < 1) return;
    head = Math.min(head, len * .6);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * head * .8, y2 - Math.sin(ang) * head * .8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - .42), y2 - head * Math.sin(ang - .42));
    ctx.lineTo(x2 - head * Math.cos(ang + .42), y2 - head * Math.sin(ang + .42));
    ctx.closePath(); ctx.fill();
  }

  function cellPath(V) {
    const p = new Path2D();
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, w], k) => {
      const [x, y] = fromUV(u, w);
      k ? p.lineTo(V.X(x), V.Y(y)) : p.moveTo(V.X(x), V.Y(y));
    });
    p.closePath(); return p;
  }

  // White basis vectors and the 60° angle. grow in [0, 1] draws them on.
  function drawBasis(V, grow = 1, alpha = 1) {
    if (grow <= 0 || alpha <= 0) return;
    const { ctx } = V, ox = V.X(0), oy = V.Y(0);
    ctx.globalAlpha = alpha;
    arrow(ctx, ox, oy, V.X(A[0] * grow), V.Y(A[1] * grow), '#fff', 2.5);
    arrow(ctx, ox, oy, V.X(B[0] * grow), V.Y(B[1] * grow), '#fff', 2.5);
    const ar = Math.min(.55 * V.cam.s, 60);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ox, oy, ar, -Math.PI / 6 * grow, Math.PI / 6 * grow); ctx.stroke();
    ctx.globalAlpha = alpha * grow;
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = `${Math.round(Math.max(14, Math.min(26, ar * .42)))}px "Computer Modern Serif", KaTeX_Main, Georgia, serif`;
    ctx.fillText('60°', ox + ar * .22, oy - 1);
    ctx.globalAlpha = 1;
  }

  // The shift vector v from the origin, ending in a small white dot; green ring when it covers all.
  function drawShift(V, v, alpha = 1, allCovered = false) {
    if (alpha <= 0) return;
    const { ctx } = V;
    ctx.globalAlpha = alpha;
    arrow(ctx, V.X(0), V.Y(0), V.X(v[0]), V.Y(v[1]), C.yellow, 3.5, 15);
    ctx.beginPath(); ctx.arc(V.X(v[0]), V.Y(v[1]), 4, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill();
    if (allCovered) { ctx.beginPath(); ctx.arc(V.X(v[0]), V.Y(v[1]), 11, 0, 2 * Math.PI); ctx.strokeStyle = C.green; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.globalAlpha = 1;
  }

  // Dots: green when covered, red when not. Each dot may carry its own alpha (p[2]).
  function drawDots(V, dots, v, coloured = true, r = 6.5) {
    const { ctx } = V;
    for (const p of dots) {
      const a = p.length > 2 ? p[2] : 1; if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(V.X(p[0]), V.Y(p[1]), r, 0, 2 * Math.PI);
      ctx.fillStyle = coloured && covers(v, p) ? C.green : `rgb(${C.red})`; ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Fade to black towards the edges, as in the video.
  function vignette(V) {
    const { ctx, W, H } = V;
    const r0 = Math.max(W, H) * .3, r1 = Math.hypot(W, H) * .55;
    const g = ctx.createRadialGradient(W / 2, H / 2, r0, W / 2, H / 2, r1);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  // ---------- Shading on the GPU ----------
  // Every pixel is a shift v. Red where v misses at least one dot (darker where it misses
  // several), yellow where it covers every dot. Each dot has a weight (0..1) so its patch can
  // fade in. Outside the parallelogram only the red shows, faded by `outside`.
  // Works at any zoom, so the film can zoom into hair-thin slivers.
  const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr; uniform vec3 uCam;
uniform vec2 uDots[64]; uniform float uW[64]; uniform int uN; uniform float uOut; uniform vec2 uBase;
uniform float uAlpha; uniform float uYellow; uniform float uRed;
out vec4 o;
const float S3 = 1.7320508075688772;
vec2 toUV(vec2 p) { float s = p.x / S3; return vec2(s + p.y, s - p.y) * .5; }
vec2 fromUV(vec2 q) { return vec2(S3 * (q.x + q.y), q.x - q.y); }
float nd2(vec2 p) {
  vec2 f = floor(toUV(p)); float b = 1e9;
  for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) { vec2 c = p - fromUV(f + vec2(i, j)); b = min(b, dot(c, c)); }
  return b;
}
vec4 shadeAt(vec2 sp) {
  vec2 rel = vec2(sp.x - uRes.x * .5, uRes.y * .5 - sp.y) / uCam.z;
  vec2 w = uCam.xy + rel;
  vec2 q = toUV(w) + uBase;
  bool inside = q.x >= 0. && q.x < 1. && q.y >= 0. && q.y < 1.;
  if (!inside && uOut <= 0.) return vec4(0);
  float miss = 0.;
  for (int k = 0; k < 64; k++) { if (k >= uN) break; if (nd2(uDots[k] - w) >= 1.) miss += uW[k]; }
  float ra = uRed * min(1., miss) * min(.9, .5 + .1 * max(0., miss - 1.));
  float ya = inside ? uYellow * (1. - min(1., miss)) : 0.;
  vec4 c = vec4(vec3(252., 98., 85.) / 255. * ra, ra) + vec4(1., 1., 0., 1.) * ya * (1. - ra);
  return inside ? c : c * uOut;
}
void main() {
  vec2 sp = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float h = .25 / uDpr;  // 2×2 supersampling for smooth edges
  vec4 s = shadeAt(sp + vec2(-h, -h)) + shadeAt(sp + vec2(h, -h)) + shadeAt(sp + vec2(-h, h)) + shadeAt(sp + vec2(h, h));
  o = s * .25 * uAlpha;
}`;
  function shader(canvas) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = n => gl.getUniformLocation(prog, n);
    const u = { res: U('uRes'), dpr: U('uDpr'), cam: U('uCam'), dots: U('uDots'), n: U('uN'), w: U('uW'), out: U('uOut'),
                alpha: U('uAlpha'), yellow: U('uYellow'), red: U('uRed'), base: U('uBase') };
    return {
      // dots: world points; opts: { alpha, yellow, red, weights (per dot, default 1), outside (default 0) }
      draw(W, H, dpr, cam, dots, opts = {}) {
        if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
          canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        const alpha = opts.alpha ?? 1;
        if (alpha <= 0) return;
        // Pass dots relative to the camera centre: keeps precision at extreme zoom.
        const flat = new Float32Array(128);
        const n = Math.min(64, dots.length);
        for (let k = 0; k < n; k++) {
          // Move each dot by a whole lattice vector to near the camera centre, then make it relative.
          const [du, dw] = toUV(dots[k][0] - cam.cx, dots[k][1] - cam.cy);
          const [lx, ly] = fromUV(Math.round(du), Math.round(dw));
          flat[2 * k] = dots[k][0] - lx - cam.cx; flat[2 * k + 1] = dots[k][1] - ly - cam.cy;
        }
        // The shader works in world coordinates moved by a whole lattice vector so the camera
        // sits in the base cell; uBase (in lattice steps) undoes that move for the clip test.
        const [cu, cw] = toUV(cam.cx, cam.cy), fu = Math.floor(cu), fw = Math.floor(cw);
        const [bx, by] = fromUV(fu, fw);
        const camIn = [cam.cx - bx, cam.cy - by];
        for (let k = 0; k < n; k++) { flat[2 * k] += camIn[0]; flat[2 * k + 1] += camIn[1]; }
        gl.uniform2f(u.res, W, H); gl.uniform1f(u.dpr, dpr);
        gl.uniform3f(u.cam, camIn[0], camIn[1], cam.s);
        gl.uniform2fv(u.dots, flat); gl.uniform1i(u.n, n);
        const wts = new Float32Array(64); for (let k = 0; k < n; k++) wts[k] = opts.weights ? opts.weights[k] : 1;
        gl.uniform1fv(u.w, wts); gl.uniform1f(u.out, opts.outside ?? 0); gl.uniform2f(u.base, fu, fw);
        gl.uniform1f(u.alpha, alpha); gl.uniform1f(u.yellow, opts.yellow ?? .22); gl.uniform1f(u.red, opts.red ?? 1);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
    };
  }

  return { S3, A, B, toUV, fromUV, wrapCell, nearestD2, covers, C, view, visibleCentres, hexPath,
           drawLattice, drawGrid, drawAxes, arrow, cellPath, drawBasis, drawShift, drawDots, vignette, shader };
})();
