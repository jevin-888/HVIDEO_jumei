import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/store/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: () => import('../layout/Index.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { title: '首页', icon: 'HomeFilled' }
      },
      // 系统管理
      {
        path: 'system/departments',
        name: 'Departments',
        component: () => import('../views/system/Departments.vue'),
        meta: { title: '部门管理', icon: 'OfficeBuilding' }
      },
      {
        path: 'system/roles',
        name: 'Roles',
        component: () => import('../views/system/Roles.vue'),
        meta: { title: '角色管理', icon: 'Lock' }
      },
      {
        path: 'system/admins',
        name: 'Admins',
        component: () => import('../views/system/Admins.vue'),
        meta: { title: '管理员管理', icon: 'UserFilled' }
      },
      {
        path: 'system/operation-logs',
        name: 'OperationLogs',
        component: () => import('../views/system/OperationLogs.vue'),
        meta: { title: '操作日志', icon: 'Document' }
      },
      {
        path: 'system/login-logs',
        name: 'LoginLogs',
        component: () => import('../views/system/LoginLogs.vue'),
        meta: { title: '登录日志', icon: 'Clock' }
      },
      {
        path: 'system/database',
        name: 'Database',
        component: () => import('../views/system/Database.vue'),
        meta: { title: '数据库管理', icon: 'DataLine' }
      },
      // 平台管理
      {
        path: 'platform/info',
        name: 'PlatformInfo',
        component: () => import('../views/platform/Info.vue'),
        meta: { title: '平台信息', icon: 'Setting' }
      },
      {
        path: 'platform/banners',
        name: 'Banners',
        component: () => import('../views/platform/Banners.vue'),
        meta: { title: '轮播图管理', icon: 'Picture' }
      },
      {
        path: 'platform/payment',
        name: 'PaymentSettings',
        component: () => import('../views/platform/Payment.vue'),
        meta: { title: '收款设置', icon: 'Money' }
      },
      // 会员管理
      {
        path: 'members/list',
        name: 'Members',
        component: () => import('../views/members/List.vue'),
        meta: { title: '会员列表', icon: 'User' }
      },
      // 商家管理
      {
        path: 'merchants/list',
        name: 'Merchants',
        component: () => import('../views/merchants/List.vue'),
        meta: { title: '商家管理', icon: 'Shop' }
      },
      // 活动管理
      {
        path: 'activities/list',
        name: 'Activities',
        component: () => import('../views/activities/List.vue'),
        meta: { title: '特惠活动', icon: 'Flag' }
      },
      {
        path: 'activities/signups',
        name: 'ActivitySignups',
        component: () => import('../views/activities/Signups.vue'),
        meta: { title: '活动报名记录', icon: 'List' }
      },
      // 特价产品管理
      {
        path: 'products/special',
        name: 'SpecialProducts',
        component: () => import('../views/products/Special.vue'),
        meta: { title: '特价产品', icon: 'Goods' }
      },
      {
        path: 'products/signups',
        name: 'ProductSignups',
        component: () => import('../views/products/Signups.vue'),
        meta: { title: '报名记录', icon: 'List' }
      },
      // 服务管理
      {
        path: 'services/categories',
        name: 'ServiceCategories',
        component: () => import('../views/services/Categories.vue'),
        meta: { title: '服务分类', icon: 'Grid' }
      },
      {
        path: 'services/list',
        name: 'Services',
        component: () => import('../views/services/List.vue'),
        meta: { title: '服务管理', icon: 'Tools' }
      },
      {
        path: 'services/orders',
        name: 'ServiceOrders',
        component: () => import('../views/services/Orders.vue'),
        meta: { title: '服务订单', icon: 'Document' }
      },
      {
        path: 'services/reviews',
        name: 'ServiceReviews',
        component: () => import('../views/services/Reviews.vue'),
        meta: { title: '服务评价', icon: 'Star' }
      },
      {
        path: 'services/repairmen',
        name: 'Repairmen',
        component: () => import('../views/services/Repairmen.vue'),
        meta: { title: '维修员管理', icon: 'Avatar' }
      },
      // 积分商城管理
      {
        path: 'points/categories',
        name: 'PointCategories',
        component: () => import('../views/points/Categories.vue'),
        meta: { title: '商品分类', icon: 'Grid' }
      },
      {
        path: 'points/products',
        name: 'PointProducts',
        component: () => import('../views/points/Products.vue'),
        meta: { title: '积分商品', icon: 'Goods' }
      },
      {
        path: 'points/exchange-records',
        name: 'ExchangeRecords',
        component: () => import('../views/points/ExchangeRecords.vue'),
        meta: { title: '兑换记录', icon: 'ShoppingCart' }
      },
      {
        path: 'points/records',
        name: 'PointRecords',
        component: () => import('../views/points/Records.vue'),
        meta: { title: '积分明细', icon: 'List' }
      },
      {
        path: 'points/statistics',
        name: 'PointStatistics',
        component: () => import('../views/points/Statistics.vue'),
        meta: { title: '积分统计', icon: 'DataAnalysis' }
      },
      {
        path: 'points/point-rules',
        name: 'PointRules',
        component: () => import('../views/services/PointRules.vue'),
        meta: { title: '积分规则', icon: 'Coin' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()

  if (to.path === '/login') {
    if (userStore.token) {
      next('/')
    } else {
      next()
    }
  } else {
    if (!userStore.token) {
      next('/login')
    } else {
      next()
    }
  }
})

export default router
