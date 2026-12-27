// voidflow settings for this repo; `kind` picks the defaults: https://github.com/taraxvoid/voidflow/blob/main/docs/config.md
// Read by the voidflow drift workflow (it runs its own voidflow). Untyped
// because the template pins an older @taraxvoid/voidflow without the
// `/config` export.

export default {
    kind: 'site',
    // Every opt-in setting stated, not left to voidflow's defaults. pvr has
    // no off state in voidflow, so it is off by not being enabled.
    settings: {
        enable: ['ai-scan', 'aube-relock'],
        disable: ['auto-merge', 'update-branch', 'delete-branch-on-merge'],
    },
    cloudflare: {
        account: 'c6a445a43a801403a8e33968be40c19c',
        adminTokenEnv: 'CF_TOKEN_ADMIN',
        envs: [{ env: 'prod' }, { env: 'preview', secret: 'repo', zones: [] }],
        retire: ['voidflow:taraxvoid/taraxvoid.net:prod'],
    },
}
