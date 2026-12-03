// Content editor, opened at /?edit. Two ways to save:
//  - under `npm run dev`, straight to public/content.json through the dev server;
//  - on the live site, as a commit to the GitHub repository. That needs the owner's personal
//    access token with write access to the repository (see src/admin/github.ts): the page
//    itself is public, but nothing can be saved without one.
import { useState } from 'react'
import { AUTH_URL, checkToken, commit, REPO, signInWithGitHub, TOKEN_KEY } from '../admin/github'
import { content, templates, type Content } from '../data'

type Json = string | number | Json[] | { [k: string]: Json }

const LONG = new Set(['tagline', 'blurb', 'about', 'notes'])
const title = (k: string) => k[0].toUpperCase() + k.slice(1)

// Profile picture: cropped to a square, shrunk to 400 px and stored inside content.json
// itself, so it is saved the same way as the text.
function Photo({ value, onChange }: { value: string; onChange: (v: Json) => void }) {
  const pick = async (file: File | undefined) => {
    if (!file) return
    const img = await createImageBitmap(file)
    const side = Math.min(img.width, img.height)
    const c = document.createElement('canvas')
    c.width = c.height = 400
    c.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 400, 400)
    onChange(c.toDataURL('image/jpeg', 0.85))
  }
  return (
    <div className="ed-field">
      <span>Profile picture</span>
      <div className="flex items-center gap-4">
        {value ? <img src={value} alt="" className="h-20 w-20 rounded-full object-cover" /> : <div className="grid h-20 w-20 place-items-center rounded-full bg-ink/8 text-[11px] font-normal">None</div>}
        <label className="btn btn-quiet cursor-pointer !py-1.5 !text-xs">
          {value ? 'Replace' : 'Choose a picture'}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        {value && (
          <button className="text-xs font-semibold text-accent" onClick={() => onChange('')}>
            Remove
          </button>
        )}
      </div>
    </div>
  )
}

function Field({ name, value, onChange, parent = '' }: { name: string; value: Json; onChange: (v: Json) => void; parent?: string }) {
  if (Array.isArray(value)) {
    const move = (i: number, d: number) => {
      const next = [...value]
      ;[next[i], next[i + d]] = [next[i + d], next[i]]
      onChange(next)
    }
    return (
      <fieldset className="ed-list">
        <legend>{title(name)}</legend>
        {value.map((item, i) => (
          <div key={i} className="ed-item">
            <div className="flex-1">
              <Field name={`${i + 1}`} parent={name} value={item} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} />
            </div>
            <div className="flex shrink-0 flex-col gap-1">
              <button className="ed-mini" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                ↑
              </button>
              <button className="ed-mini" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                ↓
              </button>
              <button className="ed-mini text-accent" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove">
                ×
              </button>
            </div>
          </div>
        ))}
        <button className="btn btn-quiet !py-1.5 !text-xs" onClick={() => onChange([...value, structuredClone(templates[name] ?? '') as Json])}>
          + Add
        </button>
      </fieldset>
    )
  }
  if (typeof value === 'object') {
    return (
      <div className="grid gap-2">
        {Object.entries(value).map(([k, v]) => (
          <Field key={k} name={k} value={v} onChange={(x) => onChange({ ...value, [k]: x })} />
        ))}
      </div>
    )
  }
  const label = /^\d+$/.test(name) ? `${title(parent)} ${name}` : title(name)
  if (name === 'photo' && typeof value === 'string') return <Photo value={value} onChange={onChange} />
  return (
    <label className="ed-field">
      <span>{label}</span>
      {name === 'kind' ? (
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="work">Work</option>
          <option value="edu">Education</option>
        </select>
      ) : typeof value === 'number' ? (
        <input type="number" min={0} max={10} step={0.5} value={value} onChange={(e) => onChange(+e.target.value)} />
      ) : LONG.has(name) || LONG.has(parent) ? (
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  )
}

// Also used on the site itself, over the page, when /?admin is opened (src/admin/AdminBar.tsx).
export function SignIn({ onToken, onCancel, notice = '' }: { onToken: (t: string) => void; onCancel?: () => void; notice?: string }) {
  const [value, setValue] = useState('')
  const [error, setError] = useState(notice)
  const [withToken, setWithToken] = useState(!AUTH_URL)
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const problem = await checkToken(value.trim())
      if (problem) setError(problem)
      else onToken(value.trim())
    } catch {
      setError('Could not reach GitHub.')
    }
    setBusy(false)
  }
  return (
    <div className={onCancel ? 'fixed inset-0 z-[90] grid place-items-center overflow-y-auto bg-black/60 p-5 backdrop-blur-sm' : 'grid h-full place-items-center overflow-y-auto bg-paper p-5'}>
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-xl">
        <h1 className="text-xl font-extrabold tracking-tight">Admin sign-in</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/65">
          Only the owner of this site can edit it. {AUTH_URL ? 'Sign in with your GitHub account.' : <>Sign in with a GitHub personal access token that can write to <span className="font-semibold text-ink">{REPO}</span>; any other token is refused. It is kept only in this browser and sent only to GitHub.</>}
        </p>
        {AUTH_URL && (
          <button type="button" className="btn mt-4 w-full gap-2" onClick={signInWithGitHub}>
            <svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor" aria-hidden>
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
            Sign in with GitHub
          </button>
        )}
        {AUTH_URL && !withToken && (
          <button type="button" className="mt-3 text-xs font-semibold text-ink/50 hover:text-ink" onClick={() => setWithToken(true)}>
            Use an access token instead
          </button>
        )}
        {withToken && (
          <label className="ed-field mt-4">
            <span>Access token</span>
            <input type="password" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} placeholder="github_pat_…" required />
          </label>
        )}
        {error && (
          <p className="mt-2 text-sm text-accent" role="alert">
            {error}
          </p>
        )}
        <div className="mt-5 flex items-center gap-3">
          {withToken && (
            <button className="btn" disabled={busy}>
              {busy ? 'Checking…' : 'Sign in'}
            </button>
          )}
          {onCancel ? (
            <button type="button" className="text-sm font-semibold text-ink/60 hover:text-ink" onClick={onCancel}>
              Cancel
            </button>
          ) : (
            <a className="text-sm font-semibold text-ink/60 hover:text-ink" href="./">
              Back to site
            </a>
          )}
        </div>
        <p className={`mt-5 border-t border-line pt-4 text-xs leading-relaxed text-ink/50 ${withToken ? '' : 'hidden'}`}>
          Create one on GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens. Repository access: only this repository. Permissions: Contents → Read and
          write.
        </p>
      </form>
    </div>
  )
}

export default function Editor() {
  const local = import.meta.env.DEV
  const [token, setToken] = useState(() => (local ? '' : (localStorage.getItem(TOKEN_KEY) ?? '')))
  const [data, setData] = useState<Content>(content)
  const [status, setStatus] = useState('')
  const sections = Object.keys(data) as (keyof Content)[]
  const [section, setSection] = useState<keyof Content>(sections[0])

  const save = async () => {
    setStatus('Saving…')
    try {
      if (local) {
        const res = await fetch('/__content', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
        setStatus(res.ok ? 'Saved to public/content.json' : `Not saved: ${await res.text()}`)
      } else {
        await commit(token, data)
        setStatus('Saved. The live site updates in about a minute.')
      }
    } catch (e) {
      setStatus(`Not saved: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  const signOut = () => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
  }

  if (!local && !token)
    return (
      <SignIn
        onToken={(t) => {
          localStorage.setItem(TOKEN_KEY, t)
          setToken(t)
        }}
      />
    )

  return (
    <div className="h-full overflow-y-auto bg-paper">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-line bg-white/90 px-5 py-3 backdrop-blur">
        <h1 className="mr-auto text-lg font-extrabold tracking-tight">Edit content</h1>
        <span className="text-sm text-ink/60" role="status">
          {status}
        </span>
        {!local && (
          <button className="text-sm font-semibold text-ink/60 hover:text-ink" onClick={signOut}>
            Sign out
          </button>
        )}
        <a className="btn btn-quiet" href="./">
          View site
        </a>
        <button className="btn" onClick={save}>
          Save
        </button>
      </header>
      <div className="mx-auto max-w-3xl p-5">
        <nav className="tabs !static mb-5 !translate-0 w-fit" aria-label="Sections">
          {sections.map((s) => (
            <button key={s} className={s === section ? 'tab tab-on' : 'tab'} onClick={() => setSection(s)}>
              {title(s)}
            </button>
          ))}
        </nav>
        <Field name={section} value={data[section] as Json} onChange={(v) => setData({ ...data, [section]: v } as Content)} />
        <p className="mt-6 text-xs text-ink/50">Skills are shown by group, in the order the groups first appear; level is 0–10: 8 and up shows as Proficient, 7 as Comfortable → Proficient, 6 as Comfortable, below that as Familiar. Leave a project's Href empty to hide its link. {local ? 'Saved changes go live after you run npm run publish-site, commit and push.' : 'Saving commits the change to GitHub; the live site follows in about a minute.'}</p>
      </div>
    </div>
  )
}
