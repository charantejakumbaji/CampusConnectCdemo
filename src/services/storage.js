import { seed } from '../data/seed.js'

const key = 'campusconnect-demo-v1'
export const sessionKey = 'campusconnect-profile'

export function loadData() {
  const raw = localStorage.getItem(key)
  if (raw) {
    try {
      const data = JSON.parse(raw)
      if (['orgs','users','classes','departments','clubs','requests','announcements','tasks','events','contests'].every(k=>Array.isArray(data[k]))) return data
    } catch { /* Replace incomplete demo data with a working example. */ }
  }
  const data = seed()
  saveData(data)
  return data
}

export function saveData(data) {
  localStorage.setItem(key,JSON.stringify(data))
}

export function subscribe(onChange) {
  const sync = event => { if (event.key === key) onChange(loadData()) }
  window.addEventListener('storage',sync)
  return () => window.removeEventListener('storage',sync)
}
