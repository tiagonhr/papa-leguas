import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { fmtDates, level, MONTHS, monthColor, num, type Place } from './data'
import { people, places, px, settings, sorted, total, type Visit, visitedBy, kmTo } from './db'
import { open } from './nav'
import { Faces, Ico, Placa, Sheet, Stork, useCover } from './ui'
import { adding } from './Add'

const SEG = 312, YEAR = 128
function Outdoor({ v, side, top }: { v: Visit; side: 'l' | 'r'; top: number }) {
  const p = places.value.get(v.place), u = useCover(p), [bad, setBad] = useState(false), el = useRef<HTMLButtonElement>(null)
  useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && el.current?.classList.add('vis'), { threshold: .15 }); o.observe(el.current!); return () => o.disconnect() }, [])
  if (!p) return null
  return <button ref={el} class={'outdoor ' + side} style={{ top }} onClick={() => open({ t: 'visit', id: v.id })}>
    <span class="tela">{u && !bad ? <img src={u} alt="" onError={() => setBad(true)} /> : <span class="semfoto"><Ico n={p.k} s={44} /></span>}{v.nota != null && <b class="val">{v.nota}</b>}</span>
    <Placa k={p.k}><strong>{p.n}</strong><span>{p.c}, {fmtDates(v.from, v.to)}</span></Placa>
    <span class="postes" /><Faces ids={v.people} s={30} />
  </button>
}
export function Road() {
  const vs = sorted.value, box = useRef<HTMLDivElement>(null), path = useRef<SVGPathElement>(null), bird = useRef<HTMLDivElement>(null), [W, setW] = useState(Math.min(innerWidth, 520)), [draw, setDraw] = useState(false)
  useEffect(() => { const f = () => setW(Math.min(innerWidth, 520)); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [])
  const g = useMemo(() => {
    let y = 318, d = `M${W * .5} ${-60} C${W * .5} 120 ${W * .86} 160 ${W * .86} ${y}`, px0 = W * .86
    const it: { v: Visit; y: number; side: 'l' | 'r' }[] = [], an: { y: number; a: string }[] = []; let yr = ''
    vs.forEach((v, i) => {
      if (v.from.slice(0, 4) !== yr) { yr = v.from.slice(0, 4); an.push({ y, a: yr }); d += ` L${px0} ${y + YEAR}`; y += YEAR }
      const side = i % 2 ? 'r' : 'l', x = side === 'l' ? W * .86 : W * .14
      if (x !== px0) d += ` C${px0} ${y + 60} ${x} ${y - 10} ${x} ${y + 78}`
      d += ` L${x} ${y + SEG - 40}`; px0 = x; it.push({ v, y, side }); y += SEG
    })
    if (!vs.length) { d += ` L${px0} ${y + 170}`; y += 170 }
    d += ` C${px0} ${y + 60} ${W * .5} ${y + 40} ${W * .5} ${y + 150}`
    return { d, it, an, h: y + 330 }
  }, [vs, W])
  useEffect(() => {
    const b = box.current!, p = path.current!, L = p.getTotalLength(); let raf = 0, last = b.scrollTop, stop = 0
    const place = () => {
      raf = 0; const goal = Math.min(g.h - 185, b.scrollTop + b.clientHeight * (b.scrollTop < 160 ? .26 + b.scrollTop / 160 * .2 : .46)); let a = 0, z = L
      for (let i = 0; i < 18; i++) { const m = (a + z) / 2; p.getPointAtLength(m).y < goal ? a = m : z = m }
      const q = p.getPointAtLength(a), n = p.getPointAtLength(Math.min(L, a + 14)), dir = b.scrollTop - last; const right = dir >= 0 ? n.x - q.x : q.x - n.x
      const e = bird.current!; e.style.transform = `translate(${q.x - 27}px,${q.y - 62}px)`; if (Math.abs(right) > .6) e.dataset.f = right < 0 ? '1' : ''; last = b.scrollTop
    }
    const on = () => { bird.current!.classList.add('anda'); clearTimeout(stop); stop = window.setTimeout(() => bird.current?.classList.remove('anda'), 160); raf ||= requestAnimationFrame(place) }
    place(); b.addEventListener('scroll', on, { passive: true }); return () => { b.removeEventListener('scroll', on); cancelAnimationFrame(raf); clearTimeout(stop) }
  }, [g])
  const l = total.value, lv = level(l), first = vs[vs.length - 1]
  return <div class="ecra estrada" ref={box} style={{ background: monthColor(vs[0]?.from) }}>
    <div class="mundo" style={{ height: g.h, width: W }}>
      {g.it.map(({ v, y }, i) => <div key={v.id} class="faixa" style={{ top: i ? y - 46 : 0, height: i === g.it.length - 1 ? g.h - y + 300 : (g.it[i + 1].y - (i ? y : 0)) + 60, background: monthColor(v.from), clipPath: i ? 'polygon(0 ' + (i % 2 ? '58px,100% 0' : '0,100% 58px') + ',100% 100%,0 100%)' : undefined }}><i class={i % 2 ? 'e' : 'd'}>{MONTHS[+v.from.slice(5, 7) - 1][0]}</i></div>)}
      {g.an.map(a => <div class="anao" key={a.a} style={{ top: a.y - 6 }}>{a.a}</div>)}
      <svg class="via" width={W} height={g.h} aria-hidden="true"><path d={g.d} stroke="#fff" stroke-width="52" /><path d={g.d} stroke="#2B2F36" stroke-width="46" ref={path} /><path d={g.d} stroke="#fff" stroke-width="3.500" stroke-dasharray="18 16" /></svg>
      {g.it.map(({ v, y, side }) => <Outdoor key={v.id} v={v} side={side} top={y + 16} />)}
      <div class="passaro" ref={bird}><Stork s={54} /></div>
      <header class="cabeca">
        <button class="quem" onClick={() => open({ t: 'nos' })} aria-label="Nós e as proezas"><Faces ids={people.value.map(p => p.id)} s={38} /></button>
        <button class="redondo" onClick={() => open({ t: 'def' })} aria-label="Definições e cópia de segurança"><Ico n="eng" s={20} /></button>
        <h1><b>{num(l)}</b><span>{l === 1 ? 'légua papada' : 'léguas papadas'}</span></h1>
        <p>{lv.name}{lv.next && <small>faltam {num(lv.next[0] - l)} para {lv.next[1].toLowerCase()}</small>}</p>
        {vs.length > 0 && <button class="bt sorteio" onClick={() => setDraw(true)}><Ico n="dado" s={18} />Para onde agora?</button>}
      </header>
      {!vs.length && <div class="vazio"><Placa k="b"><strong>Estrada livre</strong><span>Ainda não há paragens. A primeira pode ser o jantar de ontem.</span></Placa><button class="bt cheio" onClick={() => (adding.value = {})}>Juntar a primeira paragem</button></div>}
      <div class="km0" style={{ top: g.h - 190 }}><span>km</span>0<small>{settings.value.home?.n ?? 'casa'}{first && `, desde ${first.from.slice(0, 4)}`}</small></div>
    </div>
    {draw && <Sorteio onClose={() => setDraw(false)} />}
  </div>
}

function Sorteio({ onClose }: { onClose: () => void }) {
  const [k, setK] = useState<'h' | 'r' | ''>(''), [far, setFar] = useState(0), [p, setP] = useState<Place>(), [spin, setSpin] = useState(false), tm = useRef(0)
  useEffect(() => () => clearTimeout(tm.current), [])
  const roll = () => {
    const all = [...places.value.values()].filter(q => !visitedBy.value.has(q.i) && (!k || q.k === k) && (!far || kmTo(q) <= far)), wish = all.filter(q => px.value[q.i]?.want)
    if (!all.length) return setP(undefined)
    const pick = () => { const l = wish.length && Math.random() < .5 ? wish : all; return l[Math.floor(Math.random() * l.length)] }
    setSpin(true); let n = 0; const step = () => { setP(pick()); if (++n < 13) tm.current = window.setTimeout(step, 45 + n * n * 1.500); else setSpin(false) }; step()
  }
  return <Sheet title="Para onde agora?" onClose={onClose}>
    <div class="seg">{([['', 'Tanto faz'], ['h', 'Dormir'], ['r', 'Comer']] as const).map(([x, t]) => <button class={k === x ? 'on' : ''} onClick={() => setK(x)}>{t}</button>)}</div>
    <div class="seg">{([[0, 'Qualquer lado'], [50, 'Até 50 km'], [150, 'Até 150 km']] as const).map(([x, t]) => <button class={far === x ? 'on' : ''} onClick={() => setFar(x)}>{t}</button>)}</div>
    {p ? <button class={'sorte' + (spin ? ' roda' : '')} disabled={spin} onClick={() => { onClose(); open({ t: 'place', id: p.i }) }}><Placa k={p.k}><strong>{p.n}</strong><span>{p.c}{settings.value.home && `, a ${num(kmTo(p))} km`}</span></Placa></button> : <p class="p">A cegonha fecha os olhos e aponta para um sítio onde ainda não foram. Os que marcaste com “Quero ir” têm mais hipóteses.</p>}
    <button class="bt cheio" onClick={roll} disabled={spin}><Ico n="dado" s={18} />{p ? 'Outra vez' : 'Sortear'}</button>
  </Sheet>
}
