<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { fetchAllPayslipLogs } from '../api/api';
import { sentAt } from '../logTime';

// Fields written by the server's /email/send-payslip route (newest first).
type EmailLog = {
  id: string;
  at: number; // epoch ms, from date + timeSent
  date: string; // YYYY-MM-DD, UTC
  timeSent: string; // UTC
  batchId?: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  recipientName: string;
  recipientEmail: string;
  recipientWorkerNum: string;
  successful: boolean;
};
type Batch = { id: string; at: number; by: string; from: string; subject: string; rows: EmailLog[]; sent: number; failed: number };

// /logs lists batches (one per Send); /logs/:batchId shows one batch's emails.
const props = defineProps<{ batchId?: string }>();

const logs = ref<EmailLog[]>([]);
const loading = ref(true);
const error = ref('');
onMounted(async () => {
  try {
    logs.value = (await fetchAllPayslipLogs()).data.map((l: EmailLog) => ({ ...l, at: sentAt(l.date, l.timeSent) }));
  } catch {
    error.value = 'Could not load the log. Try again in a moment.';
  } finally {
    loading.value = false;
  }
});

// ponytail: grouped in the browser from the newest 500 rows the server returns; a batch
// older than that is cut short. Page on the server if the log outgrows it.
const batches = computed<Batch[]>(() => {
  const by = new Map<string, Batch>();
  for (const l of logs.value) {
    const id = l.batchId || l.id; // very old rows have no batch: each is its own
    let b = by.get(id);
    if (!b) by.set(id, (b = { id, at: l.at, by: l.senderName, from: l.senderEmail, subject: l.subject, rows: [], sent: 0, failed: 0 }));
    b.rows.push(l);
    b.at = Math.min(b.at, l.at);
    l.successful ? b.sent++ : b.failed++;
  }
  return [...by.values()].sort((a, b) => b.at - a.at);
});
const batch = computed(() => (props.batchId ? batches.value.find((b) => b.id === props.batchId) : undefined));

type Filter = 'all' | 'sent' | 'failed';
const filter = ref<Filter>('all');
watch(() => props.batchId, () => (filter.value = 'all')); // same component instance across batches
const shown = computed(() =>
  (batch.value?.rows ?? [])
    .filter((r) => filter.value === 'all' || r.successful === (filter.value === 'sent'))
    .sort((a, b) => a.at - b.at),
);

const when = (ts: number) =>
  new Date(ts).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const time = (ts: number) => new Date(ts).toLocaleTimeString('en-GB');
</script>

<template>
  <section v-if="loading" class="card"><div class="empty muted">Loading…</div></section>
  <section v-else-if="error" class="card"><div role="alert" class="empty">{{ error }}</div></section>

  <!-- One batch -->
  <template v-else-if="batchId">
    <nav aria-label="Breadcrumb" class="crumb">
      <RouterLink to="/logs" class="lnk">Logs</RouterLink><span aria-hidden="true">›</span>
      <span>{{ batch ? when(batch.at) : 'Batch' }}</span>
    </nav>
    <section v-if="!batch" class="card"><div class="empty"><b>Batch not found</b></div></section>
    <template v-else>
      <div class="bar">
        <h2>Delivery details</h2>
        <span v-if="batch.sent" class="pill c-sent">{{ batch.sent }} sent</span>
        <span v-if="batch.failed" class="pill c-bad">{{ batch.failed }} failed</span>
        <span class="sp"></span>
        <RouterLink v-if="batch.failed" to="/" class="lnk">Back to Send</RouterLink>
      </div>
      <div class="detail">
        <section class="card info">
          <dl>
            <dt>Sent by</dt><dd>{{ batch.by }} &lt;{{ batch.from }}&gt;</dd>
            <dt>Subject</dt><dd class="strong">{{ batch.subject || '—' }}</dd>
            <dt>Payslips</dt><dd>{{ batch.rows.length }}</dd>
          </dl>
        </section>
        <section class="card">
          <div class="head">
            <span class="seg" role="tablist" aria-label="Emails">
              <button v-for="f in (['all', 'sent', 'failed'] as const)" :key="f" role="tab" :aria-selected="filter === f" :class="{ on: filter === f }" @click="filter = f">
                {{ f === 'all' ? 'All' : f === 'sent' ? 'Sent' : 'Failed' }}
                {{ f === 'all' ? batch.rows.length : f === 'sent' ? batch.sent : batch.failed }}
              </button>
            </span>
          </div>
          <div v-if="!shown.length" class="empty muted">No emails</div>
          <div v-else class="scroll">
            <table class="t">
              <thead>
                <tr>
                  <th scope="col" style="width: 14%">Worker</th>
                  <th scope="col" style="width: 24%">Name</th>
                  <th scope="col" style="width: 36%">Sent to</th>
                  <th scope="col" style="width: 12%">Status</th>
                  <th scope="col" style="width: 14%">Time</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="l in shown" :key="l.id">
                  <th scope="row">{{ l.recipientWorkerNum }}</th>
                  <td>{{ l.recipientName }}</td>
                  <td>{{ l.recipientEmail }}</td>
                  <td><span class="pill" :class="l.successful ? 'c-sent' : 'c-bad'">{{ l.successful ? 'Sent' : 'Failed' }}</span></td>
                  <td class="muted">{{ time(l.at) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </template>
  </template>

  <!-- All batches -->
  <section v-else class="card">
    <div class="head"><h3>Sent payslips</h3></div>
    <div v-if="!batches.length" class="empty"><b>Nothing sent yet</b></div>
    <div v-else class="scroll">
      <table class="t">
        <thead>
          <tr>
            <th scope="col" style="width: 20%">Date</th>
            <th scope="col" style="width: 18%">Sent by</th>
            <th scope="col" style="width: 34%">Subject</th>
            <th scope="col" class="num" style="width: 10%">Payslips</th>
            <th scope="col" style="width: 18%">Delivery</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in batches" :key="b.id" class="row">
            <th scope="row"><RouterLink :to="`/logs/${b.id}`" class="open">{{ when(b.at) }}</RouterLink></th>
            <td class="muted">{{ b.by }}</td>
            <td>{{ b.subject }}</td>
            <td class="num">{{ b.rows.length }}</td>
            <td>
              <span class="pills">
                <span v-if="b.sent" class="pill c-sent">{{ b.sent }} sent</span>
                <span v-if="b.failed" class="pill c-bad">{{ b.failed }} failed</span>
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.head { display: flex; align-items: center; gap: 12px; padding: 12px 20px; }
.empty { padding: 40px 20px; text-align: center; border-top: 1px solid var(--border-default); }
.empty b { font-size: 15px; font-weight: 600; color: var(--text-strong); }
.scroll { overflow-x: auto; }
.row { cursor: pointer; }
.row:hover { background: var(--bg-app); }
.open { color: var(--text-strong); text-decoration: none; }
.open::after { content: ''; position: absolute; inset: 0; } /* whole row clickable */
.row { position: relative; }
.pills { display: inline-flex; flex-wrap: wrap; gap: 6px; }
.crumb { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--text-body); }
.crumb .lnk { text-decoration: none; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.bar h2 { font-size: 17px; line-height: 24px; font-weight: 600; color: var(--text-strong); }
.detail { display: grid; grid-template-columns: 320px minmax(0, 1fr); gap: 20px; align-items: start; }
@media (max-width: 900px) { .detail { grid-template-columns: 1fr; } }
.info dl { margin: 0; padding: 16px 20px; display: grid; grid-template-columns: 80px 1fr; gap: 10px 12px; font-size: 13px; }
.info dt { color: var(--text-secondary); }
.info dd { margin: 0; color: var(--text-body); word-break: break-word; }
.info .strong { font-weight: 600; color: var(--text-strong); }
</style>
