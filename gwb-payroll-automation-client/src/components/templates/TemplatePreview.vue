<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { payslipPdf } from '../../payslip/pdf';
import { samplePdfData, type Template } from '../../payslip/productions';

// The real payslip drawing, from a made-up worker, redrawn shortly after each edit.
const props = defineProps<{ template: Template }>();
const url = ref('');
const error = ref('');
let timer: ReturnType<typeof setTimeout> | undefined;
let run = 0;

async function draw() {
  const mine = ++run;
  try {
    const bytes = await payslipPdf(samplePdfData(props.template));
    if (mine !== run) return;
    if (url.value) URL.revokeObjectURL(url.value);
    url.value = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }));
    error.value = '';
  } catch (e) {
    if (mine === run) error.value = `Could not draw the preview: ${e instanceof Error ? e.message : e}`;
  }
}
watch(() => props.template, () => { clearTimeout(timer); timer = setTimeout(draw, 400); }, { deep: true, immediate: true });
onBeforeUnmount(() => { clearTimeout(timer); if (url.value) URL.revokeObjectURL(url.value); });
</script>

<template>
  <div class="pv">
    <p v-if="error" class="err" role="alert">{{ error }}</p>
    <iframe v-else-if="url" :key="url" :src="`${url}#toolbar=0&view=FitH`" title="Payslip preview"></iframe>
  </div>
</template>

<style scoped>
.pv { display: flex; flex-direction: column; }
iframe { width: 100%; height: calc(100vh - 220px); min-height: 520px; border: 1px solid var(--border-strong); background: var(--bg-surface); border-radius: 8px; }
.err { color: var(--status-attention-fg); background: var(--status-attention-bg); padding: 10px 14px; border-radius: 12px; font-size: 13px; }
</style>
