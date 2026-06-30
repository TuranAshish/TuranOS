import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'

type Phase = 'boot' | 'login' | 'desktop'
type Theme = 'dark' | 'light'
type Wallpaper = 'aurora' | 'midnight' | 'sunrise' | 'mesh'
type AppId = 'welcome' | 'files' | 'browser' | 'terminal' | 'editor' | 'calculator' | 'tasks' | 'memory' | 'notes' | 'settings'
type ProcessStatus = 'running' | 'sleeping'

type IconName =
  | 'logo' | 'grid' | 'folder' | 'terminal' | 'file' | 'calculator' | 'activity'
  | 'memory' | 'notes' | 'settings' | 'search' | 'power' | 'lock' | 'sun'
  | 'moon' | 'wifi' | 'volume' | 'battery' | 'close' | 'minimize' | 'maximize'
  | 'chevron' | 'plus' | 'trash' | 'save' | 'refresh' | 'user' | 'info'
  | 'browser' | 'back' | 'forward' | 'home' | 'star' | 'external' | 'history'

interface AppDefinition {
  id: AppId
  name: string
  description: string
  icon: IconName
  memory: number
  width: number
  height: number
}

interface OSWindow {
  id: number
  appId: AppId
  title: string
  x: number
  y: number
  width: number
  height: number
  minimized: boolean
  maximized: boolean
  z: number
}

interface Process {
  pid: number
  appId?: AppId
  name: string
  status: ProcessStatus
  memory: number
  cpu: number
  startedAt: number
  system?: boolean
}

interface FSNode {
  id: string
  name: string
  type: 'file' | 'folder'
  parentId: string | null
  content?: string
  createdAt: number
  modifiedAt: number
}

interface NotificationItem {
  id: number
  title: string
  message: string
}

interface BrowserTab {
  id: number
  title: string
  url: string
  history: string[]
  historyIndex: number
  reloadKey: number
  loading: boolean
}

interface BrowserBookmark {
  id: string
  title: string
  url: string
}

interface BrowserVisit {
  id: number
  title: string
  url: string
  visitedAt: number
}

const TOTAL_MEMORY = 1024
const ROOT_ID = 'root'
const HOME_ID = 'home'
const DOCUMENTS_ID = 'documents'
const BROWSER_HOME = 'turan://home'

const apps: AppDefinition[] = [
  { id: 'welcome', name: 'About TuranOS', description: 'System overview and shortcuts', icon: 'logo', memory: 42, width: 760, height: 540 },
  { id: 'files', name: 'Files', description: 'Browse the virtual file system', icon: 'folder', memory: 64, width: 840, height: 560 },
  { id: 'browser', name: 'Turan Browser', description: 'Browse, search, bookmark, and manage tabs', icon: 'browser', memory: 138, width: 1040, height: 680 },
  { id: 'terminal', name: 'Terminal', description: 'Run TuranOS shell commands', icon: 'terminal', memory: 38, width: 760, height: 500 },
  { id: 'editor', name: 'Text Editor', description: 'Create and edit text files', icon: 'file', memory: 52, width: 780, height: 570 },
  { id: 'calculator', name: 'Calculator', description: 'Standard and scientific calculator', icon: 'calculator', memory: 28, width: 390, height: 590 },
  { id: 'tasks', name: 'Task Manager', description: 'Inspect processes and CPU activity', icon: 'activity', memory: 72, width: 860, height: 560 },
  { id: 'memory', name: 'Memory Lab', description: 'Visualize simulated memory allocation', icon: 'memory', memory: 58, width: 800, height: 540 },
  { id: 'notes', name: 'Notes', description: 'Persistent quick notes', icon: 'notes', memory: 35, width: 620, height: 520 },
  { id: 'settings', name: 'Settings', description: 'Personalize your TuranOS desktop', icon: 'settings', memory: 44, width: 760, height: 560 },
]

const defaultFS = (): FSNode[] => {
  const now = Date.now()
  return [
    { id: ROOT_ID, name: 'TuranOS', type: 'folder', parentId: null, createdAt: now, modifiedAt: now },
    { id: HOME_ID, name: 'Home', type: 'folder', parentId: ROOT_ID, createdAt: now, modifiedAt: now },
    { id: DOCUMENTS_ID, name: 'Documents', type: 'folder', parentId: HOME_ID, createdAt: now, modifiedAt: now },
    { id: 'projects', name: 'Projects', type: 'folder', parentId: HOME_ID, createdAt: now, modifiedAt: now },
    { id: 'downloads', name: 'Downloads', type: 'folder', parentId: HOME_ID, createdAt: now, modifiedAt: now },
    {
      id: 'welcome-file', name: 'Welcome.txt', type: 'file', parentId: DOCUMENTS_ID,
      content: 'Welcome to TuranOS!\n\nTuranOS is a browser-based operating system simulator built with React and TypeScript.\n\nOpen Terminal and type “help” to explore the shell.',
      createdAt: now, modifiedAt: now,
    },
    {
      id: 'project-file', name: 'TuranOS.md', type: 'file', parentId: 'projects',
      content: '# TuranOS\n\nA learning project covering process management, memory allocation, a virtual file system, terminal parsing, desktop windows, and browser persistence.',
      createdAt: now, modifiedAt: now,
    },
    {
      id: 'ideas-file', name: 'Ideas.txt', type: 'file', parentId: 'projects',
      content: '- Add Round Robin scheduling\n- Add file permissions\n- Add Web Worker processes\n- Add user accounts\n- Add a package manager simulator',
      createdAt: now, modifiedAt: now,
    },
  ]
}

const initialProcesses = (): Process[] => [
  { pid: 1, name: 'turan-kernel', status: 'running', memory: 96, cpu: 1.8, startedAt: Date.now(), system: true },
  { pid: 2, name: 'window-server', status: 'running', memory: 72, cpu: 1.1, startedAt: Date.now(), system: true },
  { pid: 3, name: 'filesystem-daemon', status: 'sleeping', memory: 48, cpu: 0.3, startedAt: Date.now(), system: true },
  { pid: 4, name: 'network-service', status: 'sleeping', memory: 36, cpu: 0.2, startedAt: Date.now(), system: true },
]

const iconPaths: Record<IconName, ReactNode> = {
  logo: <><path d="M5 6h14v4h-5v9h-4v-9H5z"/><path d="M7 3h10"/></>,
  grid: <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,
  folder: <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/>,
  terminal: <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 9 3 3-3 3M13 15h4"/></>,
  file: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h5"/></>,
  calculator: <><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M8 7h8M8 11h1M12 11h1M16 11h1M8 15h1M12 15h1M16 15h1M8 18h5M16 18h1"/></>,
  activity: <><path d="M3 12h4l2-6 4 12 2-6h6"/><rect x="3" y="3" width="18" height="18" rx="4"/></>,
  memory: <><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></>,
  notes: <><path d="M5 3h14v18H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1z"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  power: <><path d="M12 2v10"/><path d="M6.3 5.3a8 8 0 1 0 11.4 0"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></>,
  moon: <path d="M20.5 14.3A8.5 8.5 0 0 1 9.7 3.5 8.5 8.5 0 1 0 20.5 14.3z"/>,
  wifi: <><path d="M3 9a14 14 0 0 1 18 0M6 12.5a9 9 0 0 1 12 0M9.5 16a4 4 0 0 1 5 0"/><circle cx="12" cy="19" r="1"/></>,
  volume: <><path d="M5 10v4h3l4 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></>,
  battery: <><rect x="3" y="7" width="17" height="10" rx="2"/><path d="M22 10v4M6 10h9v4H6z"/></>,
  close: <path d="m7 7 10 10M17 7 7 17"/>,
  minimize: <path d="M6 16h12"/>,
  maximize: <rect x="6" y="6" width="12" height="12" rx="1"/>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  plus: <path d="M12 5v14M5 12h14"/>,
  trash: <><path d="M4 7h16M9 3h6l1 4H8zM7 7l1 14h8l1-14M10 11v6M14 11v6"/></>,
  save: <><path d="M5 3h12l2 2v16H5z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/></>,
  refresh: <><path d="M20 7v5h-5"/><path d="M19 12a7 7 0 1 0-2 5"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>,
  browser: <><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
  back: <path d="m15 18-6-6 6-6"/>,
  forward: <path d="m9 18 6-6-6-6"/>,
  home: <><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>,
  external: <><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6H5V6h6"/></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></>,
}

function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {iconPaths[name]}
    </svg>
  )
}

function loadStored<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function App() {
  const [phase, setPhase] = useState<Phase>('boot')
  const [theme, setTheme] = useState<Theme>(() => loadStored('turanos-theme', 'dark'))
  const [wallpaper, setWallpaper] = useState<Wallpaper>(() => loadStored('turanos-wallpaper', 'aurora'))
  const [accent, setAccent] = useState(() => loadStored('turanos-accent', '#8b5cf6'))
  const [windows, setWindows] = useState<OSWindow[]>([])
  const [processes, setProcesses] = useState<Process[]>(initialProcesses)
  const [fsNodes, setFsNodes] = useState<FSNode[]>(() => loadStored('turanos-files', defaultFS()))
  const [notes, setNotes] = useState(() => loadStored('turanos-notes', 'Welcome to TuranOS Notes.\n\nEverything written here is saved automatically in your browser.'))
  const [startOpen, setStartOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [editorFileId, setEditorFileId] = useState<string | null>('welcome-file')
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [clock, setClock] = useState(new Date())
  const [nextPid, setNextPid] = useState(100)
  const [nextWindowId, setNextWindowId] = useState(1)
  const zRef = useRef(10)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.setProperty('--accent', accent)
    localStorage.setItem('turanos-theme', JSON.stringify(theme))
    localStorage.setItem('turanos-wallpaper', JSON.stringify(wallpaper))
    localStorage.setItem('turanos-accent', JSON.stringify(accent))
  }, [theme, wallpaper, accent])

  useEffect(() => { localStorage.setItem('turanos-files', JSON.stringify(fsNodes)) }, [fsNodes])
  useEffect(() => { localStorage.setItem('turanos-notes', JSON.stringify(notes)) }, [notes])

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000)
    const cpuTimer = window.setInterval(() => {
      setProcesses(current => current.map(process => ({
        ...process,
        cpu: Number(Math.max(0.1, Math.min(process.system ? 7 : 19, process.cpu + (Math.random() - 0.5) * 2.2)).toFixed(1)),
      })))
    }, 1800)
    return () => { window.clearInterval(timer); window.clearInterval(cpuTimer) }
  }, [])

  useEffect(() => {
    if (phase === 'desktop' && windows.length === 0) {
      const timer = window.setTimeout(() => openApp('welcome'), 450)
      return () => window.clearTimeout(timer)
    }
  }, [phase])

  const usedMemory = useMemo(() => processes.reduce((sum, process) => sum + process.memory, 0), [processes])

  const notify = (title: string, message: string) => {
    const id = Date.now() + Math.random()
    setNotifications(current => [...current.slice(-2), { id, title, message }])
    window.setTimeout(() => setNotifications(current => current.filter(item => item.id !== id)), 4200)
  }

  const focusWindow = (id: number) => {
    zRef.current += 1
    setWindows(current => current.map(windowItem => windowItem.id === id ? { ...windowItem, z: zRef.current, minimized: false } : windowItem))
  }

  const openApp = (appId: AppId) => {
    const app = apps.find(item => item.id === appId)!
    const existing = windows.find(item => item.appId === appId)
    if (existing) {
      focusWindow(existing.id)
      setStartOpen(false)
      return
    }
    if (usedMemory + app.memory > TOTAL_MEMORY) {
      notify('Not enough memory', `${app.name} needs ${app.memory} MB. Close another application first.`)
      return
    }
    zRef.current += 1
    const offset = windows.length % 7
    const viewportWidth = Math.max(420, window.innerWidth)
    const viewportHeight = Math.max(520, window.innerHeight)
    const width = Math.min(app.width, viewportWidth - 30)
    const height = Math.min(app.height, viewportHeight - 85)
    const x = Math.max(10, Math.min(90 + offset * 28, viewportWidth - width - 12))
    const y = Math.max(10, Math.min(52 + offset * 24, viewportHeight - height - 62))
    const windowId = nextWindowId
    const pid = nextPid
    setNextWindowId(id => id + 1)
    setNextPid(id => id + 1)
    setWindows(current => [...current, { id: windowId, appId, title: app.name, x, y, width, height, minimized: false, maximized: false, z: zRef.current }])
    setProcesses(current => [...current, { pid, appId, name: app.name.toLowerCase().replaceAll(' ', '-'), status: 'running', memory: app.memory, cpu: Number((1 + Math.random() * 5).toFixed(1)), startedAt: Date.now() }])
    setStartOpen(false)
  }

  const closeWindow = (id: number) => {
    const target = windows.find(item => item.id === id)
    if (!target) return
    setWindows(current => current.filter(item => item.id !== id))
    setProcesses(current => current.filter(process => process.appId !== target.appId))
  }

  const killProcess = (pid: number) => {
    const target = processes.find(process => process.pid === pid)
    if (!target || target.system) {
      notify('Protected process', 'System services cannot be terminated from this simulator.')
      return false
    }
    setProcesses(current => current.filter(process => process.pid !== pid))
    setWindows(current => current.filter(windowItem => windowItem.appId !== target.appId))
    notify('Process terminated', `${target.name} was stopped.`)
    return true
  }

  const toggleMinimize = (id: number) => setWindows(current => current.map(item => item.id === id ? { ...item, minimized: !item.minimized } : item))
  const toggleMaximize = (id: number) => setWindows(current => current.map(item => item.id === id ? { ...item, maximized: !item.maximized, minimized: false } : item))
  const updateWindowPosition = (id: number, x: number, y: number) => setWindows(current => current.map(item => item.id === id ? { ...item, x, y } : item))

  const openFile = (id: string) => {
    const node = fsNodes.find(item => item.id === id)
    if (!node || node.type !== 'file') return
    setEditorFileId(id)
    openApp('editor')
  }

  const saveFile = (id: string | null, name: string, content: string) => {
    const now = Date.now()
    if (id) {
      setFsNodes(current => current.map(node => node.id === id ? { ...node, content, modifiedAt: now } : node))
      notify('File saved', name)
      return id
    }
    const createdId = `file-${now}`
    setFsNodes(current => [...current, { id: createdId, name: name || 'Untitled.txt', type: 'file', parentId: DOCUMENTS_ID, content, createdAt: now, modifiedAt: now }])
    setEditorFileId(createdId)
    notify('File created', name || 'Untitled.txt')
    return createdId
  }

  const createNode = (parentId: string, type: 'file' | 'folder', name: string) => {
    const cleanName = name.trim()
    if (!cleanName) return null
    const duplicate = fsNodes.some(node => node.parentId === parentId && node.name.toLowerCase() === cleanName.toLowerCase())
    if (duplicate) {
      notify('Name already exists', `“${cleanName}” already exists in this folder.`)
      return null
    }
    const now = Date.now()
    const node: FSNode = { id: `${type}-${now}-${Math.random().toString(36).slice(2, 6)}`, name: cleanName, type, parentId, content: type === 'file' ? '' : undefined, createdAt: now, modifiedAt: now }
    setFsNodes(current => [...current, node])
    return node
  }

  const deleteNode = (id: string) => {
    if ([ROOT_ID, HOME_ID, DOCUMENTS_ID].includes(id)) {
      notify('Protected item', 'This system folder cannot be deleted.')
      return
    }
    const descendants = new Set<string>([id])
    let changed = true
    while (changed) {
      changed = false
      fsNodes.forEach(node => {
        if (node.parentId && descendants.has(node.parentId) && !descendants.has(node.id)) {
          descendants.add(node.id)
          changed = true
        }
      })
    }
    setFsNodes(current => current.filter(node => !descendants.has(node.id)))
    if (editorFileId && descendants.has(editorFileId)) setEditorFileId(null)
  }

  const getPath = (id: string) => {
    const parts: string[] = []
    let current = fsNodes.find(node => node.id === id)
    while (current) {
      if (current.id !== ROOT_ID) parts.unshift(current.name)
      current = current.parentId ? fsNodes.find(node => node.id === current!.parentId) : undefined
    }
    return '/' + parts.join('/')
  }

  const reboot = () => {
    setStartOpen(false)
    setQuickOpen(false)
    setWindows([])
    setProcesses(initialProcesses())
    setPhase('boot')
  }

  const resetSystem = () => {
    localStorage.removeItem('turanos-files')
    localStorage.removeItem('turanos-notes')
    setFsNodes(defaultFS())
    setNotes('Welcome to TuranOS Notes.\n\nEverything written here is saved automatically in your browser.')
    notify('TuranOS reset', 'Files and notes were restored to their defaults.')
  }

  const renderApp = (appId: AppId) => {
    switch (appId) {
      case 'welcome': return <WelcomeApp openApp={openApp} usedMemory={usedMemory} />
      case 'files': return <FilesApp fsNodes={fsNodes} createNode={createNode} deleteNode={deleteNode} openFile={openFile} getPath={getPath} />
      case 'browser': return <BrowserApp notify={notify} />
      case 'terminal': return <TerminalApp fsNodes={fsNodes} setFsNodes={setFsNodes} processes={processes} killProcess={killProcess} openApp={openApp} getPath={getPath} theme={theme} setTheme={setTheme} reboot={reboot} notify={notify} />
      case 'editor': return <EditorApp fsNodes={fsNodes} fileId={editorFileId} setFileId={setEditorFileId} saveFile={saveFile} />
      case 'calculator': return <CalculatorApp />
      case 'tasks': return <TaskManagerApp processes={processes} killProcess={killProcess} usedMemory={usedMemory} />
      case 'memory': return <MemoryApp processes={processes} usedMemory={usedMemory} />
      case 'notes': return <NotesApp notes={notes} setNotes={setNotes} />
      case 'settings': return <SettingsApp theme={theme} setTheme={setTheme} wallpaper={wallpaper} setWallpaper={setWallpaper} accent={accent} setAccent={setAccent} resetSystem={resetSystem} />
    }
  }

  if (phase === 'boot') return <BootScreen onComplete={() => setPhase('login')} />
  if (phase === 'login') return <LoginScreen clock={clock} onLogin={() => setPhase('desktop')} />

  return (
    <main className={`os-shell wallpaper-${wallpaper}`} onPointerDown={() => { if (startOpen) setStartOpen(false); if (quickOpen) setQuickOpen(false) }}>
      <div className="desktop-glow" />
      <DesktopIcons openApp={openApp} />

      <section className="window-layer">
        {windows.map(windowItem => (
          <WindowFrame
            key={windowItem.id}
            windowItem={windowItem}
            onFocus={focusWindow}
            onClose={closeWindow}
            onMinimize={toggleMinimize}
            onMaximize={toggleMaximize}
            onMove={updateWindowPosition}
          >
            {renderApp(windowItem.appId)}
          </WindowFrame>
        ))}
      </section>

      {startOpen && (
        <StartMenu
          search={search}
          setSearch={setSearch}
          openApp={openApp}
          onLock={() => { setPhase('login'); setStartOpen(false) }}
          onRestart={reboot}
          onClose={() => setStartOpen(false)}
        />
      )}

      {quickOpen && (
        <QuickPanel
          theme={theme}
          setTheme={setTheme}
          usedMemory={usedMemory}
          onOpenSettings={() => openApp('settings')}
          onClose={() => setQuickOpen(false)}
        />
      )}

      <Taskbar
        clock={clock}
        windows={windows}
        startOpen={startOpen}
        onToggleStart={(event) => { event.stopPropagation(); setStartOpen(value => !value); setQuickOpen(false) }}
        onToggleQuick={(event) => { event.stopPropagation(); setQuickOpen(value => !value); setStartOpen(false) }}
        onWindowClick={(windowItem) => windowItem.minimized ? focusWindow(windowItem.id) : windowItem.z === Math.max(...windows.map(item => item.z)) ? toggleMinimize(windowItem.id) : focusWindow(windowItem.id)}
        openApp={openApp}
      />

      <div className="notification-stack" aria-live="polite">
        {notifications.map(item => (
          <div className="notification" key={item.id}>
            <div className="notification-icon"><Icon name="logo" size={18} /></div>
            <div><strong>{item.title}</strong><p>{item.message}</p></div>
          </div>
        ))}
      </div>
    </main>
  )
}

function BootScreen({ onComplete }: { onComplete: () => void }) {
  const messages = [
    'Initializing virtual CPU',
    'Allocating 1024 MB system memory',
    'Mounting TuranFS at /',
    'Starting process scheduler',
    'Starting window server',
    'Loading desktop environment',
  ]
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (step >= messages.length) {
      const done = window.setTimeout(onComplete, 700)
      return () => window.clearTimeout(done)
    }
    const timer = window.setTimeout(() => setStep(value => value + 1), step === 0 ? 550 : 360)
    return () => window.clearTimeout(timer)
  }, [step, onComplete])

  return (
    <main className="boot-screen">
      <div className="boot-brand"><div className="brand-mark large"><Icon name="logo" size={42} /></div><h1>TuranOS</h1><p>Browser Operating System Simulator</p></div>
      <div className="boot-console">
        {messages.slice(0, step).map(message => <div key={message}><span>[ OK ]</span> {message}</div>)}
        {step < messages.length && <div className="boot-active"><i /> {messages[step]}</div>}
      </div>
      <div className="boot-progress"><span style={{ width: `${Math.min(100, (step / messages.length) * 100)}%` }} /></div>
      <button className="text-button boot-skip" onClick={onComplete}>Skip boot</button>
    </main>
  )
}

function LoginScreen({ clock, onLogin }: { clock: Date; onLogin: () => void }) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Enter') onLogin() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onLogin])

  return (
    <main className="login-screen" onDoubleClick={onLogin}>
      <div className="login-orb orb-one" /><div className="login-orb orb-two" />
      <div className="login-time">
        <strong>{clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong>
        <span>{clock.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</span>
      </div>
      <section className="login-card">
        <div className="avatar"><Icon name="user" size={38} /></div>
        <h1>Ashish</h1>
        <p>Local TuranOS account</p>
        <button className="primary-button login-button" onClick={onLogin}>Enter TuranOS <Icon name="chevron" size={18} /></button>
      </section>
      <div className="login-hint">Double-click anywhere or press Enter</div>
    </main>
  )
}

function DesktopIcons({ openApp }: { openApp: (id: AppId) => void }) {
  const desktopApps: AppId[] = ['files', 'browser', 'terminal', 'editor', 'tasks', 'settings']
  return (
    <div className="desktop-icons">
      {desktopApps.map(appId => {
        const app = apps.find(item => item.id === appId)!
        return (
          <button key={app.id} className="desktop-icon" onDoubleClick={() => openApp(app.id)} onClick={(event) => event.currentTarget.focus()}>
            <span className={`app-icon icon-${app.id}`}><Icon name={app.icon} size={25} /></span>
            <span>{app.name}</span>
          </button>
        )
      })}
    </div>
  )
}

function WindowFrame({ windowItem, onFocus, onClose, onMinimize, onMaximize, onMove, children }: {
  windowItem: OSWindow
  onFocus: (id: number) => void
  onClose: (id: number) => void
  onMinimize: (id: number) => void
  onMaximize: (id: number) => void
  onMove: (id: number, x: number, y: number) => void
  children: ReactNode
}) {
  const app = apps.find(item => item.id === windowItem.appId)!
  const handleDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (windowItem.maximized || (event.target as HTMLElement).closest('.window-controls')) return
    event.preventDefault()
    onFocus(windowItem.id)
    const startX = event.clientX
    const startY = event.clientY
    const originX = windowItem.x
    const originY = windowItem.y
    const onPointerMove = (moveEvent: PointerEvent) => {
      const nextX = Math.max(0, Math.min(window.innerWidth - 160, originX + moveEvent.clientX - startX))
      const nextY = Math.max(0, Math.min(window.innerHeight - 95, originY + moveEvent.clientY - startY))
      onMove(windowItem.id, nextX, nextY)
    }
    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }

  const style: CSSProperties = windowItem.maximized ? { zIndex: windowItem.z } : {
    left: windowItem.x, top: windowItem.y, width: windowItem.width, height: windowItem.height, zIndex: windowItem.z,
  }

  return (
    <article
      className={`os-window ${windowItem.minimized ? 'is-minimized' : ''} ${windowItem.maximized ? 'is-maximized' : ''}`}
      style={style}
      onPointerDown={() => onFocus(windowItem.id)}
    >
      <header className="window-titlebar" onPointerDown={handleDrag} onDoubleClick={() => onMaximize(windowItem.id)}>
        <div className={`mini-app-icon icon-${app.id}`}><Icon name={app.icon} size={15} /></div>
        <strong>{windowItem.title}</strong>
        <div className="window-controls">
          <button aria-label="Minimize" onClick={(event) => { event.stopPropagation(); onMinimize(windowItem.id) }}><Icon name="minimize" size={15} /></button>
          <button aria-label="Maximize" onClick={(event) => { event.stopPropagation(); onMaximize(windowItem.id) }}><Icon name="maximize" size={13} /></button>
          <button className="close-control" aria-label="Close" onClick={(event) => { event.stopPropagation(); onClose(windowItem.id) }}><Icon name="close" size={15} /></button>
        </div>
      </header>
      <div className="window-content">{children}</div>
    </article>
  )
}

function Taskbar({ clock, windows, startOpen, onToggleStart, onToggleQuick, onWindowClick, openApp }: {
  clock: Date
  windows: OSWindow[]
  startOpen: boolean
  onToggleStart: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onToggleQuick: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onWindowClick: (windowItem: OSWindow) => void
  openApp: (id: AppId) => void
}) {
  const pinned: AppId[] = ['files', 'browser', 'terminal', 'calculator']
  return (
    <footer className="taskbar" onPointerDown={event => event.stopPropagation()}>
      <div className="taskbar-left">
        <button className={`taskbar-button start-button ${startOpen ? 'active' : ''}`} onPointerDown={onToggleStart} aria-label="Open start menu"><Icon name="grid" size={20} /></button>
        <button className="taskbar-button task-search" onClick={() => openApp('files')}><Icon name="search" size={18} /><span>Search TuranOS</span></button>
        <div className="task-divider" />
        {pinned.map(appId => {
          const app = apps.find(item => item.id === appId)!
          const running = windows.some(item => item.appId === appId)
          return <button key={appId} className={`taskbar-button task-app ${running ? 'running' : ''}`} onClick={() => openApp(appId)} title={app.name}><Icon name={app.icon} size={20} /></button>
        })}
        {windows.filter(windowItem => !pinned.includes(windowItem.appId)).map(windowItem => {
          const app = apps.find(item => item.id === windowItem.appId)!
          return <button key={windowItem.id} className={`taskbar-button task-app running ${windowItem.minimized ? 'dimmed' : ''}`} onClick={() => onWindowClick(windowItem)} title={app.name}><Icon name={app.icon} size={20} /></button>
        })}
      </div>
      <button className="system-tray" onPointerDown={onToggleQuick}>
        <span className="tray-icons"><Icon name="wifi" size={15} /><Icon name="volume" size={15} /><Icon name="battery" size={17} /></span>
        <span className="tray-time"><strong>{clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong><small>{clock.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' })}</small></span>
      </button>
    </footer>
  )
}

function StartMenu({ search, setSearch, openApp, onLock, onRestart, onClose }: {
  search: string
  setSearch: (value: string) => void
  openApp: (id: AppId) => void
  onLock: () => void
  onRestart: () => void
  onClose: () => void
}) {
  const filtered = apps.filter(app => `${app.name} ${app.description}`.toLowerCase().includes(search.toLowerCase()))
  return (
    <aside className="start-menu" onPointerDown={event => event.stopPropagation()}>
      <div className="start-search"><Icon name="search" size={18} /><input autoFocus value={search} onChange={event => setSearch(event.target.value)} placeholder="Search apps and files" /><button onClick={onClose}><Icon name="close" size={15} /></button></div>
      <div className="start-header"><strong>{search ? 'Search results' : 'Pinned apps'}</strong><span>{filtered.length} apps</span></div>
      <div className="start-app-grid">
        {filtered.map(app => (
          <button key={app.id} onClick={() => openApp(app.id)}>
            <span className={`app-icon icon-${app.id}`}><Icon name={app.icon} size={23} /></span>
            <span><strong>{app.name}</strong><small>{app.description}</small></span>
          </button>
        ))}
      </div>
      {filtered.length === 0 && <div className="empty-state"><Icon name="search" size={30} /><strong>No apps found</strong><span>Try another search term.</span></div>}
      <footer className="start-footer">
        <div className="start-user"><div className="avatar small"><Icon name="user" size={19} /></div><span><strong>Ashish</strong><small>Local account</small></span></div>
        <div className="start-actions"><button title="Lock" onClick={onLock}><Icon name="lock" size={18} /></button><button title="Restart" onClick={onRestart}><Icon name="power" size={18} /></button></div>
      </footer>
    </aside>
  )
}

function QuickPanel({ theme, setTheme, usedMemory, onOpenSettings, onClose }: {
  theme: Theme
  setTheme: (theme: Theme) => void
  usedMemory: number
  onOpenSettings: () => void
  onClose: () => void
}) {
  return (
    <aside className="quick-panel" onPointerDown={event => event.stopPropagation()}>
      <header><strong>Quick settings</strong><button onClick={onClose}><Icon name="close" size={16} /></button></header>
      <div className="quick-toggles">
        <button className="active"><Icon name="wifi" size={20} /><span>Wi-Fi<small>TuranNet</small></span></button>
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="active"><Icon name={theme === 'dark' ? 'moon' : 'sun'} size={20} /><span>{theme === 'dark' ? 'Dark mode' : 'Light mode'}<small>Appearance</small></span></button>
      </div>
      <div className="quick-meter"><span><strong>Memory</strong><small>{usedMemory} MB of {TOTAL_MEMORY} MB</small></span><div><i style={{ width: `${Math.min(100, usedMemory / TOTAL_MEMORY * 100)}%` }} /></div></div>
      <button className="settings-link" onClick={onOpenSettings}><Icon name="settings" size={18} /> All settings <Icon name="chevron" size={15} /></button>
    </aside>
  )
}

function WelcomeApp({ openApp, usedMemory }: { openApp: (id: AppId) => void; usedMemory: number }) {
  const features: { app: AppId; title: string; text: string; icon: IconName }[] = [
    { app: 'browser', title: 'Turan Browser', text: 'Browse websites with tabs, bookmarks, and search.', icon: 'browser' },
    { app: 'terminal', title: 'Command shell', text: 'Use Linux-inspired commands and manage files.', icon: 'terminal' },
    { app: 'tasks', title: 'Process manager', text: 'Inspect simulated CPU, memory, PIDs, and tasks.', icon: 'activity' },
    { app: 'files', title: 'Virtual file system', text: 'Create folders and persistent text files.', icon: 'folder' },
    { app: 'memory', title: 'Memory laboratory', text: 'See how every process occupies virtual RAM.', icon: 'memory' },
  ]
  return (
    <div className="welcome-app app-scroll">
      <section className="welcome-hero">
        <div className="brand-mark hero"><Icon name="logo" size={40} /></div>
        <div><span className="eyebrow">TuranOS 1.1</span><h2>Your operating systems laboratory, inside a browser.</h2><p>Explore processes, memory, files, commands, web browsing, windows, and persistent storage through one interactive React application.</p></div>
      </section>
      <div className="system-stats">
        <div><span>Virtual memory</span><strong>{TOTAL_MEMORY} MB</strong><small>{usedMemory} MB currently allocated</small></div>
        <div><span>Kernel</span><strong>Turan 1.0</strong><small>React + TypeScript</small></div>
        <div><span>File system</span><strong>TuranFS</strong><small>Browser local storage</small></div>
      </div>
      <h3>Explore the system</h3>
      <div className="feature-grid">
        {features.map(feature => <button key={feature.title} onClick={() => openApp(feature.app)}><span><Icon name={feature.icon} size={23} /></span><strong>{feature.title}</strong><p>{feature.text}</p><small>Open app <Icon name="chevron" size={13} /></small></button>)}
      </div>
      <div className="tip-banner"><Icon name="info" size={20} /><div><strong>Try your first command</strong><p>Open Terminal and type <code>neofetch</code>, <code>help</code>, or <code>ps</code>.</p></div></div>
    </div>
  )
}

function FilesApp({ fsNodes, createNode, deleteNode, openFile, getPath }: {
  fsNodes: FSNode[]
  createNode: (parentId: string, type: 'file' | 'folder', name: string) => FSNode | null
  deleteNode: (id: string) => void
  openFile: (id: string) => void
  getPath: (id: string) => string
}) {
  const [currentFolder, setCurrentFolder] = useState(HOME_ID)
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const current = fsNodes.find(node => node.id === currentFolder) || fsNodes.find(node => node.id === HOME_ID)!
  const children = fsNodes.filter(node => node.parentId === current.id && node.name.toLowerCase().includes(query.toLowerCase())).sort((a, b) => a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'folder' ? -1 : 1)

  const askCreate = (type: 'file' | 'folder') => {
    const fallback = type === 'file' ? 'Untitled.txt' : 'New folder'
    const name = window.prompt(`Name your ${type}:`, fallback)
    if (name) createNode(current.id, type, name)
  }
  const goUp = () => { if (current.parentId) { setCurrentFolder(current.parentId); setSelected(null) } }

  return (
    <div className="files-app">
      <aside className="files-sidebar">
        <div className="sidebar-title"><span className="mini-app-icon icon-files"><Icon name="folder" size={17} /></span><strong>Files</strong></div>
        <nav>
          {[HOME_ID, DOCUMENTS_ID, 'projects', 'downloads'].map(id => {
            const node = fsNodes.find(item => item.id === id)
            if (!node) return null
            return <button key={id} className={current.id === id ? 'active' : ''} onClick={() => { setCurrentFolder(id); setSelected(null) }}><Icon name="folder" size={17} /> {node.name}</button>
          })}
        </nav>
        <div className="storage-card"><span><strong>TuranFS</strong><small>Browser storage</small></span><div><i style={{ width: '18%' }} /></div><small>Persistent locally</small></div>
      </aside>
      <section className="files-main">
        <header className="files-toolbar">
          <button onClick={goUp} disabled={!current.parentId} title="Up one level">←</button>
          <div className="path-bar"><Icon name="folder" size={15} /><span>{getPath(current.id)}</span></div>
          <div className="file-search"><Icon name="search" size={15} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" /></div>
          <button onClick={() => askCreate('folder')} title="New folder"><Icon name="plus" size={16} /> Folder</button>
          <button onClick={() => askCreate('file')} title="New file"><Icon name="plus" size={16} /> File</button>
          <button onClick={() => selected && deleteNode(selected)} disabled={!selected} title="Delete"><Icon name="trash" size={16} /></button>
        </header>
        <div className="files-header-row"><span>Name</span><span>Type</span><span>Modified</span></div>
        <div className="file-list">
          {children.map(node => (
            <button
              key={node.id}
              className={selected === node.id ? 'selected' : ''}
              onClick={() => setSelected(node.id)}
              onDoubleClick={() => node.type === 'folder' ? (setCurrentFolder(node.id), setSelected(null)) : openFile(node.id)}
            >
              <span className={`file-type-icon ${node.type}`}><Icon name={node.type === 'folder' ? 'folder' : 'file'} size={20} /></span>
              <strong>{node.name}</strong>
              <span>{node.type === 'folder' ? 'Folder' : 'Text file'}</span>
              <time>{new Date(node.modifiedAt).toLocaleDateString()}</time>
            </button>
          ))}
          {children.length === 0 && <div className="empty-state file-empty"><Icon name="folder" size={34} /><strong>This folder is empty</strong><span>Create a file or folder to get started.</span></div>}
        </div>
        <footer className="files-status">{children.length} item{children.length === 1 ? '' : 's'} {selected && '• 1 selected'}</footer>
      </section>
    </div>
  )
}

function EditorApp({ fsNodes, fileId, setFileId, saveFile }: {
  fsNodes: FSNode[]
  fileId: string | null
  setFileId: (id: string | null) => void
  saveFile: (id: string | null, name: string, content: string) => string
}) {
  const current = fsNodes.find(node => node.id === fileId && node.type === 'file')
  const [name, setName] = useState(current?.name || 'Untitled.txt')
  const [content, setContent] = useState(current?.content || '')
  const [savedContent, setSavedContent] = useState(current?.content || '')

  useEffect(() => {
    const next = fsNodes.find(node => node.id === fileId && node.type === 'file')
    setName(next?.name || 'Untitled.txt')
    setContent(next?.content || '')
    setSavedContent(next?.content || '')
  }, [fileId])

  const dirty = content !== savedContent
  const save = () => {
    const id = saveFile(fileId, name, content)
    setFileId(id)
    setSavedContent(content)
  }
  return (
    <div className="editor-app">
      <header className="editor-toolbar">
        <button onClick={() => { setFileId(null); setName('Untitled.txt'); setContent(''); setSavedContent('') }}><Icon name="plus" size={16} /> New</button>
        <button className="primary-small" onClick={save}><Icon name="save" size={16} /> Save</button>
        <span className="editor-file-name"><Icon name="file" size={16} /><input value={name} onChange={event => setName(event.target.value)} /></span>
        <span className={`save-state ${dirty ? 'dirty' : ''}`}>{dirty ? 'Unsaved changes' : 'Saved'}</span>
      </header>
      <textarea className="editor-area" value={content} onChange={event => setContent(event.target.value)} spellCheck="false" placeholder="Start typing…" />
      <footer className="editor-status"><span>Plain text</span><span>{content.split(/\s+/).filter(Boolean).length} words</span><span>{content.length} characters</span></footer>
    </div>
  )
}

function TerminalApp({ fsNodes, setFsNodes, processes, killProcess, openApp, getPath, theme, setTheme, reboot, notify }: {
  fsNodes: FSNode[]
  setFsNodes: React.Dispatch<React.SetStateAction<FSNode[]>>
  processes: Process[]
  killProcess: (pid: number) => boolean
  openApp: (id: AppId) => void
  getPath: (id: string) => string
  theme: Theme
  setTheme: (theme: Theme) => void
  reboot: () => void
  notify: (title: string, message: string) => void
}) {
  const [cwd, setCwd] = useState(HOME_ID)
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([
    'TuranOS Shell 1.0.0',
    'Type “help” to list available commands.',
    '',
  ])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const commandHistory = useRef<string[]>([])
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [history])

  const append = (...lines: string[]) => setHistory(current => [...current, ...lines])

  const resolvePath = (name: string) => fsNodes.find(node => node.parentId === cwd && node.name.toLowerCase() === name.toLowerCase())

  const run = (raw: string) => {
    const commandLine = raw.trim()
    if (!commandLine) { append(`ashish@turanos:${getPath(cwd)}$`); return }
    commandHistory.current.unshift(commandLine)
    setHistoryIndex(-1)
    append(`ashish@turanos:${getPath(cwd)}$ ${commandLine}`)
    const [commandRaw, ...args] = commandLine.split(/\s+/)
    const command = commandRaw.toLowerCase()

    switch (command) {
      case 'help':
        append(
          'Available commands:',
          '  help              Show this command list',
          '  ls                List files in the current directory',
          '  cd <folder>       Change directory (supports .. and /)',
          '  pwd               Print current directory',
          '  mkdir <name>      Create a directory',
          '  touch <name>      Create an empty file',
          '  cat <file>        Print a file',
          '  echo text > file  Write text to a file',
          '  rm <name>         Delete a file or empty folder',
          '  ps                List running processes',
          '  kill <pid>        Terminate an app process',
          '  memory            Show memory usage',
          '  open <app>        Open an app (files, notes, tasks…)',
          '  theme <mode>      Set light or dark mode',
          '  whoami | date     User and system time',
          '  neofetch          Display system information',
          '  clear             Clear terminal output',
          '  reboot            Restart TuranOS',
        )
        break
      case 'clear': setHistory([]); break
      case 'pwd': append(getPath(cwd)); break
      case 'whoami': append('ashish'); break
      case 'date': append(new Date().toString()); break
      case 'ls': {
        const children = fsNodes.filter(node => node.parentId === cwd)
        append(children.length ? children.map(node => `${node.type === 'folder' ? 'd' : '-'}  ${node.name}`).join('\n') : '(empty)')
        break
      }
      case 'cd': {
        const target = args[0]
        if (!target || target === '~') { setCwd(HOME_ID); break }
        if (target === '/') { setCwd(ROOT_ID); break }
        if (target === '..') {
          const current = fsNodes.find(node => node.id === cwd)
          if (current?.parentId) setCwd(current.parentId)
          break
        }
        const folder = resolvePath(target)
        if (folder?.type === 'folder') setCwd(folder.id)
        else append(`cd: no such directory: ${target}`)
        break
      }
      case 'mkdir':
      case 'touch': {
        const name = args.join(' ')
        if (!name) { append(`${command}: missing name`); break }
        if (resolvePath(name)) { append(`${command}: ${name}: already exists`); break }
        const now = Date.now()
        const type = command === 'mkdir' ? 'folder' : 'file'
        setFsNodes(current => [...current, { id: `${type}-${now}`, name, type, parentId: cwd, content: type === 'file' ? '' : undefined, createdAt: now, modifiedAt: now }])
        break
      }
      case 'cat': {
        const target = resolvePath(args.join(' '))
        if (!target) append(`cat: ${args.join(' ')}: no such file`)
        else if (target.type === 'folder') append(`cat: ${target.name}: is a directory`)
        else append(target.content || '')
        break
      }
      case 'echo': {
        const redirect = args.indexOf('>')
        if (redirect === -1) { append(args.join(' ')); break }
        const text = args.slice(0, redirect).join(' ')
        const fileName = args.slice(redirect + 1).join(' ')
        if (!fileName) { append('echo: missing output file'); break }
        const existing = resolvePath(fileName)
        const now = Date.now()
        if (existing?.type === 'folder') { append(`echo: ${fileName}: is a directory`); break }
        if (existing) setFsNodes(current => current.map(node => node.id === existing.id ? { ...node, content: text, modifiedAt: now } : node))
        else setFsNodes(current => [...current, { id: `file-${now}`, name: fileName, type: 'file', parentId: cwd, content: text, createdAt: now, modifiedAt: now }])
        break
      }
      case 'rm': {
        const target = resolvePath(args.join(' '))
        if (!target) { append(`rm: ${args.join(' ')}: no such file or directory`); break }
        if (target.type === 'folder' && fsNodes.some(node => node.parentId === target.id)) { append(`rm: ${target.name}: directory not empty`); break }
        setFsNodes(current => current.filter(node => node.id !== target.id))
        break
      }
      case 'ps':
        append('PID   CPU   MEM    STATUS     NAME', ...processes.map(process => `${String(process.pid).padEnd(5)} ${String(process.cpu.toFixed(1)).padEnd(5)} ${String(process.memory + 'M').padEnd(6)} ${process.status.padEnd(10)} ${process.name}`))
        break
      case 'kill': {
        const pid = Number(args[0])
        if (!pid || !processes.some(process => process.pid === pid)) append(`kill: invalid PID: ${args[0] || ''}`)
        else if (killProcess(pid)) append(`Process ${pid} terminated.`)
        else append(`kill: operation not permitted for PID ${pid}`)
        break
      }
      case 'memory': {
        const used = processes.reduce((sum, process) => sum + process.memory, 0)
        append(`Total: ${TOTAL_MEMORY} MB`, `Used:  ${used} MB`, `Free:  ${TOTAL_MEMORY - used} MB`, `[${'█'.repeat(Math.round(used / TOTAL_MEMORY * 24))}${'░'.repeat(24 - Math.round(used / TOTAL_MEMORY * 24))}]`)
        break
      }
      case 'open': {
        const requested = args.join(' ').toLowerCase()
        const app = apps.find(item => item.id === requested || item.name.toLowerCase() === requested || item.name.toLowerCase().startsWith(requested))
        if (app) { openApp(app.id); append(`Opening ${app.name}…`) }
        else append(`open: unknown application: ${requested}`)
        break
      }
      case 'theme':
        if (args[0] === 'light' || args[0] === 'dark') { setTheme(args[0]); append(`Theme changed to ${args[0]}.`) }
        else append(`Current theme: ${theme}. Usage: theme light|dark`)
        break
      case 'neofetch':
        append(
          '        ████████          ashish@turanos',
          '      ██        ██        ----------------',
          '      ██  ████  ██        OS: TuranOS 1.1 Web',
          '      ██    ██  ██        Kernel: Turan 1.0.0',
          '      ██    ██  ██        Shell: turan-sh',
          '        ██████            UI: React + TypeScript',
          `                          Memory: ${processes.reduce((sum, p) => sum + p.memory, 0)} MB / ${TOTAL_MEMORY} MB`,
        )
        break
      case 'reboot': append('Broadcast message: System is rebooting…'); window.setTimeout(reboot, 700); break
      case 'notify': notify('Terminal', args.join(' ') || 'Hello from TuranOS Shell'); break
      default: append(`${command}: command not found. Type “help”.`)
    }
  }

  return (
    <div className="terminal-app">
      <div className="terminal-toolbar"><span className="terminal-dot red" /><span className="terminal-dot amber" /><span className="terminal-dot green" /><strong>ashish@turanos — turan-sh</strong><span>UTF-8</span></div>
      <div className="terminal-output" onClick={() => document.getElementById('terminal-input')?.focus()}>
        {history.map((line, index) => <pre key={`${index}-${line}`}>{line || ' '}</pre>)}
        <div className="terminal-input-row"><span>ashish@turanos:{getPath(cwd)}$</span><input id="terminal-input" autoFocus value={input} onChange={event => setInput(event.target.value)} onKeyDown={event => {
          if (event.key === 'Enter') { run(input); setInput('') }
          if (event.key === 'ArrowUp') { event.preventDefault(); const next = Math.min(commandHistory.current.length - 1, historyIndex + 1); setHistoryIndex(next); setInput(commandHistory.current[next] || '') }
          if (event.key === 'ArrowDown') { event.preventDefault(); const next = Math.max(-1, historyIndex - 1); setHistoryIndex(next); setInput(next === -1 ? '' : commandHistory.current[next] || '') }
        }} spellCheck="false" autoComplete="off" /></div>
        <div ref={endRef} />
      </div>
    </div>
  )
}

function makeBrowserTab(id = Date.now()): BrowserTab {
  return {
    id,
    title: 'New Tab',
    url: BROWSER_HOME,
    history: [BROWSER_HOME],
    historyIndex: 0,
    reloadKey: 0,
    loading: false,
  }
}

function resolveBrowserUrl(value: string) {
  const input = value.trim()
  if (!input || input === BROWSER_HOME) return BROWSER_HOME
  if (/^https?:\/\//i.test(input)) return input
  if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(input)) return `http://${input}`
  if (/^[\w-]+(\.[\w-]+)+([/:?#].*)?$/i.test(input)) return `https://${input}`
  return `https://www.google.com/search?igu=1&q=${encodeURIComponent(input)}`
}

function getBrowserTitle(url: string) {
  if (url === BROWSER_HOME) return 'New Tab'
  try {
    const parsed = new URL(url)
    const query = parsed.searchParams.get('q')
    if (query && parsed.hostname.includes('google.')) return `${query} - Search`
    return parsed.hostname.replace(/^www\./, '') || 'Web page'
  } catch {
    return 'Web page'
  }
}

function BrowserApp({ notify }: { notify: (title: string, message: string) => void }) {
  const firstTab = useMemo(() => makeBrowserTab(), [])
  const [tabs, setTabs] = useState<BrowserTab[]>([firstTab])
  const [activeTabId, setActiveTabId] = useState(firstTab.id)
  const [address, setAddress] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const addressRef = useRef<HTMLInputElement>(null)
  const [bookmarks, setBookmarks] = useState<BrowserBookmark[]>(() => loadStored('turanos-browser-bookmarks', [
    { id: 'turan-codes', title: 'TuranCodes', url: 'https://turancodes.vercel.app/' },
    { id: 'wikipedia', title: 'Wikipedia', url: 'https://www.wikipedia.org/' },
    { id: 'github', title: 'GitHub', url: 'https://github.com/' },
    { id: 'mdn', title: 'MDN Web Docs', url: 'https://developer.mozilla.org/' },
  ]))
  const [visits, setVisits] = useState<BrowserVisit[]>(() => loadStored('turanos-browser-history', []))

  const activeTab = tabs.find(tab => tab.id === activeTabId) || tabs[0]
  const isBookmarked = activeTab.url !== BROWSER_HOME && bookmarks.some(item => item.url === activeTab.url)

  useEffect(() => {
    setAddress(activeTab.url === BROWSER_HOME ? '' : activeTab.url)
  }, [activeTab.id, activeTab.url])

  useEffect(() => { localStorage.setItem('turanos-browser-bookmarks', JSON.stringify(bookmarks)) }, [bookmarks])
  useEffect(() => { localStorage.setItem('turanos-browser-history', JSON.stringify(visits)) }, [visits])

  const recordVisit = (url: string) => {
    if (url === BROWSER_HOME) return
    const visit: BrowserVisit = { id: Date.now() + Math.random(), title: getBrowserTitle(url), url, visitedAt: Date.now() }
    setVisits(current => [visit, ...current.filter(item => item.url !== url)].slice(0, 40))
  }

  const navigate = (value: string, addToHistory = true) => {
    const url = resolveBrowserUrl(value)
    const title = getBrowserTitle(url)
    setTabs(current => current.map(tab => {
      if (tab.id !== activeTabId) return tab
      if (!addToHistory) return { ...tab, url, title, reloadKey: tab.reloadKey + 1, loading: url !== BROWSER_HOME }
      const nextHistory = [...tab.history.slice(0, tab.historyIndex + 1), url]
      return { ...tab, url, title, history: nextHistory, historyIndex: nextHistory.length - 1, reloadKey: tab.reloadKey + 1, loading: url !== BROWSER_HOME }
    }))
    setAddress(url === BROWSER_HOME ? '' : url)
    setShowHistory(false)
    recordVisit(url)
  }

  const goBack = () => {
    if (activeTab.historyIndex <= 0) return
    const nextIndex = activeTab.historyIndex - 1
    const url = activeTab.history[nextIndex]
    setTabs(current => current.map(tab => tab.id === activeTabId ? { ...tab, historyIndex: nextIndex, url, title: getBrowserTitle(url), reloadKey: tab.reloadKey + 1, loading: url !== BROWSER_HOME } : tab))
  }

  const goForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return
    const nextIndex = activeTab.historyIndex + 1
    const url = activeTab.history[nextIndex]
    setTabs(current => current.map(tab => tab.id === activeTabId ? { ...tab, historyIndex: nextIndex, url, title: getBrowserTitle(url), reloadKey: tab.reloadKey + 1, loading: url !== BROWSER_HOME } : tab))
  }

  const reload = () => setTabs(current => current.map(tab => tab.id === activeTabId ? { ...tab, reloadKey: tab.reloadKey + 1, loading: tab.url !== BROWSER_HOME } : tab))

  const newTab = () => {
    const tab = makeBrowserTab(Date.now() + Math.floor(Math.random() * 1000))
    setTabs(current => [...current, tab])
    setActiveTabId(tab.id)
    setShowHistory(false)
    window.setTimeout(() => addressRef.current?.focus(), 40)
  }

  const closeTab = (id: number) => {
    const index = tabs.findIndex(tab => tab.id === id)
    const remaining = tabs.filter(tab => tab.id !== id)
    if (remaining.length === 0) {
      const replacement = makeBrowserTab(Date.now() + 1)
      setTabs([replacement])
      setActiveTabId(replacement.id)
      return
    }
    setTabs(remaining)
    if (activeTabId === id) setActiveTabId(remaining[Math.max(0, index - 1)]?.id || remaining[0].id)
  }

  const toggleBookmark = () => {
    if (activeTab.url === BROWSER_HOME) return
    if (isBookmarked) {
      setBookmarks(current => current.filter(item => item.url !== activeTab.url))
      notify('Bookmark removed', activeTab.title)
    } else {
      setBookmarks(current => [...current, { id: `bookmark-${Date.now()}`, title: activeTab.title, url: activeTab.url }])
      notify('Bookmark saved', activeTab.title)
    }
  }

  const openExternal = () => {
    if (activeTab.url === BROWSER_HOME) return
    const popup = window.open(activeTab.url, '_blank')
    if (popup) popup.opener = null
    else notify('Pop-up blocked', 'Allow pop-ups to open this page in your main browser.')
  }

  return (
    <div className="browser-app">
      <div className="browser-tabbar">
        <div className="browser-tabs">
          {tabs.map(tab => (
            <div key={tab.id} className={`browser-tab ${tab.id === activeTabId ? 'active' : ''}`}>
              <button className="browser-tab-main" onClick={() => setActiveTabId(tab.id)} title={tab.title}>
                <Icon name="browser" size={14} />
                <span>{tab.title}</span>
                {tab.loading && <i className="browser-tab-loader" />}
              </button>
              <button className="browser-tab-close" onClick={() => closeTab(tab.id)} aria-label={`Close ${tab.title}`}><Icon name="close" size={12} /></button>
            </div>
          ))}
        </div>
        <button className="browser-new-tab" onClick={newTab} title="New tab"><Icon name="plus" size={16} /></button>
      </div>

      <div className="browser-toolbar">
        <div className="browser-nav-buttons">
          <button onClick={goBack} disabled={activeTab.historyIndex <= 0} title="Back"><Icon name="back" size={18} /></button>
          <button onClick={goForward} disabled={activeTab.historyIndex >= activeTab.history.length - 1} title="Forward"><Icon name="forward" size={18} /></button>
          <button onClick={reload} title="Reload"><Icon name="refresh" size={17} /></button>
          <button onClick={() => navigate(BROWSER_HOME)} title="Home"><Icon name="home" size={17} /></button>
        </div>
        <form className="browser-address" onSubmit={event => { event.preventDefault(); navigate(address) }}>
          <Icon name={activeTab.url.startsWith('https://') ? 'lock' : activeTab.url === BROWSER_HOME ? 'browser' : 'info'} size={14} />
          <input ref={addressRef} value={address} onChange={event => setAddress(event.target.value)} onFocus={event => event.currentTarget.select()} placeholder="Search Google or enter a web address" spellCheck="false" autoComplete="off" />
        </form>
        <div className="browser-actions">
          <button className={isBookmarked ? 'active' : ''} onClick={toggleBookmark} title={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}><Icon name="star" size={17} /></button>
          <button className={showHistory ? 'active' : ''} onClick={() => setShowHistory(value => !value)} title="History"><Icon name="history" size={17} /></button>
          <button onClick={openExternal} disabled={activeTab.url === BROWSER_HOME} title="Open in main browser"><Icon name="external" size={17} /></button>
        </div>
      </div>

      <div className="browser-bookmarks">
        <span>Bookmarks</span>
        {bookmarks.slice(0, 8).map(bookmark => <button key={bookmark.id} onClick={() => navigate(bookmark.url)}><Icon name="star" size={11} />{bookmark.title}</button>)}
      </div>

      <div className="browser-viewport">
        {activeTab.url === BROWSER_HOME ? (
          <BrowserHome navigate={navigate} bookmarks={bookmarks} />
        ) : (
          <div className="browser-frame-layout">
            <div className="browser-frame-wrap">
              {activeTab.loading && <div className="browser-loading"><i /><span>Loading {activeTab.title}…</span></div>}
              <iframe
                key={`${activeTab.id}-${activeTab.reloadKey}`}
                src={activeTab.url}
                title={activeTab.title}
                onLoad={() => setTabs(current => current.map(tab => tab.id === activeTabId ? { ...tab, loading: false } : tab))}
                sandbox="allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts allow-downloads"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            <div className="browser-embed-note"><Icon name="info" size={13} /><span>Some websites block embedded browsers.</span><button onClick={openExternal}>Open externally <Icon name="external" size={12} /></button></div>
          </div>
        )}
      </div>

      {showHistory && (
        <aside className="browser-history-panel">
          <header><span><Icon name="history" size={17} /><strong>Browsing history</strong></span><button onClick={() => setShowHistory(false)}><Icon name="close" size={14} /></button></header>
          <div className="browser-history-list">
            {visits.length ? visits.slice(0, 16).map(visit => (
              <button key={visit.id} onClick={() => navigate(visit.url)}>
                <span><strong>{visit.title}</strong><small>{visit.url}</small></span>
                <time>{new Date(visit.visitedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
              </button>
            )) : <div className="empty-state"><Icon name="history" size={27} /><strong>No history yet</strong><span>Pages you visit will appear here.</span></div>}
          </div>
          {visits.length > 0 && <footer><button onClick={() => setVisits([])}><Icon name="trash" size={14} /> Clear history</button></footer>}
        </aside>
      )}
    </div>
  )
}

function BrowserHome({ navigate, bookmarks }: { navigate: (value: string) => void; bookmarks: BrowserBookmark[] }) {
  const [query, setQuery] = useState('')
  const quickLinks = [
    { title: 'Google', subtitle: 'Search the web', url: 'https://www.google.com/?igu=1', label: 'G' },
    { title: 'Wikipedia', subtitle: 'Free encyclopedia', url: 'https://www.wikipedia.org/', label: 'W' },
    { title: 'GitHub', subtitle: 'Build and share code', url: 'https://github.com/', label: 'GH' },
    { title: 'MDN', subtitle: 'Web development docs', url: 'https://developer.mozilla.org/', label: 'M' },
    { title: 'TuranCodes', subtitle: 'Learn programming', url: 'https://turancodes.vercel.app/', label: 'T' },
    { title: 'YouTube', subtitle: 'Watch and learn', url: 'https://www.youtube.com/', label: 'YT' },
  ]
  return (
    <div className="browser-home app-scroll">
      <section className="browser-home-hero">
        <div className="browser-home-logo"><Icon name="browser" size={35} /></div>
        <h2>Turan Browser</h2>
        <p>Search the web from your TuranOS desktop.</p>
        <form onSubmit={event => { event.preventDefault(); navigate(query) }}>
          <Icon name="search" size={19} />
          <input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search Google or type a URL" />
          <button aria-label="Search"><Icon name="forward" size={18} /></button>
        </form>
      </section>
      <section className="browser-home-section">
        <header><strong>Quick access</strong><span>{quickLinks.length} websites</span></header>
        <div className="browser-quick-grid">
          {quickLinks.map(link => <button key={link.title} onClick={() => navigate(link.url)}><b>{link.label}</b><span><strong>{link.title}</strong><small>{link.subtitle}</small></span></button>)}
        </div>
      </section>
      <section className="browser-home-section">
        <header><strong>Your bookmarks</strong><span>{bookmarks.length} saved</span></header>
        <div className="browser-home-bookmarks">
          {bookmarks.map(bookmark => <button key={bookmark.id} onClick={() => navigate(bookmark.url)}><Icon name="star" size={14} /><span><strong>{bookmark.title}</strong><small>{bookmark.url}</small></span><Icon name="chevron" size={13} /></button>)}
        </div>
      </section>
      <div className="browser-privacy-card"><Icon name="lock" size={18} /><span><strong>Browser sandbox</strong><small>Web pages run inside an isolated iframe. Sites that disallow embedding can be opened in your main browser.</small></span></div>
    </div>
  )
}

function CalculatorApp() {
  const [display, setDisplay] = useState('0')
  const [memory, setMemory] = useState(0)
  const [justSolved, setJustSolved] = useState(false)
  const buttons = ['MC', 'MR', 'M+', 'C', 'sin(', 'cos(', 'tan(', '√(', '7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '(', ')', 'π', '^', '⌫', '+', '=']
  const normalize = (value: string) => value.replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-').replaceAll('π', String(Math.PI)).replaceAll('^', '**').replace(/sin\(/g, 'Math.sin(').replace(/cos\(/g, 'Math.cos(').replace(/tan\(/g, 'Math.tan(').replace(/√\(/g, 'Math.sqrt(')
  const solve = () => {
    try {
      const expression = normalize(display)
      if (!/^[0-9+\-*/().,\sA-Za-z_]*$/.test(expression) || expression.includes('constructor')) throw new Error('Invalid')
      const result = Function(`"use strict"; return (${expression})`)()
      if (typeof result !== 'number' || !Number.isFinite(result)) throw new Error('Invalid')
      setDisplay(String(Number(result.toFixed(10))))
      setJustSolved(true)
    } catch { setDisplay('Error'); setJustSolved(true) }
  }
  const press = (value: string) => {
    if (value === '=') return solve()
    if (value === 'C') { setDisplay('0'); setJustSolved(false); return }
    if (value === '⌫') { setDisplay(current => current.length <= 1 ? '0' : current.slice(0, -1)); return }
    if (value === 'MC') { setMemory(0); return }
    if (value === 'MR') { setDisplay(String(memory)); setJustSolved(false); return }
    if (value === 'M+') { try { setMemory(current => current + Number(Function(`return (${normalize(display)})`)())) } catch { /* no-op */ } return }
    setDisplay(current => current === '0' || current === 'Error' || (justSolved && /[0-9π.(]/.test(value[0])) ? value : current + value)
    setJustSolved(false)
  }
  return (
    <div className="calculator-app">
      <div className="calc-top"><span>Scientific</span><small>M {memory !== 0 ? memory : '—'}</small></div>
      <div className="calc-display"><small>{display === 'Error' ? 'Check expression' : 'Ready'}</small><strong>{display}</strong></div>
      <div className="calc-grid">{buttons.map((button, index) => <button key={`${button}-${index}`} className={`${button === '=' ? 'equals' : ''} ${['÷', '×', '−', '+', '^'].includes(button) ? 'operator' : ''}`} onClick={() => press(button)}>{button}</button>)}</div>
    </div>
  )
}

function TaskManagerApp({ processes, killProcess, usedMemory }: { processes: Process[]; killProcess: (pid: number) => boolean; usedMemory: number }) {
  const [selected, setSelected] = useState<number | null>(null)
  const totalCpu = processes.reduce((sum, process) => sum + process.cpu, 0)
  return (
    <div className="task-manager app-scroll">
      <header className="manager-header"><div><span className="eyebrow">System monitor</span><h2>Task Manager</h2></div><button className="danger-button" disabled={!selected || processes.find(process => process.pid === selected)?.system} onClick={() => selected && killProcess(selected)}><Icon name="close" size={16} /> End task</button></header>
      <div className="manager-stats"><div><span>CPU</span><strong>{totalCpu.toFixed(1)}%</strong><div><i style={{ width: `${Math.min(100, totalCpu)}%` }} /></div></div><div><span>Memory</span><strong>{Math.round(usedMemory / TOTAL_MEMORY * 100)}%</strong><div><i style={{ width: `${usedMemory / TOTAL_MEMORY * 100}%` }} /></div></div><div><span>Processes</span><strong>{processes.length}</strong><small>{processes.filter(process => !process.system).length} user apps</small></div></div>
      <div className="process-table">
        <div className="process-row process-head"><span>Name</span><span>PID</span><span>Status</span><span>CPU</span><span>Memory</span></div>
        {processes.map(process => <button key={process.pid} className={`process-row ${selected === process.pid ? 'selected' : ''}`} onClick={() => setSelected(process.pid)}><span><i className={process.system ? 'system-process' : 'user-process'} /> <strong>{process.name}</strong>{process.system && <small>System</small>}</span><span>{process.pid}</span><span><b className={process.status}>{process.status}</b></span><span>{process.cpu.toFixed(1)}%</span><span>{process.memory} MB</span></button>)}
      </div>
    </div>
  )
}

function MemoryApp({ processes, usedMemory }: { processes: Process[]; usedMemory: number }) {
  const free = TOTAL_MEMORY - usedMemory
  let cursor = 0
  const blocks = processes.map(process => {
    const left = cursor / TOTAL_MEMORY * 100
    const width = process.memory / TOTAL_MEMORY * 100
    cursor += process.memory
    return { process, left, width }
  })
  return (
    <div className="memory-app app-scroll">
      <header className="memory-header"><div><span className="eyebrow">Memory laboratory</span><h2>Virtual RAM</h2><p>Each block represents memory allocated to a running process.</p></div><div className="memory-ring" style={{ '--percent': `${usedMemory / TOTAL_MEMORY * 360}deg` } as CSSProperties}><span><strong>{Math.round(usedMemory / TOTAL_MEMORY * 100)}%</strong><small>used</small></span></div></header>
      <div className="memory-summary"><div><span>Total</span><strong>{TOTAL_MEMORY} MB</strong></div><div><span>Allocated</span><strong>{usedMemory} MB</strong></div><div><span>Available</span><strong>{free} MB</strong></div><div><span>Processes</span><strong>{processes.length}</strong></div></div>
      <section className="memory-map-card"><header><strong>Physical memory map</strong><span>0 MB → {TOTAL_MEMORY} MB</span></header><div className="memory-map">{blocks.map(({ process, left, width }, index) => <div key={process.pid} className={`memory-block tone-${index % 6}`} style={{ left: `${left}%`, width: `${Math.max(width, 1.2)}%` }} title={`${process.name}: ${process.memory} MB`}><span>{width > 7 ? process.name : ''}</span></div>)}<div className="memory-free" style={{ left: `${usedMemory / TOTAL_MEMORY * 100}%`, width: `${free / TOTAL_MEMORY * 100}%` }}><span>{free} MB free</span></div></div><div className="memory-scale"><span>0</span><span>256</span><span>512</span><span>768</span><span>1024 MB</span></div></section>
      <div className="allocation-list">{processes.map((process, index) => <div key={process.pid}><i className={`tone-${index % 6}`} /><span><strong>{process.name}</strong><small>PID {process.pid}</small></span><b>{process.memory} MB</b></div>)}</div>
    </div>
  )
}

function NotesApp({ notes, setNotes }: { notes: string; setNotes: (value: string) => void }) {
  return (
    <div className="notes-app">
      <header><div><Icon name="notes" size={18} /><strong>Quick Note</strong></div><span>Saved automatically</span></header>
      <textarea value={notes} onChange={event => setNotes(event.target.value)} placeholder="Write something…" />
      <footer><span>{notes.length} characters</span><span>{new Date().toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}</span></footer>
    </div>
  )
}

function SettingsApp({ theme, setTheme, wallpaper, setWallpaper, accent, setAccent, resetSystem }: {
  theme: Theme
  setTheme: (theme: Theme) => void
  wallpaper: Wallpaper
  setWallpaper: (wallpaper: Wallpaper) => void
  accent: string
  setAccent: (accent: string) => void
  resetSystem: () => void
}) {
  const accents = ['#8b5cf6', '#2563eb', '#0891b2', '#059669', '#db2777', '#ea580c']
  const wallpapers: Wallpaper[] = ['aurora', 'midnight', 'sunrise', 'mesh']
  return (
    <div className="settings-app app-scroll">
      <header className="settings-title"><span className="eyebrow">Personalization</span><h2>Settings</h2><p>Make TuranOS feel like your own workspace.</p></header>
      <section className="settings-section"><div className="setting-copy"><Icon name={theme === 'dark' ? 'moon' : 'sun'} size={22} /><span><strong>Appearance</strong><small>Choose a light or dark interface.</small></span></div><div className="segmented"><button className={theme === 'light' ? 'active' : ''} onClick={() => setTheme('light')}><Icon name="sun" size={16} /> Light</button><button className={theme === 'dark' ? 'active' : ''} onClick={() => setTheme('dark')}><Icon name="moon" size={16} /> Dark</button></div></section>
      <section className="settings-section vertical"><div className="setting-copy"><Icon name="grid" size={22} /><span><strong>Desktop wallpaper</strong><small>Select a built-in TuranOS background.</small></span></div><div className="wallpaper-grid">{wallpapers.map(item => <button key={item} className={`wallpaper-preview preview-${item} ${wallpaper === item ? 'active' : ''}`} onClick={() => setWallpaper(item)}><span>{item}</span>{wallpaper === item && <b>✓</b>}</button>)}</div></section>
      <section className="settings-section"><div className="setting-copy"><Icon name="activity" size={22} /><span><strong>Accent colour</strong><small>Used for buttons, focus, and system highlights.</small></span></div><div className="accent-picker">{accents.map(item => <button key={item} style={{ background: item }} className={accent === item ? 'active' : ''} onClick={() => setAccent(item)} aria-label={`Use ${item}`} />)}</div></section>
      <section className="settings-section danger-zone"><div className="setting-copy"><Icon name="refresh" size={22} /><span><strong>Reset learning environment</strong><small>Restore the default virtual files and notes.</small></span></div><button className="danger-button" onClick={() => { if (window.confirm('Reset TuranOS files and notes?')) resetSystem() }}>Reset system data</button></section>
      <div className="about-card"><div className="brand-mark"><Icon name="logo" size={24} /></div><span><strong>TuranOS 1.1.0</strong><small>React • TypeScript • TuranFS • Turan Browser</small></span><b>Up to date</b></div>
    </div>
  )
}

export default App
