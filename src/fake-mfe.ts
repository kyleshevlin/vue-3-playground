import { h } from 'vue'
import type { MFE } from './mfe'
import { RouterView } from 'vue-router'

const fakeMfe: MFE = {
  init: async ({ /* app, */ basePath, router }) => {
    /*
     * app.component('Some global component', SomeGlobalComponent)
     * app.use(SomePlugin)
     * app.use(translationPlugin)
     * etc
     */

    router.addRoute({
      path: `${basePath}/fake-mfe`,
      name: 'fake-mfe-root',
      component: {
        render: () => h('div', [h('div', 'Fake MFE'), h(RouterView)]),
      },
      children: [
        {
          path: 'foo',
          component: {
            render: () => h('div', 'Foo'),
          },
        },
        {
          path: 'bar',
          component: {
            render: () => h('div', 'Bar'),
          },
        },
      ],
    })
  },
  destroy: ({ router }) => {
    // I wonder if this removes all the children too?
    router.removeRoute('fake-mfe-root')
  },
}

export default fakeMfe
