<script setup lang="ts">
import { computed } from 'vue';
import { money } from '../../payslip/pdf';
import type { Row } from './rows';

const props = defineProps<{ rows: Row[]; busy: boolean }>();
const emit = defineEmits<{ preview: [row: Row]; downloadAll: []; startOver: [] }>();

const LABEL = { ready: 'Ready', sending: 'Sending', sent: 'Sent', failed: 'Failed' } as const;
const CHIP = { ready: 'c-ready', sending: 'c-busy', sent: 'c-sent', failed: 'c-bad' } as const;

const tickable = (r: Row) => r.sendable && r.status !== 'sent' && !props.busy;
const choosable = computed(() => props.rows.filter((r) => r.sendable && r.status !== 'sent'));
const allChecked = computed(() => choosable.value.length > 0 && choosable.value.every((r) => r.checked));
const toggleAll = (on: boolean) => choosable.value.forEach((r) => (r.checked = on));
const name = (r: Row) => [r.worker?.title, r.worker?.name].filter(Boolean).join(' ');
</script>

<template>
  <section class="card">
    <div class="head">
      <h3>Payslips</h3>
      <span class="sp"></span>
      <button class="btn o sm" :disabled="busy" @click="emit('downloadAll')">Download all</button>
      <button class="btn o sm" :disabled="busy" @click="emit('startOver')">Start over</button>
    </div>
    <div class="scroll">
      <table class="t">
        <thead>
          <tr>
            <th scope="col" style="width: 5%">
              <input type="checkbox" aria-label="Select all" :checked="allChecked" :disabled="busy || !choosable.length"
                @change="toggleAll(($event.target as HTMLInputElement).checked)" />
            </th>
            <th scope="col" style="width: 12%">Worker</th>
            <th scope="col" style="width: 19%">Name</th>
            <th scope="col" style="width: 26%">Emails</th>
            <th scope="col" class="num" style="width: 12%">Net payment</th>
            <th scope="col" style="width: 14%">PDF</th>
            <th scope="col" style="width: 12%">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in rows" :key="r.num" :class="{ blocked: !r.sendable }">
            <td>
              <input type="checkbox" :aria-label="`Select ${r.no}`" v-model="r.checked" :disabled="!tickable(r)" />
            </td>
            <th scope="row">{{ r.no }}</th>
            <td>
              <div>{{ name(r) }}</div>
              <div v-for="p in r.problems" :key="p.text" class="why" :class="{ soft: !p.blocking }">{{ p.text }}</div>
            </td>
            <td>
              <div class="emails"><span v-for="m in r.worker?.emails ?? []" :key="m" class="chip">{{ m }}</span></div>
            </td>
            <td class="num">{{ r.currency }}{{ money(r.net) }}</td>
            <td><button v-if="r.open" class="file" @click="emit('preview', r)">Payslip.pdf</button></td>
            <td><span v-if="r.sendable || r.status !== 'ready'" class="pill" :class="CHIP[r.status]">{{ LABEL[r.status] }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.head { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 20px; }
.scroll { overflow-x: auto; }
.blocked { background: var(--status-attention-row); }
.why { color: var(--status-attention-fg); font-size: 12.5px; }
.why.soft { color: var(--text-secondary); }
.emails { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; }
input[type='checkbox'] { accent-color: var(--brand-solid); }
</style>
