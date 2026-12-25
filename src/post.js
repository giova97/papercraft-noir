// Postproceso noir: gradación fría/cálida, viñeta, grano de película, aberración
// cromática sutil, destello de rayo y bandas de cine.
import * as THREE from 'three';

export const NoirShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.085 },
    uVignette: { value: 1.05 },
    uFlash: { value: 0 },
    uAberration: { value: 0.0005 },
    uLetterbox: { value: 0.0 },
    uMono: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uGrain, uVignette, uFlash, uAberration, uLetterbox, uMono;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float hash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

    void main() {
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r2 = dot(c, c);
      // aberración cromática radial
      vec2 off = c * r2 * uAberration * 40.0;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;

      // gradación noir: sombras hacia azul petróleo, luces cálidas, algo desaturado
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 0.78);
      col += vec3(-0.012, 0.006, 0.022) * (1.0 - smoothstep(0.0, 0.4, l));
      col *= mix(vec3(1.0), vec3(1.05, 1.0, 0.92), smoothstep(0.35, 0.9, l));
      col = (col - 0.5) * 1.08 + 0.5;

      // grado «Noir MenteCero»: monocromo verde-amarillo, sombras oliva, luces crema
      if (uMono > 0.0) {
        float L = dot(col, vec3(0.299, 0.587, 0.114));
        vec3 mono = mix(vec3(0.039, 0.047, 0.031), vec3(0.32, 0.34, 0.2), smoothstep(0.0, 0.35, L));
        mono = mix(mono, vec3(0.94, 0.93, 0.80), smoothstep(0.35, 1.0, L));
        mono = mix(mono, mono * vec3(1.06, 1.04, 0.78), 0.5);
        col = mix(col, mix(mono, col * vec3(0.9, 1.0, 0.7), 0.18), uMono);
      }

      // destello de rayo
      col += uFlash * vec3(0.55, 0.62, 0.75) * (0.6 + 0.4 * (1.0 - r2 * 2.0));

      // viñeta
      float vig = 1.0 - smoothstep(0.18, 0.85, length(c * vec2(1.0, 0.82)) * uVignette);
      col *= mix(0.25, 1.0, vig);

      // grano de película animado (más visible en medios tonos)
      float t = floor(uTime * 24.0);
      float n = hash(gl_FragCoord.xy + t * 17.13) - 0.5;
      n += (hash(floor(gl_FragCoord.xy * 0.5) + t * 3.7) - 0.5) * 0.5;
      col += n * uGrain * (0.55 + 0.45 * (1.0 - abs(l - 0.45) * 2.0));

      // polvo y rayas ocasionales de película
      float scratch = step(0.998, hash(vec2(floor(uv.x * 900.0), t))) * step(0.75, hash(vec2(t, 2.0)));
      col += scratch * 0.035;

      // bandas de cine
      float lb = step(uLetterbox, uv.y) * step(uv.y, 1.0 - uLetterbox);
      col *= lb;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};
