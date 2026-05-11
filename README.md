# Orbital Mechanics Simulator

An interactive orbital mechanics simulator built with React + Canvas. Visualizes Keplerian orbits, Hohmann transfers, and interplanetary missions using real physics equations.

**Live demo:** _[add your Vercel/GitHub Pages link here]_

---

## Quick start

```bash
npm install
npm run dev       # → http://localhost:5173
npm run build     # production build → dist/
```

---

## Project structure

```
src/
├── lib/
│   ├── orbital.js       ← pure physics functions (no React)
│   └── missions.js      ← mission definitions and event scripts
├── hooks/
│   └── useOrbitSim.js   ← simulation loop and state
├── components/
│   └── SimCanvas.jsx    ← canvas renderer
├── App.jsx              ← UI layout and controls
└── main.jsx             ← entry point
```

---

## File guide

### `src/lib/orbital.js` — Physics engine
> **To learn:** Kepler's laws, vis-viva equation, angular momentum
> **To add:** new physics helpers (sphere of influence, perturbations, n-body)

All orbital math lives here as pure functions — no React, no side effects. Every function takes numbers and returns numbers, so they're easy to test and reuse.

| Function | What it does | Key formula |
|---|---|---|
| `keplerR(a, e, theta)` | Radius at angle theta | `r = a(1−e²)/(1+e·cosθ)` |
| `angularVelocity(a, e, theta)` | Angular speed at theta | `dθ/dt = h/r²` (Kepler 2nd) |
| `visViva(a, r)` | Orbital speed at radius r | `v² = GM(2/r − 1/a)` |
| `applyBurn(a, r, dv)` | New semi-major axis after burn | vis-viva rearranged |
| `period(a)` | Orbital period in years | `T = a^1.5` (Kepler 3rd) |
| `hohmannDeltaV(r1, r2)` | Transfer burn sizes + time | Two vis-viva evaluations |
| `toCartesian(r, theta, scale, cx, cy)` | Polar → screen coords | Basic trig |

**To add a new physics function:** define it here and export it. Keep it pure — no globals, no DOM.

```js
// Example: escape velocity at radius r (AU)
export function escapeVelocity(r) {
  const AU_m = 1.496e11, GM_SI = 1.327e20
  return Math.sqrt(2 * GM_SI / (r * AU_m)) / 1000  // km/s
}
```

---

### `src/lib/missions.js` — Mission definitions
> **To learn:** Hohmann transfer geometry, mission planning concepts
> **To add:** new missions (Jupiter flyby, lunar orbit, escape trajectory)

A mission is an object with bodies, a spacecraft starting state, and a list of timed burn events.

```js
// Mission shape
{
  id: 'my-mission',
  name: 'Display name',
  description: 'One line description',
  bodies: [
    // Each body drawn on the canvas as a planet
    { id: 'sun', label: 'Sun', a: 0, e: 0, color: '#ffe066', radius: 10, fixed: true },
    { id: 'earth', label: 'Earth', a: 1.00, e: 0.017, color: '#4a9eff', radius: 5, theta: 0 },
  ],
  spacecraft: {
    // Starts co-orbital with Earth
    id: 'sc', label: 'SC', a: 1.00, e: 0.017, color: '#ffffff', radius: 3, theta: 0
  },
  events: [
    {
      id: 'burn1',
      t: 0,                // mission time in years when this fires
      type: 'burn',
      label: 'Burn name',  // shown in the callout panel
      description: 'What this burn does',
      dv: 2.94,            // km/s — positive = prograde, negative = retrograde
    }
  ]
}
```

**To add a new mission:** copy an existing one, change the body positions and compute your burns with `hohmannDeltaV()`, then add it to the `MISSIONS` array.

---

### `src/hooks/useOrbitSim.js` — Simulation loop
> **To learn:** `useRef` vs `useState` for performance, `requestAnimationFrame` in React
> **To add:** collision detection, sphere-of-influence switching, save/load state

This hook owns all simulation state. It runs a `requestAnimationFrame` loop that advances `theta` every frame using Kepler's 2nd law, fires burn events at scheduled times, and exposes three controls: `getState`, `setSpeed`, `setPaused`.

**Why `useRef` instead of `useState`?**
React re-renders on every state change. At 60fps that's 60 re-renders per second — way too many. The sim state (theta, trail, time) lives in a ref so it mutates without triggering renders. Only UI state (paused, speed, selected mission) uses `useState`.

```
useOrbitSim(mission, onEventFired)
  → getState()   reads current sim snapshot (called by canvas renderer each frame)
  → setSpeed(n)  changes time multiplier (1×, 10×, 50×, 200×)
  → setPaused(b) pauses/resumes the loop
```

**To add a new control** (e.g. reset):
```js
const reset = useCallback(() => {
  stateRef.current = initState(mission)
}, [mission])
return { getState, setSpeed, setPaused, reset }  // export it
```

---

### `src/components/SimCanvas.jsx` — Canvas renderer
> **To learn:** Canvas 2D API, `drawImage` for sprites, coordinate transforms
> **To add:** pixel art sprites, zoom/pan, transfer orbit overlay, grid lines

Draws everything to a `<canvas>` element using its own `requestAnimationFrame` loop. Reads from `getState()` each frame — no React props changing, no re-renders.

**Key settings:**
```js
ctx.imageSmoothingEnabled = false   // keeps pixel art crisp — already set
```

**Drawing order** (back to front):
1. Background fill
2. Orbit path ellipses (faint)
3. Spacecraft trail (fading dots)
4. Planet bodies
5. Spacecraft
6. Burn flash effect
7. Mission clock (HUD text)

**To swap placeholder circles for pixel art sprites:**
```js
// 1. Load sprites once (in a useEffect or module scope)
const sprites = {}
const img = new Image()
img.src = '/assets/earth.png'        // put PNGs in public/assets/
img.onload = () => sprites.earth = img

// 2. Replace ctx.arc() with ctx.drawImage() in drawBody()
ctx.drawImage(sprites[body.id], x - 8, y - 8, 16, 16)
// imageSmoothingEnabled = false is already set — sprites will be crisp
```

**To add a transfer orbit overlay** (dashed ellipse showing Hohmann path):
```js
// Draw it between the two burn events
ctx.setLineDash([4, 6])
drawOrbit(ctx, { a: transferA, e: transferE }, cx, cy)
ctx.setLineDash([])
```

---

### `src/App.jsx` — UI and controls
> **To learn:** React controlled components, event handling, inline styles
> **To add:** stats overlay, mission timeline progress bar, keyboard shortcuts

Holds only UI state: which mission is selected, paused/speed state, and the last fired event for the callout. Passes `getState` down to `SimCanvas` and control callbacks into `useOrbitSim`.

**To add a stats overlay** (period, velocity, eccentricity):
```jsx
// Poll getState() on a slow interval — no need to go faster than 500ms
function StatsOverlay({ getState }) {
  const [stats, setStats] = useState({})
  useEffect(() => {
    const id = setInterval(() => {
      const s = getState()
      if (!s) return
      const sc = s.spacecraft
      const r = keplerR(sc.a, sc.e, sc.theta)
      setStats({
        period:  period(sc.a).toFixed(2) + ' yr',
        speed:   visViva(sc.a, r).toFixed(2) + ' km/s',
        ecc:     sc.e.toFixed(3),
      })
    }, 500)
    return () => clearInterval(id)
  }, [getState])
  return <div>...</div>
}
```

---

## Assets

Sprites go in `public/assets/`. The canvas renderer checks for `imageSmoothingEnabled = false` already — drop in your PNGs and call `drawImage()`.

| File | Size | Status |
|---|---|---|
| `public/assets/sun.png` | 16×16 | ⬜ placeholder (colored circle) |
| `public/assets/earth.png` | 16×16 | ⬜ placeholder |
| `public/assets/mars.png` | 16×16 | ⬜ placeholder |
| `public/assets/venus.png` | 16×16 | ⬜ placeholder |
| `public/assets/rocket.png` | 16×16 | ⬜ placeholder |
| `public/assets/probe.png` | 16×16 | ⬜ placeholder |
| `public/assets/flame.png` | 8×8 | ⬜ placeholder |
| `public/assets/flash.png` | 8×8 | ⬜ placeholder |

Draw these in Aseprite. Export as PNG. Reference palettes and pixel layouts are in the chat history.

---

## Physics reference

| Concept | Formula | Where used |
|---|---|---|
| Gravity | `F = GMm/r²` | Foundation — not explicitly coded, assumed |
| Orbit shape | `r = a(1−e²)/(1+e·cosθ)` | `keplerR()` |
| Kepler 2nd (equal areas) | `dθ/dt = h/r²` | `angularVelocity()` |
| Kepler 3rd (period) | `T = a^1.5` (AU, years) | `period()` |
| Vis-viva (speed) | `v² = GM(2/r − 1/a)` | `visViva()`, `applyBurn()` |
| Hohmann Δv | vis-viva at r₁ and r₂ of transfer ellipse | `hohmannDeltaV()` |
| Rocket equation | `Δv = Isp·g₀·ln(m₀/mf)` | _not yet implemented_ |
| Sphere of influence | `r_SOI = a·(m/M)^(2/5)` | _not yet implemented_ |

---

## Roadmap

- [ ] Stats overlay (period, velocity, eccentricity)
- [ ] Mission timeline progress bar
- [ ] Pixel art sprites for all bodies
- [ ] Hohmann transfer ellipse overlay (dashed)
- [ ] Jupiter gravity assist mission
- [ ] Zoom / pan on canvas
- [ ] Keyboard shortcuts (space = pause, +/- = speed)
- [ ] Deploy to Vercel

---

## Learning resources

- [Kepler's laws](https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion) — the three laws this sim is built on
- [Vis-viva equation](https://en.wikipedia.org/wiki/Vis-viva_equation) — the speed formula used everywhere
- [Hohmann transfer](https://en.wikipedia.org/wiki/Hohmann_transfer_orbit) — how the mission burns work
- [Canvas 2D API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) — everything `SimCanvas.jsx` uses
- [useRef vs useState](https://react.dev/reference/react/useRef) — why sim state lives in a ref
- [requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/window/requestAnimationFrame) — the loop powering both hooks
- [Aseprite docs](https://www.aseprite.org/docs/) — for drawing the sprite assets
