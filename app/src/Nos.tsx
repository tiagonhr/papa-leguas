import { useMemo, useRef, useState } from 'preact/hooks'
import { catalogue, delPerson, exportAll, importAll, people, type Person, putBlob, savePerson, saveSettings, settings, total, visits } from './db'
import { detect, rematch } from './faces'
import { blobImg, share, square } from './media'
import { level, LEVELS, norm, num, today, uid } from './data'
import { proezas } from './stats'
import { back } from './nav'
import { Avatar, fail, Ico, Sheet, Stork, Sure, toast, Txt } from './ui'

/** Guarda a foto do perfil; se encontrar uma cara, recorta-a e aprende-a. */
export async function setPhoto(p: Person, f: File) {
  const im = await blobImg(f), w = im.naturalWidth, h = im.naturalHeight; let faces: Awaited<ReturnType<typeof detect>> = [], err = false
  try { faces = (await detect(im)).sort((a, b) => b.w * b.h - a.w * a.h) } catch { err = true }
  const c = faces[0]; await putBlob('p' + p.id, null, await square(im, w, h, c && { x: c.x * w, y: c.y * h, w: c.w * w, h: c.h * h }))
  await savePerson({ ...p, hasPhoto: true, v: (p.v ?? 0) + 1, desc: c ? [...p.desc, c.desc].slice(-12) : p.desc })
  toast(c ? `Decorei a cara: ${p.name}.` : err ? 'Foto guardada. O reconhecimento não arrancou desta vez.' : 'Foto guardada, mas não vi nenhuma cara. Tenta uma de frente.'); if (c) rematch()
}
export function PersonForm({ p, onClose, me }: { p?: Person; onClose: () => void; me?: boolean }) {
  const [n, setN] = useState(p?.name ?? ''), [f, setF] = useState<File>(), [u, setU] = useState(''), [busy, setBusy] = useState(false), [del, setDel] = useState(false), inp = useRef<HTMLInputElement>(null)
  const save = async () => { setBusy(true); try { const q: Person = { ...(p ?? { id: uid(), desc: [], me }), name: n.trim() }; await savePerson(q); if (f) await setPhoto(q, f); onClose() } catch (e) { fail(e); setBusy(false) } }
  if (del && p) return <Sure t={`Apagar ${p.name}?`} sub="Sai de todas as visitas e a cara é esquecida. As fotos ficam." yes="Apagar" onClose={() => setDel(false)} onYes={() => { delPerson(p.id); onClose() }} />
  return <Sheet title={p ? p.name : me ? 'Tu' : 'Mais alguém'} onClose={onClose}>
    <button class="retrato" style={{ backgroundImage: u ? `url(${u})` : undefined }} onClick={() => inp.current!.click()} aria-label="Escolher foto">{!u && (p ? <Avatar p={p} s={130} /> : <Ico n="cam" s={36} />)}</button><input hidden type="file" accept="image/*" ref={inp} onChange={e => { const x = e.currentTarget.files?.[0]; if (x) { setF(x); setU(URL.createObjectURL(x)) } }} />
    <label class="campo">Nome<input class="in" value={n} onInput={e => setN(e.currentTarget.value)} /></label>
    <p class="p mini">{p ? `${p.desc.length} ${p.desc.length === 1 ? 'amostra' : 'amostras'} desta cara. ` : ''}Uma foto de frente e com luz ajuda a reconhecer a pessoa nas viagens. A cara fica só neste telemóvel.</p>
    <button class="bt cheio" disabled={!n.trim() || busy} onClick={save}>{busy ? 'A decorar a cara…' : 'Guardar'}</button>{p && !p.me && <button class="bt" onClick={() => setDel(true)}><Ico n="lixo" s={18} />Apagar</button>}
  </Sheet>
}
export function Nos() {
  const [e, setE] = useState<Person | null | undefined>(null), l = total.value, lv = level(l), pr = proezas()
  return <div class="ecra pagina nos"><div class="nav"><button class="redondo" aria-label="Voltar" onClick={back}><Ico n="back" /></button></div><div class="frente alta">
    <h1>Nós</h1><div class="gente larga">{people.value.map(p => { const n = visits.value.filter(v => v.people.includes(p.id)).length; return <button onClick={() => setE(p)}><Avatar p={p} s={86} />{p.name}<small>{n === 1 ? '1 paragem' : `${n} paragens`}</small></button> })}<button class="novo" onClick={() => setE(undefined)}><span class="ava" style={{ width: 86, height: 86 }}><Ico n="plus" s={30} /></span>Mais alguém</button></div>
    <h2>{lv.name}</h2><div class="escala">{LEVELS.map(([a, t], i) => <span class={i <= lv.i ? 'ok' : ''}>{i === lv.i && <Stork s={30} />}<b>{num(a)}</b>{t}</span>)}</div><p class="p mini">Uma légua são 5 km, ida e volta desde casa, em linha reta.</p>
    <h2>Proezas<small>{pr.filter(x => x.ok).length} de {pr.length}</small></h2><div class="proezas">{pr.map(x => <div class={x.ok ? 'ok' : ''}><span class="disco">{x.ok ? <Ico n="ok" s={20} /> : `${x.a}/${x.b}`}</span><span><b>{x.n}</b><small>{x.d}</small></span></div>)}</div>
  </div>{e !== null && <PersonForm p={e} onClose={() => setE(null)} />}</div>
}
export function HomePick({ on }: { on?: () => void }) {
  const h = settings.value.home, [q, setQ] = useState(h?.n ?? ''), ts = useMemo(() => { const m = new Map<string, { n: string; a: number; o: number; c: number }>(); for (const p of catalogue.value) { const x = m.get(p.c); if (x) { x.a = (x.a * x.c + p.a) / (x.c + 1); x.o = (x.o * x.c + p.o) / (x.c + 1); x.c++ } else m.set(p.c, { n: p.c, a: p.a, o: p.o, c: 1 }) } return [...m.values()].sort((a, b) => a.n.localeCompare(b.n, 'pt')) }, [catalogue.value]), f = norm(q), l = f && q !== h?.n ? ts.filter(t => norm(t.n).startsWith(f)).slice(0, 6) : []
  return <><label class="campo">Concelho onde vivem<input class="in" value={q} placeholder="Começa a escrever" onInput={e => setQ(e.currentTarget.value)} /></label><div class="tipos">{l.map(t => <button class="tipo" onClick={() => { saveSettings({ home: { n: t.n, a: t.a, o: t.o } }); setQ(t.n); on?.() }}>{t.n}</button>)}</div>{f && q !== h?.n && !l.length && <p class="p mini">Não o tenho na lista. Escolhe o concelho vizinho.</p>}</>
}
/** Num telemóvel novo, a cópia entra logo no arranque. */
export function Repor() {
  const inp = useRef<HTMLInputElement>(null), [b, setB] = useState(false)
  return <><button class="bt" disabled={b} onClick={() => inp.current!.click()}>{b ? 'A repor…' : 'Já tenho uma cópia'}</button><input ref={inp} type="file" hidden onChange={async e => { const x = e.currentTarget.files?.[0]; if (!x) return; setB(true); try { await importAll(x) } catch (e) { fail(e) } setB(false) }} /></>
}
export function Definicoes() {
  const [busy, setBusy] = useState(''), [vid, setVid] = useState(true), [use, setUse] = useState(''), [f, setF] = useState<File>(), inp = useRef<HTMLInputElement>(null), at = settings.value.backupAt
  useMemo(() => navigator.storage?.estimate?.().then(e => setUse(`${((e.usage ?? 0) / 1e6).toLocaleString('pt-PT', { maximumFractionDigits: 0 })} MB usados neste telemóvel`)), [])
  const [file, setFile] = useState<Blob>()
  const make = async () => { setBusy('A juntar tudo…'); try { setFile(await exportAll(vid)) } catch (e) { fail(e) } setBusy('') }
  const save = async () => { if (file && await share(file, `papa-leguas-${today()}.papaleguas`)) { saveSettings({ backupAt: Date.now() }); setFile(undefined) } }
  const load = async () => { setBusy('A repor…'); try { await importAll(f!); toast('Cópia reposta.') } catch (e) { fail(e) } setBusy('') }
  return <div class="ecra pagina"><div class="nav"><button class="redondo" aria-label="Voltar" onClick={back}><Ico n="back" /></button></div><div class="frente alta"><h1>Oficina</h1>
    <h2>Casa</h2><HomePick />
    <h2>Cópia de segurança</h2><p class="p">As fotos e as notas vivem só neste iPhone. Se apagares a app do ecrã principal, vão com ela. Guarda uma cópia no iCloud Drive de vez em quando.</p><p class="p mini">{at ? `Última cópia: ${new Date(at).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Ainda não fizeste nenhuma.'} {use}.</p>
    <div class="seg">{([[true, 'Com vídeos'], [false, 'Só fotos']] as const).map(([x, t]) => <button class={vid === x ? 'on' : ''} onClick={() => { setVid(x); setFile(undefined) }}>{t}</button>)}</div>
    <div class="pilha">{file ? <button class="bt cheio" onClick={save}><Ico n="partilha" s={18} />Guardar ficheiro, {(file.size / 1e6).toLocaleString('pt-PT', { maximumFractionDigits: 1 })} MB</button> : <button class="bt cheio" disabled={!!busy} onClick={make}>{busy || 'Fazer cópia'}</button>}
    <button class="bt" disabled={!!busy} onClick={() => inp.current!.click()}>Repor uma cópia</button></div><input ref={inp} type="file" hidden onChange={e => { const x = e.currentTarget.files?.[0]; if (x) setF(x) }} />
    <h2>De onde vem isto tudo</h2><p class="p mini">Hotéis: Registo Nacional dos Empreendimentos Turísticos, Turismo de Portugal (CC BY 4.0). Hotéis das ilhas, restaurantes e ruas: © colaboradores do OpenStreetMap (ODbL). Estrelas dos restaurantes: Guia Michelin Portugal 2026. Concelhos: geoBoundaries. Fotos da net: Wikimedia Commons. Letra: Overpass (OFL).</p><p class="p mini">Os tipos e as raridades foram deduzidos destes dados. Se algum estiver errado, muda-o na página do sítio.</p>
  </div>{f && <Sure t="Repor esta cópia?" sub="O que está na cópia junta-se ao que já cá está. Visitas iguais ficam com a versão da cópia." yes="Repor" onClose={() => setF(undefined)} onYes={load} />}</div>
}
void Txt
