import { h } from 'vue'
import type { MFE } from './mfe-manager'
import { RouterView } from 'vue-router'

const fakeMfe: MFE = {
  init: async ({ router, basePath }) => {
    router.addRoute({
      path: `${basePath}/fake-mfe`,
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
  destroy: () => {
    console.log('Destroyed fake MFE')
  },
}

export default fakeMfe
