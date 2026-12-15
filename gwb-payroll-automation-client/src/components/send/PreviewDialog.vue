<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { Row } from './rows';

// Shows the real PDF. The locked copy is the file the worker gets: the browser's
// own PDF viewer asks for the password, so this checks the lock as well.
const props = defineProps<{ row: Row }>();
const emit = defineEmits<{ close: [] }>();
const locked = ref(false);

const url = computed(() => {
  const bytes = locked.value ? props.row.locked : props.row.open;
  return bytes ? URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' })) : '';
});
watch(url, (_, old) => old && URL.revokeObjectURL(old));
onBeforeUnmount(() => url.value && URL.revokeObjectURL(url.value));
</script>

<template>
  <div class="scrim" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div class="dlg" role="dialog" aria-label="Payslip" style="max-width: 760px">
      <div class="dh bar">
        <h2 class="name">{{ row.file }}</h2>
        <span class="sp"></span>
        <span class="seg">
          <button :class="{ on: !locked }" @click="locked = false">Open copy</button>
          <button :class="{ on: locked }" @click="locked = true">Locked copy</button>
        </span>
      </div>
      <div class="body">
        <p v-if="locked" class="hint">Password: the worker's birthday as DD-MM-YYYY.</p>
        <iframe :key="url" :src="url" title="Payslip PDF"></iframe>
      </div>
      <div class="df"><span class="sp"></span><button class="btn o" @click="emit('close')">Close</button></div>
    </div>
  </div>
</template>

<style scoped>
.scrim { padding-top: 40px; }
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.name { font-size: 15px !important; }
.body { background: var(--bg-app); padding: 16px 20px; display: flex; flex-direction: column; gap: 10px; }
.hint { font-size: 13px; color: var(--text-muted); }
iframe { width: 100%; height: 70vh; border: 1px solid var(--border-strong); background: var(--bg-surface); }
</style>
