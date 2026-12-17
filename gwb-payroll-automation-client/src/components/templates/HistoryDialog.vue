<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { getTemplateHistory } from '../../api/api';
import type { Template } from '../../payslip/productions';

// Every saved version of one production, newest first.
const props = defineProps<{ productionId: string; name: string; current: number }>();
const emit = defineEmits<{ close: []; preview: [t: Template]; restore: [t: Template] }>();
const versions = ref<Template[] | null>(null);
const error = ref('');
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '');

onMounted(async () => {
  try {
    versions.value = (await getTemplateHistory(props.productionId)).data;
  } catch {
    error.value = 'The history could not be loaded.';
  }
});
</script>

<template>
  <div class="scrim" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div class="dlg" role="dialog" aria-label="Template history" style="max-width: 640px">
      <div class="dh"><h2>History · {{ name }}</h2></div>
      <div class="list">
        <p v-if="error" class="pad muted" role="alert">{{ error }}</p>
        <p v-else-if="!versions" class="pad muted">Loading…</p>
        <table v-else class="t">
          <thead><tr><th>Version</th><th>Saved by</th><th>When</th><th><span class="vh">Actions</span></th></tr></thead>
          <tbody>
            <tr v-for="v in versions" :key="v.version">
              <th>
                {{ v.version }}
                <span v-if="v.version === current" class="pill c-sent">Current</span>
                <span v-if="v.deleted" class="pill c-ready">Deleted</span>
              </th>
              <td>{{ v.savedBy }}</td>
              <td>{{ when(v.savedAt) }}</td>
              <td class="acts">
                <button class="lnk" @click="emit('preview', v)">Preview</button>
                <button v-if="v.version !== current" class="lnk" @click="emit('restore', v)">Restore</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="df"><span class="sp"></span><button class="btn o" @click="emit('close')">Close</button></div>
    </div>
  </div>
</template>

<style scoped>
.list { max-height: 60vh; overflow-y: auto; }
.pad { padding: 16px 20px; }
.acts { white-space: nowrap; text-align: right; }
.acts .lnk + .lnk { margin-left: 12px; }
.pill { margin-left: 6px; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
