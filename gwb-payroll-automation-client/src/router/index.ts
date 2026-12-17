import { createRouter, createWebHistory } from 'vue-router';
import SendPage from '../components/send/SendPage.vue';
import PayslipLogsPage from '../components/PayslipLogsPage.vue';
import TemplatesPage from '../components/templates/TemplatesPage.vue';
import { useUserStore } from '../stores/userStore';
import { checkAuthStatus } from '../api/api';

const backendUrl = import.meta.env.VITE_API_BASE_URL;

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: SendPage },
    { path: '/logs', component: PayslipLogsPage, alias: '/payslip-logs' },
    { path: '/templates', component: TemplatesPage },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
});

// Every page is behind Microsoft login. The session is checked once per page load.
let checked = false;
router.beforeEach(async () => {
  const user = useUserStore();
  if (!checked) {
    try {
      const { data } = await checkAuthStatus();
      if (data.isAuthenticated) user.setUserInfo(data.email, data.name);
      user.testMode = !!data.testMode;
      user.fakeSend = !!data.fakeSend;
    } catch (e) {
      console.error('Could not check login status', e);
    }
    checked = true;
  }
  if (!user.getUserEmail) {
    window.location.href = `${backendUrl}/auth/login`;
    return false;
  }
});

export default router;
