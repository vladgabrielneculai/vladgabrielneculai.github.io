// The owner's editing bar, shown only at /?admin: sign in (the token must be the owner's, see
// github.ts), then every text on the site can be clicked and edited in place. Changes stay in
// this browser until Publish commits them; Discard reloads the live content.
import { useEffect, useState } from 'react'
import { SignIn } from '../ui/Editor'
import { checkToken, returnedFromGitHub } from './github'
import { discard, publish, savedToken, signIn, signOut, startLocal, useAdmin } from './store'

export function AdminBar() {
  const a = useAdmin()
  const [checking, setChecking] = useState(true)
  const [closed, setClosed] = useState(false)
  const [notice, setNotice] = useState('')

  // A token saved on an earlier visit is checked with GitHub again before editing turns on.
  useEffect(() => {
    if (import.meta.env.DEV) {
      startLocal()
      setChecking(false)
      return
    }
    // just back from "Sign in with GitHub"?
    const back = returnedFromGitHub()
    if (back?.error) setNotice(back.error)
    const t = back?.token ?? savedToken()
    if (!t) return setChecking(false)
    checkToken(t)
      .then((problem) => {
        if (!problem) return signIn(t)
        signOut()
        // a saved sign-in that has run out (GitHub's last 8 hours) just asks again
        if (back?.token) setNotice(problem)
      })
      .catch(() => {})
      .finally(() => setChecking(false))
  }, [])

  // Leaving with unpublished changes asks first.
  useEffect(() => {
    if (!a.changes) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [a.changes])

  if (!a.asked || checking) return null
  if (!a.on) return closed ? null : <SignIn onToken={signIn} onCancel={() => setClosed(true)} notice={notice} />

  return (
    <div className="admin-bar" role="region" aria-label="Editing">
      <span className="font-extrabold">✎ Editing</span>
      <span className="text-white/65" role="status">
        {a.status || (a.changes ? 'Unpublished changes' : 'Click any text to change it')}
      </span>
      <label className="flex cursor-pointer items-center gap-1.5 text-white/75">
        <input type="checkbox" checked={a.preview} onChange={(e) => useAdmin.setState({ preview: e.target.checked })} />
        Preview
      </label>
      <a href="./?edit" className="text-white/75 underline-offset-2 hover:text-white hover:underline" title="Photo, email and links">
        More fields
      </a>
      <button className="admin-btn admin-btn-quiet" disabled={!a.changes} onClick={() => confirm('Throw away the unpublished changes?') && discard()}>
        Discard
      </button>
      <button className="admin-btn" disabled={!a.changes || a.status === 'Publishing…'} onClick={publish}>
        Publish
      </button>
      {!import.meta.env.DEV && (
        <button className="text-white/60 hover:text-white" onClick={() => (!a.changes || confirm('Sign out and lose the unpublished changes?')) && signOut()}>
          Sign out
        </button>
      )}
    </div>
  )
}
