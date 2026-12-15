<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { fetchAllPayslipLogs } from '../api/api';

// Fields written by the server's /email/send-payslip route (newest first).
type EmailLog = {
  id: string;
  recipientName: string;
  recipientEmail: string;
  recipientWorkerNum: string;
  date: string; // YYYY-MM-DD
  timeSent: string;
  successful: boolean;
};

const logs = ref<EmailLog[]>([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    logs.value = (await fetchAllPayslipLogs()).data;
  } catch {
    error.value = 'Could not load the log. Try again in a moment.';
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <section class="card">
    <div class="head"><h3>Sent payslips</h3></div>
    <div v-if="loading" class="empty muted">Loading…</div>
    <div v-else-if="error" role="alert" class="empty">{{ error }}</div>
    <div v-else-if="!logs.length" class="empty"><b>Nothing sent yet</b></div>
    <div v-else class="scroll">
      <table class="t">
        <thead>
          <tr>
            <th scope="col" style="width: 16%">Time</th>
            <th scope="col" style="width: 12%">Worker</th>
            <th scope="col" style="width: 24%">Name</th>
            <th scope="col" style="width: 34%">Sent to</th>
            <th scope="col" style="width: 14%">Result</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="l in logs" :key="l.id">
            <td class="muted">{{ l.date }} {{ l.timeSent }}</td>
            <th scope="row">{{ l.recipientWorkerNum }}</th>
            <td>{{ l.recipientName }}</td>
            <td>{{ l.recipientEmail }}</td>
            <td><span class="pill" :class="l.successful ? 'c-sent' : 'c-bad'">{{ l.successful ? 'Sent' : 'Failed' }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.head { padding: 12px 20px; }
.empty { padding: 40px 20px; text-align: center; border-top: 1px solid var(--border-default); }
.empty b { font-size: 15px; font-weight: 600; color: var(--text-strong); }
.scroll { overflow-x: auto; }
</style>
