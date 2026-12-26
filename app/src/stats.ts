import { type Kind, km, LEVELS, list, MONTHS, nights, num, type Place, TAGS } from './data'
import { leguas, mediaOf, people, places, settings, visits, type Visit, visitedBy } from './db'
export const years = () => [...new Set(visits.value.map(v => +v.from.slice(0, 4)))].sort((a, b) => b - a)
const top = (l: string[]) => { const m = new Map<string, number>(); l.forEach(x => m.set(x, (m.get(x) ?? 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]) }
export const P = (v: Visit) => places.value.get(v.place)
export function year(y: number) {
  const vs = visits.value.filter(v => v.from.startsWith(String(y))).sort((a, b) => a.from.localeCompare(b.from)), ok = vs.filter(P), by = (k: Kind) => ok.filter(v => P(v)!.k === k), h = settings.value.home
  const rated = ok.filter(v => v.nota != null).sort((a, b) => b.nota! - a.nota!), far = h && [...ok].sort((a, b) => km(h.a, h.o, P(b)!.a, P(b)!.o) - km(h.a, h.o, P(a)!.a, P(a)!.o))[0]
  const me = new Set(people.value.filter(p => p.me).map(p => p.id)), who = top(vs.flatMap(v => v.people.filter(p => !me.has(p)))).map(([i, n]) => ({ p: people.value.find(p => p.id === i)!, n })).filter(x => x.p)
  const gyms = by('h').filter(v => v.gym?.nota != null || v.gym?.used != null), pics = vs.flatMap(v => mediaOf.value.get(v.id) ?? []), ms = top(vs.map(v => v.from.slice(5, 7)))
  return { y, vs: ok, hotels: by('h'), rests: by('r'), nights: by('h').reduce((s, v) => s + nights(v.from, v.to), 0), leg: leguas(ok), rated, best: rated[0], worst: rated.length > 1 && rated[rated.length - 1].nota! < rated[0].nota! ? rated[rated.length - 1] : undefined, far, who, gyms, used: gyms.filter(v => v.gym!.used).length, pics, month: ms[0] && { n: MONTHS[+ms[0][0] - 1], c: ms[0][1] }, tags: top(ok.flatMap(v => P(v)!.t)).filter(t => TAGS[t[0]]), towns: top(ok.map(v => P(v)!.c)), songs: vs.flatMap(v => v.songs), quotes: vs.filter(v => v.quote), oops: vs.filter(v => v.disaster), notes: vs.flatMap(v => v.notes.map(n => ({ t: n.t, v }))), dishes: vs.flatMap(v => (v.food?.dishes ?? []).map(d => ({ d, v }))), spent: vs.reduce((s, v) => s + (v.price ?? 0), 0), news: ok.filter(v => visitedBy.value.get(v.place)!.every(o => o.from >= v.from)).length, avg: rated.length ? rated.reduce((s, v) => s + v.nota!, 0) / rated.length : null, never: vs.filter(v => v.again === 'nunca') }
}
export type Y = ReturnType<typeof year>
/** O título do ano: a primeira regra que bater certo com o que realmente se passou. */
export function persona(s: Y): [string, string] {
  const n = s.vs.length, t = (x: string) => s.vs.filter(v => P(v)!.t.includes(x)).length
  if (t('tasca') >= 3 && t('tasca') >= n * .3) return ['Fiscal de tascas', `${t('tasca')} tascas inspecionadas e nenhuma multada.`]
  if (t('marisqueira') + t('mar') >= 3 && t('marisqueira') + t('mar') >= n * .3) return ['Inimigo público das gambas', `${t('marisqueira') + t('mar')} refeições de mar. O mar tomou nota.`]
  if (s.used >= 3) return ['Atleta de roupão', `Treinou em ${s.used} ginásios de hotel e depois foi ao pequeno-almoço.`]
  if (t('spa') >= 4) return ['Pessoa cozida em banho-maria', `${t('spa')} hotéis com spa num ano só.`]
  if (t('fine') >= 3) return ['Colecionador de espumas', `${t('fine')} jantares com mais talheres do que comida.`]
  if (s.nights >= 12) return ['Hóspede profissional', `${s.nights} noites fora. A almofada de casa sente-se trocada.`]
  if (s.rests.length >= 4 && s.rests.length > s.hotels.length * 2) return ['Garfo com rodas', `${s.rests.length} restaurantes. O fogão lá de casa ficou a descansar.`]
  if (s.leg >= 300) return ['Papa-léguas encartado', `${num(s.leg)} léguas em linha reta, como fazem as cegonhas.`]
  if (n <= 3) return ['Pessoa de poucas saídas', `${n === 1 ? 'Uma paragem, mas ficou registada' : `${n} paragens, todas escolhidas a dedo`}.`]
  return ['Caixeiro-viajante sem mala', `${n} paragens e nada para vender.`]
}
export const proezas = () => {
  const ps = [...visitedBy.value.keys()].map(i => places.value.get(i)).filter(Boolean) as Place[], c = (f: (p: Place) => boolean) => ps.filter(f).length, regs = new Set(ps.map(p => p.g)), vs = visits.value
  const L: [string, string, number, number][] = [
    ['Volta a Portugal', 'Uma paragem em cada uma das 8 regiões', [...regs].filter(r => ['Norte', 'Centro', 'Oeste e Tejo', 'Lisboa', 'Alentejo', 'Algarve', 'Madeira', 'Açores'].includes(r)).length, 8],
    ['Rota do leitão', 'Três casas de leitão', c(p => p.t.includes('leitao')), 3], ['Toalha de papel', 'Cinco tascas', c(p => p.t.includes('tasca')), 5], ['Babete posto', 'Quatro marisqueiras', c(p => p.t.includes('marisqueira')), 4],
    ['Dormir com fantasmas', 'Três noites em castelos, conventos ou palácios', c(p => p.t.some(t => ['castelo', 'convento', 'palacio'].includes(t))), 3], ['Do outro mundo', 'Um marco da raridade máxima', c(p => p.r === 4), 1],
    ['Francesinha não é sanduíche', 'Duas casas de francesinhas', c(p => p.t.includes('francesinha')), 2], ['Sem desculpas', 'Treinar em cinco ginásios de hotel', vs.filter(v => v.gym?.used).length, 5],
    ['Freguês da casa', 'Três visitas ao mesmo sítio', Math.max(0, ...[...visitedBy.value.values()].map(v => v.length)), 3], ['Louvor e distinção', 'Dar um 20 a alguém', vs.filter(v => v.nota === 20).length, 1],
    ['Memória de elefante', 'Cinquenta memórias escritas', vs.reduce((s, v) => s + v.notes.length, 0), 50], ['Disco riscado', 'Dez músicas na banda sonora', vs.reduce((s, v) => s + v.songs.length, 0), 10],
  ]
  return L.map(([n, d, a, b]) => ({ n, d, a: Math.min(a, b), b, ok: a >= b })).sort((x, y) => +y.ok - +x.ok || y.a / y.b - x.a / x.b)
}
void LEVELS; void list
