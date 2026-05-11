export const GM_SUN = 4 * Math.PI * Math.PI

export function keplerR(a, e, theta) {
  return (a * (1 - e * e)) / (1 + e * Math.cos(theta))
}

export function angularVelocity(a, e, theta, speed = 1) {
  const r = keplerR(a, e, theta)
  const h = Math.sqrt(GM_SUN * a * (1 - e * e))
  return (speed * h) / (r * r)
}

export function visViva(a, r) {
  const AU_m = 1.496e11, yr_s = 3.156e7, GM_SI = 1.327e20
  return Math.sqrt(GM_SI * (2 / (r * AU_m) - 1 / (a * AU_m))) / 1000
}

export function applyBurn(a, r, dv_kms) {
  const AU_m = 1.496e11, GM_SI = 1.327e20
  const r_m = r * AU_m
  const v_ms = (visViva(a, r) + dv_kms) * 1000
  return (1 / (2 / r_m - (v_ms * v_ms) / GM_SI)) / AU_m
}

export function period(a) {
  return Math.pow(a, 1.5)
}

export function hohmannDeltaV(r1, r2) {
  const at = (r1 + r2) / 2
  return {
    dv1: visViva(at, r1) - visViva(r1, r1),
    dv2: visViva(r2, r2) - visViva(at, r2),
    transferTime: period(at) / 2,
  }
}

export function toCartesian(r, theta, scale, cx, cy) {
  return {
    x: cx + r * Math.cos(theta) * scale,
    y: cy - r * Math.sin(theta) * scale,
  }
}
