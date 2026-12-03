import { useProgress } from '@react-three/drei'
import { Editable } from '../admin/Editable'
import { useAdmin } from '../admin/store'
import { CV, profile, tabs } from '../data'
import { leave } from '../drive'
import { buzz, rattle, starter, unlock } from '../sound'
import { OPEN_TIME, useStore, WEATHERS } from '../store'

// Tab icons for the phone navigation bar (24 px line icons).
const ICONS: Record<string, string> = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z',
  about: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20a7.5 7.5 0 0 1 15 0',
  experience: 'M4 8h16v11H4zM9 8V5.5h6V8M4 13h16',
  projects: 'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v5H4zM13 14h7v5h-7z',
  skills: 'M12 14l4-5M5 18a8 8 0 1 1 14 0z',
  contact: 'M4 6h16v12H4zM4 7l8 6 8-6',
}

export function Loader() {
  const ready = useStore((s) => s.ready)
  const { progress } = useProgress()
  return (
    <div className={`fixed inset-0 z-50 grid place-items-center bg-[#070809] transition-opacity duration-700 ${ready ? 'pointer-events-none opacity-0' : ''}`} aria-hidden={ready}>
      <div className="w-56 text-xs text-white/55">
        <div className="mb-2 flex justify-between">
          <span>Loading the car</span>
          <span className="font-semibold text-white">{Math.round(progress)}%</span>
        </div>
        <div className="h-0.5 rounded bg-white/15">
          <div className="h-full rounded bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  )
}

function Switch({ label, on, toggle, last }: { label: string; on: boolean; toggle: () => void; last?: boolean }) {
  return (
    <button role="switch" aria-checked={on} onClick={toggle} className={`flex w-full items-center justify-between ${last ? '' : 'mb-3'}`}>
      <span>{label}</span>
      <span className={`relative h-5 w-9 rounded-full transition-colors ${on ? 'bg-accent' : 'bg-ink/15'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${on ? 'left-[1.1rem]' : 'left-0.5'}`} />
      </span>
    </button>
  )
}

// Once the garage door is up: take the car out into the city, which ends at Contact.
function City() {
  const doorUp = useStore((s) => s.doorUp)
  const out = useStore((s) => s.out)
  const tab = useStore((s) => s.tab)
  const show = doorUp && !out && tab !== 'about'
  return (
    <button
      aria-hidden={!show}
      inert={!show}
      className={`city ${show ? '' : 'city-off'} ${tab === 'home' ? '' : 'city-panel'}`}
      onClick={() => {
        unlock()
        leave()
      }}
    >
      <span className="block text-[15px] font-extrabold">Drive into the city →</span>
      <span className="block text-xs font-semibold text-white/75">and get in touch with me</span>
    </button>
  )
}

// Turning the tilt sensor on: iPhones ask the visitor first, and only from a tap.
async function toggleTilt() {
  const s = useStore.getState()
  if (s.tilt) return s.set({ tilt: false })
  const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
  if (D.requestPermission) {
    try {
      if ((await D.requestPermission()) !== 'granted') return
    } catch {
      return
    }
  }
  s.set({ tilt: true })
}

// The controls in "Adjust the car": a popover on desktop, a drawer on phones.
export function AdjustControls() {
  const s = useStore()
  return (
    <>
        <label className="mb-3 block">
          <span className="mb-1.5 flex justify-between">
            <span>Ride height</span>
            <span className="label">−{Math.round(s.drop * 45)} mm</span>
          </span>
          <input type="range" min={0} max={1} step={0.01} value={s.drop} onChange={(e) => s.set({ drop: +e.target.value })} />
        </label>
        <label className="mb-3 block">
          <span className="mb-1.5 flex justify-between">
            <span>Wheel camber</span>
            <span className="label">−{(s.camber * 6).toFixed(1)}°</span>
          </span>
          <input type="range" min={0} max={1} step={0.01} value={s.camber} onChange={(e) => s.set({ camber: +e.target.value })} />
        </label>
        <div className="mb-3">
          <span className="mb-1.5 block">Weather outside</span>
          <div role="radiogroup" aria-label="Weather outside" className="grid grid-cols-4 gap-1 rounded-xl bg-ink/5 p-1">
            {WEATHERS.map(([w, label]) => (
              <button
                key={w}
                role="radio"
                aria-checked={s.weather === w}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${s.weather === w ? 'bg-white text-ink shadow-sm' : 'text-ink/55 hover:text-ink'}`}
                onClick={() => {
                  // the weather is only seen through the garage door: roll it up if it is down
                  if (!s.shutter && !s.out) {
                    s.set({ weather: w, shutter: true })
                    rattle(OPEN_TIME)
                  } else s.set({ weather: w })
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <Switch label="Lights" on={s.lights} toggle={() => s.set({ lights: !s.lights })} />
        {s.story && <Switch label="Tilt the phone to look around" on={s.tilt} toggle={toggleTilt} />}
        <Switch
          label="Engine"
          on={s.engine}
          toggle={() => {
            if (!s.engine) {
              starter(0.85)
              buzz([60, 40, 60, 40, 120])
            }
            s.set({ engine: !s.engine, rev: false })
          }}
        />
        <button
          className="btn btn-quiet mb-3 w-full select-none touch-none disabled:opacity-40"
          disabled={!s.engine}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            unlock()
            buzz(80)
            s.set({ rev: true })
          }}
          onPointerUp={() => s.set({ rev: false })}
          onPointerCancel={() => s.set({ rev: false })}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && s.set({ rev: true })}
          onKeyUp={() => s.set({ rev: false })}
          onBlur={() => s.set({ rev: false })}
          onContextMenu={(e) => e.preventDefault()}
        >
          Hold to rev
        </button>
        <Switch label="Sound" on={s.sound} toggle={() => s.set({ sound: !s.sound })} last />
    </>
  )
}

function Adjust() {
  const s = useStore()
  return (
    <div className="adjust">
      <button className="btn btn-quiet pointer-events-auto shadow-sm" onClick={() => s.set({ adjust: !s.adjust })} aria-expanded={s.adjust}>
        {s.adjust ? 'Done' : 'Adjust the car'}
      </button>
      <div
        aria-hidden={!s.adjust}
        inert={!s.adjust}
        className={`w-64 rounded-2xl border border-line bg-white/90 p-4 text-sm shadow-xl backdrop-blur transition-opacity duration-200 ${s.adjust ? 'pointer-events-auto opacity-100' : 'opacity-0'}`}
      >
        <AdjustControls />
      </div>
    </div>
  )
}

export function Chrome({ webgl }: { webgl: boolean }) {
  useAdmin((s) => s.version)
  const tab = useStore((s) => s.tab)
  const set = useStore((s) => s.set)
  const home = tab === 'home'

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between p-4 md:px-8 md:py-6">
        <button className={`pointer-events-auto text-left transition-opacity duration-300 ${home ? 'pointer-events-none opacity-0' : ''}`} onClick={() => set({ tab: 'home' })} aria-label="Back to the start">
          <span className="block font-extrabold tracking-tight text-white">{profile.name}</span>
          <span className="block text-xs text-white/60">{profile.role}</span>
        </button>
        <nav className="pointer-events-auto hidden gap-5 text-sm font-semibold md:flex" aria-label="Profiles">
          <a href={CV} download className="text-white/70 hover:text-white">
            CV ↓
          </a>
          {profile.links.slice(0, 2).map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="text-white/70 hover:text-white">
              {l.label} ↗
            </a>
          ))}
        </nav>
      </header>

      {/* Home headline, over a soft shadow so it reads against the garage */}
      <div className={`scrim ${home ? '' : 'opacity-0'}`} />
      <div aria-hidden={!home} inert={!home} className={`intro ${home ? '' : 'pointer-events-none translate-y-3 opacity-0'}`}>
        <Editable as="p" path={['profile', 'role']} value={profile.role} label="Role" className="label !text-[#ff5c63]" />
        <h1 className="mt-2 text-[clamp(2.1rem,6vw,5rem)] font-extrabold leading-[0.95] tracking-[-0.04em] text-white">
          Vlad Gabriel
          <br />
          Neculai
        </h1>
        <Editable as="p" path={['profile', 'tagline']} value={profile.tagline} multiline label="Tagline" className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/75 md:text-base" />
        <div className="mt-5 flex flex-wrap gap-2">
          <button className="btn" onClick={() => set({ tab: 'about' })}>
            About me
          </button>
          <a className="btn btn-quiet" href={CV} download>
            Download CV ↓
          </a>
        </div>
      </div>

      <nav className="tabs" aria-label="Sections">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => set({ tab: t.id })} aria-current={t.id === tab} className={`tab tab-${t.id} ${t.id === tab ? 'tab-on' : ''}`}>
            <svg className="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={ICONS[t.id]} />
            </svg>
            {t.label}
          </button>
        ))}
      </nav>

      {webgl && <Adjust />}
      {webgl && <City />}
    </>
  )
}
