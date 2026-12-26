import { openDB } from 'idb'
import { signal, computed } from '@preact/signals'
import { type Place, km, uid } from './data'

export interface Person { id: string; name: string; me?: boolean; desc: number[][]; hasPhoto?: boolean; v?: number }
export interface Dish { id: string; n: string; nota?: number }
export interface Song { id: string; t: string; a: string; u?: string }
export interface Visit {
  id: string; place: string; from: string; to: string; people: string[]; nota?: number; review?: string
  food?: { nota?: number; txt?: string; dishes: Dish[] }; gym?: { nota?: number; used?: boolean; txt?: string; kit?: string[] }
  room?: { nota?: number; n?: string; txt?: string }; notes: { id: string; t: string }[]; songs: Song[]
  price?: number; quote?: string; disaster?: string; weather?: string; again?: 'sim' | 'talvez' | 'nunca'; made: number
}
export type Cat = 'geral' | 'familia' | 'vista' | 'quarto' | 'comida' | 'ginasio'
export interface Face { x: number; y: number; w: number; h: number; desc: number[]; who?: string; skip?: boolean }
export interface Media { id: string; visit: string; cat: Cat; kind: 'img' | 'vid'; w: number; h: number; at: number; faces?: Face[] }
export interface PlaceX { id: string; t?: string[]; cover?: string; credit?: string; want?: boolean; a?: number; o?: number; n?: string }
export interface Settings { id: 's'; home?: { n: string; a: number; o: number }; backupAt?: number; started?: boolean }

const dbp = openDB('papa-leguas', 1, { upgrade(d) {
  for (const s of ['people', 'visits', 'media', 'px', 'custom', 'settings']) d.createObjectStore(s, { keyPath: s === 'custom' ? 'i' : 'id' })
  d.createObjectStore('blobs'); d.createObjectStore('thumbs')
} })

export const catalogue = signal<Place[]>([])
export const people = signal<Person[]>([])
export const visits = signal<Visit[]>([])
export const media = signal<Media[]>([])
export const px = signal<Record<string, PlaceX>>({})
export const custom = signal<Place[]>([])
export const settings = signal<Settings>({ id: 's' })
export const ready = signal(false)

export const places = computed(() => {
  const m = new Map<string, Place>()
  for (const p of catalogue.value) m.set(p.i, p)
  custom.value.forEach((p, i) => m.set(p.i, { ...p, own: true, num: i + 1 }))
  for (const x of Object.values(px.value)) { const p = m.get(x.id); if (p) m.set(p.i, { ...p, t: x.t ?? p.t, a: x.a ?? p.a, o: x.o ?? p.o, n: x.n ?? p.n, z: x.a != null ? undefined : p.z }) }
  return m
})
export const sorted = computed(() => [...visits.value].sort((a, b) => b.from.localeCompare(a.from) || b.made - a.made))
export const visitedBy = computed(() => { const m = new Map<string, Visit[]>(); for (const v of sorted.value) m.set(v.place, [...(m.get(v.place) ?? []), v]); return m })
export const mediaOf = computed(() => { const m = new Map<string, Media[]>(); for (const x of media.value) { const l = m.get(x.visit); l ? l.push(x) : m.set(x.visit, [x]) } return m })
export const kmTo = (p?: Place) => { const h = settings.value.home; return p && h ? km(h.a, h.o, p.a, p.o) : 0 }
/** ida e volta em linha reta; uma légua são 5 km */
export const leguas = (vs: Visit[]) => vs.reduce((s, v) => s + kmTo(places.value.get(v.place)) * 2 / 5, 0)
export const total = computed(() => leguas(visits.value))

export async function load() {
  const d = await dbp
  const [pe, vi, me, x, cu, se] = await Promise.all(['people', 'visits', 'media', 'px', 'custom', 'settings'].map(s => d.getAll(s)))
  people.value = pe; visits.value = vi; media.value = me; custom.value = cu; settings.value = se[0] ?? { id: 's' }
  px.value = Object.fromEntries(x.map((q: PlaceX) => [q.id, q]))
  const c: Place[] = await (await fetch('./data/lugares.json')).json()
  c.forEach((p, i) => (p.num = i + 1)); catalogue.value = c
  ready.value = true
}
const put = async (s: string, v: unknown) => { await (await dbp).put(s, JSON.parse(JSON.stringify(v))) }
const upsert = <T extends { id: string }>(l: T[], v: T) => l.some(x => x.id === v.id) ? l.map(x => x.id === v.id ? v : x) : [...l, v]

export const savePerson = (p: Person) => { people.value = upsert(people.value, p); return put('people', p) }
export const saveVisit = (v: Visit) => { visits.value = upsert(visits.value, v); return put('visits', v) }
export const patchVisit = (id: string, f: (v: Visit) => Partial<Visit>) => { const v = visits.value.find(x => x.id === id); if (v) return saveVisit({ ...v, ...f(v) }) }
export const saveMedia = (m: Media) => { media.value = upsert(media.value, m); return put('media', m) }
export const savePx = (id: string, p: Partial<PlaceX>) => { const v = { ...px.value[id], ...p, id }; px.value = { ...px.value, [id]: v }; return put('px', v) }
export const saveSettings = (p: Partial<Settings>) => { settings.value = { ...settings.value, ...p }; return put('settings', settings.value) }
export const saveCustom = (p: Place) => { custom.value = custom.value.some(x => x.i === p.i) ? custom.value.map(x => x.i === p.i ? p : x) : [...custom.value, p]; return put('custom', p) }

export async function putBlob(id: string, full: Blob | null, thumb: Blob) {
  const t = (await dbp).transaction(['blobs', 'thumbs'], 'readwrite')
  if (full) t.objectStore('blobs').put(full, id)
  t.objectStore('thumbs').put(thumb, id); await t.done; drop(id)
}
export const getBlob = async (id: string, kind: 'blobs' | 'thumbs' = 'blobs') => (await (await dbp).get(kind, id)) as Blob | undefined

const urls = new Map<string, Promise<string>>()
const drop = (id: string) => { urls.get(id)?.then(u => u && URL.revokeObjectURL(u)); urls.delete(id) }
export const thumbUrl = (id: string) => { let u = urls.get(id); if (!u) urls.set(id, u = getBlob(id, 'thumbs').then(b => b ? URL.createObjectURL(b) : '')); return u }

export async function delMedia(id: string) {
  media.value = media.value.filter(m => m.id !== id); const d = await dbp
  for (const x of Object.values(px.value)) if (x.cover === id) await savePx(x.id, { cover: undefined })
  await Promise.all([d.delete('media', id), d.delete('blobs', id), d.delete('thumbs', id)]); drop(id)
}
export async function delVisit(id: string) {
  for (const m of mediaOf.value.get(id) ?? []) await delMedia(m.id)
  visits.value = visits.value.filter(v => v.id !== id); await (await dbp).delete('visits', id)
}
export async function delPerson(id: string) {
  const d = await dbp; people.value = people.value.filter(p => p.id !== id); await d.delete('people', id); await d.delete('thumbs', 'p' + id); drop('p' + id)
  for (const v of visits.value) if (v.people.includes(id)) await saveVisit({ ...v, people: v.people.filter(x => x !== id) })
  for (const m of media.value) if (m.faces?.some(f => f.who === id)) await saveMedia({ ...m, faces: m.faces.map(f => f.who === id ? { ...f, who: undefined } : f) })
}
export async function delCustom(id: string) { custom.value = custom.value.filter(p => p.i !== id); await (await dbp).delete('custom', id) }

export const newVisit = (place: string, from: string, to = from): Visit => ({ id: uid(), place, from, to, people: people.value.filter(p => p.me).map(p => p.id), notes: [], songs: [], made: Date.now() })

/* ---- cópia de segurança: [8 bytes tamanho][JSON][ficheiros em sequência]. Os blobs ficam por referência, por isso não enche a memória. */
export async function exportAll(videos: boolean) {
  const d = await dbp, parts: Blob[] = [], idx: { s: string; k: string; n: number; t: string }[] = []
  for (const s of ['blobs', 'thumbs'] as const) for (const k of await d.getAllKeys(s) as string[]) {
    if (!videos && s === 'blobs' && media.value.find(m => m.id === k)?.kind === 'vid') continue
    const b = await d.get(s, k) as Blob; idx.push({ s, k, n: b.size, t: b.type }); parts.push(b)
  }
  const head = new TextEncoder().encode(JSON.stringify({ v: 1, people: people.value, visits: visits.value, media: media.value, px: Object.values(px.value), custom: custom.value, settings: settings.value, idx }))
  const len = new DataView(new ArrayBuffer(8)); len.setUint32(0, 0x504c4547); len.setUint32(4, head.length)
  return new Blob([len.buffer as ArrayBuffer, head as BlobPart, ...parts], { type: 'application/octet-stream' })
}
export async function importAll(f: Blob) {
  const h = new DataView(await f.slice(0, 8).arrayBuffer())
  if (f.size < 8 || h.getUint32(0) !== 0x504c4547) throw new Error('Este ficheiro não é uma cópia do Papa-Léguas.')
  const n = h.getUint32(4), j = JSON.parse(await f.slice(8, 8 + n).text())
  const size = j.idx.reduce((s: number, e: { n: number }) => s + e.n, 8 + n); if (size > f.size) throw new Error('A cópia está incompleta.')
  const d = await dbp; let o = 8 + n
  if (!visits.value.length) await d.clear('people')
  for (const e of j.idx) { const b = new Blob([await f.slice(o, o + e.n).arrayBuffer()], { type: e.t }); o += e.n; await d.put(e.s, b, e.k); drop(e.k) }
  for (const s of ['people', 'visits', 'media', 'px', 'custom']) for (const x of j[s]) await d.put(s, x)
  if (j.settings) await d.put('settings', { ...j.settings, started: true })
  await load()
}
