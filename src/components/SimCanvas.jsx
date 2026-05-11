import { useEffect, useRef } from 'react'
import { keplerR, toCartesian } from '../lib/orbital'

const BG    = '#060a14'
const SCALE = 200

function drawOrbit(ctx, body, cx, cy) {
  ctx.beginPath()
  ctx.strokeStyle = body.color + '25'
  ctx.lineWidth = 1
  for (let i = 0; i <= 200; i++) {
    const theta = (i / 200) * Math.PI * 2
    const r = keplerR(body.a, body.e, theta)
    const { x, y } = toCartesian(r, theta, SCALE, cx, cy)
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
  }
  ctx.closePath()
  ctx.stroke()
}

function drawTrail(ctx, trail, cx, cy) {
  trail.forEach((pt, i) => {
    const { x, y } = toCartesian(pt.r, pt.theta, SCALE, cx, cy)
    ctx.beginPath()
    ctx.arc(x, y, 1.5, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(120,190,255,${(i / trail.length) * 0.5})`
    ctx.fill()
  })
}

function drawBody(ctx, body, cx, cy) {
  const { x, y } = body.fixed
    ? { x: cx, y: cy }
    : toCartesian(keplerR(body.a, body.e, body.theta), body.theta, SCALE, cx, cy)

  if (body.fixed) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 36)
    g.addColorStop(0, '#ffe066bb')
    g.addColorStop(1, '#ffe06600')
    ctx.beginPath(); ctx.arc(x, y, 36, 0, Math.PI * 2)
    ctx.fillStyle = g; ctx.fill()
  }

  ctx.beginPath()
  ctx.arc(x, y, body.radius, 0, Math.PI * 2)
  ctx.fillStyle = body.color
  ctx.fill()

  ctx.fillStyle = body.color + 'cc'
  ctx.font = '11px monospace'
  ctx.fillText(body.label, x + body.radius + 6, y + 4)
}

// glow = CSS drop-shadow color string
const GIF_SPRITES = [
  { id: 'sun',   file: 'sun.gif',    size: 72, glow: '0 0 22px rgba(255,220,80,0.95)' },
  { id: 'earth', file: 'earth.gif',  size: 36, glow: '0 0 10px rgba(74,158,255,0.75)' },
  { id: 'mars',  file: 'mars.gif',   size: 27, glow: '0 0 10px rgba(224,96,64,0.75)'  },
  { id: 'sc',    file: 'rocket.gif', size: 16, glow: '0 0 8px rgba(0,212,255,0.85)'   },
]

// Prograde CSS rotation angle for a body at orbital angle theta.
// Rocket GIF has nose up (flames bottom) at rotate(0), so:
//   prograde screen direction = (-sin θ, -cos θ)
//   CSS clockwise-from-up angle = atan2(-sin θ, cos θ)
function progradeAngle(theta) {
  return Math.atan2(-Math.sin(theta), Math.cos(theta)) * (180 / Math.PI)
}

export function SimCanvas({ getState, width = 900, height = 720 }) {
  const canvasRef  = useRef(null)
  const flashRef   = useRef(0)
  const wrapperRef = useRef(null)
  const gifRefsRef = useRef({})

  SimCanvas.flash = () => { flashRef.current = 20 }

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingEnabled = false
    let rafId

    function render() {
      const s = getState()
      ctx.fillStyle = BG
      ctx.fillRect(0, 0, width, height)

      if (!s) { rafId = requestAnimationFrame(render); return }

      const cx = width / 2, cy = height / 2

      s.bodies.forEach(b => { if (!b.fixed) drawOrbit(ctx, b, cx, cy) })
      if (!s.spacecraft.hidden) {
        drawOrbit(ctx, s.spacecraft, cx, cy)
        drawTrail(ctx, s.spacecraft.trail, cx, cy)
      }

      s.bodies.forEach(b => {
        const hasGif = GIF_SPRITES.some(g => g.id === b.id)
        if (!hasGif) drawBody(ctx, b, cx, cy)
      })
      if (!s.spacecraft.hidden) {
        const scHasGif = GIF_SPRITES.some(g => g.id === s.spacecraft.id)
        if (!scHasGif) drawBody(ctx, s.spacecraft, cx, cy)
      }

      // Position + style each GIF overlay
      GIF_SPRITES.forEach(({ id, size, glow }) => {
        const body = id === s.spacecraft.id
          ? s.spacecraft
          : s.bodies.find(b => b.id === id)
        const imgEl = gifRefsRef.current[id]
        if (!body || !imgEl) return

        const r = keplerR(body.a, body.e, body.theta)
        const { x, y } = body.fixed
          ? { x: cx, y: cy }
          : toCartesian(r, body.theta, SCALE, cx, cy)

        imgEl.style.left   = (x - size / 2) + 'px'
        imgEl.style.top    = (y - size / 2) + 'px'
        imgEl.style.width  = size + 'px'
        imgEl.style.height = size + 'px'
        imgEl.style.filter = `drop-shadow(${glow})`

        // Rotate rocket to face prograde; hide when spacecraft is hidden
        if (id === 'sc') {
          imgEl.style.transform       = `rotate(${progradeAngle(body.theta)}deg)`
          imgEl.style.transformOrigin = '50% 50%'
          imgEl.style.display         = body.hidden ? 'none' : 'block'
        }

        // Draw label on canvas for non-spacecraft sprites
        if (id !== 'sc') {
          ctx.fillStyle = body.color + 'cc'
          ctx.font = '11px monospace'
          ctx.fillText(body.label, x + size / 2 + 4, y + 4)
        }
      })

      // Burn flash
      if (flashRef.current > 0) {
        const sc = s.spacecraft
        const r  = keplerR(sc.a, sc.e, sc.theta)
        const { x, y } = toCartesian(r, sc.theta, SCALE, cx, cy)
        ctx.beginPath()
        ctx.arc(x, y, 20, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,200,80,${flashRef.current / 20})`
        ctx.fill()
        flashRef.current--
      }

      ctx.fillStyle = 'rgba(255,255,255,0.3)'
      ctx.font = '11px monospace'
      ctx.fillText(`T + ${(s.t * 365.25).toFixed(1)} days`, 12, height - 12)

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [getState, width, height])

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width, height, maxWidth: '100%' }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ display: 'block', borderRadius: 8 }}
      />
      {GIF_SPRITES.map(({ id, file, size }) => (
        <img
          key={id}
          ref={el => { gifRefsRef.current[id] = el }}
          src={`/assets/${file}`}
          style={{
            position: 'absolute',
            imageRendering: 'pixelated',
            pointerEvents: 'none',
            width: size,
            height: size,
            top: 0, left: 0,
          }}
        />
      ))}
    </div>
  )
}
