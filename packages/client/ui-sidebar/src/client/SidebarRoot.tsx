/**
 * Sidebar shell: column geometry and global panel navigation.
 * Collapse is a slide plus crossfade:
 * content freezes at its expanded width (inline style) and fades out in place
 * while the sliding column (AppFrame grid tracks) clips it — nothing reflows
 * mid-slide. At settle the wide-only content unmounts and the upper
 * controls enter the 56px rail from the same horizontal offset (one icon each,
 * same top-down order) on one fade that ends with the slide. The bottom-pinned
 * settings control only fades. The workspace/session browsing region between
 * global panel rows and the foot is the `sidebar.workspaces` registrant's,
 * and the foot holds `sidebar.settings` plus `sidebar.footer.action`; the shell
 * hands them the wide flag (plus an expand request callback for the browser).
 *
 * The column also owns whether the scroll regions nested in it draw a
 * scrollbar at all: the shell tracks the pointer and rebinds ui-theme's
 * scrollbar indirection away while it is elsewhere, so a list the user is not
 * pointing at carries no bar.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import clsx from 'clsx'
import {
  focusWithoutRing, IconNewChatOutlineRegular, IconPanelLeftOutlineRegular,
  IconPinFillRegular, isDarwinDesktop, Menu, ShortcutKeys, Tooltip,
} from '@aethroxis/client-ui-primitives'
import type { InjectFace, PropsRenderFactories, PropsRenderSlots, PropsRuntime } from '@aethroxis/client-ui-slots'
import type { MainPanelId } from '@aethroxis/client-ui-layout/client'
import type {
  SidebarPanelActionsOwnerProps, SidebarPanelMetadata, SidebarRootComponentProps, SidebarRootInjected,
  SidebarSectionOwnerProps,
} from './contract/slots.ts'
import { FIXED_PANEL_ID } from './panel-pins.ts'
import css from './SidebarRoot.module.css'

/** Wide-content unmount delay; matches the 150ms wide-content fade-out. */
const COLLAPSE_SETTLE_MS = 150

/**
 * How long the column's scrollbars stay drawn after the pointer leaves it.
 * The bar is a pointer affordance here, and hiding it on the leave event
 * itself makes it blink out while the pointer is only crossing the column's
 * edge — on the way to the conversation, or around a portalled menu.
 */
const SCROLLBAR_LINGER_MS = 2000


type PanelRowProps =
  Pick<SidebarPanelMetadata, 'id' | 'label'>
  & Pick<SidebarSectionOwnerProps, 'wide'>
  & Pick<PropsRuntime<'sidebar'>, 'usePanelInfo'>
  & Pick<InjectFace<SidebarRootInjected>, 'selectPanel' | 'setPinned'>
  & { readonly unpinLabel: string; readonly unpinTooltip: string; readonly canUnpin: boolean }
  & PropsRenderFactories

/** Each panel row subscribes only to its own selection state. */
function PanelRow({
  id, label, wide, unpinLabel, unpinTooltip, canUnpin, usePanelInfo, selectPanel, setPinned, renderFactorySlot,
}: PanelRowProps) {
  const active = usePanelInfo(info => info.activePanelId === id)
  const trailing = useId()
  return (
    <div className={clsx(css.panelEntry, wide && css.panelEntryWide, active && css.panelEntryActive)}>
      <Tooltip label={label} delayMs={500} disabled={wide}>
        <button
          type="button"
          className={clsx(css.panelRow, active && css.panelActive)}
          aria-label={label}
          aria-describedby={trailing}
          aria-current={active ? 'page' : undefined}
          onClick={() => { selectPanel(id) }}
        >
          <span className={css.panelGlyph} aria-hidden="true">
            {renderFactorySlot('sidebar.panel.icon', { id, size: 20, active })}
          </span>
          {wide && (
            <span className={clsx(css.panelTitle, css.wide)}>
              {label}
            </span>
          )}
          <span id={trailing} className={css.panelTrailing}>{renderFactorySlot('sidebar.panel.trailing', { id, wide, active })}</span>
        </button>
      </Tooltip>
      {wide && canUnpin && <Tooltip label={unpinTooltip} side="bottom" align="end" delayMs={500} portal>
        <button type="button" className={css.panelUnpin} aria-label={unpinLabel} onClick={(event) => {
          const navigation = event.currentTarget.closest('nav')
          const more = navigation?.querySelector('button[aria-haspopup="menu"]')
          if (more instanceof HTMLButtonElement) focusWithoutRing(more)
          setPinned(id, false)
        }}>
          <IconPinFillRegular size={14} />
        </button>
      </Tooltip>}
    </div>
  )
}

type PanelMoreMenuProps =
  Pick<SidebarSectionOwnerProps, 'wide'>
  & Omit<SidebarPanelActionsOwnerProps, 'onDismiss'>
  & PropsRenderSlots<'sidebar.panellist.actions'>
  & PropsRenderFactories
  & { readonly label: string; readonly hasCustomActions: boolean }

/** The panel list's More launcher: shows all panels (Plugins, Automation, etc.) with their icons. */
function PanelMoreMenu({ wide, label, hasCustomActions, entries, onOpen, onPinnedChange, renderSlot, renderFactorySlot }: PanelMoreMenuProps) {
  const [open, setOpen] = useState(false)
  const onDismiss = useCallback((): void => { setOpen(false) }, [])
  return (
    <Menu open={open} onClose={onDismiss} portal autoFocus className={css.moreAnchor} listClassName={css.moreMenu}
      anchor={(
        <Tooltip label={label} delayMs={500} disabled={wide}>
          <button type="button" className={css.panelRow} aria-label={label} aria-haspopup="menu" aria-expanded={open}
            onClick={() => { setOpen(value => !value) }}>
            <span className={css.panelGlyph} aria-hidden="true">
              <svg width={wide ? 16 : 18} height={wide ? 16 : 18} viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <rect x="2.2" y="2.2" width="5.4" height="5.4" rx="1.4" stroke="currentColor" strokeWidth="1.4" />
                <rect x="10.4" y="2.2" width="5.4" height="5.4" rx="1.4" stroke="currentColor" strokeWidth="1.4" />
                <rect x="2.2" y="10.4" width="5.4" height="5.4" rx="1.4" stroke="currentColor" strokeWidth="1.4" />
                <path d="M13.1 10.2V16M10.2 13.1H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            </span>
            {wide && <span className={clsx(css.panelTitle, css.wide)}>{label}</span>}
          </button>
        </Tooltip>
      )}>
      {hasCustomActions ? (
        renderSlot('sidebar.panellist.actions', { entries, onOpen, onPinnedChange, onDismiss })
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: 4, minWidth: 200 }}>
          {entries.map(entry => (
            <button
              key={entry.id}
              type="button"
              role="menuitem"
              className={clsx(css.panelRow, entry.active && css.panelActive)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '7px 10px',
                borderRadius: 8,
                justifyContent: 'flex-start',
              }}
              onClick={() => {
                onOpen(entry.id)
                onDismiss()
              }}
            >
              <span className={css.panelGlyph} aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 18, height: 18 }}>
                {renderFactorySlot('sidebar.panel.icon', { id: entry.id, size: 18, active: Boolean(entry.active) })}
              </span>
              <span className={css.panelTitle} style={{ flex: 1, textAlign: 'left' }}>{entry.label}</span>
              {entry.active && (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0, opacity: 0.75 }}>
                  <path d="M3.5 8.5L6.5 11.5L12.5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </Menu>
  )
}

const ArrowLeftIcon = ({ size = 16, className }: { size?: number; className?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12.5 8H3.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7 4.5L3.5 8L7 11.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

const ArrowRightIcon = ({ size = 16, className }: { size?: number; className?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M3.5 8H12.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9 4.5L12.5 8L9 11.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

function getStoredSessionId(): string | undefined {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('dsh.sessions.current') : null
    if (!raw) return undefined
    const parsed = JSON.parse(raw) as { sessionId?: string }
    return parsed.sessionId
  } catch {
    return undefined
  }
}

/**
 * Render the sidebar column shell.
 * @param props - composed slot props (runtime share + injected callbacks, contract/slots.ts).
 * @returns the sidebar element tree.
 */
export function SidebarRoot({
  collapsed,
  width,
  startSession,
  toggleSidebar,
  selectPanel,
  setPinned,
  openSession,
  usePanels,
  useEntryPins,
  useEntryActions,
  useShortcuts,
  usePanelInfo,
  t,
  renderSlot,
  renderFactorySlot,
}: SidebarRootComponentProps) {
  const panels = usePanels(snapshot => snapshot)
  const unpinned = useEntryPins(ids => ids)
  const hasEntryActions = useEntryActions(registered => registered)
  const isSettings = usePanelInfo(info => info.activePanelId === ('settings' as never))
  const isChannels = usePanelInfo(info => info.activePanelId === ('channels' as never))
  const activePanelId = usePanelInfo(info => info.activePanelId)
  const openPanel = useCallback((id: string): void => {
    const panel = panels.find(candidate => candidate.id === id)
    if (panel !== undefined) selectPanel(panel.id)
  }, [panels, selectPanel])
  const shortcut = useShortcuts(rows => rows.find(row => row.id === 'sidebar.left.toggle'))
  const newShortcut = useShortcuts(rows => rows.find(row => row.id === 'session.new'))
  const toggleLabel = collapsed ? t('toggle.open') : t('toggle.collapse')

  type NavHistoryEntry = {
    readonly panelId: MainPanelId | null
    readonly sessionId?: string | undefined
  }

  // History navigation stack for Back and Forward buttons
  const [historyStack, setHistoryStack] = useState<readonly NavHistoryEntry[]>(() => [
    { panelId: activePanelId, sessionId: getStoredSessionId() },
  ])
  const [historyIndex, setHistoryIndex] = useState(0)
  const isNavigatingRef = useRef(false)
  const lastStateRef = useRef<NavHistoryEntry>({
    panelId: activePanelId,
    sessionId: getStoredSessionId(),
  })

  useEffect(() => {
    const currentSession = getStoredSessionId()
    const last = lastStateRef.current
    if (last.panelId === activePanelId && last.sessionId === currentSession) return

    if (isNavigatingRef.current) {
      isNavigatingRef.current = false
      lastStateRef.current = { panelId: activePanelId, sessionId: currentSession }
      return
    }

    lastStateRef.current = { panelId: activePanelId, sessionId: currentSession }
    setHistoryStack((prev) => {
      const nextStack = [...prev.slice(0, historyIndex + 1), { panelId: activePanelId, sessionId: currentSession }]
      return nextStack
    })
    setHistoryIndex(prev => prev + 1)
  }, [activePanelId, historyIndex])

  useEffect(() => {
    const checkSession = () => {
      const currentSession = getStoredSessionId()
      if (currentSession && currentSession !== lastStateRef.current.sessionId && activePanelId === null) {
        if (isNavigatingRef.current) {
          isNavigatingRef.current = false
          lastStateRef.current = { panelId: null, sessionId: currentSession }
          return
        }
        lastStateRef.current = { panelId: null, sessionId: currentSession }
        setHistoryStack((prev) => {
          const nextStack = [...prev.slice(0, historyIndex + 1), { panelId: null, sessionId: currentSession }]
          return nextStack
        })
        setHistoryIndex(prev => prev + 1)
      }
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'dsh.sessions.current') checkSession()
    }
    const onPointerUp = () => {
      window.setTimeout(checkSession, 80)
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('pointerup', onPointerUp)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pointerup', onPointerUp)
    }
  }, [activePanelId, historyIndex])

  const canGoBack = historyIndex > 0
  const canGoForward = historyIndex < historyStack.length - 1

  const handleBack = () => {
    if (!canGoBack) return
    const targetIndex = historyIndex - 1
    const target = historyStack[targetIndex]
    if (!target) return
    isNavigatingRef.current = true
    setHistoryIndex(targetIndex)
    lastStateRef.current = target
    if (target.panelId !== activePanelId) {
      selectPanel(target.panelId)
    }
    if (target.sessionId && target.sessionId !== getStoredSessionId()) {
      openSession?.(target.sessionId)
      try {
        localStorage.setItem('dsh.sessions.current', JSON.stringify({ sessionId: target.sessionId }))
      } catch {}
      window.dispatchEvent(new CustomEvent('dsh:navigate-session', { detail: { sessionId: target.sessionId } }))
    }
  }

  const handleForward = () => {
    if (!canGoForward) return
    const targetIndex = historyIndex + 1
    const target = historyStack[targetIndex]
    if (!target) return
    isNavigatingRef.current = true
    setHistoryIndex(targetIndex)
    lastStateRef.current = target
    if (target.panelId !== activePanelId) {
      selectPanel(target.panelId)
    }
    if (target.sessionId && target.sessionId !== getStoredSessionId()) {
      openSession?.(target.sessionId)
      try {
        localStorage.setItem('dsh.sessions.current', JSON.stringify({ sessionId: target.sessionId }))
      } catch {}
      window.dispatchEvent(new CustomEvent('dsh:navigate-session', { detail: { sessionId: target.sessionId } }))
    }
  }

  useEffect(() => {
    const onBack = () => { handleBack() }
    const onForward = () => { handleForward() }
    window.addEventListener('dsh:navigate-back', onBack)
    window.addEventListener('dsh:navigate-forward', onForward)
    return () => {
      window.removeEventListener('dsh:navigate-back', onBack)
      window.removeEventListener('dsh:navigate-forward', onForward)
    }
  }, [handleBack, handleForward])

  // Wide content stays mounted while the collapse animates (fading via
  // .collapsed .wide), unmounts at settle, and remounts right away on expand.
  const [settled, setSettled] = useState(collapsed)
  useEffect(() => {
    if (!collapsed) { setSettled(false); return }
    const timer = window.setTimeout(() => { setSettled(true) }, COLLAPSE_SETTLE_MS)
    return () => { window.clearTimeout(timer) }
  }, [collapsed])
  const windowsTitlebar = document.documentElement.hasAttribute('data-windows-titlebar')
  const wide = windowsTitlebar ? !collapsed : !collapsed || !settled
  // The Windows caption menus occupy the strip to the right of these controls
  // (that is what --dsh-windows-menu-start reserves), so a right-side bubble
  // lands under their text. Below the caption is the only clear side.
  const captionTooltipSide = windowsTitlebar ? 'bottom' : 'right'
  // Freeze the content at its expanded width while it fades out (collapsed
  // && wide): the sliding column then clips it instead of reflowing it. The
  // rail layout (.collapsed styles) only applies once the fade settles.
  const lastWideWidth = useRef(width)
  if (!collapsed) lastWideWidth.current = width

  // Rail-in only crossfades a live collapse: a refresh straight into the
  // collapsed state renders the rail statically (no delay-hidden icons).
  const everWide = useRef(!collapsed)
  if (!collapsed) everWide.current = true

  // Scrollbars in the column follow the pointer (.quietBars rebinds them
  // away): drawn while it is inside, and for SCROLLBAR_LINGER_MS after it
  // leaves. A pointer that returns within that window cancels the pending
  // hide rather than restarting from a hidden bar.
  const column = useRef<HTMLDivElement>(null)
  const [pointerInside, setPointerInside] = useState(false)
  const lingerTimer = useRef<number | undefined>(undefined)
  const armLinger = (): void => {
    if (lingerTimer.current !== undefined) return
    lingerTimer.current = window.setTimeout(() => {
      lingerTimer.current = undefined
      setPointerInside(false)
    }, SCROLLBAR_LINGER_MS)
  }
  const cancelLinger = (): void => {
    window.clearTimeout(lingerTimer.current)
    lingerTimer.current = undefined
  }
  // Leaving is decided by the column's BOX, not by DOM containment, and only
  // while the bars are drawn. ui-settings renders its full-viewport panel as a
  // fixed-position DESCENDANT of this column, so a pointer moved onto that
  // panel — or onto the conversation once it closes — fires no `pointerleave`
  // here, and the bars would stay drawn over a column nobody is pointing at.
  // The element's own leave stays as the one signal geometry cannot give: a
  // pointer that leaves the window emits no further moves.
  useEffect(() => {
    if (!pointerInside) return
    const onMove = (event: PointerEvent): void => {
      const rect = column.current?.getBoundingClientRect()
      /* v8 ignore next -- the listener only exists while the column is mounted and revealed. */
      if (rect === undefined) return
      const inside = event.clientX >= rect.left && event.clientX < rect.right
        && event.clientY >= rect.top && event.clientY < rect.bottom
      if (inside) cancelLinger()
      else armLinger()
    }
    document.addEventListener('pointermove', onMove)
    return () => {
      document.removeEventListener('pointermove', onMove)
      cancelLinger()
    }
  }, [pointerInside])

  const darwinDesktop = isDarwinDesktop()
  // Rail resting state is the whale mark; hovering swaps in the panel icon
  // (the expand affordance, figma sidebar-hover flow). Expanded it is a plain
  // panel icon.
  const toggle = (
    <Tooltip label={toggleLabel} shortcutKeys={shortcut?.keys} delayMs={500} side={captionTooltipSide}>
      <button
        type="button"
        className={clsx(css.iconButton, css.toggle)}
        aria-label={toggleLabel}
        aria-keyshortcuts={shortcut?.aria}
        onClick={() => { toggleSidebar() }}
      >
        <IconPanelLeftOutlineRegular className={css.panelIcon} size={wide || windowsTitlebar ? 16 : 18} />
        {!wide && renderSlot('sidebar.toggle.badge', {})}
      </button>
    </Tooltip>
  )

  return (
    <div
      ref={column}
      className={clsx(
        css.root, !wide && css.collapsed, !wide && everWide.current && css.railIn,
        collapsed && wide && css.fading, !pointerInside && css.quietBars,
      )}
      style={wide ? { width: collapsed ? lastWideWidth.current : width } : undefined}
      onPointerEnter={() => {
        cancelLinger()
        setPointerInside(true)
      }}
      onPointerLeave={() => { armLinger() }}
    >
      {/* macOS hiddenInset titlebar: the strip shares the row with the
          traffic lights and keeps the toggle at the sidebar's top-right. */}
      {darwinDesktop && <div className={css.topStrip} data-window-drag>{toggle}</div>}
      <div className={css.logoRow} data-window-drag>
        {/* Expanded, the brand doubles as a New Session shortcut — except on
            macOS, where it stays part of the logo row's window-drag surface
            (a button would subtract itself through the global no-drag rule);
            the collapsed rail's logo is the expand toggle below instead. */}
        {!darwinDesktop && toggle}
      </div>
      {/* History navigation buttons on Windows custom title bar */}
      {windowsTitlebar && wide && (
        <div className={css.navHistoryGroup}>
          <Tooltip label={t('nav.back')} delayMs={500} side={captionTooltipSide}>
            <button
              type="button"
              className={clsx(css.navButton, !canGoBack && css.navButtonDisabled)}
              disabled={!canGoBack}
              aria-label={t('nav.back')}
              onClick={handleBack}
            >
              <ArrowLeftIcon size={16} />
            </button>
          </Tooltip>
          <Tooltip label={t('nav.forward')} delayMs={500} side={captionTooltipSide}>
            <button
              type="button"
              className={clsx(css.navButton, !canGoForward && css.navButtonDisabled)}
              disabled={!canGoForward}
              aria-label={t('nav.forward')}
              onClick={handleForward}
            >
              <ArrowRightIcon size={16} />
            </button>
          </Tooltip>
        </div>
      )}

      {/* The label fades before the hover/focus shortcut, including on translucent backgrounds. */}
      {(!isSettings && (windowsTitlebar ? wide : true)) && (
        <Tooltip label={t('session.new.label')} shortcutKeys={newShortcut?.keys} delayMs={500} side={captionTooltipSide} disabled={wide}>
          <button
            type="button"
            className={css.newSession}
            aria-label={t('session.new.label')}
            aria-keyshortcuts={newShortcut?.aria}
            onClick={() => {
              if (activePanelId !== null) {
                selectPanel(null)
              }
              startSession()
            }}
          >
            <span className={css.newSessionLabelMask}><span className={css.newSessionContent}>
              {<IconNewChatOutlineRegular size={20} />}
              {wide && <span className={clsx(css.newSessionLabel, css.wide)}>{t('session.new')}</span>}
            </span></span>
            {wide && newShortcut !== undefined && newShortcut.keys.length > 0 && <span className={css.newSessionShortcut} aria-hidden="true">
              <ShortcutKeys keys={newShortcut.keys} />
            </span>}
          </button>
        </Tooltip>
      )}

      {isSettings ? (
        <div className={css.settingsView}>
          {renderSlot('sidebar.settings', {
            wide,
            inSettings: true,
            onBack: () => { selectPanel(null) },
            onOpenSettings: () => { selectPanel('settings' as never) },
            onOpenChannels: () => {
              if (isChannels) {
                selectPanel(null)
              } else {
                selectPanel('channels' as never)
              }
            },
            channelsActive: isChannels,
          })}
          <div style={{ display: 'none' }} aria-hidden="true">
            {renderSlot('sidebar.search', {
              wide: false,
              expandSidebar: () => {},
            })}
          </div>
        </div>
      ) : (
        <>
          {renderSlot('sidebar.search', {
            wide,
            expandSidebar: () => { if (collapsed) toggleSidebar() },
          })}

          {panels.length > 0 && (
            <nav className={css.panelList} aria-label={t('panels.label')}>
              {panels.filter(({ id }) => id === FIXED_PANEL_ID || !hasEntryActions || !unpinned.includes(id)).map(({ id, label }) => (
                <PanelRow
                  key={id}
                  id={id}
                  label={label}
                  wide={wide}
                  unpinLabel={t('panels.unpin', { name: label })}
                  unpinTooltip={t('panels.unpinTooltip')}
                  canUnpin={hasEntryActions && id !== FIXED_PANEL_ID}
                  setPinned={setPinned}
                  usePanelInfo={usePanelInfo}
                  selectPanel={selectPanel}
                  renderFactorySlot={renderFactorySlot}
                />
              ))}
              <PanelMoreMenu
                wide={wide}
                label={t('panels.more')}
                hasCustomActions={hasEntryActions}
                entries={panels.map(({ id, label }) => ({ id, label, pinned: !unpinned.includes(id), active: id === activePanelId }))}
                onOpen={openPanel}
                onPinnedChange={setPinned}
                renderSlot={renderSlot}
                renderFactorySlot={renderFactorySlot}
              />
            </nav>
          )}

          {/* The browsing region fills the column between the controls and the
              foot in both states; its rail icon column rides the same slot. */}
          <div className={css.regionArea}>
            {renderSlot('sidebar.workspaces', {
              wide,
              expandSidebar: () => { if (collapsed) toggleSidebar() },
            })}
          </div>

          {/* Footer actions stack above Settings in both sidebar widths. */}
          <div className={css.footArea}>
            <div className={css.footerActions}>
              {renderSlot('sidebar.footer.action', { wide })}
            </div>
            <div className={css.settingsArea}>
              {renderSlot('sidebar.settings', {
                wide,
                inSettings: false,
                onOpenSettings: () => { selectPanel('settings' as never) },
                onOpenChannels: () => {
                  if (isChannels) {
                    selectPanel(null)
                  } else {
                    selectPanel('channels' as never)
                  }
                },
                channelsActive: isChannels,
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
