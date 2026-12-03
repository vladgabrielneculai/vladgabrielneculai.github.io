import { CV, experience, profile, projects, skills, tabs, TIERS, tierOf, type Tab } from '../data'
import { useEffect, useRef, useState } from 'react'
import { AddButton, Editable, ItemTools, useEditing } from '../admin/Editable'
import { removeItem, setValue, useAdmin } from '../admin/store'
import { useStore } from '../store'

// whether admin editing is on right now (for conditions inside a render)
const editingNow = () => useAdmin.getState().on && !useAdmin.getState().preview

function About() {
  const set = useStore((s) => s.set)
  useAdmin((s) => s.version)
  return (
    <>
      {profile.photo && <img src={profile.photo} alt={profile.name} className="mb-4 h-28 w-28 rounded-full object-cover shadow-md ring-4 ring-white" />}
      {profile.about.map((p, i) => (
        <div key={i} className="admin-row">
          <Editable as="p" path={['profile', 'about', i]} value={p} multiline label="About paragraph" className="mb-3 leading-relaxed text-ink/75" />
          <ItemTools path={['profile', 'about', i]} label="paragraph" />
        </div>
      ))}
      <AddButton path={['profile', 'about']} item="New paragraph">
        Add a paragraph
      </AddButton>
      <dl className="mt-5 border-t border-line text-sm">
        {profile.specs.map((s, i) => (
          <div key={i} className="admin-row flex gap-4 border-b border-line py-2.5">
            <Editable as="dt" path={['profile', 'specs', i, 'label']} value={s.label} label="Detail name" className="label w-16 shrink-0 pt-0.5" />
            <Editable as="dd" path={['profile', 'specs', i, 'value']} value={s.value} label="Detail" className="flex-1" />
            <ItemTools path={['profile', 'specs', i]} label="detail" />
          </div>
        ))}
      </dl>
      <AddButton path={['profile', 'specs']} item={{ label: 'Label', value: 'Value' }}>
        Add a detail
      </AddButton>
      <button className="btn btn-quiet mt-4 !py-2 !text-xs" onClick={() => set({ tab: 'home' })}>
        Leave the car
      </button>
      <p className="mt-2 text-xs text-ink/45">You are in the driver's seat. Drag to look around. To get out the way you would in a real car: tap the driver's door to open it, then tap the garage outside.</p>
      <ul className="mt-4 flex flex-wrap gap-2 text-xs">
        {profile.languages.map((l, i) => (
          <li key={i} className="admin-row rounded-full border border-line px-3 py-1.5 text-ink/60">
            <Editable path={['profile', 'languages', i, 'name']} value={l.name} label="Language" className="font-semibold text-ink" /> · <Editable path={['profile', 'languages', i, 'level']} value={l.level} label="Level" />
            <ItemTools path={['profile', 'languages', i]} label="language" />
          </li>
        ))}
      </ul>
      <AddButton path={['profile', 'languages']} item={{ name: 'Language', level: 'Level' }}>
        Add a language
      </AddButton>
    </>
  )
}

// The boot: work and studies, as two tabs in the one panel.
function Experience() {
  const [kind, setKind] = useState<'work' | 'edu'>('work')
  useAdmin((s) => s.version)
  // keep each entry's place in the whole list: that is its path in the content
  const shown = experience.map((h, i) => [h, i] as const).filter(([h]) => (kind === 'work' ? h.kind === 'work' : h.kind !== 'work'))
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
        {shown.map(([h, i]) => (
          <li key={i} className="admin-row relative mb-5 last:mb-0">
            <span className={`absolute -left-[1.56rem] top-1.5 h-2 w-2 rounded-full ${h.kind === 'work' ? 'bg-accent' : 'border-2 border-accent bg-white'}`} />
            <ItemTools path={['experience', i]} label={kind === 'work' ? 'job' : 'study'} className="float-right" />
            <Editable as="p" path={['experience', i, 'when']} value={h.when} label="Dates" className="label" />
            <Editable as="h3" path={['experience', i, 'title']} value={h.title} label="Title" className="mt-1 text-[15px] font-bold leading-snug" />
            <Editable as="p" path={['experience', i, 'org']} value={h.org} label="Organisation" className="text-sm text-ink/60" />
            {(h.notes.length > 0 || editingNow()) && (
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[13px] text-ink/70 marker:text-accent">
                {h.notes.map((n, j) => (
                  <li key={j} className="admin-row">
                    <Editable path={['experience', i, 'notes', j]} value={n} multiline label="Point" />
                    <ItemTools path={['experience', i, 'notes', j]} label="point" />
                  </li>
                ))}
              </ul>
            )}
            <AddButton path={['experience', i, 'notes']} item="New point">
              Add a point
            </AddButton>
          </li>
        ))}
      </ol>
      <AddButton path={['experience']} item={{ when: 'Month Year — Now', title: kind === 'work' ? 'Job title' : 'Degree', org: kind === 'work' ? 'Company' : 'University', kind, notes: [] }} at={0}>
        {kind === 'work' ? 'Add a job' : 'Add a study'}
      </AddButton>
    </>
  )
}

function Projects() {
  useAdmin((s) => s.version)
  const editing = useEditing()
  return (
    <>
      <ul className="space-y-3">
        {projects.map((b, i) => (
          <li key={i} className="admin-row rounded-xl border border-line p-4">
            <ItemTools path={['projects', i]} label="project" className="float-right" />
            <div className="flex items-baseline justify-between gap-4">
              <Editable as="h3" path={['projects', i, 'name']} value={b.name} label="Project name" className="text-base font-extrabold tracking-tight" />
              <Editable path={['projects', i, 'year']} value={b.year} label="Year" className="label" />
            </div>
            {(b.type || editing) && <Editable as="p" path={['projects', i, 'type']} value={b.type} label="Type" className="label mt-0.5 !text-accent" />}
            {(b.blurb || editing) && <Editable as="p" path={['projects', i, 'blurb']} value={b.blurb} multiline label="Description" className="mt-2 text-sm leading-relaxed text-ink/70" />}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-ink/60">
              {b.tags.map((t, j) => (
                <span key={j} className="admin-row rounded-full bg-ink/6 px-2.5 py-1">
                  <Editable path={['projects', i, 'tags', j]} value={t} label="Tag" />
                  <ItemTools path={['projects', i, 'tags', j]} label="tag" />
                </span>
              ))}
              <AddButton path={['projects', i, 'tags']} item="#tag">
                Tag
              </AddButton>
              {editing ? (
                <span className="ml-auto">
                  Link: <Editable path={['projects', i, 'href']} value={b.href} label="Link (https://…)" className="font-semibold text-accent" />
                </span>
              ) : (
                b.href && (
                  <a href={b.href} target="_blank" rel="noreferrer" className="ml-auto font-semibold text-accent hover:underline">
                    Visit ↗
                  </a>
                )
              )}
            </div>
          </li>
        ))}
      </ul>
      <AddButton path={['projects']} item={{ name: 'Project', type: 'Website', year: String(new Date().getFullYear()), blurb: '', tags: [], href: '' }} at={0}>
        Add a project
      </AddButton>
    </>
  )
}

// Chip styles for the levels: solid, outlined red, tinted, outlined.
const CHIP: Record<string, string> = {
  Proficient: 'bg-accent text-white border-accent',
  'Comfortable → Proficient': 'bg-accent/8 text-accent border-accent',
  Comfortable: 'bg-ink/8 text-ink border-transparent',
  Familiar: 'text-ink/70 border-line',
}

// Admin: the skill being edited (name, level, group), under its chip's group.
function SkillForm({ i, close }: { i: number; close: () => void }) {
  const s = skills[i]
  const groups = [...new Set(skills.map((x) => x.group))]
  return (
    <div className="mt-2 grid gap-2 rounded-xl border border-line bg-white p-3 text-sm shadow-sm">
      <label className="ed-field">
        <span>Skill</span>
        <input value={s.name} onChange={(e) => setValue(['skills', i, 'name'], e.target.value)} />
      </label>
      <label className="ed-field">
        <span>
          Level {s.level} · {tierOf(s.level)}
        </span>
        <input type="range" min={0} max={10} step={1} value={s.level} onChange={(e) => setValue(['skills', i, 'level'], +e.target.value)} />
      </label>
      <label className="ed-field">
        <span>Group</span>
        <input list="skill-groups" value={s.group} onChange={(e) => setValue(['skills', i, 'group'], e.target.value)} />
        <datalist id="skill-groups">
          {groups.map((g) => (
            <option key={g} value={g} />
          ))}
        </datalist>
      </label>
      <div className="flex gap-2">
        <button type="button" className="btn !py-1.5 !text-xs" onClick={close}>
          Done
        </button>
        <button
          type="button"
          className="btn btn-quiet !py-1.5 !text-xs"
          onClick={() => {
            if (!confirm(`Remove ${s.name}?`)) return
            close()
            removeItem(['skills', i])
          }}
        >
          Remove
        </button>
      </div>
    </div>
  )
}

// Skills by category; how well each is known shows in its chip (see the legend).
function Skills() {
  useAdmin((s) => s.version)
  const editing = useEditing()
  const [open, setOpen] = useState<number | null>(null)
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
      {groups.map((g) => {
        const list = skills.map((s, i) => [s, i] as const).filter(([s]) => s.group === g)
        return (
          <div key={g}>
            <p className="label mb-2">{g}</p>
            <ul className="flex flex-wrap gap-1.5">
              {list.map(([s, i]) => (
                <li key={i}>
                  {editing ? (
                    <button type="button" className={`editable rounded-full border px-3 py-1.5 text-[13px] font-semibold ${CHIP[tierOf(s.level)]}`} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                      {s.name}
                    </button>
                  ) : (
                    <span className={`block rounded-full border px-3 py-1.5 text-[13px] font-semibold ${CHIP[tierOf(s.level)]}`}>
                      {s.name}
                      <span className="sr-only"> ({tierOf(s.level)})</span>
                    </span>
                  )}
                </li>
              ))}
              <li>
                <AddButton path={['skills']} item={{ name: 'New skill', level: 6, group: g }} at={list[list.length - 1][1] + 1}>
                  Skill
                </AddButton>
              </li>
            </ul>
            {editing && open !== null && skills[open]?.group === g && <SkillForm i={open} close={() => setOpen(null)} />}
          </div>
        )
      })}
      <AddButton path={['skills']} item={{ name: 'New skill', level: 6, group: 'New group' }}>
        Add a group
      </AddButton>
    </div>
  )
}

function Contact() {
  useAdmin((s) => s.version)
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
      <p className="mt-6 text-xs text-ink/45">
        Based in <Editable path={['profile', 'location']} value={profile.location} label="Location" />.
      </p>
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
