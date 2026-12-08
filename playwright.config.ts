import {
    defaultProjects,
    definePreviewConfig,
} from '@taraxvoid/voidflow/playwright'

// In the Claude sandbox voidflow runs Chromium --single-process, which dies
// when a worker opens a second BrowserContext. Changing javaScriptEnabled
// forces one, so give the "without JavaScript" blocks their own projects
// (and with them their own workers).
const NO_JS = /without JavaScript/
const sandboxed = !process.env.CI && process.env.SANDBOX_RUNTIME === '1'
const projects = sandboxed
    ? defaultProjects.flatMap((p) => [
          { ...p, grepInvert: NO_JS },
          { ...p, name: `${p.name}-no-js`, grep: NO_JS },
      ])
    : defaultProjects

export default definePreviewConfig({ runner: 'aube', ciPort: 4242, projects })
