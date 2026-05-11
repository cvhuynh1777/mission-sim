import { useState, useCallback, useRef } from 'react'
import { useOrbitSim } from './hooks/useOrbitSim'
import { SimCanvas } from './components/SimCanvas'
import { MISSIONS } from './lib/missions'

const SPEEDS = [1, 10, 50, 200]

const COMING_SOON = [
  { name: 'Jupiter Flyby',      type: 'Gravity Assist' },
  { name: 'Lunar Orbit',        type: 'Cislunar'       },
  { name: 'Escape Trajectory',  type: 'Hyperbolic'     },
]

const DIFF_COLORS = {
  STANDARD: { bg: 'rgba(0,212,255,0.08)',  border: 'rgba(0,212,255,0.25)',  text: '#00D4FF'  },
  SANDBOX:  { bg: 'rgba(139,92,246,0.08)', border: 'rgba(139,92,246,0.25)', text: '#a78bfa'  },
}

const mono   = { fontFamily: "'Space Mono', monospace" }
const pixel  = { fontFamily: "'Press Start 2P', cursive" }
const inter  = { fontFamily: "'Inter', sans-serif" }
const grotesk= { fontFamily: "'Space Grotesk', sans-serif" }

export default function App() {
  const [missionId, setMissionId] = useState(MISSIONS[0].id)
  const [paused, setPausedUI]     = useState(false)
  const [speed, setSpeedUI]       = useState(1)
  const [lastEvt, setLastEvt]     = useState(null)
  const [firedIds, setFiredIds]   = useState(new Set())
  const timerRef                  = useRef(null)

  const mission = MISSIONS.find(m => m.id === missionId)

  const handleEvent = useCallback((evt) => {
    SimCanvas.flash?.()
    setLastEvt(evt)
    setFiredIds(prev => new Set([...prev, evt.id]))
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setLastEvt(null), 5000)
  }, [])

  const { getState, setSpeed, setPaused } = useOrbitSim(mission, handleEvent)

  function togglePause() {
    const next = !paused
    setPausedUI(next)
    setPaused(next)
  }

  function changeSpeed(v) {
    setSpeedUI(v)
    setSpeed(v)
  }

  function changeMission(id) {
    setMissionId(id)
    setPausedUI(false)
    setLastEvt(null)
    setFiredIds(new Set())
  }

  return (
    <div style={{ minHeight: '100vh', background: '#050A14', padding: '24px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1260, margin: '0 auto' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <span style={{ ...mono, fontSize: 10, color: '#00D4FF', letterSpacing: '0.3em', textTransform: 'uppercase' }}>
          ✦ Mission Simulator
        </span>
        <div style={{ width: 32, height: 1, background: 'rgba(255,255,255,0.1)' }} />
        <span style={{ ...mono, fontSize: 9, color: 'rgba(255,255,255,0.2)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
          Mission Control Interface
        </span>
      </div>

      {/* ── Main layout ── */}
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>

        {/* ── LEFT: Mission selector ── */}
        <div
          className="hud-panel"
          style={{
            width: 280,
            flexShrink: 0,
            background: 'rgba(10,16,32,0.9)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 12,
            padding: '18px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ ...mono, fontSize: 8, color: '#00D4FF', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: 2 }}>
            // Missions
          </div>

          {MISSIONS.map(m => {
            const active = m.id === missionId
            const dc = DIFF_COLORS[m.difficulty] ?? DIFF_COLORS.STANDARD
            const burnCount = m.events.filter(e => e.type === 'burn').length
            const firedCount = m.events.filter(e => firedIds.has(e.id)).length

            return (
              <button
                key={m.id}
                className={`mission-card${active ? ' active' : ''}`}
                onClick={() => changeMission(m.id)}
              >
                {/* Top row: active arrow + difficulty badge */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {active
                      ? <span style={{ ...mono, fontSize: 8, color: '#00D4FF' }}>▶</span>
                      : <span style={{ ...mono, fontSize: 8, color: 'rgba(255,255,255,0.15)' }}>—</span>
                    }
                    <span style={{ ...mono, fontSize: 7, color: active ? '#00D4FF' : 'rgba(255,255,255,0.3)', letterSpacing: '0.15em' }}>
                      {m.subtitle}
                    </span>
                  </div>
                  <span style={{
                    ...mono, fontSize: 6,
                    color: dc.text,
                    background: dc.bg,
                    border: `1px solid ${dc.border}`,
                    borderRadius: 4,
                    padding: '2px 6px',
                    letterSpacing: '0.1em',
                  }}>
                    {m.difficulty}
                  </span>
                </div>

                {/* Mission name */}
                <div style={{ ...pixel, fontSize: 8, color: active ? '#fff' : 'rgba(255,255,255,0.6)', lineHeight: 1.7, marginBottom: 8 }}>
                  {m.name}
                </div>

                {/* Description */}
                <p style={{ ...inter, fontSize: 11, color: 'rgba(255,255,255,0.4)', lineHeight: 1.6, marginBottom: 12 }}>
                  {m.description}
                </p>

                {/* Stats grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', marginBottom: burnCount > 0 ? 12 : 0 }}>
                  {m.stats.map(s => (
                    <div key={s.label}>
                      <div style={{ ...mono, fontSize: 7, color: 'rgba(255,255,255,0.25)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 2 }}>
                        {s.label}
                      </div>
                      <div style={{ ...grotesk, fontSize: 11, color: active ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.5)', fontWeight: 500 }}>
                        {s.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Burn events */}
                {burnCount > 0 && (
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 10 }}>
                    <div style={{ ...mono, fontSize: 7, color: 'rgba(255,255,255,0.2)', letterSpacing: '0.15em', marginBottom: 7 }}>
                      BURNS — {active ? `${firedCount}/${burnCount}` : `0/${burnCount}`}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {m.events.filter(e => e.type === 'burn').map(evt => {
                        const fired = firedIds.has(evt.id) && active
                        return (
                          <div key={evt.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{
                              width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                              background: fired ? '#4ade80' : 'rgba(255,255,255,0.1)',
                              boxShadow: fired ? '0 0 6px #4ade80' : 'none',
                              display: 'inline-block',
                              transition: 'all 0.4s',
                            }} />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ ...mono, fontSize: 7, color: fired ? '#4ade80' : 'rgba(255,255,255,0.4)', letterSpacing: '0.05em' }}>
                                {evt.label}
                              </div>
                              <div style={{ ...inter, fontSize: 9, color: 'rgba(255,255,255,0.25)', marginTop: 1 }}>
                                {evt.dv > 0 ? '+' : ''}{evt.dv.toFixed(3)} km/s
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </button>
            )
          })}

          {/* Coming soon */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', marginTop: 4, paddingTop: 14 }}>
            <div style={{ ...mono, fontSize: 7, color: 'rgba(255,255,255,0.18)', letterSpacing: '0.25em', textTransform: 'uppercase', marginBottom: 10 }}>
              // More Coming Soon
            </div>
            {COMING_SOON.map(({ name, type }) => (
              <button key={name} className="mission-card locked" style={{ marginBottom: 8 }} disabled>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11 }}>🔒</span>
                    <div>
                      <div style={{ ...pixel, fontSize: 6, color: 'rgba(255,255,255,0.25)', lineHeight: 1.8 }}>{name}</div>
                      <div style={{ ...mono, fontSize: 7, color: 'rgba(255,255,255,0.15)', marginTop: 2 }}>{type}</div>
                    </div>
                  </div>
                  <span style={{ ...mono, fontSize: 6, color: 'rgba(255,255,255,0.12)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: 4, padding: '2px 5px' }}>
                    ???
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ── RIGHT: Canvas + controls ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

          {/* Canvas */}
          <div
            className="hud-panel"
            style={{
              border: '1px solid rgba(0,212,255,0.15)',
              borderRadius: 12,
              overflow: 'hidden',
              boxShadow: '0 0 40px rgba(0,212,255,0.05)',
              lineHeight: 0,
            }}
          >
            <SimCanvas getState={getState} width={900} height={720} />
          </div>

          {/* Burn event callout */}
          <div
            className="hud-panel"
            style={{
              minHeight: 50,
              padding: '10px 16px',
              borderRadius: 8,
              background: lastEvt ? 'rgba(0,212,255,0.05)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${lastEvt ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.06)'}`,
              boxShadow: lastEvt ? '0 0 20px rgba(0,212,255,0.06)' : 'none',
              transition: 'all 0.3s',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            {lastEvt ? (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap', width: '100%' }}>
                <span style={{ ...mono, fontSize: 8, color: '#00D4FF', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                  ✦ {lastEvt.label}
                </span>
                <span style={{ ...inter, fontSize: 12, color: 'rgba(255,255,255,0.45)' }}>
                  {lastEvt.description}
                </span>
                <span style={{ ...mono, fontSize: 10, color: '#4ade80', marginLeft: 'auto' }}>
                  Δv {lastEvt.dv > 0 ? '+' : ''}{lastEvt.dv.toFixed(3)} km/s
                </span>
              </div>
            ) : (
              <span style={{ ...mono, fontSize: 8, color: 'rgba(255,255,255,0.18)', letterSpacing: '0.1em' }}>
                — awaiting burn event —
              </span>
            )}
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className={`pause-btn${paused ? ' paused' : ''}`} onClick={togglePause}>
              {paused ? '▶ Resume' : '⏸ Pause'}
            </button>
            <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.08)', margin: '0 4px' }} />
            {SPEEDS.map(v => (
              <button key={v} className={`speed-btn${speed === v ? ' active' : ''}`} onClick={() => changeSpeed(v)}>
                {v}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
