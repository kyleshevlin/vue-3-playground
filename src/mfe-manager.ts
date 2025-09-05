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

  /**
   * Initializes the MFE manager with the app and router
   * By passing them in, we're able to decouple the management of
   * MFEs from the App and Router classes. Rather, when an MFE
   * is initialized, it's passed these values and they can manage
   * adding their own routes and components.
   */
  constructor({ app, router }: { app: App; router: Router }) {
    this.app = app
    this.router = router
  }

  /**
   * Stores the MFE configs for future loading
   * Additionally, registers the wildcard route for the MFE
   */
  async registerMfe(mfeConfig: MfeConfig) {
    this.mfeConfigs.set(mfeConfig.name, mfeConfig)

    this.registerWildcardRoute(mfeConfig)
  }

  /**
   * Helper ensuring wildcard route consistency
   */
  private wildcardRouteName(mfeName: string) {
    return `mfe-${mfeName}-wildcard`
  }

  /**
   * We need to register a wildcard route for the MFE so that any
   * attempt to access a route in an MFE triggers the loading of the
   * MFE. We remove this route once the MFE is loaded and has added
   * its own routes so we can continue to the intended route.
   */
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

  /**
   * Loads the MFE in the background so that the MFELoader is displayed
   * Once the MFE loads, we replace the current route with the intended
   * one, which ensures that Vue Router reevaluates what should be
   * rendered and shows the correct components.
   */
  private async loadMfeInBackground(mfeName: string, fullPath: string) {
    try {
      await this.ensureMfeLoaded(mfeName)
      await this.router.replace(fullPath)
    } catch (error) {
      // TODO: We need to do something here. Redirect to an error page?
      throw error
    }
  }

  /**
   * Calls the MFE loader and manages handling the promises so that we
   * don't call the loader multiple times for the same MFE.
   */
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

  /**
   * Loads and initializes the MFE
   * Handles the race between the MFE loader and the too long timeout
   */
  async loadMfe(mfeName: string) {
    if (this.loadedMFEs.has(mfeName)) {
      return this.loadedMFEs.get(mfeName) as MFE
    }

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

  /**
   * Unloads the MFE and reregisters the wildcard route so that it can
   * be loaded again if needed.
   *
   * Could be useful for memory management
   */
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
