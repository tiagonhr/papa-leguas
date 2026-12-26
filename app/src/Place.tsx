import { useEffect, useRef, useState } from 'preact/hooks'
import L from 'leaflet'
import { fmtDates, MICH, monthColor, num, type Place as P, RAR, RARC, TAGS } from './data'
import { delCustom, kmTo, mediaOf, places, px, savePx, settings, visitedBy } from './db'
import { adding, NewPlace, Tipos } from './Add'
import { back, open } from './nav'
import { Fachada } from './Fachada'
import { fail, Faces, Ico, Placa, Sheet, Sure, toast, useCover } from './ui'
import { saveCover, saveWebCover, searchPics, useThumb, type WebPic } from './media'

const facts = (p: P) => [p.s && `${p.s} estrelas`, p.x && MICH[p.x], p.k === 'h' && p.q && `${num(p.q)} quartos`, p.k === 'h' && p.y && `aberto desde ${p.y}`, settings.value.home && kmTo(p) > 1 && `${num(kmTo(p))} km de casa em linha reta`].filter(Boolean) as string[]

export function PlacePage({ id }: { id: string }) {
  const p = places.value.get(id), u = useCover(p), [sheet, setSheet] = useState<'' | 'capa' | 'tipos' | 'mapa' | 'edit' | 'del'>(''), [bad, setBad] = useState(false), vs = visitedBy.value.get(id) ?? [], x = px.value[id], top = useRef<HTMLDivElement>(null)
  useEffect(() => setBad(false), [u])
  if (!p) return <div class="ecra"><button class="redondo voltar" onClick={back}><Ico n="back" /></button><p class="p">Este sítio já não existe.</p></div>
  const notes = vs.filter(v => v.nota != null), avg = notes.length ? notes.reduce((s, v) => s + v.nota!, 0) / notes.length : null, fotos = vs.flatMap(v => mediaOf.value.get(v.id) ?? []).slice(0, 9)
  const par = (e: Event) => { const y = (e.currentTarget as Element).scrollTop; if (top.current) top.current.style.transform = `translateY(${y * .4}px) scale(${y < 0 ? 1 - y / 300 : 1})` }
  return <div class="ecra pagina" style={{ background: monthColor(vs[0]?.from) }} onScroll={par}>
    <div class="nav"><button class="redondo" aria-label="Voltar" onClick={back}><Ico n="back" /></button><button class="redondo" aria-label="Mudar a foto principal" onClick={() => setSheet('capa')}><Ico n="cam" s={20} /></button></div>
    <div class="capa"><div class="mexe" ref={top}>{u && !bad ? <img src={u} alt={p.n} onError={() => setBad(true)} /> : <Fachada p={p} />}</div></div>
    <div class="frente">
      <span class="fita" style={{ background: RARC[p.r], color: p.r === 3 ? '#20242A' : '#fff' }}>{RAR[p.r]}, n.º {p.own ? 'P' : ''}{p.num}</span>
      <Placa k={p.k} s="grande"><strong>{p.n}</strong><span>{p.c}{p.g && p.g !== p.c ? `, ${p.g}` : ''}</span></Placa>
      {avg != null && <div class="media"><b>{avg.toFixed(notes.length > 1 ? 1 : 0).replace('.', ',')}</b> valores</div>}
      <p class="factos">{facts(p).join(', ')}</p>
      <div class="tipos so">{p.t.filter(t => TAGS[t]).map(t => <span class="tipo">{t === 'tematico' && p.m ? `Temático: ${p.m.toLowerCase()}` : TAGS[t][0]}</span>)}<button class="tipo mais" onClick={() => setSheet('tipos')}><Ico n="lapis" s={14} />{p.t.length ? 'Mudar' : 'Juntar tipos'}</button></div>
      <div class="duo"><button class="bt cheio" onClick={() => (adding.value = { place: id })}><Ico n="plus" s={18} />{vs.length ? 'Voltámos cá' : 'Já cá estivemos'}</button>
        {!vs.length && <button class={'bt' + (x?.want ? ' on' : '')} aria-pressed={!!x?.want} onClick={() => savePx(id, { want: !x?.want })}><Ico n="mao" s={18} />{x?.want ? 'Na lista' : 'Quero ir'}</button>}</div>
      {vs.map((v, i) => <button class="visita" key={v.id} onClick={() => open({ t: 'visit', id: v.id })} style={{ '--m': monthColor(v.from) }}><span class="dia">{fmtDates(v.from, v.to, true)}</span><b>{v.nota != null ? `${v.nota} valores` : 'por avaliar'}</b><Faces ids={v.people} s={28} />{(v.quote || v.review) && <q>{v.quote || v.review!.slice(0, 120)}</q>}<Ico n="fwd" s={18} />{vs.length > 1 && <small>{vs.length - i}.ª vez</small>}</button>)}
      {fotos.length > 0 && <div class="mosaico">{fotos.map(m => <Mini key={m.id} id={m.id} on={() => open({ t: 'visit', id: m.visit })} />)}</div>}
      <button class="linha solta" onClick={() => setSheet('mapa')}><span class="kk b"><Ico n="pino" s={18} /></span><span><b>{p.z ? 'Posição aproximada' : 'No mapa'}</b><small>{p.z ? 'Só sei a terra. Arrasta o pino para o sítio certo' : 'Ver ou corrigir a posição'}</small></span><Ico n="fwd" s={18} /></button>
      {p.w && <a class="linha solta" href={p.w} target="_blank" rel="noopener noreferrer"><span class="kk b"><Ico n="web" s={18} /></span><span><b>Página do sítio</b><small>{p.w.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}</small></span><Ico n="fwd" s={18} /></a>}
      {p.own && <div class="duo"><button class="bt" onClick={() => setSheet('edit')}><Ico n="lapis" s={18} />Mudar</button><button class="bt" onClick={() => vs.length ? toast('Apaga primeiro as visitas deste sítio.') : setSheet('del')}><Ico n="lixo" s={18} />Apagar</button></div>}
      {!bad && u && (x?.credit || (!x?.cover && !fotos.length && p.f)) && <p class="p mini">Foto: {x?.credit ?? <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.f!)}`} target="_blank" rel="noopener noreferrer">Wikimedia Commons, ver autor e licença</a>}</p>}
    </div>
    {sheet === 'capa' && <Capa p={p} onClose={() => setSheet('')} />}
    {sheet === 'tipos' && <Sheet title="Tipos" tall onClose={() => setSheet('')}><p class="p">Só aparecem na página os que estiverem marcados.</p><Tipos k={p.k} v={p.t} on={t => savePx(id, { t })} /></Sheet>}
    {sheet === 'mapa' && <Pino p={p} onClose={() => setSheet('')} />}
    {sheet === 'edit' && <NewPlace edit={p} onClose={() => setSheet('')} onDone={() => { savePx(id, { t: undefined, a: undefined, o: undefined }); setSheet('') }} />}
    {sheet === 'del' && <Sure t="Apagar este sítio?" sub={`${p.n} sai da coleção. Não dá para voltar atrás.`} yes="Apagar" onClose={() => setSheet('')} onYes={() => { back(); setTimeout(() => delCustom(id), 300) }} />}
  </div>
}
const Mini = ({ id, on }: { id: string; on: () => void }) => { const u = useThumb(id); return <button onClick={on} style={{ backgroundImage: u ? `url(${u})` : undefined }} aria-label="Ver visita" /> }

function Capa({ p, onClose }: { p: P; onClose: () => void }) {
  const f = useRef<HTMLInputElement>(null), [r, setR] = useState<WebPic[] | null>(null), [q, setQ] = useState(`${p.n} ${p.c}`), [busy, setBusy] = useState(false), id = 'k' + p.i
  const find = async () => { setBusy(true); try { setR(await searchPics(q)) } catch { toast(navigator.onLine ? 'A procura falhou. Tenta outra vez.' : 'Para procurar na net é preciso rede.') } setBusy(false) }
  const run = async (fn: () => Promise<void>, credit?: string) => { setBusy(true); try { await fn(); await savePx(p.i, { cover: undefined }); await savePx(p.i, { cover: id, credit }); onClose() } catch (e) { fail(e); setBusy(false) } }
  return <Sheet title="Foto principal" tall onClose={onClose}>
    <button class="largar" disabled={busy} onClick={() => f.current!.click()}><Ico n="cam" s={26} /><span><b>Escolher do telemóvel</b><small>Fica guardada só aqui</small></span></button>
    <input ref={f} type="file" accept="image/*" hidden onChange={e => { const x = e.currentTarget.files?.[0]; if (x) run(() => saveCover(id, x)) }} />
    <h3>Ou procurar na net</h3><form class="procura" onSubmit={e => { e.preventDefault(); find() }}><Ico n="busca" s={20} /><input type="search" value={q} onInput={e => setQ(e.currentTarget.value)} aria-label="Procurar fotos" /><button class="bt" disabled={busy}>{busy ? 'A ver…' : 'Procurar'}</button></form>
    <p class="p mini">Procura no Wikimedia Commons, que tem fotos livres de muitos sítios, mas não de todos. Só vai o texto que está na caixa.</p>
    {r && (r.length ? <div class="mosaico">{r.map(x => <button disabled={busy} title={x.title} aria-label={x.title} style={{ backgroundImage: `url("${x.thumb}")` }} onClick={() => run(() => saveWebCover(id, x.url), x.credit)} />)}</div> : <p class="p">Nada com esse nome. Experimenta só o nome da terra.</p>)}
    {px.value[p.i]?.cover && <button class="bt" onClick={() => { savePx(p.i, { cover: undefined, credit: undefined }); onClose() }}>Voltar à foto automática</button>}
  </Sheet>
}
function Pino({ p, onClose }: { p: P; onClose: () => void }) {
  const el = useRef<HTMLDivElement>(null), pos = useRef<L.LatLng | null>(null), [mv, setMv] = useState(false)
  useEffect(() => { const m = L.map(el.current!, { attributionControl: true, zoomControl: false }).setView([p.a, p.o], p.z ? 13 : 16); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m); const k = L.marker([p.a, p.o], { draggable: true, icon: L.divIcon({ className: 'alfinete ' + p.k, html: '<i></i>', iconSize: [34, 44], iconAnchor: [17, 44] }) }).addTo(m); k.on('dragend', () => { pos.current = k.getLatLng(); setMv(true) }); m.on('click', e => { k.setLatLng(e.latlng); pos.current = e.latlng; setMv(true) }); setTimeout(() => m.invalidateSize(), 350); return () => { m.remove() } }, [])
  return <Sheet title={p.n} tall onClose={onClose}><div class="mapinha" ref={el} />{!navigator.onLine && <p class="p mini">Sem rede não há ruas, mas o pino mexe na mesma.</p>}<div class="duo"><a class="bt" href={`https://maps.apple.com/?ll=${p.a},${p.o}&q=${encodeURIComponent(p.n)}`} target="_blank" rel="noopener noreferrer">Abrir nos Mapas</a><button class="bt cheio" disabled={!mv} onClick={() => { savePx(p.i, { a: +pos.current!.lat.toFixed(5), o: +pos.current!.lng.toFixed(5) }); toast('Pino no sítio.'); onClose() }}>Guardar posição</button></div></Sheet>
}
