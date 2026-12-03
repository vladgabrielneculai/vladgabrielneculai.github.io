// "Sign in with GitHub" for the portfolio's admin mode, as a Cloudflare Worker.
//
// A static site cannot keep a secret, and finishing a GitHub sign-in needs one (the app's
// client secret). This worker keeps it: it sends the owner to GitHub's own sign-in page, swaps
// the code GitHub returns for a short-lived access token, checks the account is the owner's,
// and hands the token back to the site in the URL fragment (which never reaches a server).
//
// Settings (Cloudflare → the worker → Settings → Variables and secrets):
//   CLIENT_ID      the GitHub App's client ID (plain text)
//   CLIENT_SECRET  the GitHub App's client secret (secret)
//   OWNER          vladgabrielneculai
//   SITE           https://vladgabrielneculai.github.io
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const back = (params) => Response.redirect(`${env.SITE}/?admin#${new URLSearchParams(params)}`, 302)

    // 1. The site sends the owner here with a random `state`, which comes back unchanged.
    if (url.pathname === '/login') {
      const state = url.searchParams.get('state') || ''
      if (!/^[\w-]{16,64}$/.test(state)) return new Response('Bad request', { status: 400 })
      const github = new URL('https://github.com/login/oauth/authorize')
      github.searchParams.set('client_id', env.CLIENT_ID)
      github.searchParams.set('redirect_uri', `${url.origin}/callback`)
      github.searchParams.set('state', state)
      return Response.redirect(github.toString(), 302)
    }

    // 2. GitHub sends the owner back here with a one-time code.
    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code')
      const state = url.searchParams.get('state') || ''
      if (!code) return back({ error: 'cancelled', state })
      const res = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { accept: 'application/json', 'content-type': 'application/json' },
        body: JSON.stringify({ client_id: env.CLIENT_ID, client_secret: env.CLIENT_SECRET, code, redirect_uri: `${url.origin}/callback` }),
      })
      const data = await res.json()
      if (!data.access_token) return back({ error: 'github', state })
      // Only the owner gets a token back; anyone else is turned away here already.
      const me = await fetch('https://api.github.com/user', {
        headers: { authorization: `Bearer ${data.access_token}`, accept: 'application/vnd.github+json', 'user-agent': 'portfolio-admin-sign-in' },
      })
      const { login } = await me.json()
      if (String(login).toLowerCase() !== String(env.OWNER).toLowerCase()) return back({ error: 'not-owner', state })
      return back({ gh: data.access_token, state })
    }

    return new Response('Not found', { status: 404 })
  },
}
