<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { useProductionStore } from '../../stores/production';
import { saveTemplate } from '../../api/api';
import type { Template } from '../../payslip/productions';
import TemplateForm from './TemplateForm.vue';
import TemplatePreview from './TemplatePreview.vue';

defineOptions({ name: 'TemplatesPage' });
const production = useProductionStore();

// `base` is the saved version being edited; `draft` is the form's copy of it.
const clone = (t: Template): Template => JSON.parse(JSON.stringify(t));
const base = ref<Template>(production.current);
const draft = ref<Template>(clone(production.current));
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(base.value));
function reset(t: Template) {
  base.value = t;
  draft.value = clone(t);
}

// A newer saved version (load, save) replaces the form unless it has edits. Picking another
// production with unsaved edits asks first, and puts the picker back if the answer is no.
watch(() => production.current, (c) => {
  if (!c || (dirty.value && c.productionId === base.value.productionId)) return;
  if (dirty.value && !confirm(`Discard unsaved changes to ${base.value.name}?`)) {
    production.id = base.value.productionId;
    return;
  }
  reset(c);
});
onBeforeRouteLeave(() => !dirty.value || confirm('Leave without saving your changes?'));
const beforeUnload = (e: BeforeUnloadEvent) => { if (dirty.value) e.preventDefault(); };
window.addEventListener('beforeunload', beforeUnload);
onBeforeUnmount(() => window.removeEventListener('beforeunload', beforeUnload));

const problems = computed(() => {
  const t = draft.value, out: string[] = [];
  const prefix = t.prefix.trim();
  if (!t.name.trim()) out.push('Name is required.');
  if (!/^[A-Za-z0-9]+$/.test(prefix)) out.push('Prefix must be letters and digits.');
  else {
    const other = production.active.find((o) => o.productionId !== t.productionId && o.prefix.toLowerCase() === prefix.toLowerCase());
    if (other) out.push(`Prefix ${prefix} is already used by ${other.name}.`);
  }
  if (!t.items.length) out.push('Add at least one item.');
  if (t.items.some((i) => !/^[A-Z0-9]+$/.test(i.code))) out.push('Item codes must be upper-case letters and digits.');
  if (new Set(t.items.map((i) => i.code)).size !== t.items.length) out.push('Item codes must be different from each other.');
  if (t.companyAddress.length > 6) out.push('Company address has 6 lines at most.');
  return out;
});

type SaveResult = { error: string; stale: boolean };
const when = (iso?: string) => (iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : 'an unknown time');
/** Saves `t` as the version after `baseVersion`; puts it in the store. Errors come back as text. */
async function write(t: Template, baseVersion: number): Promise<Template | SaveResult> {
  try {
    const { data } = await saveTemplate(t, baseVersion);
    production.put(data);
    return data;
  } catch (e: any) {
    const r = e?.response;
    if (r?.status === 409) return { error: `Changed by ${r.data?.savedBy ?? 'someone else'} at ${when(r.data?.savedAt)}, reload.`, stale: true };
    return { error: r?.data?.error ?? 'Could not save. Check the connection and try again.', stale: false };
  }
}

const busy = ref(false);
const error = ref<SaveResult | null>(null);
const toast = ref('');
let toastTimer: ReturnType<typeof setTimeout> | undefined;
function say(text: string) {
  toast.value = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.value = ''), 3000);
}

async function save() {
  busy.value = true;
  error.value = null;
  const r = await write(draft.value, base.value.version);
  busy.value = false;
  if ('error' in r) error.value = r;
  else {
    reset(r);
    say(`Saved version ${r.version}`);
  }
}

async function reload() {
  await production.load();
  error.value = null;
  reset(production.current);
}
</script>

<template>
  <div class="tp">
    <div v-if="production.loadError" class="note" role="alert">
      {{ production.loadError }} <button class="lnk" @click="production.load()">Try again</button>
    </div>

    <div class="card bar">
      <div class="blk row">
        <div>
          <h3>{{ base.name }}</h3>
          <p class="muted meta">
            Version {{ base.version }}<template v-if="base.savedBy"> · saved by {{ base.savedBy }}, {{ when(base.savedAt) }}</template>
          </p>
        </div>
        <span class="sp"></span>
        <button class="btn o" :disabled="!dirty || busy" @click="reset(base)">Undo changes</button>
        <button class="btn p" :disabled="!dirty || busy || problems.length > 0" @click="save">{{ busy ? 'Saving…' : 'Save' }}</button>
      </div>
      <div v-if="problems.length || error" class="blk">
        <ul v-if="problems.length" class="probs"><li v-for="p in problems" :key="p">{{ p }}</li></ul>
        <p v-if="error" class="err" role="alert">
          {{ error.error }} <button v-if="error.stale" class="lnk" @click="reload">Reload</button>
        </p>
      </div>
    </div>

    <div class="cols">
      <TemplateForm v-model="draft" />
      <div class="right"><TemplatePreview :template="draft" /></div>
    </div>

    <div v-if="toast" class="toast" role="status">{{ toast }}</div>
  </div>
</template>

<style scoped>
.tp { display: flex; flex-direction: column; gap: 18px; }
.row { flex-direction: row; align-items: center; flex-wrap: wrap; }
.meta { font-size: 13px; }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: start; }
.right { position: sticky; top: 16px; }
.probs { margin: 0; padding-left: 18px; font-size: 13px; color: var(--status-attention-fg); }
.err, .note { font-size: 13px; color: var(--status-attention-fg); background: var(--status-attention-bg); border: 1px solid var(--status-attention-border); padding: 10px 14px; border-radius: 12px; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } .right { position: static; } }
</style>
