// Tiny fetch helpers. All backend routes live under /api (proxied by Vite).
// In production the app may be served under a subpath, so prepend VITE_API_BASE
// (e.g. "/english-prep") to every request. Empty in dev.
const API_BASE = import.meta.env.VITE_API_BASE ?? ''

export async function postJSON(path, body) {
  const res = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let detail = res.statusText
    try {
      const data = await res.json()
      detail = data.detail || JSON.stringify(data)
    } catch {
      try { detail = await res.text() } catch { /* keep statusText */ }
    }
    throw new Error(detail)
  }
  return res.json()
}

export async function getJSON(path) {
  const res = await fetch(API_BASE + path)
  if (!res.ok) throw new Error(res.statusText)
  return res.json()
}
