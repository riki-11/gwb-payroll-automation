<script setup lang="ts">
import { watch } from 'vue';
import { RouterLink, RouterView } from 'vue-router';
import { useUserStore } from './stores/userStore';
import { useProductionStore } from './stores/production';

const user = useUserStore();
const production = useProductionStore();
watch(() => user.getUserEmail, (signedIn) => signedIn && production.load(), { immediate: true });
const logoutUrl = `${import.meta.env.VITE_API_BASE_URL}/auth/logout`;
</script>

<template>
  <v-app>
    <div v-if="user.testMode" class="test" role="status">
      Test mode — {{ user.fakeSend ? 'no login, emails are not sent' : 'emails go only to the test recipient list' }}; the log shows test sends only; template edits here change the real templates
    </div>
    <header class="band">
      <span class="wordmark">GRIFFIN WILLIAMS</span>
      <span class="wordmark-sub">ENTERTAINMENT</span>
      <span class="sp"></span>
      <span class="who" v-if="user.getUserName">{{ user.getUserName }}</span>
      <a v-if="!user.fakeSend" class="lnk" :href="logoutUrl">Log out</a>
    </header>
    <main class="page">
      <div class="top">
        <h1>Payslips</h1>
        <nav class="seg" aria-label="Pages">
          <RouterLink to="/" active-class="" exact-active-class="on">Send</RouterLink>
          <RouterLink to="/logs" active-class="" exact-active-class="on">Logs</RouterLink>
          <RouterLink to="/templates" active-class="" exact-active-class="on">Templates</RouterLink>
        </nav>
        <span class="sp"></span>
        <select v-if="$route.path === '/' || $route.path === '/templates'" class="inp picker" aria-label="Production" v-model="production.id">
          <option v-for="p in production.active" :key="p.productionId" :value="p.productionId">{{ p.name }}</option>
        </select>
      </div>
      <!-- Kept alive so a trip to Logs does not lose generated payslips or their sent status. -->
      <RouterView v-slot="{ Component }">
        <KeepAlive include="SendPage"><component :is="Component" /></KeepAlive>
      </RouterView>
    </main>
  </v-app>
</template>

<style scoped>
.test { background: var(--status-attention-bg); color: var(--status-attention-fg); border-bottom: 1px solid var(--status-attention-border); padding: 6px 40px; font-size: 13px; font-weight: 500; }
.band { background: var(--bg-header); border-bottom: 1px solid var(--border-default); padding: 12px 40px; display: flex; align-items: baseline; gap: 10px; }
.wordmark { font-weight: 700; font-size: 15px; letter-spacing: 0.04em; color: var(--brand-logo); }
.wordmark-sub { font-size: 11px; font-weight: 500; letter-spacing: 0.14em; color: var(--brand-logo); }
.who { font-size: 13px; color: var(--text-muted); }
.page { display: flex; flex-direction: column; gap: 18px; padding: 24px 40px 48px; max-width: 1280px; width: 100%; margin: 0 auto; }
.top { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 20px; }
.picker { width: auto; font-weight: 500; padding: 0 14px; }
</style>
