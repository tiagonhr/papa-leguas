import { fmtDates, monthColor, num, type Place, verdict } from './data'
import { getBlob, mediaOf, people, px, type Visit } from './db'
import { blobImg } from './media'
import { persona, P, type Y } from './stats'
const W = 1080, H = 1920, F = '"Overpass Variable",sans-serif'
type C = CanvasRenderingContext2D
const font = (c: C, w: number, s: number) => { c.font = `${w} ${s}px ${F}` }
function lines(c: C, t: string, w: number, max = 9) { const o: string[] = []; let l = ''; for (const x of t.split(/\s+/)) { if (l && c.measureText(l + ' ' + x).width > w) { o.push(l); l = x } else l = l ? l + ' ' + x : x } if (l) o.push(l); if (o.length > max) { o.length = max; o[max - 1] += '…' } return o }
function placa(c: C, x: number, y: number, w: number, bg: string, a: string, b: string) {
  font(c, 900, 76); const l = lines(c, a, w - 110, 3), h = l.length * 80 + 130
  c.fillStyle = bg; c.beginPath(); c.roundRect(x, y, w, h, 30); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.roundRect(x + 13, y + 13, w - 26, h - 26, 20); c.stroke()
  c.fillStyle = '#fff'; l.forEach((t, i) => c.fillText(t, x + 55, y + 100 + i * 80)); font(c, 600, 40); c.fillText(b, x + 55, y + h - 45); return h
}
function road(c: C, y: number) { c.fillStyle = '#2B2F36'; c.fillRect(0, y, W, H - y); c.strokeStyle = '#fff'; c.lineWidth = 12; c.setLineDash([70, 55]); c.beginPath(); c.moveTo(20, y + 105); c.lineTo(W, y + 105); c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; font(c, 800, 38); c.fillText('Papa-Léguas', 60, H - 48) }
async function stork(c: C, x: number, y: number, s: number) {
  const e = document.querySelector('svg.stork'); if (!e) return; const k = e.cloneNode(true) as SVGElement; k.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); k.setAttribute('width', String(s)); k.setAttribute('height', String(s * 1.250)); k.removeAttribute('style'); k.querySelectorAll('.leg path').forEach(p => { p.setAttribute('stroke', '#E5432D'); p.setAttribute('stroke-width', '3'); p.setAttribute('fill', 'none') })
  const i = await blobImg(new Blob([k.outerHTML], { type: 'image/svg+xml' })); c.drawImage(i, x, y, s, s * 1.250)
}
const setup = async () => { await Promise.all([document.fonts.load(`900 40px ${F}`), document.fonts.load(`600 40px ${F}`)]); const k = document.createElement('canvas'); k.width = W; k.height = H; return [k, k.getContext('2d')!] as const }
const out = (k: HTMLCanvasElement) => new Promise<Blob>((ok, no) => k.toBlob(b => b ? ok(b) : no(new Error('Não consegui fazer a imagem.')), 'image/png'))
const cover = (c: C, i: HTMLImageElement, x: number, y: number, w: number, h: number) => { const s = Math.max(w / i.naturalWidth, h / i.naturalHeight), a = w / s, b = h / s; c.drawImage(i, (i.naturalWidth - a) / 2, (i.naturalHeight - b) / 2, a, b, x, y, w, h) }

export async function cartaz(v: Visit, p: Place) {
  const [k, c] = await setup(); c.fillStyle = monthColor(v.from); c.fillRect(0, 0, W, H)
  const ms = (mediaOf.value.get(v.id) ?? []).filter(m => m.kind === 'img'), cv = px.value[p.i]?.cover, ids = [...new Set([...(cv ? [cv] : []), ...ms.map(m => m.id)])].slice(0, 3); let y = 70
  const im = (await Promise.all(ids.map(async i => { const b = await getBlob(i) ?? await getBlob(i, 'thumbs'); return b ? blobImg(b) : null }))).filter(Boolean) as HTMLImageElement[]
  if (im.length) { cover(c, im[0], 0, 0, W, im.length > 1 ? 610 : 860); if (im[1]) cover(c, im[1], 0, 622, im[2] ? 534 : W, 290); if (im[2]) cover(c, im[2], 546, 622, 534, 290); y = (im.length > 1 ? 912 : 860) - 70 }
  y += placa(c, 50, y, 980, p.k === 'h' ? '#1257A8' : '#7B4428', p.n, `${p.c}, ${fmtDates(v.from, v.to, true)}`) + 75
  c.fillStyle = '#20242A'; if (v.nota != null) { font(c, 900, 170); const t = String(v.nota); c.fillText(t, 60, y + 90); const w = c.measureText(t).width; font(c, 700, 48); c.fillText('valores', 85 + w, y + 30); c.fillText(verdict(v.nota), 85 + w, y + 88); y += 165 }
  const n = v.people.map(i => people.value.find(q => q.id === i)?.name).filter(Boolean).join(', '); if (n) { font(c, 600, 42); for (const l of lines(c, 'Com ' + n, 720, 2)) { c.fillText(l, 60, y + 20); y += 52 } }
  const q = v.quote || v.review; if (q) { font(c, 800, 50); y += 20; for (const l of lines(c, `“${q}”`, 740, Math.max(1, Math.floor((1690 - y) / 58)))) { c.fillText(l, 60, y + 20); y += 58 } }
  road(c, 1710); await stork(c, 800, 1465, 210); return out(k)
}
export async function cartazAno(s: Y) {
  const [k, c] = await setup(); c.fillStyle = '#1257A8'; c.fillRect(0, 0, W, H); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.roundRect(34, 34, W - 68, 1610, 40); c.stroke()
  c.fillStyle = '#F5B800'; c.beginPath(); c.roundRect(80, 90, 300, 130, 22); c.fill(); c.fillStyle = '#20242A'; font(c, 900, 92); c.fillText('A' + String(s.y).slice(2), 120, 190); c.fillStyle = '#fff'; font(c, 700, 46); c.fillText(`O nosso ${s.y}`, 420, 175)
  const [t, d] = persona(s); font(c, 900, 104); let y = 360; for (const l of lines(c, t, 900, 3)) { c.fillText(l, 85, y); y += 106 } font(c, 500, 44); for (const l of lines(c, d, 900, 3)) { c.fillText(l, 85, y); y += 56 }
  y += 40; const R: [string, string][] = [[num(s.leg), 'léguas em linha reta'], [String(s.vs.length), s.vs.length === 1 ? 'paragem' : 'paragens'], ...(s.nights ? [[String(s.nights), s.nights === 1 ? 'noite fora' : 'noites fora'] as [string, string]] : []), ...(s.best ? [[String(s.best.nota), P(s.best)!.n] as [string, string]] : []), ...(s.who[0] ? [[`${s.who[0].n}×`, `com ${s.who[0].p.name}`] as [string, string]] : [])]
  for (const [a, b] of R) { if (y > 1560) break; c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(85, y - 14, 910, 4); c.fillStyle = '#fff'; font(c, 900, 110); c.fillText(a, 85, y + 104); const w = Math.max(270, c.measureText(a).width + 35); font(c, 700, 46); lines(c, b, 905 - w, 2).forEach((l, i, z) => c.fillText(l, 85 + w, y + (z.length > 1 ? 58 : 88) + i * 52)); y += 150 }
  road(c, 1710); await stork(c, 800, 1465, 210); return out(k)
}
