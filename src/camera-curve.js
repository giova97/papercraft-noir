// Curva monotone cubic (Fritsch-Carlson) a través de todas las keys de cámara.
// Sin overshoot (no se pasa de los valores de las keys) y sin frenar en cada key.
// Se aplica por separado a cada componente (pos xyz, look xyz) en función de t.
// Sin dependencias, para poder probarla en Node.

export function monotoneTangents(ts, ys) {
  const n = ts.length;
  if (n < 2) return new Array(n).fill(0);
  const h = [], d = [];
  for (let i = 0; i < n - 1; i++) { h.push(ts[i + 1] - ts[i]); d.push(h[i] > 0 ? (ys[i + 1] - ys[i]) / h[i] : 0); }
  const m = new Array(n);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const tau = 3 / Math.sqrt(s); m[i] = tau * a * d[i]; m[i + 1] = tau * b * d[i]; }
  }
  return m;
}

// keys: [{t, ...}]; fields: p.ej. ['pos','look'] (arrays numéricos). Devuelve (t) => {pos:[..], look:[..]}
export function makeCameraCurve(keys, fields = ['pos', 'look']) {
  const ts = keys.map((k) => k.t);
  const comps = {};
  for (const f of fields) {
    comps[f] = keys[0][f].map((_, c) => {
      const ys = keys.map((k) => k[f][c]);
      return { ys, m: monotoneTangents(ts, ys) };
    });
  }
  return (t) => {
    const n = ts.length;
    const out = {};
    let i = 0;
    if (t <= ts[0]) i = 0; else if (t >= ts[n - 1]) i = Math.max(0, n - 2);
    else while (i < n - 2 && t > ts[i + 1]) i++;
    for (const f of fields) {
      out[f] = comps[f].map(({ ys, m }) => {
        if (n === 1) return ys[0];
        const h = ts[i + 1] - ts[i];
        if (h <= 0) return ys[i];
        const s = Math.min(1, Math.max(0, (t - ts[i]) / h)), s2 = s * s, s3 = s2 * s;
        return (2 * s3 - 3 * s2 + 1) * ys[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * ys[i + 1] + (s3 - s2) * h * m[i + 1];
      });
    }
    return out;
  };
}
