// Admin mode: the owner edits the text right on the site (/?admin). Edits change the loaded
// content in place, and every component that shows content re-renders on `version`.
// Publishing commits content.json to GitHub (or, under `npm run dev`, writes the local copy).
import { create } from 'zustand'
import { content, loadContent } from '../data'
import { commit, TOKEN_KEY } from './github'

const local = import.meta.env.DEV
const asked = typeof location !== 'undefined' && new URLSearchParams(location.search).has('admin')
const stored = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? ''
  } catch {
    return ''
  }
}

type Admin = {
  asked: boolean // the page was opened with ?admin
  token: string
  on: boolean // signed in (or developing locally) and editing
  preview: boolean // outlines hidden, to see the page as visitors will
  version: number // bumped on every change, so content re-renders
  changes: number // edits since the last publish
  status: string
}
export const useAdmin = create<Admin>(() => ({ asked, token: '', on: false, preview: false, version: 0, changes: 0, status: '' }))

// A token saved earlier is checked again before editing turns on (see AdminBar).
export const savedToken = () => (asked ? stored() : '')
export function signIn(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // editing still works for this visit
  }
  useAdmin.setState({ token, on: true })
}
export function startLocal() {
  if (local && asked) useAdmin.setState({ on: true })
}
export function signOut() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // nothing stored
  }
  useAdmin.setState({ token: '', on: false })
}

type Path = (string | number)[]
const bump = () => useAdmin.setState((s) => ({ version: s.version + 1, changes: s.changes + 1, status: '' }))

// Read and write a value inside the content by its path, e.g. ['experience', 2, 'notes', 0].
function parentOf(path: Path) {
  let at: unknown = content
  for (const k of path.slice(0, -1)) at = (at as Record<string | number, unknown>)[k]
  return at as Record<string | number, unknown>
}
export function setValue(path: Path, value: unknown) {
  const p = parentOf(path)
  const k = path[path.length - 1]
  if (p[k] === value) return
  p[k] = value
  bump()
}
export function addItem(path: Path, item: unknown, at?: number) {
  const list = parentOf([...path, 0]) as unknown as unknown[]
  list.splice(at ?? list.length, 0, structuredClone(item))
  bump()
}
export function removeItem(path: Path) {
  const list = parentOf(path) as unknown as unknown[]
  list.splice(path[path.length - 1] as number, 1)
  bump()
}
export function moveItem(path: Path, by: number) {
  const list = parentOf(path) as unknown as unknown[]
  const i = path[path.length - 1] as number
  const j = i + by
  if (j < 0 || j >= list.length) return
  ;[list[i], list[j]] = [list[j], list[i]]
  bump()
}

export async function publish() {
  const { token } = useAdmin.getState()
  useAdmin.setState({ status: 'Publishing…' })
  try {
    if (local) {
      const res = await fetch('/__content', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(content) })
      if (!res.ok) throw new Error(await res.text())
      useAdmin.setState({ changes: 0, status: 'Saved to public/content.json' })
    } else {
      await commit(token, content)
      useAdmin.setState({ changes: 0, status: 'Published. The site updates in about a minute, the CV shortly after.' })
    }
  } catch (e) {
    useAdmin.setState({ status: `Not published: ${e instanceof Error ? e.message : String(e)}` })
  }
}

export async function discard() {
  await loadContent()
  useAdmin.setState((s) => ({ version: s.version + 1, changes: 0, status: 'Changes discarded.' }))
}
