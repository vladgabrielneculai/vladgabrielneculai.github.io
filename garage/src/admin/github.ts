// Saving content to the live site: a commit to the GitHub repository. GitHub only accepts it
// from a token with write access to the repository, and on top of that the site only
// accepts a token that belongs to the owner's account.
import type { Content } from '../data'

export const OWNER = 'vladgabrielneculai'
export const REPO = `${OWNER}/vladgabrielneculai.github.io`
const BRANCH = 'main'
// The live copy first, then the source copy, so a rebuild cannot bring old text back.
const FILES = ['content.json', 'garage/public/content.json']
export const TOKEN_KEY = 'portfolio-admin-token'
// "Sign in with GitHub" goes through this worker (garage/auth-worker). Empty until it is set
// up: then only the token form is offered.
export const AUTH_URL = ''
const STATE_KEY = 'portfolio-admin-state'

// Off to GitHub's own sign-in page, by way of the worker. The random state comes back with
// the result and must match, so a sign-in can only finish where it was started.
export function signInWithGitHub() {
  const state = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('')
  sessionStorage.setItem(STATE_KEY, state)
  location.href = `${AUTH_URL}/login?state=${state}`
}

// Back from GitHub: the token (or the reason there is none) is in the URL fragment. Read it
// once, then clear it from the address bar.
export function returnedFromGitHub(): { token?: string; error?: string } | null {
  const hash = new URLSearchParams(location.hash.slice(1))
  if (!hash.has('state')) return null
  history.replaceState(null, '', location.pathname + location.search)
  const expected = sessionStorage.getItem(STATE_KEY)
  sessionStorage.removeItem(STATE_KEY)
  if (!expected || hash.get('state') !== expected) return { error: 'This sign-in was not started here. Try again.' }
  const error = hash.get('error')
  if (error) return { error: error === 'not-owner' ? 'That GitHub account is not the owner of this site.' : error === 'cancelled' ? 'Sign-in was cancelled.' : 'GitHub did not complete the sign-in.' }
  return { token: hash.get('gh') ?? undefined }
}

const gh = (token: string, path: string, init?: RequestInit) =>
  fetch('https://api.github.com' + path, { ...init, headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' } })

function toBase64(text: string) {
  let bin = ''
  for (const byte of new TextEncoder().encode(text)) bin += String.fromCharCode(byte)
  return btoa(bin)
}

// Resolves to null when the token is the owner's and can write to the repository, otherwise
// to the reason it is refused.
export async function checkToken(token: string) {
  const me = await gh(token, '/user')
  if (me.status === 401) return 'GitHub rejected this token.'
  if (!me.ok) return `GitHub answered ${me.status}.`
  const { login } = await me.json()
  if (String(login).toLowerCase() !== OWNER) return 'This token does not belong to the owner of this site.'
  const res = await gh(token, `/repos/${REPO}`)
  if (!res.ok) return `GitHub answered ${res.status}. The token may not cover this repository.`
  const repo = await res.json()
  return repo.permissions?.push ? null : 'This token can read the repository but not write to it.'
}

export async function commit(token: string, data: Content, message = 'Update portfolio content') {
  const body = JSON.stringify(data, null, 2) + '\n'
  for (const file of FILES) {
    const current = await gh(token, `/repos/${REPO}/contents/${file}?ref=${BRANCH}`)
    if (!current.ok) throw new Error(`could not read ${file} (${current.status})`)
    const { sha } = await current.json()
    const put = await gh(token, `/repos/${REPO}/contents/${file}`, {
      method: 'PUT',
      body: JSON.stringify({ message, content: toBase64(body), sha, branch: BRANCH }),
    })
    if (!put.ok) throw new Error(`could not save ${file} (${put.status})`)
  }
}
