import { signal } from '@preact/signals'
import { useMemo, useRef, useState } from 'preact/hooks'
import { fmtDates, km, type Kind, norm, type Place, TAGS, today, uid } from './data'
import { type Cat, catalogue, newVisit, places, saveCustom, savePx, saveVisit, settings, visitedBy } from './db'
import { addFile, readMeta } from './media'
import { scan } from './faces'
import { open, stack, swap } from './nav'
import { fail, Ico, Sheet, toast } from './ui'

export const adding = signal<{ place?: string } | null>(null)
export const uploading = signal<{ n: number; of: number } | null>(null)

/** guarda as fotos uma a uma, para um vídeo estragado não levar as outras atrás */
export async function upload(files: File[], visit: string, cat: Cat) {
  const ids: string[] = []; let bad = 0; uploading.value = { n: 0, of: files.length }
  for (const f of files) { try { const m = await addFile(f, visit, cat); if (m.kind === 'img') ids.push(m.id) } catch (e) { if ((e as Error).name === 'QuotaExceededError') { fail(e); break } bad++; console.warn(e) } uploading.value = { n: uploading.value!.n + 1, of: files.length } }
  uploading.value = null; if (bad) toast(bad === 1 ? 'Um ficheiro não abriu e ficou de fora.' : `${bad} ficheiros não abriram e ficaram de fora.`)
  if (ids.length) scan(ids); navigator.storage?.persist?.()
}
const score = (p: Place, w: string[], full: string) => { const n = norm(p.n), c = norm(p.l ? p.c + ' ' + p.l : p.c); if (!w.every(x => n.includes(x) || c.includes(x))) return -1; return (n.startsWith(full) ? 5 : n.includes(full) ? 3 : 0) + w.filter(x => n.includes(x)).length + p.r * .1 }
export const search = (q: string, k?: Kind) => { const f = norm(q.trim()), w = f.split(/\s+/); return [...places.value.values()].filter(p => !k || p.k === k).map(p => ({ p, s: score(p, w, f) })).filter(x => x.s >= 0).sort((a, b) => b.s - a.s).map(x => x.p) }
const Row = ({ p, sub, on }: { p: Place; sub?: string; on: () => void }) => <button class="linha" onClick={on}><span class={'kk ' + p.k}><Ico n={p.k} s={18} /></span><span><b>{p.n}</b><small>{sub ?? p.c}{visitedBy.value.has(p.i) && ', já lá foram'}</small></span><Ico n="fwd" s={18} /></button>

export function Adder() {
  const init = adding.value!.place, [place, setPlace] = useState<string | undefined>(init), [files, setFiles] = useState<File[]>([]), [from, setFrom] = useState(today()), [to, setTo] = useState(today()), [q, setQ] = useState(''), [near, setNear] = useState<{ p: Place; d: number }[]>([]), [make, setMake] = useState(false), [busy, setBusy] = useState(false), inp = useRef<HTMLInputElement>(null)
  const res = useMemo(() => q.trim().length > 1 ? search(q).slice(0, 30) : [], [q, catalogue.value]), p = place ? places.value.get(place) : undefined
  const pick = async (l: FileList | null) => {
    if (!l?.length) return; const fs = [...l]; setFiles(fs); setBusy(true)
    const ms = await Promise.all(fs.slice(0, 40).map(readMeta)), ds = ms.map(m => m.date).filter(Boolean).sort() as string[], g = ms.find(m => m.lat != null && m.lng != null)
    if (ds.length) { setFrom(ds[0]); setTo(ds[ds.length - 1]) }
    if (g && !place) setNear([...places.value.values()].map(p => ({ p, d: km(g.lat!, g.lng!, p.a, p.o) })).filter(x => x.d < 1.500 && !x.p.z).sort((a, b) => a.d - b.d).slice(0, 5))
    setBusy(false)
  }
  const save = async () => { if (!place) return; setBusy(true); try { const v = newVisit(place, from, to < from ? from : to); await saveVisit(v); adding.value = null; stack.value.length ? swapOrOpen(v.id) : open({ t: 'visit', id: v.id }); if (files.length) await upload(files, v.id, 'geral') } catch (e) { fail(e); setBusy(false) } }
  const swapOrOpen = (id: string) => stack.value[stack.value.length - 1].t === 'visit' ? swap({ t: 'visit', id }) : open({ t: 'visit', id })
  if (make) return <NewPlace name={q} onClose={() => setMake(false)} onDone={id => { setMake(false); setPlace(id) }} />
  return <Sheet title="Nova paragem" tall onClose={() => (adding.value = null)}>
    <button class={'largar' + (files.length ? ' tem' : '')} onClick={() => inp.current!.click()} disabled={busy}><Ico n="cam" s={26} /><span><b>{files.length ? `${files.length} ${files.length === 1 ? 'escolhida' : 'escolhidas'}` : 'Fotos e vídeos'}</b><small>{busy ? 'A ver datas e lugares…' : files.length ? 'Toca para trocar' : 'A data e o sítio saem das fotos, se lá estiverem'}</small></span></button>
    <input ref={inp} type="file" accept="image/*,video/*" multiple hidden onChange={e => pick(e.currentTarget.files)} />
    {p ? <div class="escolhido"><Row p={p} on={() => setPlace(undefined)} /></div> : <>
      {near.length > 0 && !q && <><h3>Perto de onde tiraste as fotos</h3>{near.map(x => <Row key={x.p.i} p={x.p} sub={`${x.p.c}, a ${x.d < 1 ? Math.round(x.d * 1000) + ' m' : x.d.toFixed(1).replace('.', ',') + ' km'}`} on={() => setPlace(x.p.i)} />)}</>}
      <label class="procura"><Ico n="busca" s={20} /><input type="search" placeholder="Hotel, restaurante ou terra" value={q} onInput={e => setQ(e.currentTarget.value)} /></label>
      {res.map(p => <Row key={p.i} p={p} on={() => setPlace(p.i)} />)}
      <button class="linha nova" onClick={() => setMake(true)}><span class="kk b"><Ico n="plus" s={18} /></span><span><b>{q.trim() ? `Criar “${q.trim()}”` : 'Não está na coleção? Cria-o'}</b><small>Fica com um marco só teu</small></span></button>
    </>}
    {p && <><div class="duo datas"><label>Chegada<input type="date" class="in" value={from} max="2100-01-01" onChange={e => { const v = e.currentTarget.value; if (v) { setFrom(v); if (to < v || p.k === 'r') setTo(v) } }} /></label>{p.k === 'h' && <label>Partida<input type="date" class="in" value={to} min={from} onChange={e => e.currentTarget.value && setTo(e.currentTarget.value)} /></label>}</div>
      <button class="bt cheio" disabled={busy} onClick={save}>Guardar {fmtDates(from, p.k === 'h' ? to : from)}</button></>}
  </Sheet>
}

export function NewPlace({ name, onClose, onDone, edit }: { name?: string; onClose: () => void; onDone: (id: string) => void; edit?: Place }) {
  const [n, setN] = useState(edit?.n ?? name?.trim() ?? ''), [k, setK] = useState<Kind>(edit?.k ?? 'r'), [t, setT] = useState<string[]>(edit?.t ?? []), [r, setR] = useState(edit?.r ?? 1), [stars, setStars] = useState(edit?.s ?? 0), [c, setC] = useState(edit?.c ?? ''), [pos, setPos] = useState<{ a: number; o: number } | undefined>(edit && { a: edit.a, o: edit.o }), [busy, setBusy] = useState(false)
  const towns = useMemo(() => { const m = new Map<string, Place>(); for (const p of catalogue.value) if (!m.has(p.c)) m.set(p.c, p); return m }, []), opts = [...towns.keys()].filter(x => c && norm(x).startsWith(norm(c)) && x !== c).slice(0, 6), town = towns.get(c)
  const here = () => { setBusy(true); navigator.geolocation.getCurrentPosition(g => { const a = g.coords.latitude, o = g.coords.longitude; setPos({ a, o }); const nr = [...catalogue.value].sort((x, y) => km(a, o, x.a, x.o) - km(a, o, y.a, y.o))[0]; if (km(a, o, nr.a, nr.o) < 40) setC(nr.c); setBusy(false) }, () => { setBusy(false); toast('Sem acesso à localização. Escreve o concelho.') }, { enableHighAccuracy: true, timeout: 10000 }) }
  const save = async () => { const id = edit?.i ?? 'c' + uid(), at = pos ?? (town && { a: town.a, o: town.o }) ?? settings.value.home!; const p: Place = { i: id, k, n: n.trim(), a: at.a, o: at.o, c: c.trim() || 'Lá fora', g: town?.g ?? edit?.g ?? 'Lá fora', d: town?.d, t, r, ...(k === 'h' && stars ? { s: stars } : {}), ...(pos ? {} : { z: 1 as const }) }; try { await saveCustom(p); onDone(id) } catch (e) { fail(e) } }
  return <Sheet title={edit ? 'Mudar o sítio' : 'Sítio novo'} tall onClose={onClose}>
    <div class="seg">{([['r', 'Restaurante'], ['h', 'Hotel']] as const).map(([x, l]) => <button class={k === x ? 'on' : ''} onClick={() => { setK(x); setT([]) }}>{l}</button>)}</div>
    <label class="campo">Nome<input class="in" value={n} onInput={e => setN(e.currentTarget.value)} placeholder="Como lhe chamam lá em casa" /></label>
    <label class="campo">Concelho ou cidade<input class="in" value={c} onInput={e => { setC(e.currentTarget.value); setPos(undefined) }} placeholder="Tavira, Vigo, Paris…" /></label>
    {opts.length > 0 && <div class="tipos">{opts.map(o => <button class="tipo" onClick={() => setC(o)}>{o}</button>)}</div>}
    <button class="bt" onClick={here} disabled={busy}><Ico n="pino" s={18} />{pos ? 'Posição marcada' : busy ? 'A procurar…' : 'Estou lá agora'}</button>
    {!pos && c && !town && <p class="p mini">Não conheço esta terra. O sítio fica marcado em casa até o arrastares no mapa da página dele.</p>}
    {k === 'h' && <><h3>Estrelas</h3><div class="seg">{[0, 1, 2, 3, 4, 5].map(x => <button class={stars === x ? 'on' : ''} onClick={() => setStars(x)}>{x || 'Sem'}</button>)}</div></>}
    <h3>Raridade, a teu gosto</h3><Rar v={r} on={setR} />
    <h3>De que tipo é?</h3><Tipos k={k} v={t} on={setT} />
    <button class="bt cheio" disabled={!n.trim()} onClick={save}>{edit ? 'Guardar' : 'Pôr na coleção'}</button>
  </Sheet>
}
import { RAR, RARC } from './data'
export const Rar = ({ v, on }: { v: number; on: (n: number) => void }) => <div class="rars">{[1, 2, 3, 4].map(x => <button class={v === x ? 'on' : ''} style={{ '--cap': RARC[x] }} aria-pressed={v === x} onClick={() => on(x)}><i />{RAR[x]}</button>)}</div>
export const Tipos = ({ k, v, on }: { k: Kind; v: string[]; on: (t: string[]) => void }) => <div class="tipos">{Object.entries(TAGS).filter(([, x]) => x[1] === 'b' || x[1] === k).map(([id, x]) => <button class={'tipo' + (v.includes(id) ? ' on' : '')} aria-pressed={v.includes(id)} onClick={() => on(v.includes(id) ? v.filter(y => y !== id) : [...v, id])}>{x[0]}</button>)}</div>
void savePx
