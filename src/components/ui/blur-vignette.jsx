import React, { useEffect, useRef } from "react";

const VERT_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform float u_time;
uniform float u_bevel;
uniform float u_refraction;
uniform float u_edgeHighlight;
uniform float u_isLight;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 p = (v_uv - 0.5) * aspect;
  vec2 halfSize = 0.5 * aspect;
  float radius = min(halfSize.x, halfSize.y);

  float d = sdRoundBox(p, halfSize, radius);
  if (d > 0.0) discard;

  // عرض الحافة المنحنية للزاج السائل
  float rimWidth = clamp(u_bevel * 1.45, 0.06, 0.45);
  float edgeT = clamp(1.0 - abs(d) / rimWidth, 0.0, 1.0);
  float lensCurve = edgeT * edgeT * (3.0 - 2.0 * edgeT);

  // حساب الاتجاه العمودي على الحافة (Surface Normal)
  float eps = 0.003;
  vec2 grad = vec2(
    sdRoundBox(p + vec2(eps, 0.0), halfSize, radius) - sdRoundBox(p - vec2(eps, 0.0), halfSize, radius),
    sdRoundBox(p + vec2(0.0, eps), halfSize, radius) - sdRoundBox(p - vec2(0.0, eps), halfSize, radius)
  );
  vec2 normal2D = normalize(grad + vec2(1e-5));

  // تشتت لوني (Chromatic Aberration) وانكسار على الحافة
  float disp = lensCurve * (u_refraction - 0.85) * 0.85;
  float topLight = clamp(dot(normal2D, normalize(vec2(-0.25, 0.96))), 0.0, 1.0);
  float bottomBounce = clamp(dot(normal2D, normalize(vec2(0.2, -0.98))), 0.0, 1.0);

  // لمعة Fresnel على حواف الكبسولة
  float fresnel = pow(edgeT, 2.4) * u_edgeHighlight;
  float shimmer = 0.5 + 0.5 * sin(u_time * 0.9 + p.x * 4.0);

  vec3 warmGold = vec3(0.86, 0.70, 0.36);
  vec3 coolPrism = vec3(0.76, 0.94, 0.98);
  vec3 pureSpec = vec3(1.0, 0.99, 0.96);

  vec3 glassColor = mix(
    vec3(0.06, 0.05, 0.045),
    vec3(0.98, 0.96, 0.93),
    u_isLight
  );

  // إضافة الانعكاس العلوي والسفلي وتشتت الحافة
  glassColor += pureSpec * pow(topLight, 2.2) * fresnel * 1.45;
  glassColor += warmGold * pow(bottomBounce, 2.0) * fresnel * 0.85;
  glassColor += coolPrism * disp * pow(edgeT, 3.0) * (0.45 + 0.25 * shimmer);

  // خط حافة دقيق (Hairline Specular Rim)
  float borderLine = smoothstep(-0.028, 0.0, d);
  glassColor += mix(warmGold, pureSpec, 0.65) * borderLine * u_edgeHighlight * 1.1;

  float alpha = clamp(
    (u_isLight > 0.5 ? 0.14 : 0.24) + fresnel * 0.68 + borderLine * 0.32,
    0.0,
    0.88
  );

  outColor = vec4(glassColor, alpha);
}`;

export function LiquidGlass({
  className = "",
  style = {},
  width = "100%",
  height = "100%",
  borderRadius = "999px",
  frost = 0.25,
  bevel = 0.21,
  refraction = 1.22,
  edgeHighlight = 0.46,
  isLight = false,
  ...rest
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false
    });
    if (!gl) return;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, "a_pos");
    const uRes = gl.getUniformLocation(prog, "u_res");
    const uTime = gl.getUniformLocation(prog, "u_time");
    const uBevel = gl.getUniformLocation(prog, "u_bevel");
    const uRefraction = gl.getUniformLocation(prog, "u_refraction");
    const uEdge = gl.getUniformLocation(prog, "u_edgeHighlight");
    const uLight = gl.getUniformLocation(prog, "u_isLight");

    let rafId;
    const start = performance.now();

    const render = (now) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.uniform1f(uBevel, bevel);
      gl.uniform1f(uRefraction, refraction);
      gl.uniform1f(uEdge, edgeHighlight);
      gl.uniform1f(uLight, isLight ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [bevel, refraction, edgeHighlight, isLight]);

  const blurPx = Math.round(frost * 28);

  return (
    <div
      style={{
        width,
        height,
        borderRadius,
        backdropFilter: `blur(${blurPx}px) saturate(210%) contrast(108%)`,
        WebkitBackdropFilter: `blur(${blurPx}px) saturate(210%) contrast(108%)`,
        ...style
      }}
      className={`overflow-hidden ${className}`}
      {...rest}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full pointer-events-none"
      />
    </div>
  );
}

export default LiquidGlass;