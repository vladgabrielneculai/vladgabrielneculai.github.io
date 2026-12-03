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
