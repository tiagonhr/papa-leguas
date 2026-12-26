import { signal } from '@preact/signals'
export type Tab = 'estrada' | 'mapa' | 'colecao' | 'ano'
export type Page = { t: 'place'; id: string } | { t: 'visit'; id: string } | { t: 'nos' } | { t: 'recap'; year: number } | { t: 'def' }
export const tab = signal<Tab>('estrada')
export const stack = signal<Page[]>([])
export const leaving = signal(false)
/** o botão/gesto de voltar do iPhone também funciona: cada página é uma entrada no histórico */
export const open = (p: Page) => { history.pushState({ n: stack.value.length + 1 }, ''); stack.value = [...stack.value, p] }
export const back = () => { if (stack.value.length) history.back() }
export const swap = (p: Page) => { stack.value = [...stack.value.slice(0, -1), p] }
addEventListener('popstate', () => {
  if (!stack.value.length || leaving.value) return
  leaving.value = true
  setTimeout(() => { stack.value = stack.value.slice(0, -1); leaving.value = false }, 230)
})
history.replaceState({ n: 0 }, '')
export const go = (t: Tab) => { tab.value = t }
