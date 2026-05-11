import { useEffect, useRef, useCallback } from 'react'
import { angularVelocity, keplerR, applyBurn } from '../lib/orbital'

const TRAIL_MAX = 300

function initState(mission) {
  return {
    t: 0,
    paused: false,
    speed: 1,
    bodies: mission.bodies.map(b => ({ ...b })),
    spacecraft: { ...mission.spacecraft, trail: [] },
    events: mission.events.map(e => ({ ...e, fired: false })),
  }
}

export function useOrbitSim(mission, onEventFired) {
  const stateRef  = useRef(null)
  const rafRef    = useRef(null)
  const lastTsRef = useRef(null)

  useEffect(() => {
    stateRef.current = initState(mission)
    lastTsRef.current = null
  }, [mission])

  useEffect(() => {
    function loop(ts) {
      const s = stateRef.current
      if (s && !s.paused) {
        const rawDt = lastTsRef.current ? (ts - lastTsRef.current) / 1000 : 0
        const dt = Math.min(rawDt, 0.05) * s.speed * 0.01

        s.bodies.forEach(b => {
          if (!b.fixed) b.theta += angularVelocity(b.a, b.e, b.theta) * dt
        })

        const sc = s.spacecraft
        sc.theta += angularVelocity(sc.a, sc.e, sc.theta) * dt
        const r = keplerR(sc.a, sc.e, sc.theta)
        sc.trail.push({ theta: sc.theta, r })
        if (sc.trail.length > TRAIL_MAX) sc.trail.shift()

        s.t += dt
        s.events.forEach(evt => {
          if (!evt.fired && s.t >= evt.t && evt.type === 'burn') {
            sc.a = applyBurn(sc.a, r, evt.dv)
            sc.trail = []
            evt.fired = true
            onEventFired?.(evt)
          }
        })
      }
      lastTsRef.current = s?.paused ? null : ts
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [mission, onEventFired])

  const getState  = useCallback(() => stateRef.current, [])
  const setSpeed  = useCallback(v => { if (stateRef.current) stateRef.current.speed  = v }, [])
  const setPaused = useCallback(p => { if (stateRef.current) stateRef.current.paused = p }, [])

  return { getState, setSpeed, setPaused }
}
