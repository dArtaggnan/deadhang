import { useLiveQuery } from 'dexie-react-hooks'
import { useSyncExternalStore } from 'react'
import { db } from './db/db'
import { DEFAULT_REMINDERS } from './logic/reminders'
import { onPushState, pushState } from './push'

export const usePush = () => useSyncExternalStore(onPushState, pushState)
/** Kayıt yoksa varsayılan ayarlar; okunurken undefined */
export const useReminders = () => useLiveQuery(async () => (await db.reminders.get('me')) ?? DEFAULT_REMINDERS)
