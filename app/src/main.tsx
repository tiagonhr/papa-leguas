import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import '@fontsource-variable/overpass'
import 'leaflet/dist/leaflet.css'
import './app.css'
import { load, people, ready, saveSettings, settings, sorted } from './db'
import { back, go, leaving, stack, type Page, type Tab, tab } from './nav'
import { Adder, adding } from './Add'
import { Road } from './Road'
import { MapView } from './MapView'
import { Colecao } from './Colecao'
import { Ano, Recap } from './Recap'
import { PlacePage } from './Place'
import { VisitPage } from './Visit'
import { Definicoes, HomePick, Nos, PersonForm, Repor } from './Nos'
import { monthColor } from './data'
import { Ico, Stork, Toasts } from './ui'

const TABS: [Tab, string][] = [['estrada', 'Estrada'], ['mapa', 'Mapa'], ['colecao', 'Coleção'], ['ano', 'O ano']]
function Bar() {
  const i = TABS.findIndex(t => t[0] === tab.value), slot = i < 2 ? i : i + 1, prev = useRef(slot), [walk, setWalk] = useState(false), [flip, setFlip] = useState(false)
  useEffect(() => { if (prev.current === slot) return; setFlip(slot < prev.current); prev.current = slot; setWalk(true); const t = setTimeout(() => setWalk(false), 620); return () => clearTimeout(t) }, [slot])
  const B = ([t, l]: [Tab, string]) => <button class={tab.value === t ? 'on' : ''} aria-current={tab.value === t ? 'page' : undefined} onClick={() => { if (tab.value === t) document.querySelector(`[data-t=${t}] .ecra`)?.scrollTo({ top: 0, behavior: 'smooth' }); else go(t) }}>{l}</button>
  return <nav class="asfalto"><span class={'guia' + (tab.value === 'estrada' ? ' foi' : '')} style={{ transform: `translateX(${slot * 100}%)` }}><Stork s={36} walk={walk} flip={flip} /></span>{TABS.slice(0, 2).map(B)}<button class="mais" aria-label="Nova paragem" onClick={() => (adding.value = {})}><i /></button>{TABS.slice(2).map(B)}</nav>
}
const Pg = ({ p }: { p: Page }) => p.t === 'place' ? <PlacePage id={p.id} /> : p.t === 'visit' ? <VisitPage id={p.id} /> : p.t === 'nos' ? <Nos /> : p.t === 'def' ? <Definicoes /> : <Recap y={p.year} />

const ios = /iPhone|iPad/.test(navigator.userAgent), standalone = matchMedia('(display-mode:standalone)').matches || (navigator as any).standalone
function Instalar({ on }: { on: () => void }) {
  return <div class="porta"><Stork s={72} /><h1>Papa-Léguas</h1><p>Para instalar, usa o menu do Safari. Esta página não o consegue fazer por ti.</p>
    <ol class="passos"><li>Toca em <Ico n="partilha" s={22} /> <b>Partilhar</b>, na barra do Safari. Se não o vires, toca primeiro em <b>•••</b>.</li><li>Desce na lista e escolhe <b>Adicionar ao ecrã principal</b>. Pode estar dentro de <b>Ver mais</b>.</li><li>Toca em <b>Adicionar</b> e abre a app pelo ícone da cegonha.</li></ol>
    <p class="mini">Não aparece? Abre este endereço no Safari, e não dentro de outra app como o WhatsApp ou o Instagram.</p><p class="mini">O que guardares aqui no browser não passa para a app instalada.</p><button class="bt" onClick={on}>Só quero espreitar</button></div>
}
function Arranque() {
  const [f, setF] = useState(false), me = people.value.find(p => p.me)
  return <div class="porta"><Stork s={96} hat /><h1>Papa-Léguas</h1>{!me ? <><p>As viagens da família ao longo de uma estrada só vossa. Primeiro, quem vai ao volante?</p><button class="bt cheio" onClick={() => setF(true)}>Sou eu</button><Repor /></> : <><p>Olá, {me.name}. Onde é o quilómetro zero? Serve para contar as léguas.</p><HomePick /><button class="bt cheio" disabled={!settings.value.home} onClick={() => saveSettings({ started: true })}>Arrancar</button></>}{f && <PersonForm me onClose={() => setF(false)} />}</div>
}
function App() {
  const [peek, setPeek] = useState(false), seen = useRef(new Set<Tab>()); seen.current.add(tab.value)
  useEffect(() => { document.querySelector('meta[name=theme-color]')!.setAttribute('content', monthColor(sorted.value[0]?.from)) }, [sorted.value])
  if (!ready.value) return <div class="porta"><Stork s={96} walk /></div>
  if (ios && !standalone && !peek && !import.meta.env.DEV) return <Instalar on={() => setPeek(true)} />
  if (!settings.value.started) return <><Arranque /><Toasts /></>
  const s = stack.value
  return <><main class={s.length && !(leaving.value && s.length === 1) ? 'tras' : ''}>{TABS.map(([t]) => seen.current.has(t) && <div key={t} data-t={t} class={'aba' + (tab.value === t ? ' on' : '')} inert={tab.value !== t || s.length > 0}>{t === 'estrada' ? <Road /> : t === 'mapa' ? <MapView /> : t === 'colecao' ? <Colecao /> : <Ano />}</div>)}<Bar /></main>
    {s.map((p, i) => <div key={i + p.t + ('id' in p ? p.id : '')} class={'sobre' + (leaving.value && i === s.length - 1 ? ' sai' : '')} inert={i < s.length - 1}><Pg p={p} /></div>)}
    {adding.value && <Adder />}<Toasts /></>
}
render(<App />, document.getElementById('app')!)
load().catch(e => { document.getElementById('app')!.innerHTML = `<div class="porta"><h1>Papa-Léguas</h1><p>Não consegui abrir os dados guardados. Fecha a app e volta a abrir.</p></div>`; console.error(e) })
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js')
void back
