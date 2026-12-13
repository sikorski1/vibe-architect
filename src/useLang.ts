import { useSyncExternalStore } from 'react'
import { getLang, subscribe } from './i18n.ts'

export function useLang() {
  return useSyncExternalStore(subscribe, getLang, getLang)
}
