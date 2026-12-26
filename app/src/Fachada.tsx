import type { Place as P } from './data'

/** Sem foto, desenha-se uma fachada a partir do que se sabe do sítio: quartos, praia, serra, castelo. */
export function Fachada({ p, sil }: { p: P; sil?: boolean }) {
  const g = (c: string, s: string) => sil ? s : c
  const h = [...p.i].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), has = (t: string) => p.t.includes(t), fl = p.k === 'r' ? 1 : Math.min(has('convento') ? 3 : 5, 2 + Math.floor((p.q ?? 40) / 45)), cols = p.k === 'r' ? 4 : 4 + h % 3, w = cols * 34 + 24, x0 = 200 - w / 2, H = fl * 34 + 34, y0 = 236 - H, wall = g(['#fff', '#F7E3A1', '#F2B8A6', '#CFE0EA', '#fff'][h % 5], '#8E979E'), trim = g(p.k === 'h' ? '#1257A8' : '#7B4428', '#6E777F'), old = has('castelo') || has('convento') || has('palacio')
  return <svg class="fachada" viewBox={sil ? "85 28 230 224" : "0 0 400 300"} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="400" height="300" fill={g(has('praia') ? '#BFE0EA' : '#D7E4E8', '#E9ECEA')} /><circle cx={70 + h % 260} cy={50 + h % 30} r="22" fill={g('#F5B800', '#F8F9F7')} />
    {has('serra') || has('douro') ? <path d="M0 236L70 130l50 50 70-90 90 100 50-40 70 70v20Z" fill={g('#7FA08C', '#C3CACD')} /> : has('praia') ? <><rect y="206" width="400" height="34" fill={g('#4C93B8', '#BCC5CA')} /><path d="M0 216h60M90 222h80M250 215h60M330 224h50" stroke="#fff" stroke-width="3" stroke-linecap="round" /></> : <path d="M0 236V180l40-16 60 12V150h40v40l90-14 60 14v-30h36v24l74-10v62Z" fill={g('#B9C9CC', '#D2D7D8')} />}
    {old ? <path d={`M${x0} ${y0}${Array.from({ length: cols + 1 }, (_, i) => `h${w / (cols + 1) / 2}v-12h${w / (cols + 1) / 2}v12`).join('')}V236H${x0}Z`} fill={wall === '#fff' ? '#E9DFC9' : wall} /> : <><rect x={x0} y={y0} width={w} height={H} fill={wall} /><path d={h % 2 ? `M${x0 - 8} ${y0}H${x0 + w + 8}L${x0 + w - 12} ${y0 - 24}H${x0 + 12}Z` : `M${x0 - 5} ${y0}h${w + 10}v-9h-${w + 10}Z`} fill={g('#C8553A', '#6E777F')} /></>}
    {has('castelo') && [x0 - 22, x0 + w - 12].map(x => <path d={`M${x} ${y0 - 26}h7v8h6v-8h8v8h6v-8h7V236h-34Z`} fill={g('#D8CBB0', '#7F8990')} />)}
    {has('convento') && <><path d={`M168 ${y0}V${y0 - 46}l32-26 32 26v46Z`} fill={g('#E9DFC9', '#7F8990')} /><path d={`M191 ${y0 - 14}v-20a9 9 0 0 1 18 0v20ZM198 ${y0 - 90}h4v8h7v4h-7v10h-4v-10h-7v-4h7Z`} fill={g('#2B2F36', '#5F686F')} /></>}
    {Array.from({ length: fl * cols }, (_, i) => { const r = Math.floor(i / cols); return p.k === 'r' ? null : <rect x={x0 + 18 + (i % cols) * 34} y={y0 + 12 + r * 34} width="17" height="21" rx={old ? 8 : 1} fill={(h >> (i % 24)) & 1 ? g('#F5B800', '#E9ECEA') : g('#2B2F36', '#6E777F')} /> })}
    {p.k === 'r' && <><path d={`M${x0 - 6} ${y0 + 30}h${w + 12}l8 20H${x0 - 14}Z`} fill={trim} /><path d={Array.from({ length: 5 }, (_, i) => `M${x0 + 10 + i * (w / 5)} ${y0 + 30}l-3 20h${w / 10}l3-20Z`).join('')} fill="#fff" /></>}
    <rect x={200 - 13} y="206" width="26" height="30" fill={trim} /><rect y="236" width="400" height="64" fill={g('#2B2F36', '#AAB2B7')} /><path d="M10 268h380" stroke="#fff" stroke-width="4" stroke-dasharray="26 20" />
  </svg>
}

