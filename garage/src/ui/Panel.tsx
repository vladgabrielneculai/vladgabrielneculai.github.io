import { CV, experience, profile, projects, skills, tabs, TIERS, tierOf, type Tab } from '../data'
import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'

function About() {
  const set = useStore((s) => s.set)
  return (
    <>
      {profile.photo && <img src={profile.photo} alt={profile.name} className="mb-4 h-28 w-28 rounded-full object-cover shadow-md ring-4 ring-white" />}
      {profile.about.map((p) => (
        <p key={p} className="mb-3 leading-relaxed text-ink/75">
          {p}
        </p>
      ))}
      <dl className="mt-5 border-t border-line text-sm">
        {profile.specs.map((s) => (
          <div key={s.label} className="flex gap-4 border-b border-line py-2.5">
            <dt className="label w-16 shrink-0 pt-0.5">{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
      <button className="btn btn-quiet mt-4 !py-2 !text-xs" onClick={() => set({ tab: 'home' })}>
        Leave the car
      </button>
      <p className="mt-2 text-xs text-ink/45">You are in the driver's seat. Drag to look around. To get out the way you would in a real car: tap the driver's door to open it, then tap the garage outside.</p>
      <ul className="mt-4 flex flex-wrap gap-2 text-xs">
        {profile.languages.map((l) => (
          <li key={l.name} className="rounded-full border border-line px-3 py-1.5 text-ink/60">
            <span className="font-semibold text-ink">{l.name}</span> · {l.level}
          </li>
        ))}
      </ul>
    </>
  )
}

// The boot: work and studies, as two tabs in the one panel.
function Experience() {
  const [kind, setKind] = useState<'work' | 'edu'>('work')
  const shown = experience.filter((h) => (kind === 'work' ? h.kind === 'work' : h.kind !== 'work'))
  return (
    <>
      <div role="tablist" aria-label="Experience" className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-ink/5 p-1">
        {(
          [
            ['work', 'Work Experience'],
            ['edu', 'Studies'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={kind === k}
            className={`rounded-lg py-2 text-sm font-bold transition ${kind === k ? 'bg-white text-ink shadow-sm' : 'text-ink/55 hover:text-ink'}`}
            onClick={() => setKind(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <ol key={kind} role="tabpanel" className="relative animate-[rise_0.3s_ease_both] border-l border-line pl-5">
        {shown.map((h) => (
          <li key={h.when + h.title} className="relative mb-5 last:mb-0">
            <span className={`absolute -left-[1.56rem] top-1.5 h-2 w-2 rounded-full ${h.kind === 'work' ? 'bg-accent' : 'border-2 border-accent bg-white'}`} />
            <p className="label">{h.when}</p>
            <h3 className="mt-1 text-[15px] font-bold leading-snug">{h.title}</h3>
            <p className="text-sm text-ink/60">{h.org}</p>
            {h.notes.length > 0 && (
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[13px] text-ink/70 marker:text-accent">
                {h.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </>
  )
}

function Projects() {
  return (
    <ul className="space-y-3">
      {projects.map((b) => (
        <li key={b.name} className="rounded-xl border border-line p-4">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="text-base font-extrabold tracking-tight">{b.name}</h3>
            <span className="label">{b.year}</span>
          </div>
          {b.type && <p className="label mt-0.5 !text-accent">{b.type}</p>}
          {b.blurb && <p className="mt-2 text-sm leading-relaxed text-ink/70">{b.blurb}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-ink/60">
            {b.tags.map((t) => (
              <span key={t} className="rounded-full bg-ink/6 px-2.5 py-1">
                {t}
              </span>
            ))}
            {b.href && (
              <a href={b.href} target="_blank" rel="noreferrer" className="ml-auto font-semibold text-accent hover:underline">
                View code ↗
              </a>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

// Chip styles for the three levels: solid, tinted, outlined.
const CHIP: Record<string, string> = {
  Proficient: 'bg-accent text-white border-accent',
  'Comfortable → Proficient': 'bg-accent/8 text-accent border-accent',
  Comfortable: 'bg-ink/8 text-ink border-transparent',
  Familiar: 'text-ink/70 border-line',
}

// Skills by category; how well each is known shows in its chip (see the legend).
function Skills() {
  const groups = [...new Set(skills.map((s) => s.group))]
  return (
    <div className="space-y-5">
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink/60" aria-label="Levels">
        {TIERS.map((t) => (
          <li key={t.name} className="flex items-center gap-1.5">
            <span className={`h-3 w-3 rounded-full border ${CHIP[t.name]}`} />
            {t.name}
          </li>
        ))}
      </ul>
      {groups.map((g) => (
        <div key={g}>
          <p className="label mb-2">{g}</p>
          <ul className="flex flex-wrap gap-1.5">
            {skills
              .filter((s) => s.group === g)
              .map((s) => (
                <li key={s.name} className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold ${CHIP[tierOf(s.level)]}`}>
                  {s.name}
                  <span className="sr-only"> ({tierOf(s.level)})</span>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function Contact() {
  return (
    <>
      <p className="mb-5 leading-relaxed text-ink/75">Have a project, a role, or a car meet worth driving to? Write to me — I reply quickly.</p>
      <a href={`mailto:${profile.email}`} className="btn w-full break-all">
        {profile.email}
      </a>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {profile.links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="btn btn-quiet">
            {l.label}
          </a>
        ))}
      </div>
      <a href={CV} download className="btn btn-quiet mt-2 w-full">
        Download my CV (PDF) ↓
      </a>
      <p className="mt-6 text-xs text-ink/45">Based in {profile.location}.</p>
      <p className="mt-2 text-[11px] leading-relaxed text-ink/40">
        Impreza WRX STI and MX-5 models by{' '}
        <a href="https://sketchfab.com/ddiaz-design" target="_blank" rel="noreferrer" className="underline">
          Ddiaz Design
        </a>
        ,{' '}
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noreferrer" className="underline">
          CC BY-NC-SA 4.0
        </a>
        .
      </p>
    </>
  )
}

export const BODY: Record<Exclude<Tab, 'home'>, () => React.JSX.Element> = { about: About, experience: Experience, projects: Projects, skills: Skills, contact: Contact }

const STEPS = ['peek', 'half', 'tall'] as const

export function Panel() {
  const tab = useStore((s) => s.tab)
  const sheet = useStore((s) => s.sheet)
  const set = useStore((s) => s.set)
  const start = useRef<number | null>(null)
  const open = tab !== 'home'
  const Body = open ? BODY[tab] : null

  useEffect(() => {
    set({ sheet: 'half' })
  }, [tab, set])

  // Phones: swipe the header down to tuck the sheet away and play with the car, up to read
  // more; a tap switches between half and full height.
  const onDown = (e: React.PointerEvent) => {
    start.current = e.clientY
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onUp = (e: React.PointerEvent) => {
    if (start.current === null) return
    const dy = e.clientY - start.current
    start.current = null
    const i = STEPS.indexOf(sheet)
    if (Math.abs(dy) < 10) set({ sheet: sheet === 'half' ? 'tall' : 'half' })
    else set({ sheet: STEPS[Math.min(2, Math.max(0, i + (dy > 0 ? -1 : 1)))] })
  }

  return (
    <section className={`panel ${open ? `panel-open panel-${sheet}` : ''}`} aria-hidden={!open} inert={!open} aria-labelledby="panel-h">
      {Body && (
        <>
          <div className="panel-head" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (start.current = null)}>
            <div className="panel-grip" />
            <div className="flex items-center justify-between">
              <h2 id="panel-h" className="text-2xl font-extrabold tracking-tight">
                {tabs.find((t) => t.id === tab)!.label}
              </h2>
              <button
                className="grid h-9 w-9 place-items-center rounded-full text-xl text-ink/50 hover:bg-ink/6 hover:text-ink"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => set({ tab: 'home' })}
                aria-label="Close"
              >
                ×
              </button>
            </div>
          </div>
          <div key={tab} className="panel-body">
            <Body />
          </div>
        </>
      )}
    </section>
  )
}
