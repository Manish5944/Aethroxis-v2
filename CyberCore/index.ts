/**
 * CyberCore integration entrypoint.
 *
 * Defines the mode switcher contract connecting the standalone CyberCore
 * autonomous agent system with the Aethroxis desktop/web shell via browser
 * CustomEvents so the external CyberCore project can plug in without tight
 * TypeScript package coupling.
 */

export type SystemModeId = 'aethroxis' | 'cybercore'

export interface SystemModeDefinition {
  readonly id: SystemModeId
  readonly label: string
  readonly description: string
}

export interface CyberCoreNotification {
  readonly id: string
  readonly title: string
  readonly message: string
  readonly timestamp: number
  readonly read?: boolean
}

export interface CyberCoreAdapter {
  /** Called when the user selects CyberCore from the sidebar switcher. */
  onActivate?: () => void
  /** Called when the user switches back to Aethroxis coding agent. */
  onDeactivate?: () => void
}

/** Persistence key storing the user's selected system mode in localStorage. */
export const SYSTEM_MODE_STORAGE_KEY = 'dsh.active.system.mode'

/** Window event emitted whenever the sidebar switcher changes active mode. */
export const SYSTEM_MODE_CHANGE_EVENT = 'dsh:system-mode-change'

/** Window event listened to by the sidebar notification bell popover. */
export const CYBERCORE_NOTIFICATION_EVENT = 'dsh:cybercore-notification'

/** Modes shown in the sidebar top switcher dropdown. */
export const SYSTEM_MODES: readonly SystemModeDefinition[] = [
  {
    id: 'aethroxis',
    label: 'Aethroxis',
    description: 'Build, debug, and ship',
  },
  {
    id: 'cybercore',
    label: 'CyberCore',
    description: 'Autonomous agentic system',
  },
]

/** Read the currently active system mode from localStorage. */
export function getActiveSystemMode(): SystemModeId {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SYSTEM_MODE_STORAGE_KEY) : null
    if (raw === 'cybercore' || raw === 'aethroxis') return raw
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  return 'aethroxis'
}

/** Switch the active system mode and notify connected listeners. */
export function setActiveSystemMode(mode: SystemModeId): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SYSTEM_MODE_STORAGE_KEY, mode)
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<{ mode: SystemModeId }>(SYSTEM_MODE_CHANGE_EVENT, { detail: { mode } }))
  }
}

/** Push a notification into the sidebar notification bell popover. */
export function pushCyberCoreNotification(notification: CyberCoreNotification): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<CyberCoreNotification>(CYBERCORE_NOTIFICATION_EVENT, { detail: notification }))
  }
}

/** Register a standalone CyberCore adapter against the shell mode events. */
export function connectCyberCore(adapter: CyberCoreAdapter): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = (event: Event): void => {
    const detail = (event as CustomEvent<{ mode: SystemModeId }>).detail
    if (detail?.mode === 'cybercore') {
      adapter.onActivate?.()
    } else if (detail?.mode === 'aethroxis') {
      adapter.onDeactivate?.()
    }
  }
  window.addEventListener(SYSTEM_MODE_CHANGE_EVENT, handler)
  return () => { window.removeEventListener(SYSTEM_MODE_CHANGE_EVENT, handler) }
}
