import type { ComponentChildren } from 'preact'
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { fmtDates, list, monthColor, num, TAGS, verdict } from './data'
import { type Media, type Visit } from './db'
import { back, open } from './nav'
import { share, useThumb } from './media'
import { cartazAno } from './cartaz'
import { P, persona, year, years } from './stats'
import { Avatar, fail, Ico, Stork, useCover } from './ui'
import { Fachada } from './Fachada'

export function Ano() {
  const ys = years(), now = new Date().getFullYear()
  return <div class="ecra anos"><header class="ctopo"><h1><b>Autoestradas</b><span>uma por ano, com portagem no fim</span></h1></header>
    {(ys.length ? ys : [now]).map((y, i) => { const s = year(y), on = s.vs.length > 0; return <button class={'gantry' + (i ? '' : ' maior')} disabled={!on} onClick={() => open({ t: 'recap', year: y })}><span class="painel"><em>A{String(y).slice(2)}</em><strong>{y}</strong><small>{on ? `${s.vs.length} ${s.vs.length === 1 ? 'paragem' : 'paragens'}, ${num(s.leg)} léguas` : 'Ainda por inaugurar. Junta a primeira paragem.'}</small>{on && <span class="faz">{y === now ? 'Ver até agora' : 'Percorrer'}<Ico n="fwd" s={18} /></span>}</span></button> })}
  </div>
}
function Conta({ n }: { n: number }) {
  const r = useRef<HTMLElement>(null), [v, set] = useState(0)
  useEffect(() => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return set(n); let f = 0; const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); const t0 = performance.now(), go = (t: number) => { const k = Math.min(1, (t - t0) / 1100); set(n * (1 - (1 - k) ** 4)); if (k < 1) f = requestAnimationFrame(go) }; f = requestAnimationFrame(go) }, { threshold: .4 }); o.observe(r.current!); return () => { o.disconnect(); cancelAnimationFrame(f) } }, [n])
  return <b class="num" ref={r}>{num(v)}</b>
}
const Pic = ({ m }: { m: Media }) => { const u = useThumb(m.id); return <span style={{ backgroundImage: u ? `url(${u})` : undefined }} /> }
const Topo = ({ v }: { v: Visit }) => { const u = useCover(P(v)), [bad, set] = useState(false); return <span class="topofoto">{u && !bad ? <img src={u} alt="" onError={() => set(true)} /> : <Fachada p={P(v)!} />}</span> }
const km = (i: number) => <i class="kmn">km {i}</i>

export function Recap({ y }: { y: number }) {
  const s = useMemo(() => year(y), [y]), [t, d] = persona(s), box = useRef<HTMLDivElement>(null), [busy, setBusy] = useState(false), nm = (v: Visit) => P(v)!.n
  useEffect(() => { const o = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('vis', e.isIntersecting)), { root: box.current, threshold: .3 }); box.current!.querySelectorAll('.troco').forEach(e => o.observe(e)); return () => o.disconnect() }, [])
  const seed = y * 7 + s.vs.length, any = <T,>(l: T[]) => l[seed % l.length], tr: [string, ComponentChildren, string?][] = []
  const add = (k: string, c: ComponentChildren, bg?: string) => tr.push([k, c, bg])
  add('azul', <><em class="esc">A{String(y).slice(2)}</em><h2>{y}, do princípio ao fim</h2><p>Mantenha a direita e deslize para baixo.</p></>)
  add('azul', <>{s.far && <Topo v={s.far} />}<Conta n={s.leg} /><h2>léguas papadas</h2><p>{s.far && s.leg > 1 ? `Contadas em linha reta, que é como as cegonhas viajam. O ponto mais longe: ${nm(s.far)}, em ${P(s.far)!.c}.` : 'Ficaram por perto. Também é um destino.'}</p></>)
  add('verde', <><Conta n={s.vs.length} /><h2>{s.vs.length === 1 ? 'paragem' : 'paragens'}</h2><p>{[s.hotels.length && `${s.hotels.length} para dormir`, s.rests.length && `${s.rests.length} para comer`].filter(Boolean).join(' e ')}. {s.news === s.vs.length ? 'Tudo estreias.' : `${s.news} em estreia, ${s.vs.length - s.news} de regresso.`}{s.nights > 0 && ` ${s.nights} ${s.nights === 1 ? 'noite' : 'noites'} em camas feitas por outra pessoa.`}</p></>)
  if (s.month && (s.month.c > 1 || s.vs.length === 1)) add('mes', <><h2 class="xl">{s.month.n[0]}</h2><p>{s.vs.length > 1 ? `O mês com mais saídas: ${s.month.c}. Cá fora era tempo de ${s.month.n[2]}.` : `Foi a única saída do ano, em tempo de ${s.month.n[2]}.`}</p></>, s.month.n[1])
  if (s.who.length) add('castanho', <><div class="podio">{s.who.slice(0, 3).map((w, i) => <span><Avatar p={w.p} s={i ? 78 : 120} /><b>{w.p.name}</b><small>{w.n}×</small></span>)}</div><h2>{s.who[0].n === s.vs.length ? `${s.who[0].p.name} não falha uma` : s.who[1]?.n === s.who[0].n ? `${s.who[0].p.name} e ${s.who[1].p.name}, empate técnico` : `${s.who[0].p.name}, presença assídua`}</h2><p>{s.who[0].n === s.vs.length ? 'Esteve em todas. Todas.' : `Presente em ${s.who[0].n} de ${s.vs.length} paragens.`}{s.who.length > 1 && ` ${s.who[s.who.length - 1].p.name} apareceu ${s.who[s.who.length - 1].n === 1 ? 'uma vez' : s.who[s.who.length - 1].n + ' vezes'}, mas apareceu.`}</p></>)
  if (s.best) add('azul', <><Topo v={s.best} /><Conta n={s.best.nota!} /><h2>{nm(s.best)}</h2><p>A melhor nota do ano: {verdict(s.best.nota!).toLowerCase()}.{s.avg != null && s.rated.length > 2 && ` A vossa média foi de ${s.avg.toFixed(1).replace('.', ',')}, ${s.avg >= 16 ? 'o que faz de vocês professores generosos' : s.avg >= 12 ? 'nem bonzinhos nem tiranos' : 'e há cozinheiros a chorar'}.`}</p></>)
  if (s.worst && s.worst.nota! < 14) add('perigo', <><h2>Piso em mau estado</h2><p><b>{nm(s.worst)}</b> levou {s.worst.nota}. {s.worst.nota! < 10 ? 'Chumbado, sem direito a recurso.' : 'Passou, mas a cegonha viu.'}</p></>)
  if (s.tags[0] && s.vs.length > 1) add('castanho', <><h2 class="xl">{TAGS[s.tags[0][0]][0]}</h2><p>O vosso tipo, literalmente: {s.tags[0][1]} de {s.vs.length} paragens.{s.tags.length > 2 && ` Depois vieram ${list(s.tags.slice(1, 3).map(t => TAGS[t[0]][0].toLowerCase()))}.`}</p></>)
  if (s.hotels.length) add('verde', <><h2>{!s.gyms.length ? 'O ginásio, esse desconhecido' : s.used ? <>Treinou-se em {s.used} de {s.gyms.length}</> : 'Ginásios vistos da porta'}</h2><p>{!s.gyms.length ? `${s.hotels.length} ${s.hotels.length === 1 ? 'hotel' : 'hotéis'} e nem uma palavra sobre halteres. Percebe-se.` : s.used ? 'Os restantes foram avaliados com o olhar.' : `${s.gyms.length} ${s.gyms.length === 1 ? 'avaliado' : 'avaliados'}, zero gotas de suor.`}</p></>)
  if (s.dishes.length) { const best = s.dishes.filter(x => x.d.nota), x = any(best.length ? best : s.dishes); add('castanho', <><h2 class="xl">{x.d.n}</h2><p>{best.length ? 'Prato do ano' : 'Ficou apontado'}, em {nm(x.v)}. Ao todo, {s.dishes.length} {s.dishes.length === 1 ? 'prato digno' : 'pratos dignos'} de nota.</p></>) }
  if (s.songs.length) { const x = any(s.songs); add('noite', <><Ico n="nota" s={70} /><h2>{x.t}</h2><p>{x.a && `${x.a}. `}{s.songs.length > 1 ? `Uma das ${s.songs.length} músicas que tocaram pelo caminho.` : 'A banda sonora inteira do ano. Em repetição.'}</p></>) }
  if (s.quotes.length) { const v = any(s.quotes); add('mes', <><h2 class="fala">“{v.quote}”</h2><p>Ouvido em {nm(v)}, {fmtDates(v.from)}.</p></>, monthColor(v.from)) }
  if (s.oops.length) { const v = any(s.oops); add('perigo', <><h2>Desvio</h2><p class="g">{v.disaster}</p><p>{nm(v)}, {fmtDates(v.from)}. Hoje já dá para rir.</p></>) }
  if (s.notes.length) { const n = any(s.notes); add('verde', <><p class="g">{n.t}</p><p>Memória tirada à sorte entre {s.notes.length}. {nm(n.v)}.</p></>) }
  if (s.pics.length > 2) { const st = Math.max(1, Math.floor(s.pics.length / 9)); add('fotos', <><div class="parede">{s.pics.filter((_, i) => i % st === 0).slice(0, 9).map(m => <Pic key={m.id} m={m} />)}</div><h2>{num(s.pics.length)} fotos e vídeos</h2></>) }
  add('azul', <><Stork s={110} /><h2 class="xl">{t}</h2><p>{d}</p></>)
  const send = async () => { setBusy(true); try { await share(await cartazAno(s), `papa-leguas-${y}.png`) } catch (e) { fail(e) } setBusy(false) }
  if (!s.vs.length) return <div class="ecra"><div ref={box} /><button class="redondo voltar" onClick={back}><Ico n="back" /></button></div>
  return <div class="ecra recap" ref={box}><button class="redondo voltar" aria-label="Voltar" onClick={back}><Ico n="back" /></button>
    {tr.map(([k, c, bg], i) => <section class={'troco ' + k} style={bg ? { background: bg } : undefined}><div class="sinal">{c}</div>{km(i)}</section>)}
    <section class="troco fim"><div class="talao"><h2>Portagem A{String(y).slice(2)}</h2><p>Obrigado e boa viagem</p>
      <dl><dt>Paragens</dt><dd>{s.vs.length}</dd><dt>Léguas</dt><dd>{num(s.leg)}</dd>{s.nights > 0 && <><dt>Noites fora</dt><dd>{s.nights}</dd></>}<dt>Concelhos</dt><dd>{s.towns.length}</dd>{s.pics.length > 0 && <><dt>Fotos</dt><dd>{num(s.pics.length)}</dd></>}{s.never.length > 0 && <><dt>Sítios proibidos</dt><dd>{s.never.length}</dd></>}{s.spent > 0 && <><dt>Já pago pelo caminho</dt><dd>{num(s.spent)} €</dd></>}</dl>
      <p class="tot"><span>A pagar</span><b>{s.hotels.length > 1 ? `${s.hotels.length} malas por desfazer` : 'uma sobremesa'}</b></p></div>
      <button class="bt cheio" disabled={busy} onClick={send}><Ico n="partilha" s={18} />{busy ? 'A fazer a imagem…' : 'Enviar à família'}</button></section>
  </div>
}
