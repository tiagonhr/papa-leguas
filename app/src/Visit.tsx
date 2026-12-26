import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { fmtDates, monthColor, nights, type Place, uid } from './data'
import { type Cat, delMedia, delVisit, media, type Media, mediaOf, patchVisit, people, places, savePerson, saveMedia, savePx, type Visit as V, visits } from './db'
import { back, open } from './nav'
import { upload, uploading } from './Add'
import { faceError, guess, scanning, teach, unknown } from './faces'
import { blobImg, share, square, useFull, useThumb } from './media'
import { getBlob, putBlob } from './db'
import { Avatar, fail, Ico, Nota, Placa, Sheet, Sure, toast, Txt } from './ui'
import { cartaz } from './cartaz'

const CATS: [Cat, string][] = [['geral', 'Geral'], ['familia', 'Família'], ['vista', 'Vista'], ['quarto', 'Quarto'], ['comida', 'Comida'], ['ginasio', 'Ginásio']]
const Sec = ({ t, sub, children }: { t: string; sub?: string; children: ComponentChildren }) => <section class="sec"><h2>{t}{sub && <small>{sub}</small>}</h2>{children}</section>

function Fotos({ v, cat, onOpen }: { v: string; cat?: Cat; onOpen: (m: Media) => void }) {
  const f = useRef<HTMLInputElement>(null), l = (mediaOf.value.get(v) ?? []).filter(m => !cat || m.cat === cat)
  return <div class="rolo">{<button class="juntar" onClick={() => f.current!.click()} disabled={!!uploading.value} aria-label="Juntar fotos ou vídeos"><Ico n="cam" s={26} />{uploading.value ? `${uploading.value.n} de ${uploading.value.of}` : 'Juntar'}</button>}{l.map(m => <Thumb key={m.id} m={m} on={() => onOpen(m)} />)}
    <input ref={f} type="file" multiple accept="image/*,video/*" hidden onChange={e => { const x = [...e.currentTarget.files ?? []]; e.currentTarget.value = ''; if (x.length) upload(x, v, cat ?? 'geral').catch(fail) }} /></div>
}
const Thumb = ({ m, on }: { m: Media; on: () => void }) => { const u = useThumb(m.id); return <button class="th" onClick={on} style={{ aspectRatio: String(Math.min(1.500, Math.max(.7, m.w / m.h))), backgroundImage: u ? `url(${u})` : undefined }} aria-label={m.kind === 'vid' ? 'Ver vídeo' : 'Ver foto'}>{m.kind === 'vid' && <Ico n="play" s={26} />}</button> }

export function VisitPage({ id }: { id: string }) {
  const v = visits.value.find(x => x.id === id), p = v && places.value.get(v.place), [view, setView] = useState<Media>(), [sheet, setSheet] = useState<'' | 'del' | 'datas'>(''), [who, setWho] = useState<{ m: Media; i: number }>(), [busy, setBusy] = useState(false)
  if (!v || !p) return <div class="ecra"><button class="redondo voltar" onClick={back}><Ico n="back" /></button></div>
  const up = (f: (v: V) => Partial<V>) => { patchVisit(id, f)?.catch(fail) }, n = nights(v.from, v.to), unk = unknown(id), food = v.food ?? { dishes: [] }, gym = v.gym ?? {}
  const send = async () => { setBusy(true); try { await share(await cartaz(v, p), 'papa-leguas.png') } catch (e) { fail(e) } setBusy(false) }
  return <div class="ecra pagina visitar" style={{ background: monthColor(v.from) }}>
    <div class="nav"><button class="redondo" aria-label="Voltar" onClick={back}><Ico n="back" /></button><button class="redondo" aria-label="Enviar à família" disabled={busy} onClick={send}><Ico n="partilha" s={20} /></button></div>
    <div class="frente alta">
      <button class="semestilo" onClick={() => open({ t: 'place', id: p.i })}><Placa k={p.k} s="grande"><strong>{p.n}</strong><span>{p.c}</span></Placa></button>
      <button class="datao" onClick={() => setSheet('datas')}>{fmtDates(v.from, v.to, true)}<small>{n ? `${n} ${n === 1 ? 'noite' : 'noites'}` : 'mudar datas'}</small></button>
      <Fotos v={id} onOpen={setView} />

      <Sec t="Quem foi">
        <div class="gente">{people.value.map(q => { const on = v.people.includes(q.id); return <button class={on ? 'on' : ''} aria-pressed={on} onClick={() => up(v => ({ people: on ? v.people.filter(x => x !== q.id) : [...v.people, q.id] }))}><Avatar p={q} s={58} />{q.name}</button> })}<button class="novo" onClick={() => open({ t: 'nos' })}><span class="ava" style={{ width: 58, height: 58 }}><Ico n="plus" /></span>Mais alguém</button></div>
        {scanning.value > 0 && <p class="p mini pulsa">A cegonha está a ver as caras. {scanning.value === 1 ? 'Falta uma foto' : `Faltam ${scanning.value} fotos`}.</p>}{faceError.value && <p class="p mini">{faceError.value}</p>}
        {unk.length > 0 && <div class="quemsao"><b>{unk.length === 1 ? 'E esta cara?' : 'E estas caras?'}</b><div>{unk.slice(0, 12).map(x => <Cara key={x.m.id + x.i} m={x.m} i={x.i} on={() => setWho(x)} name={guess(x.f.desc)?.name} />)}</div></div>}
      </Sec>

      <Sec t="No geral"><Nota label="Nota" v={v.nota} on={nota => up(() => ({ nota }))} /><Txt v={v.review} ph="Que tal foi? Escreve como contarias a um amigo" on={review => up(() => ({ review }))} />
        <div class="seg">{([['sim', 'Voltávamos'], ['talvez', 'Talvez'], ['nunca', 'Nem pagos']] as const).map(([x, t]) => <button class={v.again === x ? 'on' : ''} onClick={() => up(v => ({ again: v.again === x ? undefined : x }))}>{t}</button>)}</div></Sec>

      {p.k === 'h' && <Sec t="Quarto"><Nota label="Nota do quarto" v={v.room?.nota} on={nota => up(v => ({ room: { ...v.room, nota } }))} /><Txt one v={v.room?.n} ph="Número do quarto" on={x => up(v => ({ room: { ...v.room, n: x } }))} /><Txt v={v.room?.txt} ph="Cama, vista, barulho, almofadas" on={txt => up(v => ({ room: { ...v.room, txt } }))} /><Fotos v={id} cat="quarto" onOpen={setView} /></Sec>}

      <Sec t="Comida"><Nota label={p.k === 'h' ? 'Nota da comida' : 'Nota do que se comeu'} v={food.nota} on={nota => up(v => ({ food: { dishes: [], ...v.food, nota } }))} />
        {food.dishes.map(d => <div class="prato" key={d.id}><Txt one v={d.n} ph="Prato" on={n => up(v => ({ food: { ...v.food!, dishes: v.food!.dishes.map(x => x.id === d.id ? { ...x, n } : x) } }))} /><button class={'amor' + (d.nota ? ' on' : '')} aria-pressed={!!d.nota} aria-label="Prato da visita" onClick={() => up(v => ({ food: { ...v.food!, dishes: v.food!.dishes.map(x => x.id === d.id ? { ...x, nota: x.nota ? undefined : 1 } : x) } }))}>top</button><button class="xis" aria-label="Tirar prato" onClick={() => up(v => ({ food: { ...v.food!, dishes: v.food!.dishes.filter(x => x.id !== d.id) } }))}><Ico n="x" s={16} /></button></div>)}
        <Junta ph="Juntar um prato" on={n => up(v => ({ food: { ...v.food, dishes: [...v.food?.dishes ?? [], { id: uid(), n }] } }))} />
        <Txt v={food.txt} ph={p.k === 'h' ? 'Pequeno-almoço, bar, room service' : 'O que repetias, o que não'} on={txt => up(v => ({ food: { dishes: [], ...v.food, txt } }))} /><Fotos v={id} cat="comida" onOpen={setView} /></Sec>

      {p.k === 'h' && <Sec t="Ginásio"><Nota label="Nota do ginásio" v={gym.nota} on={nota => up(v => ({ gym: { ...v.gym, nota } }))} />
        <div class="seg">{([[true, 'Treinei mesmo'], [false, 'Só fui espreitar']] as const).map(([x, t]) => <button class={gym.used === x ? 'on' : ''} onClick={() => up(v => ({ gym: { ...v.gym, used: v.gym?.used === x ? undefined : x } }))}>{t}</button>)}</div>
        <div class="tipos">{['Halteres', 'Barra olímpica', 'Máquinas', 'Passadeira', 'Bicicleta', 'Remo', 'Tapetes', 'Toalhas', 'Janela', 'Aberto 24 h'].map(k => { const on = gym.kit?.includes(k); return <button class={'tipo' + (on ? ' on' : '')} aria-pressed={!!on} onClick={() => up(v => ({ gym: { ...v.gym, kit: on ? v.gym!.kit!.filter(x => x !== k) : [...v.gym?.kit ?? [], k] } }))}>{k}</button> })}</div>
        <Txt v={gym.txt} ph="Até que peso iam os halteres?" on={txt => up(v => ({ gym: { ...v.gym, txt } }))} /><Fotos v={id} cat="ginasio" onOpen={setView} /></Sec>}

      <Sec t="Para não esquecer">
        {v.notes.map(m => <div class="prato" key={m.id}><Txt v={m.t} ph="Memória" on={t => up(v => ({ notes: v.notes.map(x => x.id === m.id ? { ...x, t } : x) }))} /><button class="xis" aria-label="Tirar memória" onClick={() => up(v => ({ notes: v.notes.filter(x => x.id !== m.id) }))}><Ico n="x" s={16} /></button></div>)}
        <Junta ph="Juntar uma memória" on={t => up(v => ({ notes: [...v.notes, { id: uid(), t }] }))} />
        <label class="campo">A frase da viagem<Txt v={v.quote} ph="Aquilo que alguém disse e ficou" on={quote => up(() => ({ quote }))} /></label>
        <label class="campo">O que correu mal<Txt v={v.disaster} ph="Há sempre qualquer coisa" on={disaster => up(() => ({ disaster }))} /></label>
      </Sec>

      <Sec t="Banda sonora">{v.songs.map(s => <div class="musica" key={s.id}><Ico n="nota" s={20} /><span><b>{s.t}</b><small>{s.a}</small></span><a href={s.u || `https://open.spotify.com/search/${encodeURIComponent(s.t + ' ' + s.a)}`} target="_blank" rel="noopener noreferrer" class="bt">Ouvir</a><button class="xis" aria-label="Tirar música" onClick={() => up(v => ({ songs: v.songs.filter(x => x.id !== s.id) }))}><Ico n="x" s={16} /></button></div>)}<Musica on={s => up(v => ({ songs: [...v.songs, s] }))} /></Sec>

      <Sec t="Contas e tempo"><div class="duo"><label class="campo">Quanto custou<span class="euro"><input class="in" type="number" inputMode="decimal" min="0" value={v.price ?? ''} placeholder="0" onChange={e => { const x = parseFloat(e.currentTarget.value); up(() => ({ price: isNaN(x) ? undefined : x })) }} />€</span></label></div>
        <div class="seg">{['Sol', 'Nuvens', 'Chuva', 'Vento', 'Frio'].map(w => <button class={v.weather === w ? 'on' : ''} onClick={() => up(v => ({ weather: v.weather === w ? undefined : w }))}>{w}</button>)}</div></Sec>
      <button class="bt apagar" onClick={() => setSheet('del')}><Ico n="lixo" s={18} />Apagar esta visita</button>
    </div>
    {view && <Viewer m={view} p={p} onClose={() => setView(undefined)} onWho={(m, i) => setWho({ m, i })} />}
    {who && <Quem m={who.m} i={who.i} onClose={() => setWho(undefined)} />}
    {sheet === 'datas' && <Sheet title="Datas" onClose={() => setSheet('')}><div class="duo datas"><label>Chegada<input class="in" type="date" value={v.from} onChange={e => { const x = e.currentTarget.value; if (x) up(v => ({ from: x, to: v.to < x || p.k === 'r' ? x : v.to })) }} /></label><label>Partida<input class="in" type="date" min={v.from} value={v.to} onChange={e => { const x = e.currentTarget.value; if (x && x >= v.from) up(() => ({ to: x })) }} /></label></div></Sheet>}
    {sheet === 'del' && <Sure t="Apagar a visita?" sub="Vão também as fotos, os vídeos e as notas desta visita. Não dá para voltar atrás." yes="Apagar tudo" onClose={() => setSheet('')} onYes={() => { back(); setTimeout(() => delVisit(id).catch(fail), 320) }} />}
  </div>
}
const Junta = ({ ph, on }: { ph: string; on: (s: string) => void }) => { const [t, set] = useState(''); const go = () => { if (t.trim()) { on(t.trim()); set('') } }; return <form class="junta" onSubmit={e => { e.preventDefault(); go() }}><input class="in" value={t} placeholder={ph} aria-label={ph} onInput={e => set(e.currentTarget.value)} onBlur={go} /><button class="redondo" aria-label={ph}><Ico n="plus" s={18} /></button></form> }
const Musica = ({ on }: { on: (s: { id: string; t: string; a: string; u?: string }) => void }) => {
  const [t, setT] = useState(''), [a, setA] = useState(''), [u, setU] = useState('')
  return <form class="mus" onSubmit={e => { e.preventDefault(); if (t.trim()) { on({ id: uid(), t: t.trim(), a: a.trim(), u: /^https:\/\//.test(u.trim()) ? u.trim() : undefined }); setT(''); setA(''); setU('') } }}><input class="in" placeholder="Música" value={t} onInput={e => setT(e.currentTarget.value)} />{t && <><input class="in" placeholder="Quem canta" value={a} onInput={e => setA(e.currentTarget.value)} /><input class="in" type="url" placeholder="Link do Spotify ou Apple Music, se quiseres" value={u} onInput={e => setU(e.currentTarget.value)} /><button class="bt cheio">Juntar à banda sonora</button></>}</form>
}
function useCara(m: Media, i: number) {
  const [u, set] = useState(''), f = m.faces?.[i]
  useEffect(() => { let x = '', on = true; if (f) getBlob(m.id).then(async b => { if (!b) return; const im = await blobImg(b), s = await square(im, im.naturalWidth, im.naturalHeight, { x: f.x * im.naturalWidth, y: f.y * im.naturalHeight, w: f.w * im.naturalWidth, h: f.h * im.naturalHeight }); if (on) set(x = URL.createObjectURL(s)) }); return () => { on = false; URL.revokeObjectURL(x) } }, [m.id, i]); return u
}
const Cara = ({ m, i, on, name }: { m: Media; i: number; on: () => void; name?: string }) => { const u = useCara(m, i); return <button class="cara" aria-label={name ? `É ${name}?` : 'Dizer quem é'} onClick={on} style={{ backgroundImage: u ? `url(${u})` : undefined }}>{name ? <small>{name}?</small> : '?'}</button> }
function Quem({ m, i, onClose }: { m: Media; i: number; onClose: () => void }) {
  const u = useCara(m, i), [n, setN] = useState(''), g = m.faces?.[i] && !m.faces[i].who ? guess(m.faces[i].desc) : undefined, cur = () => media.value.find(x => x.id === m.id)!
  const sel = async (id: string) => { try { await teach(cur(), i, id); toast('Já não me esqueço desta cara.') } catch (e) { fail(e) } onClose() }
  const make = async () => { const id = uid(), f = cur().faces![i], b = await getBlob(m.id); if (b) { const im = await blobImg(b); await putBlob('p' + id, null, await square(im, im.naturalWidth, im.naturalHeight, { x: f.x * im.naturalWidth, y: f.y * im.naturalHeight, w: f.w * im.naturalWidth, h: f.h * im.naturalHeight })) } await savePerson({ id, name: n.trim(), desc: [], hasPhoto: !!b, v: 1 }); await sel(id) }
  return <Sheet title="Quem é?" onClose={onClose}><div class="retrato" style={{ backgroundImage: u ? `url(${u})` : undefined }} />{g && <button class="bt cheio" onClick={() => sel(g.id)}><Ico n="ok" s={18} />É {g.name}</button>}<div class="gente">{people.value.map(p => <button onClick={() => sel(p.id)}><Avatar p={p} s={58} />{p.name}</button>)}</div>
    <form class="junta" onSubmit={e => { e.preventDefault(); if (n.trim()) make().catch(fail) }}><input class="in" placeholder="Alguém novo? Escreve o nome" value={n} onInput={e => setN(e.currentTarget.value)} /><button class="redondo" aria-label="Criar pessoa"><Ico n="ok" s={18} /></button></form>
    <button class="bt" onClick={() => { const c = cur(); saveMedia({ ...c, faces: c.faces!.map((f, j) => j === i ? { ...f, skip: true, who: undefined } : f) }); onClose() }}>É um desconhecido</button></Sheet>
}

function Viewer({ m: m0, p, onClose, onWho }: { m: Media; p: Place; onClose: () => void; onWho: (m: Media, i: number) => void }) {
  const l = mediaOf.value.get(m0.visit) ?? [], [id, setId] = useState(m0.id), ix = Math.max(0, l.findIndex(x => x.id === id)), m = l[ix], u = useFull(m?.id), th = useThumb(m?.id), el = useRef<HTMLDivElement>(null), s = useRef({ x: 0, y: 0, on: false }), [fc, setFc] = useState(true), [del, setDel] = useState(false)
  if (!m) return null
  const mv = (d: number) => { const n = l[ix + d]; if (n) setId(n.id) }
  const end = (e: PointerEvent) => { if (!s.current.on) return; s.current.on = false; const dx = e.clientX - s.current.x, dy = e.clientY - s.current.y, E = el.current!; E.style.transition = ''; E.style.transform = ''; if (Math.abs(dy) > 110 && Math.abs(dy) > Math.abs(dx)) onClose(); else if (Math.abs(dx) > 60) mv(dx < 0 ? 1 : -1) }
  const who = m.faces?.map(f => people.value.find(x => x.id === f.who)?.name)
  return <div class="visor" role="dialog" aria-modal="true" aria-label="Foto">
    <div class="barra"><button class="redondo" aria-label="Fechar" onClick={onClose}><Ico n="x" /></button><span>{ix + 1} de {l.length}</span><button class="redondo" aria-label="Apagar" onClick={() => setDel(true)}><Ico n="lixo" s={20} /></button></div>
    <div class="palco" onPointerDown={e => { if ((e.target as Element).closest('video,button')) return; s.current = { x: e.clientX, y: e.clientY, on: true }; e.currentTarget.setPointerCapture(e.pointerId); el.current!.style.transition = 'none' }} onPointerMove={e => { if (s.current.on) el.current!.style.transform = `translate(${e.clientX - s.current.x}px,${(e.clientY - s.current.y) * .6}px)` }} onPointerUp={end} onPointerCancel={end}>
      <div class="obra" ref={el} style={{ aspectRatio: `${m.w}/${m.h}`, width: `min(100vw, calc((100dvh - 230px) * ${m.w / m.h}))` }}>{m.kind === 'vid' ? <video src={u} poster={th} controls playsInline /> : <img src={u || th} alt="" draggable={false} />}
        {fc && m.faces?.map((f, i) => !f.skip && <button class={'cx' + (f.who ? ' ok' : '')} style={{ left: f.x * 100 + '%', top: f.y * 100 + '%', width: f.w * 100 + '%', height: f.h * 100 + '%' }} onClick={() => onWho(m, i)}><span>{who![i] ?? 'Quem é?'}</span></button>)}</div></div>
    <div class="baixo"><div class="tipos corre">{CATS.filter(c => p.k === 'h' || (c[0] !== 'quarto' && c[0] !== 'ginasio')).map(([c, t]) => <button class={'tipo' + (m.cat === c ? ' on' : '')} onClick={() => saveMedia({ ...m, cat: c })}>{t}</button>)}</div>
      <div class="duo">{!!m.faces?.length && <button class="bt" onClick={() => setFc(!fc)}>{fc ? 'Esconder caras' : 'Mostrar caras'}</button>}{m.kind === 'img' && <button class="bt" onClick={() => { savePx(p.i, { cover: m.id, credit: undefined }); toast('É a nova foto principal.') }}>Usar como capa</button>}<button class="bt" onClick={async () => { const b = await getBlob(m.id); if (b) share(b, m.kind === 'vid' ? 'video.mp4' : 'foto.jpg') }}>Enviar</button></div></div>
    {del && <Sure t="Apagar isto?" sub="Sai só daqui. A fotografia no teu rolo da câmara fica onde está." yes="Apagar" onClose={() => setDel(false)} onYes={() => { const n = l[ix + 1] ?? l[ix - 1]; delMedia(m.id).catch(fail); n ? setId(n.id) : onClose() }} />}
  </div>
}
