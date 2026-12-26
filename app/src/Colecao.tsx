import { signal } from '@preact/signals'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { type Kind, num, RAR, RARC, REGIONS, TAGS } from './data'
import { places, px, visitedBy } from './db'
import { search, NewPlace } from './Add'
import { open } from './nav'
import { Ico, Marco, Sheet } from './ui'

const k = signal<Kind>('h'), reg = signal(''), rar = signal(0), tags = signal<string[]>([]), st = signal<'' | 'sim' | 'nao' | 'quero'>(''), stars = signal(0), q = signal('')
export function Colecao() {
  const [n, setN] = useState(60), [f, setF] = useState(false), [mk, setMk] = useState(false), end = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const base = useMemo(() => q.value.trim().length > 1 ? search(q.value, k.value) : [...places.value.values()].filter(p => p.k === k.value).sort((a, b) => +visitedBy.value.has(b.i) - +visitedBy.value.has(a.i) || b.r - a.r || a.num! - b.num!), [places.value, k.value, q.value, visitedBy.value])
  const cnt = useMemo(() => { const m: Record<string, [number, number]> = {}; for (const p of places.value.values()) if (p.k === k.value) for (const g of ['', REGIONS.includes(p.g) ? p.g : 'Lá fora']) { const x = m[g] ??= [0, 0]; x[1]++; if (visitedBy.value.has(p.i)) x[0]++ } return m }, [places.value, k.value, visitedBy.value])
  const l = useMemo(() => base.filter(p => (!reg.value || p.g === reg.value || (reg.value === 'Lá fora' && !REGIONS.includes(p.g))) && (!rar.value || p.r === rar.value) && (!stars.value || p.s === stars.value) && tags.value.every(t => p.t.includes(t)) && (!st.value || (st.value === 'sim' ? visitedBy.value.has(p.i) : st.value === 'nao' ? !visitedBy.value.has(p.i) : !!px.value[p.i]?.want))), [base, reg.value, rar.value, stars.value, tags.value, st.value, visitedBy.value, px.value])
  useEffect(() => { setN(60); box.current?.scrollTo(0, 0) }, [k.value, reg.value, rar.value, tags.value, st.value, stars.value, q.value])
  useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && setN(x => x + 60), { root: box.current, rootMargin: '900px' }); o.observe(end.current!); return () => o.disconnect() }, [l.length > n])
  const tc = useMemo(() => { const m: Record<string, number> = {}; for (const p of l) for (const t of p.t) m[t] = (m[t] ?? 0) + 1; return m }, [l]), nf = tags.value.length + (st.value ? 1 : 0) + (stars.value ? 1 : 0), c = cnt[reg.value] ?? [0, 0]
  return <div class="ecra colecao" ref={box}>
    <header class="ctopo"><h1><b>{num(c[0])}</b><span>de {num(c[1])} {k.value === 'h' ? 'hotéis' : 'restaurantes'}{reg.value && <em>{reg.value === 'Lá fora' ? ' lá fora' : ` em ${reg.value}`}</em>}</span></h1>
      <div class="duplo"><button class={'h' + (k.value === 'h' ? ' on' : '')} aria-pressed={k.value === 'h'} onClick={() => { k.value = 'h'; tags.value = [] }}><Ico n="h" />Dormir</button><button class={'r' + (k.value === 'r' ? ' on' : '')} aria-pressed={k.value === 'r'} onClick={() => { k.value = 'r'; tags.value = []; stars.value = 0 }}><Ico n="r" />Comer</button></div></header>
    <div class="cola"><div class="procura"><Ico n="busca" s={20} /><input type="search" aria-label="Procurar na coleção" placeholder="Nome ou terra" value={q.value} onInput={e => (q.value = e.currentTarget.value)} /><button class={'bt' + (nf ? ' on' : '')} onClick={() => setF(true)}><Ico n="filtro" s={17} />{nf || 'Tipos'}</button></div>
      <div class="setas">{['', ...REGIONS, ...(cnt['Lá fora'] ? ['Lá fora'] : [])].map(r => <button class={reg.value === r ? 'on' : ''} aria-pressed={reg.value === r} onClick={e => { reg.value = r; e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }}>{r || 'Todo o país'}<small>{cnt[r]?.[0] ?? 0}/{cnt[r]?.[1] ?? 0}</small></button>)}</div></div>
    <div class="rars r4">{[1, 2, 3, 4].map(x => <button class={rar.value === x ? 'on' : ''} aria-pressed={rar.value === x} style={{ '--cap': RARC[x] }} onClick={() => (rar.value = rar.value === x ? 0 : x)}><i />{RAR[x]}</button>)}</div>
    <div class="marcos">{l.slice(0, n).map(p => <Marco key={p.i} p={p} onClick={() => open({ t: 'place', id: p.i })} />)}</div>
    {!l.length && <div class="p centro"><p>Não há nada com estas escolhas todas ao mesmo tempo.</p><button class="bt" onClick={() => { reg.value = ''; rar.value = 0; tags.value = []; st.value = ''; stars.value = 0; q.value = '' }}>Limpar escolhas</button></div>}
    <div ref={end} /><button class="bt criar" onClick={() => setMk(true)}><Ico n="plus" s={18} />Falta aqui um sítio</button>
    {f && <Sheet title="Filtrar" tall onClose={() => setF(false)}><div class="seg">{([['', 'Todos'], ['sim', 'Já fomos'], ['nao', 'Falta ir'], ['quero', 'Quero ir']] as const).map(([x, t]) => <button class={st.value === x ? 'on' : ''} onClick={() => (st.value = x)}>{t}</button>)}</div>
      {k.value === 'h' && <div class="seg">{([[0, 'Todas'], [4, '4 estrelas'], [5, '5 estrelas']] as const).map(([x, t]) => <button class={stars.value === x ? 'on' : ''} onClick={() => (stars.value = x)}>{t}</button>)}</div>}
      <h3>Tipos</h3><div class="tipos">{Object.entries(TAGS).filter(([t, x]) => (x[1] === 'b' || x[1] === k.value) && (tc[t] || tags.value.includes(t))).map(([t, x]) => { const on = tags.value.includes(t); return <button class={'tipo' + (on ? ' on' : '')} aria-pressed={on} onClick={() => (tags.value = on ? tags.value.filter(y => y !== t) : [...tags.value, t])}>{x[0]} <small>{tc[t] ?? 0}</small></button> })}</div>
      <div class="duo"><button class="bt" onClick={() => { tags.value = []; st.value = ''; stars.value = 0 }}>Limpar</button><button class="bt cheio" onClick={() => setF(false)}>Ver {num(l.length)}</button></div></Sheet>}
    {mk && <NewPlace name={q.value} onClose={() => setMk(false)} onDone={id => { setMk(false); open({ t: 'place', id }) }} />}
  </div>
}
