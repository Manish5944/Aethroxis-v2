/** `sidebar` namespace dictionaries for shell controls and global panels. */

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'panels.unpinTooltip': '从左侧栏取消固定',
  'panels.unpin': '从侧边栏取消固定{name}',
  'session.new': '新任务',
  'session.new.label': '新建任务',
  'toggle.open': '打开侧边栏',
  'toggle.collapse': '收起侧边栏',
  'panels.label': '全局面板',
  'panels.more': '更多',
  'nav.back': '后退',
  'nav.forward': '前进',
  'nav.previousSidebarItem': '上一个侧边栏项目',
  'nav.nextSidebarItem': '下一个侧边栏项目',
} satisfies Record<string, string>

/** The sidebar namespace key union. */
export type SidebarKey = keyof typeof zh

/** English dictionary, checked complete against the zh key set. */
export const en = {
  'panels.unpinTooltip': 'Unpin from left sidebar',
  'panels.unpin': 'Unpin {name} from sidebar',
  'session.new': 'New task',
  'session.new.label': 'New task',
  'toggle.open': 'Open sidebar',
  'toggle.collapse': 'Collapse sidebar',
  'panels.label': 'Global panels',
  'panels.more': 'More',
  'nav.back': 'Back',
  'nav.forward': 'Forward',
  'nav.previousSidebarItem': 'Previous Sidebar Item',
  'nav.nextSidebarItem': 'Next Sidebar Item',
} satisfies Record<SidebarKey, string>
