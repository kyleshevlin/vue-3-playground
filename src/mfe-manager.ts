import { type App } from 'vue'
import MFELoader from './components/MFELoader.vue'
import type { Router, RouteRecordRaw } from 'vue-router'

export type MFE = {
  // Here we can add global components, plugins, routes, etc.
  init: (options: { app: App; router: Router; basePath: string }) => Promise<void>
  // Any cleanup we might have
  destroy?: () => void
}

type MfeConfig = {
  name: string
  loader: () => Promise<MFE>
}

export const TOO_LONG_TIMEOUT = 5000

export class MfeManager {
  private app: App
  private router: Router
  private loadedMFEs: Map<string, MFE> = new Map()
  private mfeConfigs: Map<string, MfeConfig> = new Map()
  private loadingPromises: Map<string, Promise<MFE>> = new Map()

  constructor({ app, router }: { app: App; router: Router }) {
    this.app = app
    this.router = router
  }

  async registerMfe(mfeConfig: MfeConfig) {
    this.mfeConfigs.set(mfeConfig.name, mfeConfig)

    this.registerWildcardRoute(mfeConfig)
  }

  private wildcardRouteName(mfeName: string) {
    return `mfe-${mfeName}-wildcard`
  }

  private registerWildcardRoute(mfeConfig: MfeConfig) {
    const wildcardRoute: RouteRecordRaw = {
      path: `/mfe/${mfeConfig.name}/:pathMatch(.*)*`,
      name: this.wildcardRouteName(mfeConfig.name),
      component: MFELoader,
      beforeEnter: async (to, _from, next) => {
        // Do not actually guard the route, show the loading component
        next()

        // Begin loading the MFE in the background
        this.loadMfeInBackground(mfeConfig.name, to.fullPath)
      },
      meta: {
        mfeName: mfeConfig.name,
        isWildcard: true,
      },
    }

    this.router.addRoute(wildcardRoute)
  }

  private async loadMfeInBackground(mfeName: string, fullPath: string) {
    try {
      await this.ensureMfeLoaded(mfeName)
      await this.router.replace(fullPath)
    } catch (error) {
      // TODO: We need to do something here. Redirect to an error page?
      throw error
    }
  }

  private async ensureMfeLoaded(mfeName: string) {
    if (this.loadedMFEs.has(mfeName)) {
      return this.loadedMFEs.get(mfeName)
    }

    if (this.loadingPromises.has(mfeName)) {
      return this.loadingPromises.get(mfeName)
    }

    const loadingPromise = this.loadMfe(mfeName)
    this.loadingPromises.set(mfeName, loadingPromise)

    try {
      const mfe = await loadingPromise
      this.loadedMFEs.set(mfeName, mfe)
    } finally {
      this.loadingPromises.delete(mfeName)
    }
  }

  async loadMfe(mfeName: string) {
    const config = this.mfeConfigs.get(mfeName)

    if (!config) {
      throw new Error(`MFE ${mfeName} not registered`)
    }

    try {
      // Type this with never since it never resolves, just rejects
      // this lets TS know that the result of the Promise is
      // an MFE type
      const tookTooLongPromise = new Promise<never>((resolve, reject) => {
        setTimeout(() => {
          reject(new Error('MFE loading took too long'))
        }, TOO_LONG_TIMEOUT)
      })

      const mfe = await Promise.race([config.loader(), tookTooLongPromise])

      // If the MFE successfully loads we can remove the wildcard route
      this.router.removeRoute(this.wildcardRouteName(mfeName))

      if (mfe.init) {
        await mfe.init({
          app: this.app,
          router: this.router,
          basePath: `/mfe/${mfeName}`,
        })
      }

      this.loadedMFEs.set(mfeName, mfe)
      return mfe
    } catch (error) {
      throw error
    }
  }

  unloadMFE(mfeName: string) {
    const mfe = this.loadedMFEs.get(mfeName)
    mfe?.destroy?.()

    // Reregister the wildcard route for future deep links
    const mfeConfig = this.mfeConfigs.get(mfeName)
    if (mfeConfig) {
      this.registerWildcardRoute(mfeConfig)
    }

    this.loadedMFEs.delete(mfeName)
  }
}
