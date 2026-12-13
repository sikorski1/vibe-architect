import { pl } from './pl.ts'

export type Lang = 'en' | 'pl'

const storageKey = 'vibe-architect.lang'
const listeners = new Set<() => void>()

function load(): Lang {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'en' || saved === 'pl') return saved
  } catch { /* Private browsing can disable storage. */ }
  if (typeof document === 'undefined') return 'en'
  return navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en'
}

let lang: Lang = load()

export function getLang() {
  return lang
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function applyDocument() {
  if (typeof document === 'undefined') return
  document.documentElement.lang = lang
  document.title = t('My apartment · 3D planner')
}

export function setLang(next: Lang) {
  if (next === lang) return
  lang = next
  try { localStorage.setItem(storageKey, next) } catch { /* Keep the choice for this visit. */ }
  applyDocument()
  for (const listener of listeners) listener()
}

export function t(text: string, vars?: Record<string, string | number>) {
  const value = lang === 'en' ? text : pl[text] ?? text
  if (!vars) return value
  return value.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''))
}

function pluralPl(n: number) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (n === 1) return 0
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 1
  return 2
}

export function phrase(n: number, en: string, plForms: [string, string, string]) {
  const template = lang === 'pl' ? plForms[pluralPl(n)] : en
  return template.replaceAll('{n}', String(n))
}

const rotateSuffix = '. Move the item before rotating.'
const undoLabels = ['Empty apartment', 'Furnished apartment', 'Layout opened']

export function translateIssue(text: string): string {
  for (const label of undoLabels) {
    if (text === label + '. Undo to restore.') return t('{label}. Undo to restore.', { label: t(label) })
  }
  if (text.endsWith(rotateSuffix)) {
    const issue = text.slice(0, -rotateSuffix.length)
    return t('{issue}. Move the item before rotating.', { issue: translateIssue(issue) })
  }
  const fit = text.match(/^(.*) won’t fit here\. (.*)\.$/)
  if (fit) return t('{name} won’t fit here. {reason}.', { name: fit[1], reason: translateIssue(fit[2]) })
  const space = text.match(/^No space for (.*)\. Move or remove furniture first\.$/)
  if (space) return t('No space for {name}. Move or remove furniture first.', { name: space[1] })
  const restore = text.match(/^Move (.*) before restoring (.*)\.$/)
  if (restore) return t('Move {item} before restoring {fixture}.', { item: restore[1], fixture: t(restore[2]) })
  if (text.startsWith('Overlaps ')) return t('Overlaps {name}', { name: text.slice('Overlaps '.length) })
  return t(text)
}

applyDocument()
