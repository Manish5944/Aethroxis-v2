/**
 * Top sidebar header with the Aethroxis / CyberCore system switcher,
 * notifications bell popover, and search modal trigger.
 */
import { useEffect, useRef, useState } from 'react'
import clsx from 'clsx'
import { IconCheckOutlineRegular, IconSearchOutlineRegular, Tooltip } from '@aethroxis/client-ui-primitives'
import css from './SystemSwitcherHeader.module.css'

type SystemModeId = 'aethroxis' | 'cybercore'

interface SystemModeOption {
  readonly id: SystemModeId
  readonly label: string
  readonly description: string
}

interface NotificationItem {
  readonly id: string
  readonly title: string
  readonly message: string
  readonly timestamp: number
  readonly read?: boolean
}

const SYSTEM_MODE_STORAGE_KEY = 'dsh.active.system.mode'
const SYSTEM_MODE_CHANGE_EVENT = 'dsh:system-mode-change'
const CYBERCORE_NOTIFICATION_EVENT = 'dsh:cybercore-notification'

const SYSTEM_MODES: readonly SystemModeOption[] = [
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

function readStoredMode(): SystemModeId {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SYSTEM_MODE_STORAGE_KEY) : null
    if (raw === 'cybercore' || raw === 'aethroxis') return raw
  } catch {
    // Ignore storage access errors.
  }
  return 'aethroxis'
}

export function SystemSwitcherHeader() {
  const [mode, setMode] = useState<SystemModeId>(readStoredMode)
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])

  const switcherRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onModeChange = (event: Event): void => {
      const next = (event as CustomEvent<{ mode: SystemModeId }>).detail?.mode
      if (next === 'aethroxis' || next === 'cybercore') {
        setMode(next)
      }
    }
    const onNotification = (event: Event): void => {
      const item = (event as CustomEvent<NotificationItem>).detail
      if (!item || typeof item.id !== 'string') return
      setNotifications(prev => [item, ...prev].slice(0, 20))
    }
    window.addEventListener(SYSTEM_MODE_CHANGE_EVENT, onModeChange)
    window.addEventListener(CYBERCORE_NOTIFICATION_EVENT, onNotification)
    return () => {
      window.removeEventListener(SYSTEM_MODE_CHANGE_EVENT, onModeChange)
      window.removeEventListener(CYBERCORE_NOTIFICATION_EVENT, onNotification)
    }
  }, [])

  useEffect(() => {
    if (!switcherOpen && !notifOpen) return
    const onPointerDown = (event: MouseEvent): void => {
      const target = event.target as Node
      if (switcherOpen && !switcherRef.current?.contains(target)) {
        setSwitcherOpen(false)
      }
      if (notifOpen && !notifRef.current?.contains(target)) {
        setNotifOpen(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setSwitcherOpen(false)
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [switcherOpen, notifOpen])

  const activeMode = SYSTEM_MODES.find(item => item.id === mode) ?? SYSTEM_MODES[0]!
  const unreadCount = notifications.filter(item => item.read !== true).length

  const selectMode = (nextMode: SystemModeId): void => {
    setMode(nextMode)
    setSwitcherOpen(false)
    try {
      localStorage.setItem(SYSTEM_MODE_STORAGE_KEY, nextMode)
    } catch {
      // Ignore storage access errors.
    }
    window.dispatchEvent(new CustomEvent<{ mode: SystemModeId }>(SYSTEM_MODE_CHANGE_EVENT, { detail: { mode: nextMode } }))
  }

  const openNotifications = (): void => {
    setSwitcherOpen(false)
    setNotifOpen((prev) => {
      const next = !prev
      if (next && unreadCount > 0) {
        setNotifications(items => items.map(item => ({ ...item, read: true })))
      }
      return next
    })
  }

  const openSearchModal = (): void => {
    setSwitcherOpen(false)
    setNotifOpen(false)
    window.dispatchEvent(new CustomEvent('dsh:open-omni-search'))
  }

  return (
    <div className={css.root}>
      <div className={css.switcherAnchor} ref={switcherRef}>
        <button
          type="button"
          className={clsx(css.switcherButton, switcherOpen && css.switcherButtonOpen)}
          aria-haspopup="menu"
          aria-expanded={switcherOpen}
          onClick={() => {
            setNotifOpen(false)
            setSwitcherOpen(prev => !prev)
          }}
        >
          <span className={css.switcherLabel}>{activeMode.label}</span>
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            className={clsx(css.chevron, switcherOpen && css.chevronOpen)}
            aria-hidden="true"
          >
            <path
              d="M4 6L8 10L12 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {switcherOpen && (
          <div className={css.dropdown} role="menu" aria-label="Switch system">
            {SYSTEM_MODES.map((item) => {
              const active = item.id === mode
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  className={css.dropdownItem}
                  onClick={() => { selectMode(item.id) }}
                >
                  <span className={css.dropdownText}>
                    <span className={css.dropdownTitle}>{item.label}</span>
                    <span className={css.dropdownSubtitle}>{item.description}</span>
                  </span>
                  {active && (
                    <span className={css.dropdownCheck} aria-hidden="true">
                      <IconCheckOutlineRegular />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className={css.actions}>
        <div className={css.notifAnchor} ref={notifRef}>
          <Tooltip label="Notifications" side="bottom" delayMs={500}>
            <button
              type="button"
              className={clsx(css.actionButton, notifOpen && css.actionButtonOpen)}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={openNotifications}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path
                  d="M13.5 6.75a4.5 4.5 0 1 0-9 0c0 4.5-2.25 5.625-2.25 5.625h13.5s-2.25-1.125-2.25-5.625Z"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M10.298 14.625a1.5 1.5 0 0 1-2.596 0"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {unreadCount > 0 && <span className={css.unreadDot} aria-hidden="true" />}
            </button>
          </Tooltip>
        </div>

        <Tooltip label="Search" side="bottom" delayMs={500}>
          <button
            type="button"
            className={css.actionButton}
            aria-label="Search"
            onClick={openSearchModal}
          >
            <IconSearchOutlineRegular size={18} />
          </button>
        </Tooltip>
      </div>
    </div>
  )
}
