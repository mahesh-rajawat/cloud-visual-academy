/**
 * Saves each lab's simulated environment (and the open session: mode, hints shown, exam timer) in this browser
 * (IndexedDB), so a half-done lab survives a reload on the static GitHub Pages site. It is not a progress record:
 * lab results go to the app's one progress system as attempts (mode "lab"), like questions do.
 * Falls back to memory when IndexedDB isn't available (private windows, tests).
 */
import type { SandboxState } from './types'

export interface LabSession {
  mode: string
  startedAt: number
  hintsShown: Record<string, number>
  examEndsAt?: number
  submitted?: boolean
}

export interface SavedLab {
  labId: string
  state: SandboxState
  session: LabSession
}

const DB = 'cva-sandbox'
const STORE = 'labs'
const memory = new Map<string, SavedLab>()

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'labId' })
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch { resolve(null) }
  })
}

export async function loadLab(labId: string): Promise<SavedLab | null> {
  const db = await open()
  if (!db) return memory.get(labId) ?? null
  return new Promise((resolve) => {
    const req = db.transaction(STORE).objectStore(STORE).get(labId)
    req.onsuccess = () => {
      const v = req.result as SavedLab | undefined
      resolve(v && v.state?.version === 1 ? v : null)
    }
    req.onerror = () => resolve(null)
  })
}

export async function saveLab(saved: SavedLab): Promise<void> {
  const db = await open()
  if (!db) { memory.set(saved.labId, structuredClone(saved)); return }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(structuredClone(saved))
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
  })
}

export async function deleteLab(labId: string): Promise<void> {
  const db = await open()
  if (!db) { memory.delete(labId); return }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(labId)
    tx.oncomplete = () => resolve()
    tx.onerror = () => resolve()
  })
}

/** IDs of labs with a saved environment (to offer "Resume"). */
export async function savedLabIds(): Promise<string[]> {
  const db = await open()
  if (!db) return [...memory.keys()]
  return new Promise((resolve) => {
    const req = db.transaction(STORE).objectStore(STORE).getAllKeys()
    req.onsuccess = () => resolve(req.result.map(String))
    req.onerror = () => resolve([])
  })
}
