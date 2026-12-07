// src/router.js
import { useAuth } from '@/composable/useAuth'
import { createRouter, createWebHistory } from 'vue-router'
import CategoryList from '@/Category/CategoryList.vue'
import Products from '@/Product/ProductList.vue'
import RoleList from '@/Role/RoleList.vue'
import UserList from '@/User/Userlist.vue'
import BranchList from '@/Branch/BranchList.vue'
import Login from '@/Auth/Login.vue'
import NotFound from '@/NotFound.vue'

// Define routes
const routes = [
{
    path: '/',
    name: 'Products',
    component: Products,
    meta: { title: 'បញ្ជីផលិតផល' }
  },
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { hideSidebar: true }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: () => import('@/User/Profile.vue'),
    meta: { title: 'ប្រូហ្វាល់' }
  },
  {
    path: '/category',
    name: 'CategoryList',
    component: CategoryList,
    meta: { title: 'ឈ្មោះប្រភេទ' }
  },
  {
    path: '/role',
    name: 'RoleList',
    component: RoleList,
    meta: { title: 'តួនាទី' }
  },
  {
    path: '/user',
    name: 'UserList',
    component: UserList,
    meta: { title: 'អ្នកប្រើប្រាស់' }
  },
  {
    path: '/product-cost',
    name: 'ProductCosts',
    component: () => import('@/Product/ProductCosts.vue'),
    meta: { title: 'ថ្លៃដើមផលិតផល' }
  },
  {
    path: '/customer',
    name: 'CustomerList',
    component: () => import('@/Customer/CustomerList.vue'),
    meta: { title: 'អតិថិជន' }
  },
  {
    path: '/branch',
    name: 'BranchList',
    component: BranchList,
    meta: { title: 'សាខា' }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: NotFound
  }
]

// Create router
const router = createRouter({
  history: createWebHistory(),
  routes
})

const { isLoggedIn } = useAuth()

router.beforeEach((to) => {
  if(to.name !== 'Login' && !isLoggedIn()){
    return { name: 'Login', query: { redirect: to.fullPath }}
  }
  if(to.name === 'Login' && isLoggedIn()) {
    return { name: 'Products' }
  }
})

export default router
