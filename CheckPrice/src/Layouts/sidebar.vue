<template>
  <div class="flex h-screen">
    <div
      v-if="showSidebar"
      id="app-navigation"
      :inert="!visible"
      class="surface-900 text-white h-full fixed top-0 left-0 sidebar flex flex-column"
      :style="{ width: visible ? '16rem' : '0', backgroundColor: '#1f2937' }"
    >
      <div class="p-3 text-xl font-bold border-bottom-1 border-700" style="color: #ffffff;">
        Check Price
      </div>

      <ul class="list-none p-2 m-0 flex-grow-1 overflow-auto">
         
        <li>
          <RouterLink
            to="/"
            class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline"
          >
            <i class="pi pi-box mr-3"></i>
            <span>ផលិតផល</span>
          </RouterLink>
        </li>
        <li v-if="userRole === 'admin'">
          <RouterLink
            to="/category"
            class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline"
          >
            <i class="pi pi-objects-column mr-3"></i>
            <span>ឈ្មោះប្រភេទ</span>
          </RouterLink>
        </li>
        <li v-if="userRole === 'admin'">
          <RouterLink
            to="/role"
            class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline"
          >
            <i class="pi pi-objects-column mr-3"></i>
            <span>តួនាទី</span>
          </RouterLink>
        </li>
        <li v-if="userRole === 'admin'">
          <RouterLink
            to="/user"
            class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline"
          >
            <i class="pi pi-objects-column mr-3"></i>
            <span>អ្នកប្រើប្រាស់</span>
          </RouterLink>
        </li>
        <li v-if="userRole === 'admin'">
          <RouterLink
            to="/branch"
            class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline"
          >
            <i class="pi pi-objects-column mr-3"></i>
            <span>សាខា</span>
          </RouterLink>
        </li>
        <li>
          <RouterLink to="/product-cost" class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline">
            <i class="pi pi-tag mr-3"></i>
            <span>ថ្លៃដើមផលិតផល</span>
          </RouterLink>
        </li>
        <li>
          <RouterLink to="/customer" class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline">
            <i class="pi pi-users mr-3"></i>
            <span>អតិថិជន</span>
          </RouterLink>
        </li>
      </ul>

      <div class="p-2 border-top-1 border-700">
        <RouterLink to="/profile" class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline">
          <i class="pi pi-user mr-3" aria-hidden="true"></i>
          <span>ប្រូហ្វាល់</span>
        </RouterLink>
        <RouterLink
          to="/login"
            @click="logout"
          class="flex align-items-center p-3 border-round hover:surface-700 text-white no-underline"
        >
          <i class="pi pi-sign-out mr-3"></i>
          <span>Logout</span>
        </RouterLink>
      </div>
    </div>

    <button v-if="showSidebar && visible && isMobile" class="nav-backdrop" aria-label="Close navigation" @click="toggle" />
    <div
      class="flex-1 min-h-screen content"
      :style="{ marginLeft: showSidebar && visible && !isMobile ? '16rem' : '0' }"
    >

      <div v-if="showSidebar" class="top-bar surface-0 p-2 shadow-1 flex align-items-center justify-content-between">
        <div class="flex align-items-center">
          <Button icon="pi pi-bars" aria-label="Toggle navigation" aria-controls="app-navigation" :aria-expanded="visible" class="p-button-text" @click="toggle" />
          <span class="ml-2 font-bold text-2xl">{{ pageTitle }}</span>
        </div>
         <div>
          <Button v-if="!isLoggedIn" label="Login" class="p-button-text" @click="login" />  
         </div>
      </div>

      <div>
        <router-view />
      </div>
    </div>
  </div>
</template>

<script setup>
import  { useAuth } from '@/composable/useAuth'
import { ref, computed, onMounted, watch } from 'vue'
import { useDevice } from '@/hook/useDevice'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'

const route = useRoute()
const router = useRouter()

const { logout: clearSession } = useAuth()

const visible = ref(false)
const { isMobile } = useDevice()
watch(() => route.fullPath, () => {
  if (isMobile.value) visible.value = false
})
const isLoggedIn = ref(false)

const userRole = ref('')

function getUserRole() {
  const user = localStorage.getItem('user')

  if (!user) {
    return null
  }

  const userRoles = JSON.parse(user)

  userRole.value =  userRoles.role_name || ''
 
  return userRole.value
}


/* ✅ Check login status from localStorage */
const checkLogin = () => {
  isLoggedIn.value = localStorage.getItem('user')
}

/* Run on page load */
onMounted(() => {
  checkLogin()
  getUserRole()
})

/* Sidebar logic */
const showSidebar = computed(() => !route.meta.hideSidebar)
const pageTitle = computed(() => route.meta.title || '')

const toggle = () => {
  visible.value = !visible.value
}

/* ✅ Login */
const login = () => {
  router.push('/login')
}

/* ✅ Logout */
const logout = () => {
  clearSession()
  isLoggedIn.value = false
  router.push('/login')
}

/* ✅ Optional: sync across tabs */
window.addEventListener('storage', checkLogin)
</script>


<style scoped>
.sidebar {
  z-index: 22;
  max-width: 85vw;
  overflow: hidden;
  transition: width 0.3s ease;
  background-color: #1f2937 !important;
}

.sidebar :deep(span) {
  color: #ffffff !important;
}

.sidebar :deep(a:hover) {
  background-color: #374151 !important;
  color: #ffffff !important;
}

.sidebar :deep(a:hover span) {
  color: #ffffff !important;
}

.content {
  min-width: 0;
  transition: margin-left 0.3s ease;
}
.nav-backdrop {
  position: fixed;
  inset: 0;
  z-index: 21;
  border: 0;
  background: rgb(0 0 0 / 45%);
}

/* Top Bar Fixed */
.top-bar {
  position: sticky;
  top: 0;
  z-index: 10;
}
</style>
