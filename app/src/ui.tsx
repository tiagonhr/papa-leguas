import { signal } from '@preact/signals'
import type { ComponentChildren, JSX } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { type Place, RARC, verdict } from './data'
import { people, px, type Person, mediaOf, visitedBy } from './db'
import { commonsUrl, useThumb } from './media'
import { Fachada } from './Fachada'

/* ---------- cegonha ---------- */
export const Stork = ({ s = 56, walk, flip, hat }: { s?: number; walk?: boolean; flip?: boolean; hat?: boolean }) => (
  <svg class={'stork' + (walk ? ' walk' : '')} width={s} height={s * 1.25} viewBox="0 0 64 80" style={flip ? 'transform:scaleX(-1)' : ''} aria-hidden="true">
    <g class="leg l2"><path d="M27 46 L26 60 L29 74 L34 75" /></g>
    <g class="leg l1"><path d="M31 46 L32 60 L30 74 L36 75" /></g>
    <g class="bod">
      <path d="M8 34 C14 22 30 20 40 30 C44 36 40 47 29 48 C18 49 12 42 8 34Z" fill="#fff" />
      <path d="M2 37 C10 27 24 26 33 33 C31 41 22 45 15 42 C11 43 6 41 2 37Z" fill="#23272E" />
      <path d="M12 38 C18 37 23 36 27 34" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" />
      <g class="neck"><path d="M36 37 C44 33 36 22 41 13" stroke="#fff" stroke-width="7.5" fill="none" stroke-linecap="round" />
        <circle cx="42" cy="12" r="6" fill="#fff" /><path d="M46 9 L63 15.5 L46 15.5Z" fill="#E5432D" /><circle cx="43.6" cy="11" r="1.5" fill="#23272E" />
        {hat && <path d="M34 7.5 C36 1 47 1 49 7 L54 8 L34 9Z" fill="#1257A8" />}</g>
    </g>
  </svg>)

/* ---------- ícones, cortados como os pictogramas das placas ---------- */
const I: Record<string, JSX.Element> = {
  h: <path d="M2 5v14M2 16h20v3M22 16v-4a3 3 0 0 0-3-3h-8v7M6.5 12.2a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8Z" />,
  r: <path d="M6 3v7a2.5 2.5 0 0 0 5 0V3M8.500 3v18M17 21v-7h-2.500c0-6 .5-9.500 2.500-11Z" />,
  plus: <path d="M12 5v14M5 12h14" />, x: <path d="M6 6l12 12M18 6L6 18" />, back: <path d="M14.500 5l-7 7 7 7" />, fwd: <path d="M9.500 5l7 7-7 7" />,
  cam: <path d="M3 8h4l2-3h6l2 3h4v11H3ZM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600Z" />, busca: <path d="M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500L21 21" />,
  nota: <path d="M9 18V5l11-2v13M9 18a2.700 2.700 0 1 1-5.400 0A2.700 2.700 0 0 1 9 18ZM20 16a2.700 2.700 0 1 1-5.400 0A2.700 2.700 0 0 1 20 16Z" />, gym: <path d="M7 7v10M3.500 9.500v5M17 7v10M20.500 9.500v5M7 12h10" />,
  mao: <path d="M5 3v18M5 4h13l-3 4 3 4H5" />, lixo: <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14" />, partilha: <path d="M12 15V3M7.500 7L12 2.700 16.500 7M5 12v9h14v-9" />, eng: <path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z" />,
  dado: <path d="M4 4h16v16H4ZM8.500 8.500h.01M15.500 15.500h.01M12 12h.01M15.500 8.500h.01M8.500 15.500h.01" />, pino: <path d="M12 21s7-6.500 7-12A7 7 0 0 0 5 9c0 5.500 7 12 7 12ZM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z" />, filtro: <path d="M3 5h18l-7 8v6l-4 2v-8Z" />, web: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />, ok: <path d="M4 13l5 5L20 6" />, play: <path d="M8 5l11 7-11 7Z" fill="currentColor" />, lapis: <path d="M4 20l1-5L16 4l4 4L9 19Z" />,
}
export const Ico = ({ n, s = 22 }: { n: string; s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{I[n]}</svg>

/* ---------- fotos ---------- */
export const useCover = (p?: Place) => {
  const x = p && px.value[p.i], v = p && visitedBy.value.get(p.i), m = v?.flatMap(q => mediaOf.value.get(q.id) ?? []).find(q => q.kind === 'img')
  const id = x?.cover ?? m?.id, u = useThumb(id)
  return id ? u : p?.f && navigator.onLine ? commonsUrl(p.f) : ''
}
export const Avatar = ({ p, s = 40 }: { p: Person; s?: number }) => {
  const u = useThumb(p.hasPhoto ? 'p' + p.id : undefined, p.v)
  return <span class="ava" style={{ width: s, height: s, fontSize: s * .42, backgroundImage: u ? `url(${u})` : undefined }}>{!u && p.name.slice(0, 1).toUpperCase()}</span>
}
export const Faces = ({ ids, s = 30 }: { ids: string[]; s?: number }) => <span class="faces">{ids.map(i => people.value.find(p => p.id === i)).filter(Boolean).slice(0, 7).map(p => <Avatar key={p!.id} p={p!} s={s} />)}</span>

/* ---------- marco quilométrico ---------- */
export function Marco({ p, onClick }: { p: Place; onClick: () => void }) {
  const been = visitedBy.value.get(p.i)?.length ?? 0, want = px.value[p.i]?.want, u = useCover(been || px.value[p.i]?.cover ? p : undefined), [bad, setBad] = useState(false)
  return <button class={`marco r${p.r}${been ? ' been' : ''}`} onClick={onClick} style={{ '--cap': RARC[p.r] }}>
    {p.r === 4 && <svg class="ninho" viewBox="0 0 60 16" aria-hidden="true"><path d="M4 6C14 15 46 15 56 6M8 4c8 9 36 9 45 1M2 9c14 7 42 8 56 1M12 12l36-7M10 6l38 7" /></svg>}
    <span class="pedra"><span class="topo">{p.own ? 'P' : ''}{p.num}</span>
      <span class="face">{u && !bad ? <img src={u} alt="" loading="lazy" onError={() => setBad(true)} /> : <Fachada p={p} sil={!been} />}{been > 1 && <b class="rep">{been}×</b>}{want && !been && <b class="rep quer"><Ico n="mao" s={13} /></b>}</span></span>
    <span class="nm">{p.n}</span><span class="cc">{p.c}</span>
  </button>
}

/* ---------- avisos ---------- */
const toasts = signal<{ id: number; t: string; a?: [string, () => void] }[]>([])
export const toast = (t: string, a?: [string, () => void]) => { const id = Date.now() + Math.random(); toasts.value = [...toasts.value.slice(-1), { id, t, a }]; setTimeout(() => { toasts.value = toasts.value.filter(x => x.id !== id) }, a ? 6000 : 3200) }
export const Toasts = () => <div class="toasts" role="status">{toasts.value.map(t => <div class="toast" key={t.id}><span>{t.t}</span>{t.a && <button onClick={() => { t.a![1](); toasts.value = toasts.value.filter(x => x !== t) }}>{t.a[0]}</button>}</div>)}</div>
export const fail = (e: unknown) => { console.error(e); const x = e as Error; toast(x?.name === 'QuotaExceededError' ? 'O telemóvel está sem espaço para guardar isto.' : x?.message || 'Algo correu mal. Tenta outra vez.') }

/* ---------- folha que sobe e se puxa para baixo ---------- */
export function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: ComponentChildren; tall?: boolean }) {
  const el = useRef<HTMLDivElement>(null), [out, setOut] = useState(false), st = useRef({ y: 0, on: false, t: 0 })
  const close = () => { setOut(true); setTimeout(onClose, 240) }
  const down = (e: PointerEvent) => { if ((e.target as Element).closest('button')) return; st.current = { y: e.clientY, on: true, t: Date.now() }; (e.currentTarget as Element).setPointerCapture(e.pointerId); el.current!.style.transition = 'none' }
  const move = (e: PointerEvent) => { if (st.current.on) { const d = e.clientY - st.current.y; el.current!.style.transform = `translateY(${d > 0 ? d : d / 6}px)` } }
  const up = (e: PointerEvent) => { if (!st.current.on) return; st.current.on = false; const d = e.clientY - st.current.y, v = d / (Date.now() - st.current.t); el.current!.style.transition = ''; el.current!.style.transform = ''; if (d > 120 || (v > .6 && d > 30)) close() }
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && close(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  return <div class={'veu' + (out ? ' out' : '')} onClick={e => e.target === e.currentTarget && close()}>
    <div class={'folha' + (tall ? ' tall' : '')} ref={el} role="dialog" aria-modal="true" aria-label={title}>
      <header onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><i /><h2>{title}</h2><button class="redondo" aria-label="Fechar" onClick={close}><Ico n="x" s={18} /></button></header>
      <div class="corpo">{children}</div>
    </div></div>
}
export function Sure({ t, sub, yes, onYes, onClose }: { t: string; sub: string; yes: string; onYes: () => void; onClose: () => void }) {
  return <Sheet title={t} onClose={onClose}><p class="p">{sub}</p><div class="duo"><button class="bt" onClick={onClose}>Cancelar</button><button class="bt mau" onClick={() => { onYes(); onClose() }}>{yes}</button></div></Sheet>
}

/* ---------- nota de 0 a 20: a cegonha leva-a pela estrada fora ---------- */
export function Nota({ v, on, label }: { v?: number; on: (n: number | undefined) => void; label: string }) {
  const bar = useRef<HTMLDivElement>(null), [d, setD] = useState<number>(), [mv, setMv] = useState(false), [flip, setFlip] = useState(false), t = useRef(0), cur = d ?? v
  const at = (e: PointerEvent) => { const r = bar.current!.getBoundingClientRect(), n = Math.round(Math.min(1, Math.max(0, (e.clientX - r.left - 18) / (r.width - 36))) * 20); if (n !== cur) { setFlip(n < (cur ?? 0)); setD(n); setMv(true); clearTimeout(t.current); t.current = window.setTimeout(() => setMv(false), 260) } return n }
  const end = (e: PointerEvent) => { if (d === undefined && !(e.currentTarget as Element).hasPointerCapture(e.pointerId)) return; on(at(e)); setD(undefined) }
  return <div class="nota">
    <div class="nl"><span>{label}</span><b key={cur}>{cur ?? '–'}<small>{cur == null ? 'por avaliar' : verdict(cur)}</small></b></div>
    <div class="pista" ref={bar} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={20} aria-valuenow={cur ?? 0} aria-valuetext={cur == null ? 'por avaliar' : `${cur} valores, ${verdict(cur)}`}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); at(e) }} onPointerMove={e => e.currentTarget.hasPointerCapture(e.pointerId) && at(e)} onPointerUp={end} onPointerCancel={() => setD(undefined)}
      onKeyDown={e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); on(Math.min(20, Math.max(0, (v ?? 10) + k))) } }}>
      <span class="asf"><span class="feito" style={{ width: `calc(18px + (100% - 36px) * ${(cur ?? 0) / 20})` }} /></span>
      <span class={'cav' + (cur == null ? ' off' : '')} style={{ left: `calc(18px + (100% - 36px) * ${(cur ?? 0) / 20})` }}><Stork s={34} walk={mv} flip={flip} /></span>
    </div></div>
}
export const Placa = ({ k, children, s }: { k: string; children: ComponentChildren; s?: string }) => <div class={'placa ' + k + (s ? ' ' + s : '')}>{children}</div>

/** Campo de texto que cresce e grava sozinho ao parar de escrever. */
export function Txt({ v, on, ph, one, label }: { v?: string; on: (s: string) => void; ph: string; one?: boolean; label?: string }) {
  const [t, set] = useState(v ?? ''), tm = useRef(0), last = useRef(v ?? ''), r = useRef<HTMLTextAreaElement>(null), fn = useRef(on); fn.current = on
  const fit = () => { const e = r.current; if (e) { e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px' } }
  const flush = (s: string) => { clearTimeout(tm.current); if (s !== last.current) { last.current = s; fn.current(s) } }
  const cur = useRef(t); cur.current = t
  useEffect(() => { fit(); return () => flush(cur.current) }, [])
  const inp = (s: string) => { set(s); fit(); clearTimeout(tm.current); tm.current = window.setTimeout(() => flush(s), 500) }
  const p = { value: t, placeholder: ph, 'aria-label': label ?? ph, onBlur: () => flush(t) }
  return one ? <input class="in" type="text" {...p} onInput={e => inp(e.currentTarget.value)} /> : <textarea class="in" rows={1} ref={r} {...p} onInput={e => inp(e.currentTarget.value)} />
}
