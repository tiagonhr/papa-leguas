export type Kind = 'h' | 'r'
/** i id, k tipo, n nome, a/o lat/lng, c concelho, d distrito, g região, t tipos, r raridade, s estrelas, y ano, q quartos, w site, x Michelin, f foto Commons, m tema, z posição aproximada, l localidade e freguesia */
export interface Place { i: string; k: Kind; n: string; a: number; o: number; c: string; d?: string; g: string; t: string[]; r: number; s?: number; y?: number; q?: number; w?: string; x?: 'M2' | 'M1' | 'BIB'; f?: string; m?: string; z?: 1; l?: string; num?: number; own?: boolean }

export const TAGS: Record<string, [string, Kind | 'b']> = {
  pousada: ['Pousada', 'h'], palacio: ['Palácio', 'h'], castelo: ['Castelo', 'h'], convento: ['Convento', 'h'], historico: ['Edifício classificado', 'h'],
  novo: ['Recente', 'h'], moderno: ['Moderno', 'h'], vintage: ['Vintage', 'h'], boutique: ['Boutique', 'h'], gigante: ['Gigante', 'h'], tematico: ['Temático', 'h'], romantico: ['Romântico', 'b'], familia: ['Bom para miúdos', 'b'],
  centro: ['Centro da cidade', 'h'], campo: ['No campo', 'h'], quinta: ['Quinta', 'h'], serra: ['Serra', 'h'], douro: ['Douro', 'h'], praia: ['Perto da praia', 'b'], vista: ['Com vista', 'b'],
  spa: ['Spa', 'h'], termas: ['Termas', 'h'], piscina: ['Piscina', 'h'], ginasio: ['Ginásio', 'h'], golfe: ['Golfe', 'h'], aparthotel: ['Aparthotel', 'h'], vinho: ['Vinho', 'b'],
  tasca: ['Tasca', 'r'], marisqueira: ['Marisqueira', 'r'], fine: ['Fine dining', 'r'], cervejaria: ['Cervejaria', 'r'], classico: ['Clássico', 'r'], aconchegante: ['Aconchegante', 'r'], mar: ['Peixe e mar', 'r'], petiscos: ['Petiscos', 'r'], grelhados: ['Grelhados', 'r'], carne: ['Carne', 'r'], autor: ['Cozinha de autor', 'r'], cafe: ['Café', 'r'], fado: ['Fado', 'r'],
  alentejano: ['Alentejano', 'r'], algarvio: ['Algarvio', 'r'], transmontano: ['Transmontano', 'r'], minhoto: ['Minhoto', 'r'], beirao: ['Beirão', 'r'], madeirense: ['Madeirense', 'r'], acoriano: ['Açoriano', 'r'],
  leitao: ['Leitão', 'r'], bacalhau: ['Bacalhau', 'r'], francesinha: ['Francesinha', 'r'], bifana: ['Bifana', 'r'], cachorrinho: ['Cachorrinho', 'r'], frango: ['Frango', 'r'], choco: ['Choco frito', 'r'], espetada: ['Espetada', 'r'], sopa: ['Sopa da pedra', 'r'], sandes: ['Sandes', 'r'], cozido: ['Cozido das Furnas', 'r'],
  italiano: ['Italiano', 'r'], japones: ['Japonês', 'r'], vegetariano: ['Vegetariano', 'r'],
}
export const RAR = ['', 'Jeitoso', 'Catita', 'Um luxo', 'Do outro mundo']
export const RARC = ['', '#87919A', '#1F8A5B', '#F5B800', '#E5432D']
export const REGIONS = ['Norte', 'Centro', 'Oeste e Tejo', 'Lisboa', 'Alentejo', 'Algarve', 'Madeira', 'Açores']
export const MICH: Record<string, string> = { M2: '2 estrelas Michelin', M1: '1 estrela Michelin', BIB: 'Bib Gourmand' }

/* Uma cor por mês, tirada do que se vê da estrada nessa altura do ano. */
export const MONTHS: [string, string, string][] = [
  ['Janeiro', '#B7C8D1', 'chuva'], ['Fevereiro', '#F3DB75', 'mimosas'], ['Março', '#C5D98D', 'erva nova'], ['Abril', '#9FCB88', 'campos verdes'],
  ['Maio', '#EE9F8D', 'papoilas'], ['Junho', '#C8B2E3', 'jacarandás'], ['Julho', '#F2CF6E', 'trigo'], ['Agosto', '#F6B65E', 'restolho'],
  ['Setembro', '#CF96AE', 'vindima'], ['Outubro', '#E3A266', 'vinha velha'], ['Novembro', '#CE9870', 'castanhas'], ['Dezembro', '#A9BDB5', 'olival'],
]
export const monthColor = (iso?: string) => MONTHS[(iso ? +iso.slice(5, 7) : new Date().getMonth() + 1) - 1]?.[1] ?? '#A9BDB5'

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const km = (a: number, b: number, c: number, d: number) => {
  const p = Math.PI / 180, x = Math.sin((c - a) * p / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin((d - b) * p / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(x))
}
export const verdict = (n: number) => n < 5 ? 'Nem dado' : n < 10 ? 'Chumbado' : n < 13 ? 'Passou à justa' : n < 15 ? 'Simpático' : n < 17 ? 'Bom' : n < 19 ? 'Muito bom' : 'Louvor e distinção'
export const LEVELS: [number, string][] = [[0, 'Sai pouco de casa'], [15, 'Domingueiro'], [60, 'Passeador'], [150, 'Freguês da autoestrada'], [350, 'Caixeiro-viajante'], [700, 'Papa-léguas encartado'], [1400, 'Cegonha honorária']]
export const level = (l: number) => { let i = 0; while (LEVELS[i + 1] && l >= LEVELS[i + 1][0]) i++; return { i, name: LEVELS[i][1], next: LEVELS[i + 1] } }

export const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
export const nights = (a: string, b: string) => Math.max(0, Math.round((+new Date(b) - +new Date(a)) / 864e5))
const ABR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const dm = (s: string) => `${+s.slice(8, 10)} ${ABR[+s.slice(5, 7) - 1]}`
export const fmtDates = (a: string, b?: string, year = false) => {
  const y = year ? ' ' + (b ?? a).slice(0, 4) : ''
  if (!b || b === a) return dm(a) + y
  return a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)} a ${dm(b)}${y}` : `${dm(a)} a ${dm(b)}${y}`
}
export const num = (n: number) => Math.round(n).toLocaleString('pt-PT')
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export const list = (a: string[]) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]
