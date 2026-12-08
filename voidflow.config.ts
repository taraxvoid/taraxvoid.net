// voidflow settings for this repo; `kind` picks the defaults: https://github.com/taraxvoid/voidflow/blob/main/docs/config.md

import type { VoidflowConfig } from '@taraxvoid/voidflow/config'

export default {
    kind: 'site',
    // Every opt-in setting stated, not left to voidflow's defaults. pvr has
    // no off state in voidflow, so it is off by not being enabled.
    settings: {
        enable: ['ai-scan'],
        disable: ['auto-merge', 'update-branch', 'delete-branch-on-merge'],
    },
} satisfies VoidflowConfig
