# TuranOS

A polished browser-based operating system simulator built with React, TypeScript, and Vite.

TuranOS is an educational project: it simulates operating-system concepts inside the browser rather than booting on real hardware.

## Included features

- Animated virtual boot sequence
- Lock/login screen
- Desktop, taskbar, Start menu, system tray, and notifications
- Draggable, minimizable, maximizable app windows
- Virtual process manager with PIDs, CPU usage, memory usage, and process termination
- 1,024 MB virtual RAM visualizer
- Persistent TuranFS virtual file system
- File Manager with folders, files, search, create, open, and delete actions
- Text Editor with persistent file saving
- Turan Browser with multiple tabs, Google search, address navigation, bookmarks, browsing history, reload/back/forward controls, and an external-browser fallback for websites that block iframe embedding
- Terminal with Linux-inspired commands
- Scientific calculator
- Persistent Notes app
- Light/dark themes, accent colours, and four wallpapers
- Responsive layout for desktop and smaller screens

## Terminal commands

```bash
help
ls
cd Documents
cd ..
pwd
mkdir Demo
touch hello.txt
cat Welcome.txt
echo Hello TuranOS > hello.txt
rm hello.txt
ps
kill 100
memory
open files
open browser
open tasks
theme light
theme dark
whoami
date
neofetch
clear
reboot
```

## Run locally

Requirements: Node.js 20 or newer.

```bash
cd TuranOS
npm install --no-audit --no-fund
npm run dev
```

Open the local address shown in Terminal, normally `http://localhost:5173`.

## Production build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import the repository into Vercel.
3. Choose **Vite** if Vercel asks for the framework preset.
4. Build command: `npm run build`
5. Output directory: `dist`

## Main source files

```text
src/
├── App.tsx       # TuranOS kernel, apps, windows, processes, and file system
├── main.tsx      # React entry point
└── styles.css    # Complete operating-system interface and responsive design
```

## Technology

- React
- TypeScript
- Vite
- Browser Local Storage
- Sandboxed browser iframes
- CSS glassmorphism and responsive layout

## Educational scope

This project simulates booting, process allocation, memory usage, file-system operations, shell commands, web browsing, and desktop window management. The built-in browser uses iframes, so websites that send restrictive `X-Frame-Options` or Content Security Policy headers may refuse to appear inside TuranOS; use the included **Open externally** action for those pages. TuranOS cannot directly control real CPU scheduling, RAM, disks, drivers, BIOS/UEFI, or native applications because it runs within the browser sandbox.
