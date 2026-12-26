import L from 'leaflet'
import { useEffect, useRef, useState } from 'preact/hooks'
import { effect } from '@preact/signals'
import { type Place, RAR } from './data'
import { mediaOf, places, px, settings, thumbUrl, visitedBy } from './db'

import { open, tab } from './nav'
import { Ico, Placa, useCover } from './ui'

/** Mancha de calor: soma círculos em alfa e pinta-os com a escala da cegonha, do amarelo da mimosa ao vermelho do bico. */
class Heat extends L.Layer {
  c = document.createElement('canvas'); m!: L.Map; ramp: Uint8ClampedArray
  constructor(public pts: [number, number, number][]) { super(); const r = document.createElement('canvas'); r.width = 256; r.height = 1; const x = r.getContext('2d')!, g = x.createLinearGradient(0, 0, 256, 0); [[0, '#F3DB75'], [.4, '#F5B800'], [.7, '#EE7A2E'], [1, '#D32F1E']].forEach(([o, c]) => g.addColorStop(o as number, c as string)); x.fillStyle = g; x.fillRect(0, 0, 256, 1); this.ramp = x.getImageData(0, 0, 256, 1).data }
  onAdd(m: L.Map) { this.m = m; this.c.className = 'calor leaflet-zoom-hide'; m.getPanes().overlayPane.appendChild(this.c); m.on('moveend resize', this.draw, this); this.draw(); return this }
  onRemove(m: L.Map) { this.c.remove(); m.off('moveend resize', this.draw, this); return this }
  draw() {
    const m = this.m, s = m.getSize(), k = .5, o = m.containerPointToLayerPoint([0, 0]); if (!s.x) return; L.DomUtil.setPosition(this.c, o); this.c.width = s.x * k; this.c.height = s.y * k; this.c.style.width = s.x + 'px'; this.c.style.height = s.y + 'px'
    const x = this.c.getContext('2d', { willReadFrequently: true })!, R = Math.min(64, 26 + m.getZoom() * 4) * k
    for (const [a, b, w] of this.pts) { const p = m.latLngToContainerPoint([a, b]), g = x.createRadialGradient(p.x * k, p.y * k, 0, p.x * k, p.y * k, R); g.addColorStop(0, `rgba(0,0,0,${Math.min(1, .62 + w * .16)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(p.x * k - R, p.y * k - R, 2 * R, 2 * R) }
    const d = x.getImageData(0, 0, this.c.width || 1, this.c.height || 1), q = d.data; for (let i = 3; i < q.length; i += 4) if (q[i]) { const j = q[i] * 4; q[i - 3] = this.ramp[j]; q[i - 2] = this.ramp[j + 1]; q[i - 1] = this.ramp[j + 2]; q[i] = Math.min(235, q[i] * 1.9) } x.putImageData(d, 0, 0)
  }
}
let geo: Promise<any> | undefined
const loadGeo = () => geo ??= fetch('./data/concelhos.json').then(r => r.json())
const VIEWS: [string, L.LatLngBoundsExpression][] = [['Continente', [[36.95, -9.55], [42.16, -6.18]]], ['Madeira', [[32.6, -17.3], [33.13, -16.25]]], ['Açores', [[36.9, -31.3], [39.75, -25]]]]

export function MapView() {
  const el = useRef<HTMLDivElement>(null), map = useRef<L.Map | undefined>(undefined), [heat, setHeat] = useState(false), [mode, setMode] = useState<'fomos' | 'quero' | 'todos'>('fomos'), [sel, setSel] = useState<Place>(), [done, setDone] = useState([0, 0])
  useEffect(() => {
    const m = map.current = L.map(el.current!, { zoomControl: false, attributionControl: false, minZoom: 4, maxZoom: 18, zoomSnap: .25, preferCanvas: true, maxBounds: [[25, -40], [50, 5]] }).fitBounds(VIEWS[0][1])
    L.control.attribution({ prefix: false, position: 'topright' }).addTo(m)
    m.createPane('ruas').style.zIndex = '150'
    const t = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { pane: 'ruas', minZoom: 11, maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m)
    let shp: L.GeoJSON | undefined, off = () => {}
    loadGeo().then(g => {
      if (map.current !== m) return
      const st = (f: any): L.PathOptions => { const near = m.getZoom() >= 11 && navigator.onLine, been = seen.has(f.properties.n); return { color: '#fff', weight: near ? 2 : been ? 1.500 : .8, fillColor: been ? '#1F8A5B' : '#EDF0EA', fillOpacity: near ? (been ? .12 : 0) : 1 } }
      let seen = new Set<string>(); shp = L.geoJSON(g, { style: st, interactive: false }).addTo(m); shp.bringToBack()
      off = effect(() => { seen = new Set([...visitedBy.value.keys()].map(i => places.value.get(i)?.c ?? '')); const all = new Set(g.features.map((f: any) => f.properties.n)); setDone([[...seen].filter(x => all.has(x)).length, 308]); shp!.setStyle(st) })
      m.on('zoomend', () => shp!.setStyle(st)); t.on('tileerror', () => {})
    }).catch(console.error)
    m.on('click', () => setSel(undefined)); return () => { off(); m.remove(); map.current = undefined }
  }, [])
  useEffect(() => { if (tab.value === 'mapa') setTimeout(() => map.current?.invalidateSize(), 60) }, [tab.value])
  const all = places.value, been = visitedBy.value, wants = px.value
  useEffect(() => {
    const m = map.current!, g = L.layerGroup().addTo(m); let on = true
    if (heat) new Heat([...been].flatMap(([i, v]) => { const p = all.get(i); return p ? [[p.a, p.o, v.length] as [number, number, number]] : [] })).addTo(g as any)
    if (mode === 'todos') for (const p of all.values()) if (!been.has(p.i)) L.circleMarker([p.a, p.o], { radius: p.r > 2 ? 6 : 4, weight: 1.500, color: '#fff', fillColor: p.k === 'h' ? '#1257A8' : '#7B4428', fillOpacity: 1, bubblingMouseEvents: false }).on('click', () => setSel(p)).addTo(g)
    for (const p of all.values()) {
      const v = been.get(p.i); if (!(v && mode !== 'quero' && !heat) && !(!v && mode === 'quero' && wants[p.i]?.want)) continue
      const k = L.marker([p.a, p.o], { icon: L.divIcon({ className: `alfinete ${p.k}${v ? '' : ' quer'}`, html: `<i></i>${v && v.length > 1 ? `<b>${v.length}</b>` : ''}`, iconSize: [40, 50], iconAnchor: [20, 50] }), title: p.n, alt: p.n, riseOnHover: true }).on('click', () => { setSel(p); m.panTo([p.a, p.o]) }).addTo(g)
      const id = wants[p.i]?.cover ?? v?.flatMap(q => mediaOf.value.get(q.id) ?? [])[0]?.id
      if (id) thumbUrl(id).then(u => { const i = k.getElement()?.querySelector('i'); if (on && i && u) i.style.backgroundImage = `url(${u})` })
    }
    const h = settings.value.home; if (h) L.marker([h.a, h.o], { interactive: false, icon: L.divIcon({ className: 'casa', html: 'km 0', iconSize: [40, 20] }), zIndexOffset: -500 }).addTo(g)
    return () => { on = false; g.remove() }
  }, [heat, mode, all, been, wants, settings.value.home])
  return <div class="ecra mapa"><div class="lmap" ref={el} />
    <div class="mtopo"><Placa k="v"><strong>{done[0]} de {done[1] || 308}</strong><span>concelhos pintados</span></Placa><div class="ilhas">{VIEWS.map(([n, b]) => <button onClick={() => map.current!.flyToBounds(b, { duration: .9 })}>{n}</button>)}</div></div>
    <div class="mbaixo">{sel ? <Cartao p={sel} onClose={() => setSel(undefined)} /> : <div class="seg cheia">{([['fomos', 'Fomos'], ['quero', 'Quero ir'], ['todos', 'Tudo']] as const).map(([x, t]) => <button class={mode === x ? 'on' : ''} onClick={() => { setMode(x); if (x !== 'fomos') setHeat(false) }}>{t}</button>)}<button class={'fogo' + (heat ? ' on' : '')} aria-pressed={heat} onClick={() => { setHeat(!heat); setMode('fomos') }}>Calor</button></div>}</div>
  </div>
}
const Cartao = ({ p, onClose }: { p: Place; onClose: () => void }) => { const u = useCover(p), n = visitedBy.value.get(p.i)?.length ?? 0; return <div class="cartao"><button class="abre" onClick={() => open({ t: 'place', id: p.i })}><span class={'fotoc ' + p.k} style={{ backgroundImage: u ? `url("${u}")` : undefined }}>{!u && <Ico n={p.k} s={28} />}</span><span><b>{p.n}</b><small>{p.c}</small><small>{n ? (n === 1 ? 'Uma visita' : `${n} visitas`) : RAR[p.r]}{p.z ? ', posição aproximada' : ''}</small></span><Ico n="fwd" /></button><button class="redondo" aria-label="Fechar" onClick={onClose}><Ico n="x" s={16} /></button></div> }
