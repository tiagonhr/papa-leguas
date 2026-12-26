import exifr from 'exifr'
import { useEffect, useState } from 'preact/hooks'
import { type Cat, type Media, putBlob, saveMedia, thumbUrl, getBlob } from './db'
import { uid } from './data'

const jpeg = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('canvas')), 'image/jpeg', q))
export function draw(src: CanvasImageSource, w: number, h: number, max: number) {
  const s = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas')
  c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height); return c
}
export const loadImg = (u: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui abrir a imagem.')); i.src = u })
export async function blobImg(b: Blob) { const u = URL.createObjectURL(b); try { return await loadImg(u) } finally { setTimeout(() => URL.revokeObjectURL(u), 4000) } }

export interface Meta { date?: string; lat?: number; lng?: number }
export async function readMeta(f: File): Promise<Meta> {
  if (f.type.startsWith('video')) return f.lastModified ? { date: new Date(f.lastModified).toISOString().slice(0, 10) } : {}
  try {
    const e = await exifr.parse(f, { pick: ['DateTimeOriginal', 'CreateDate', 'GPSLatitude', 'GPSLongitude', 'GPSLatitudeRef', 'GPSLongitudeRef'] }), d = e?.DateTimeOriginal ?? e?.CreateDate
    return { date: d instanceof Date && !isNaN(+d) ? new Date(+d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : undefined, lat: e?.latitude, lng: e?.longitude }
  } catch { return {} }
}
async function poster(f: Blob) {
  const v = document.createElement('video'), u = URL.createObjectURL(f); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u
  try {
    await new Promise<void>((ok, no) => { v.onloadeddata = () => ok(); v.onerror = () => no(new Error('Não consegui abrir o vídeo.')); setTimeout(() => no(new Error('O vídeo demorou demasiado a abrir.')), 15000); v.load() })
    await new Promise<void>(ok => { v.onseeked = () => ok(); setTimeout(ok, 2500); v.currentTime = Math.min(.5, v.duration / 2 || 0) })
    return { c: draw(v, v.videoWidth, v.videoHeight, 520), w: v.videoWidth, h: v.videoHeight }
  } finally { setTimeout(() => URL.revokeObjectURL(u), 500) }
}
export async function addFile(f: File, visit: string, cat: Cat): Promise<Media> {
  const id = uid(), at = f.lastModified || Date.now(); let m: Media
  if (f.type.startsWith('video')) {
    const p = await poster(f); await putBlob(id, f, await jpeg(p.c, .8)); m = { id, visit, cat, kind: 'vid', w: p.w, h: p.h, at }
  } else {
    const i = await blobImg(f), big = draw(i, i.naturalWidth, i.naturalHeight, 2048)
    await putBlob(id, await jpeg(big, .86), await jpeg(draw(big, big.width, big.height, 520), .8)); m = { id, visit, cat, kind: 'img', w: big.width, h: big.height, at }
  }
  await saveMedia(m); return m
}
/** quadrado centrado (ou à volta de uma cara) para perfis */
export async function square(src: CanvasImageSource, w: number, h: number, box?: { x: number; y: number; w: number; h: number }) {
  let s = Math.min(w, h), x = (w - s) / 2, y = (h - s) / 2
  if (box) { s = Math.min(w, h, Math.max(box.w, box.h) * 1.7); x = Math.min(w - s, Math.max(0, box.x + box.w / 2 - s / 2)); y = Math.min(h - s, Math.max(0, box.y + box.h / 2 - s / 2)) }
  const c = document.createElement('canvas'); c.width = c.height = 320; c.getContext('2d')!.drawImage(src, x, y, s, s, 0, 0, 320, 320); return jpeg(c, .88)
}
export function useThumb(id?: string, v?: number) {
  const [u, set] = useState('')
  useEffect(() => { let on = true; if (!id) set(''); else thumbUrl(id).then(x => on && set(x)); return () => { on = false } }, [id, v]); return u
}
export function useFull(id?: string) {
  const [u, set] = useState('')
  useEffect(() => { let url = '', on = true; if (id) getBlob(id).then(b => { if (b && on) set(url = URL.createObjectURL(b)) }); return () => { on = false; if (url) URL.revokeObjectURL(url); set('') } }, [id]); return u
}
export async function share(b: Blob, name: string) {
  const f = new File([b], name, { type: b.type })
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return true } catch (e) { if ((e as Error).name === 'AbortError') return false } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true
}
/** Fotos livres no Wikimedia Commons. Só segue o nome do sítio e o concelho. */
export interface WebPic { url: string; thumb: string; credit: string; title: string }
export async function searchPics(q: string): Promise<WebPic[]> {
  const r = await fetch('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', origin: '*', generator: 'search', gsrsearch: q + ' filetype:bitmap', gsrnamespace: '6', gsrlimit: '12', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1280' }))
  const j = await r.json(), strip = (s = '') => new DOMParser().parseFromString(s, 'text/html').body.textContent!.trim().slice(0, 60)
  return Object.values((j.query?.pages ?? {}) as Record<string, any>).sort((a, b) => a.index - b.index).map(p => { const i = p.imageinfo[0], e = i.extmetadata ?? {}; return { url: i.thumburl, thumb: i.thumburl, title: p.title.slice(5), credit: `${strip(e.Artist?.value) || 'Autor desconhecido'}, ${strip(e.LicenseShortName?.value) || 'Wikimedia Commons'}` } })
}
export const commonsUrl = (f: string, w = 900) => `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(f)}?width=${w}`
export async function saveWebCover(id: string, url: string) { const b = await (await fetch(url)).blob(), i = await blobImg(b); const c = draw(i, i.naturalWidth, i.naturalHeight, 1280); await putBlob(id, null, await jpeg(c, .85)) }
export async function saveCover(id: string, f: File) { const i = await blobImg(f); await putBlob(id, null, await jpeg(draw(i, i.naturalWidth, i.naturalHeight, 1280), .86)) }
