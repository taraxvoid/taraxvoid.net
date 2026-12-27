import {
    defaultProjects,
    definePreviewConfig,
} from '@taraxvoid/voidflow/playwright'
import { deployed } from './test/e2e/edge'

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

// scripts/test-editor-e2e.sh fixes the port to match the origin it bakes into
// the build, and the helper only reads PLAYWRIGHT_TEST_PORT outside CI.
const ciPort = Number(process.env.PLAYWRIGHT_TEST_PORT ?? 4242)

export default {
    ...definePreviewConfig({ runner: 'aube', ciPort, projects }),
    // Right after a deploy the first page loads can take over 30s. Local
    // builds get no retries, so a flaky test still shows there.
    retries: deployed ? 2 : 0,
}
