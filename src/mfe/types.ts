import type { App } from 'vue'
import type { Router } from 'vue-router'

export type MFE = {
  // Here we can add global components, plugins, routes, etc.
  init: (options: { app: App; router: Router; basePath: string }) => Promise<void>
  // Any cleanup we might have
  destroy?: (options: { app: App; router: Router }) => void
}

export type MfeConfig = {
  name: string
  loader: () => Promise<MFE>
}
