<script setup lang="ts">
import { computed } from 'vue';
import type { Row } from './rows';

const props = defineProps<{ rows: Row[]; sheetProblems: string[]; sending: boolean }>();
const emit = defineEmits<{ send: []; retry: [row: Row] }>();

const ready = computed(() => props.rows.filter((r) => r.sendable).length);
const selected = computed(() => props.rows.filter((r) => r.sendable && r.checked && r.status !== 'sent').length);
const sent = computed(() => props.rows.filter((r) => r.status === 'sent').length);

// One line per problem; only a failed send has a fix action here (fix the sheet for the rest).
const attention = computed(() => [
  ...props.sheetProblems.map((text) => ({ key: text, no: 'Sheet', text, row: undefined as Row | undefined, soft: false })),
  ...props.rows.flatMap((r) => [
    ...r.problems.map((p) => ({ key: r.no + p.text, no: r.no, text: p.text, row: undefined as Row | undefined, soft: !p.blocking })),
    ...(r.status === 'failed' && !props.sending ? [{ key: r.no + 'failed', no: r.no, text: r.sendError ?? 'Email failed', row: r, soft: false }] : []),
  ]),
]);
</script>

<template>
  <section class="card">
    <div class="top"><h3>Recipients</h3></div>
    <div class="count">
      <div class="big"><b>{{ ready }}</b><span>of {{ rows.length }} payslips ready</span></div>
      <div class="meter"><div :style="{ width: `${Math.round((ready / Math.max(rows.length, 1)) * 100)}%` }"></div><div class="rest"></div></div>
      <div class="sum">{{ sent }} sent · {{ selected }} selected</div>
    </div>
    <template v-if="attention.length">
      <div class="att-h">Needs attention</div>
      <div class="att-list">
        <div v-for="a in attention" :key="a.key" class="att" :class="{ soft: a.soft }">
          <b>{{ a.no }}</b><span>{{ a.text }}</span><span class="sp"></span>
          <button v-if="a.row" class="lnk" @click="emit('retry', a.row)">Retry</button>
        </div>
      </div>
    </template>
    <div class="go">
      <button class="btn p w" :disabled="sending || selected === 0" @click="emit('send')">
        {{ sending ? 'Sending…' : `Send ${selected} payslip${selected === 1 ? '' : 's'}…` }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.top { padding: 16px 20px 4px; }
.count { padding: 8px 20px 18px; border-bottom: 1px solid var(--bg-subtle); display: flex; flex-direction: column; gap: 10px; }
.big { display: flex; align-items: baseline; gap: 8px; }
.big b { font-size: 30px; line-height: 36px; font-weight: 600; }
.big span { font-size: 13.5px; color: var(--text-secondary); }
.meter { display: flex; gap: 2px; height: 8px; border-radius: 4px; background: var(--bg-subtle); overflow: hidden; }
.meter div:first-child { background: var(--brand-solid); }
.meter .rest { flex: 1; background: var(--status-attention-bar); }
.sum { font-size: 12.5px; color: var(--text-muted); }
.att-h { padding: 12px 20px 6px; font-size: 12px; font-weight: 600; color: var(--status-attention-fg); }
.att-list { max-height: 280px; overflow-y: auto; }
.att { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; padding: 8px 20px; border-bottom: 1px solid var(--bg-subtle); background: var(--status-attention-row); font-size: 13px; color: var(--text-body); }
.att.soft { background: var(--bg-surface); color: var(--text-secondary); }
.att b { font-weight: 600; color: var(--text-strong); }
.go { padding: 14px 20px 18px; }
</style>
