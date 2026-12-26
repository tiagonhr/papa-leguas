import { signal } from '@preact/signals'
import { type Face, type Media, type Person, getBlob, media, mediaOf, patchVisit, people, saveMedia, savePerson, visits } from './db'
import { blobImg } from './media'

/* Tudo corre no telemóvel: os modelos vêm com a app e as caras nunca saem daqui. */
let api: any, loading: Promise<any> | undefined
const boot = () => loading ??= (async () => {
  const f: any = await import('@vladmandic/face-api')
  try { await f.tf.setBackend('webgl') } catch { await f.tf.setBackend('cpu') }
  await f.tf.ready(); await Promise.all([f.nets.ssdMobilenetv1.loadFromUri('./models'), f.nets.faceLandmark68Net.loadFromUri('./models'), f.nets.faceRecognitionNet.loadFromUri('./models')])
  return api = f
})().catch(e => { loading = undefined; throw e })

export async function detect(img: HTMLImageElement | HTMLCanvasElement): Promise<Face[]> {
  await boot()
  const w = (img as HTMLImageElement).naturalWidth || img.width, h = (img as HTMLImageElement).naturalHeight || img.height
  const r = await api.detectAllFaces(img, new api.SsdMobilenetv1Options({ minConfidence: .5, maxResults: 20 })).withFaceLandmarks().withFaceDescriptors()
  return r.map((d: any) => { const b = d.detection.box; return { x: b.x / w, y: b.y / h, w: b.width / w, h: b.height / h, desc: Array.from(d.descriptor as Float32Array, x => Math.round(x * 1e4) / 1e4) } })
}
const dist = (a: number[], b: number[]) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s) }
const rank = (desc: number[], ps: Person[]) => ps.filter(p => p.desc.length).map(p => ({ p, d: Math.min(...p.desc.map(x => dist(x, desc))) })).sort((a, b) => a.d - b.d)
/** Só marca sozinha abaixo de 0,45 e com margem para o segundo, para não trocar irmãos. Entre isso e 0,57 pergunta. */
export function match(desc: number[], ps: Person[] = people.value) {
  const r = rank(desc, ps); return r[0] && r[0].d < .45 && (!r[1] || r[1].d - r[0].d > .05) ? r[0].p : undefined
}
export const guess = (desc: number[]) => { const r = rank(desc, people.value); return r[0]?.d < .57 ? r[0].p : undefined }
export const scanning = signal(0), faceError = signal('')
const queue: string[] = []; let busy = false
export function scan(ids: string[]) { queue.push(...ids); scanning.value += ids.length; if (!busy) run() }
async function run() {
  busy = true; faceError.value = ''
  while (queue.length) {
    const id = queue.shift()!, m = media.value.find(x => x.id === id)
    try {
      const b = m?.kind === 'img' && await getBlob(id)
      if (m && b) { const faces = assign(await detect(await blobImg(b)), m); await saveMedia({ ...media.value.find(x => x.id === id)!, faces }); addPeople(m.visit, faces) }
    } catch (e) { console.warn(e); faceError.value = 'Não consegui procurar caras em algumas fotos.' }
    scanning.value--; await new Promise(r => setTimeout(r, 30))
  }
  busy = false
}
const assign = (faces: Face[], _m: Media) => { const used = new Set<string>(); return faces.map(f => { const p = match(f.desc); if (p && !used.has(p.id)) { used.add(p.id); return { ...f, who: p.id } } return f }) }
const addPeople = (visit: string, faces: Face[]) => { const w = faces.flatMap(f => f.who ?? []), v = visits.value.find(x => x.id === visit); if (v && w.some(x => !v.people.includes(x))) patchVisit(visit, v => ({ people: [...new Set([...v.people, ...w])] })) }

/** O utilizador disse quem é: aprende a cara e volta a passar as que ainda estavam por identificar. */
export async function teach(m: Media, i: number, who: string) {
  const f = m.faces![i], p = people.value.find(x => x.id === who)!
  await savePerson({ ...p, desc: [...p.desc, f.desc].slice(-12) })
  await saveMedia({ ...m, faces: m.faces!.map((x, j) => j === i ? { ...x, who, skip: undefined } : x.who === who ? { ...x, who: undefined } : x) }); addPeople(m.visit, [{ ...f, who }])
  await rematch()
}
export async function rematch() {
  for (const m of media.value) if (m.faces?.some(f => !f.who && !f.skip)) {
    const used = new Set(m.faces.map(f => f.who)); let ch = false
    const faces = m.faces.map(f => { if (f.who || f.skip) return f; const p = match(f.desc); if (p && !used.has(p.id)) { used.add(p.id); ch = true; return { ...f, who: p.id } } return f })
    if (ch) { await saveMedia({ ...m, faces }); addPeople(m.visit, faces) }
  }
}
export const unknown = (visit: string) => (mediaOf.value.get(visit) ?? []).flatMap(m => (m.faces ?? []).map((f, i) => ({ m, f, i })).filter(x => !x.f.who && !x.f.skip && x.f.w * m.w > 40))
