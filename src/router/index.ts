import { createRouter, createWebHistory, type NavigationGuard } from 'vue-router'
import IndexView from '../views/IndexView.vue'
import HomeView from '../views/HomeView.vue'
import { h, defineComponent } from 'vue'
import { RouterView } from 'vue-router'

const hasChildrenView = defineComponent({
  name: 'has-children',
  render: () =>
    h('div', { style: { border: '1px solid green', padding: '10px' } }, [
      h('div', 'Has Children'),
      h(RouterView),
    ]),
})

const randomlyGuard: NavigationGuard = () => {
  const result = Boolean(Math.random() > 0.5)

  console.log('randomlyGuard', result)
  return result
}

const alwaysAllow: NavigationGuard = () => {
  console.log('alwaysAllow')
  return true
}

const alwaysDeny: NavigationGuard = () => {
  console.log('alwaysDeny')
  return false
}

const goHome: NavigationGuard = () => {
  console.log('goHome')
  return { path: '/' }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: IndexView,
      children: [
        {
          path: '',
          name: 'home',
          component: HomeView,
        },
        {
          path: 'about',
          name: 'about',
          beforeEnter: [randomlyGuard],
          component: () => import('../views/AboutView.vue'),
        },
        {
          path: 'has-children',
          component: hasChildrenView,
          children: [
            {
              path: 'child-1',
              component: defineComponent({
                render: () =>
                  h('div', { style: { border: '1px solid orange', padding: '10px' } }, 'Child 1'),
              }),
            },
            {
              path: 'child-2',
              component: defineComponent({
                render: () =>
                  h('div', { style: { border: '1px solid orange', padding: '10px' } }, 'Child 2'),
              }),
            },
          ],
        },
        {
          path: 'not-found',
          component: () => import('../views/NotFoundView.vue'),
        },
        {
          path: ':wildcard(.*)*',
          name: 'not-found',
          redirect: (to) => {
            if (to.path === '/foo') {
              return { path: '/' }
            }

            return { path: '/not-found' }
          },
        },
      ],
    },
  ],
})

export default router
