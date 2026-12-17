<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import { useProductionStore } from '../../stores/production';
import { saveTemplate } from '../../api/api';
import type { Template } from '../../payslip/productions';
import TemplateForm from './TemplateForm.vue';
import TemplatePreview from './TemplatePreview.vue';
import HistoryDialog from './HistoryDialog.vue';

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
  viewing.value = null;
}
const viewing = ref<Template | null>(null); // a past version shown in the preview instead of the draft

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

// Productions and history. Each action saves a version; unsaved edits are dropped first, after asking.
const dialog = ref<'new' | 'delete' | 'history' | null>(null);
const discardOk = () => {
  if (dirty.value && !confirm(`Discard unsaved changes to ${base.value.name}?`)) return false;
  reset(base.value);
  return true;
};
/** Saves one version and says `done`; a failure shows above the form. */
async function act(t: Template, baseVersion: number, done: (r: Template) => string) {
  busy.value = true;
  error.value = null;
  const r = await write(t, baseVersion);
  busy.value = false;
  if ('error' in r) {
    error.value = r;
    return null;
  }
  say(done(r));
  return r;
}

const newName = ref('');
const newPrefix = ref('');
const newProblem = computed(() => {
  const prefix = newPrefix.value.trim();
  if (!newName.value.trim()) return 'Name is required.';
  if (!/^[A-Za-z0-9]+$/.test(prefix)) return 'Prefix must be letters and digits.';
  const other = production.active.find((o) => o.prefix.toLowerCase() === prefix.toLowerCase());
  return other ? `Prefix ${prefix} is already used by ${other.name}.` : '';
});
function openNew() {
  if (!discardOk()) return;
  newName.value = '';
  newPrefix.value = '';
  dialog.value = 'new';
  nextTick(() => document.getElementById('n-name')?.focus());
}
async function createProduction() {
  const prefix = newPrefix.value.trim();
  dialog.value = null;
  // A copy of the picked production, saved as version 1 of a new id.
  const t: Template = { ...clone(base.value), productionId: `${prefix.toUpperCase()}-${crypto.randomUUID().slice(0, 6)}`,
    version: 0, deleted: false, name: newName.value.trim(), prefix };
  const r = await act(t, 0, (r) => `Created ${r.name}`);
  if (r) production.id = r.productionId;
}

function openDelete() {
  if (discardOk()) dialog.value = 'delete';
}
async function deleteProduction() {
  dialog.value = null;
  // The store then moves the picker to another production.
  await act({ ...base.value, deleted: true }, base.value.version, (r) => `Deleted ${r.name}`);
}

const deleted = computed(() => production.list.filter((t) => t.deleted));
async function undelete(t: Template) {
  if (!discardOk()) return;
  const r = await act({ ...t, deleted: false }, t.version, (r) => `Restored ${r.name}`);
  if (r) production.id = r.productionId;
}

function previewVersion(t: Template) {
  viewing.value = t;
  dialog.value = null;
}
async function restoreVersion(t: Template) {
  if (!discardOk()) return;
  dialog.value = null;
  const r = await act({ ...t, deleted: false }, base.value.version, (r) => `Restored version ${t.version} as version ${r.version}`);
  if (r) reset(r);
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
        <button class="btn o" :disabled="busy" @click="openNew">New production</button>
        <button class="btn o" :disabled="busy" @click="dialog = 'history'">History</button>
        <button class="lnk" :disabled="busy || production.active.length < 2" @click="openDelete">Delete</button>
        <span class="gap"></span>
        <button class="btn o" :disabled="!dirty || busy" @click="reset(base)">Undo changes</button>
        <button class="btn p" :disabled="!dirty || busy || problems.length > 0" @click="save">{{ busy ? 'Saving…' : 'Save' }}</button>
      </div>
      <div v-if="deleted.length" class="blk del">
        <span class="muted">Deleted productions:</span>
        <span v-for="t in deleted" :key="t.productionId">{{ t.name }} <button class="lnk" :disabled="busy" @click="undelete(t)">Restore</button></span>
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
      <div class="right">
        <p v-if="viewing" class="view">
          Showing version {{ viewing.version }} from {{ when(viewing.savedAt) }}.
          <button class="lnk" @click="restoreVersion(viewing)">Restore it</button> ·
          <button class="lnk" @click="viewing = null">Back to editing</button>
        </p>
        <TemplatePreview :template="viewing ?? draft" />
      </div>
    </div>

    <div v-if="dialog === 'new'" class="scrim" @click.self="dialog = null" @keydown.esc="dialog = null">
      <form class="dlg" role="dialog" aria-label="New production" style="max-width: 440px" @submit.prevent="!newProblem && createProduction()">
        <div class="dh"><h2>New production</h2></div>
        <div class="db">
          <p class="muted">Starts as a copy of {{ base.name }}.</p>
          <div><label class="lbl" for="n-name">Name</label><input id="n-name" v-model="newName" class="inp" /></div>
          <div><label class="lbl" for="n-prefix">Worker number prefix</label><input id="n-prefix" v-model="newPrefix" class="inp" /></div>
          <p v-if="newProblem && (newName || newPrefix)" class="probs">{{ newProblem }}</p>
        </div>
        <div class="df"><span class="sp"></span>
          <button type="button" class="btn o" @click="dialog = null">Cancel</button>
          <button type="submit" class="btn p" :disabled="!!newProblem">Create</button>
        </div>
      </form>
    </div>

    <div v-if="dialog === 'delete'" class="scrim" @click.self="dialog = null" @keydown.esc="dialog = null">
      <div class="dlg" role="dialog" aria-label="Delete production" style="max-width: 440px">
        <div class="dh"><h2>Delete {{ base.name }}?</h2></div>
        <div class="db"><p>It leaves the production picker. Its versions and logs are kept, and it can be restored from Deleted productions.</p></div>
        <div class="df"><span class="sp"></span>
          <button class="btn o" @click="dialog = null">Cancel</button>
          <button class="btn p" @click="deleteProduction">Delete</button>
        </div>
      </div>
    </div>

    <HistoryDialog v-if="dialog === 'history'" :production-id="base.productionId" :name="base.name" :current="base.version"
      @close="dialog = null" @preview="previewVersion" @restore="restoreVersion" />

    <div v-if="toast" class="toast" role="status">{{ toast }}</div>
  </div>
</template>

<style scoped>
.tp { display: flex; flex-direction: column; gap: 18px; }
.row { flex-direction: row; align-items: center; flex-wrap: wrap; }
.meta { font-size: 13px; }
.cols { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; align-items: start; }
.right { position: sticky; top: 16px; }
.gap { width: 8px; }
.lnk:disabled { color: var(--text-secondary); cursor: default; text-decoration: none; }
.del { flex-direction: row; flex-wrap: wrap; gap: 8px 18px; font-size: 13px; padding-top: 12px; padding-bottom: 12px; }
.view { font-size: 13px; margin-bottom: 8px; color: var(--text-muted); }
.probs { margin: 0; padding-left: 18px; font-size: 13px; color: var(--status-attention-fg); }
.err, .note { font-size: 13px; color: var(--status-attention-fg); background: var(--status-attention-bg); border: 1px solid var(--status-attention-border); padding: 10px 14px; border-radius: 12px; }
@media (max-width: 900px) { .cols { grid-template-columns: 1fr; } .right { position: static; } }
</style>
