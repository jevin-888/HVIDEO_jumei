import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('admin_token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('admin_user') || 'null'))

  // 登录
  function login(tokenValue, userInfoValue) {
    token.value = tokenValue
    userInfo.value = userInfoValue
    localStorage.setItem('admin_token', tokenValue)
    localStorage.setItem('admin_user', JSON.stringify(userInfoValue))
  }

  // 退出登录
  function logout() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
    // router.push('/login')
    window.location.href = '/login'
  }

  return {
    token,
    userInfo,
    login,
    logout
  }
})
