<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { buildPayslips, readWorkbook, type PayrollRow, type Worker } from '../../payslip/payroll';
import { useProductionStore } from '../../stores/production';
import PayslipTable from './PayslipTable.vue';
import PreviewDialog from './PreviewDialog.vue';
import { downloadAll, fileName, generate, londonToday, type Row } from './rows';

const production = useProductionStore();

// Upload
const file = ref<File | null>(null);
const sheet = ref<{ workers: Worker[]; payroll: PayrollRow[] } | null>(null);
const sheetError = ref('');
const period = ref(localStorage.getItem('paymentPeriod') ?? '');
watch(period, (v) => localStorage.setItem('paymentPeriod', v));
const dragging = ref(false);
const picker = ref<HTMLInputElement>();

const fileInfo = computed(() => {
  if (!sheet.value) return '';
  const p = sheet.value.payroll;
  return `${p.length} rows for ${new Set(p.map((r) => r.num).filter((n) => n !== null)).size} workers`;
});

async function choose(f: File | undefined) {
  if (!f) return;
  file.value = f;
  sheet.value = null;
  sheetError.value = '';
  try {
    sheet.value = readWorkbook(await f.arrayBuffer());
  } catch (e) {
    sheetError.value = e instanceof Error ? e.message : String(e);
  }
}
function clearFile() {
  file.value = null;
  sheet.value = null;
  sheetError.value = '';
  if (picker.value) picker.value.value = '';
}

// Generate
const screen = ref<'upload' | 'generating' | 'ready'>('upload');
const rows = ref<Row[]>([]);
const sheetProblems = ref<string[]>([]);
const done = ref(0);
const toGenerate = computed(() => rows.value.filter((r) => r.sendable).length);

async function run() {
  if (!sheet.value) return;
  const prod = production.current;
  const built = buildPayslips(sheet.value.workers, sheet.value.payroll, prod);
  sheetProblems.value = built.sheetProblems;
  rows.value = built.payslips.map((p) => ({ ...p, file: fileName(p), checked: p.sendable && p.net !== 0, status: 'ready' as const }));
  done.value = 0;
  screen.value = 'generating';
  const date = londonToday();
  for (const row of rows.value.filter((r) => r.sendable)) {
    await generate(row, prod, period.value.trim(), date);
    done.value++;
    await new Promise((r) => setTimeout(r)); // let the progress bar paint
  }
  screen.value = 'ready';
}

function startOver() {
  rows.value = [];
  sheetProblems.value = [];
  preview.value = null;
  clearFile();
  screen.value = 'upload';
}
watch(() => production.id, startOver);

// Ready
const preview = ref<Row | null>(null);
const toast = ref('');
async function saveZips() {
  const made = rows.value.filter((r) => r.open);
  await downloadAll(made, `${production.current.prefix} ${period.value.trim() || londonToday()}`);
  toast.value = `Downloaded 2 zips: ${made.length} open copies, ${made.length} locked copies`;
  setTimeout(() => (toast.value = ''), 3200);
}
</script>

<template>
  <section v-if="screen === 'upload'" class="card narrow">
    <div class="blk">
      <div class="bh">
        <h3>Payroll sheet</h3>
        <span class="sp"></span>
        <button v-if="file" class="btn o sm" @click="clearFile">Clear</button>
      </div>
      <input ref="picker" type="file" accept=".xlsx,.xls" hidden @change="choose(($event.target as HTMLInputElement).files?.[0])" />
      <div v-if="!file" class="drop" :class="{ over: dragging }"
        @dragover.prevent="dragging = true" @dragleave="dragging = false"
        @drop.prevent="dragging = false; choose($event.dataTransfer?.files[0])">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5M12 3v12" /></svg>
        <span>Drop the .xlsx here or <button class="lnk" @click="picker?.click()">choose a file</button></span>
      </div>
      <div v-else class="chosen">
        <span class="file" style="cursor: default">{{ file.name }}</span>
        <span v-if="sheet" class="info">{{ fileInfo }}</span>
      </div>
      <div v-if="sheetError" role="alert" class="alert">{{ sheetError }}</div>
    </div>
    <div class="blk">
      <div>
        <label class="lbl" for="period">Payment period</label>
        <input id="period" v-model="period" class="inp" placeholder="e.g. 24 August (Misc Reimbursements)" />
      </div>
    </div>
    <div class="foot"><button class="btn p" :disabled="!sheet" @click="run">Generate payslips</button></div>
  </section>

  <section v-else-if="screen === 'generating'" class="card narrow">
    <div class="blk">
      <div class="bh">
        <h3>Generating</h3>
        <span class="sp"></span>
        <span class="muted">Payslip {{ Math.min(done + 1, toGenerate) }} of {{ toGenerate }}</span>
      </div>
      <div class="bar"><div :style="{ width: `${Math.round((done / Math.max(toGenerate, 1)) * 100)}%` }"></div></div>
    </div>
  </section>

  <template v-else>
    <PayslipTable :rows="rows" :busy="false" @preview="preview = $event" @download-all="saveZips" @start-over="startOver" />
  </template>

  <PreviewDialog v-if="preview" :row="preview" @close="preview = null" />
  <div v-if="toast" role="status" class="toast">{{ toast }}</div>
</template>

<style scoped>
.narrow { max-width: 720px; }
.drop { display: flex; align-items: center; gap: 10px; border: 1.5px dashed var(--border-strong); border-radius: 14px; background: var(--bg-app); padding: 16px; font-size: 13.5px; color: var(--text-body); }
.drop svg { color: var(--brand-solid); flex: none; }
.drop.over { border-color: var(--brand-solid); }
.drop .lnk { text-decoration: underline; font-size: 13.5px; }
.chosen { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.info { font-size: 13px; color: var(--text-body); }
.alert { border: 1px solid var(--status-attention-border); background: var(--status-attention-bg); border-radius: 8px; padding: 10px 14px; font-size: 13px; color: var(--status-attention-fg); }
.foot { display: flex; justify-content: flex-end; padding: 14px 20px; }
.bar { height: 10px; border-radius: 5px; background: var(--bg-subtle); overflow: hidden; }
.bar div { height: 10px; background: var(--brand-solid); transition: width 0.2s; }
</style>
