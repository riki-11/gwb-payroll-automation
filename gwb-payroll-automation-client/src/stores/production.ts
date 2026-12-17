import { defineStore } from 'pinia';
import { computed, ref, watch, watchEffect } from 'vue';
import { PRODUCTIONS, type Template } from '../payslip/productions';
import { getTemplates } from '../api/api';

// Saved templates (newest version of each production) and the one picked in the header,
// remembered on this computer.
export const useProductionStore = defineStore('production', () => {
  const list = ref<Template[]>(PRODUCTIONS); // deleted productions included; replaced by load()
  const loadError = ref('');
  const loaded = ref(false);
  const active = computed(() => list.value.filter((t) => !t.deleted));
  const id = ref(localStorage.getItem('production') ?? PRODUCTIONS[0].productionId);
  watch(id, (v) => localStorage.setItem('production', v));
  // A remembered or picked production that was deleted falls back to the first one
  // (checked against the saved list only, so a remembered new production survives the reload).
  watchEffect(() => {
    if (loaded.value && active.value.length && !active.value.some((t) => t.productionId === id.value)) id.value = active.value[0].productionId;
  });
  const current = computed(() => active.value.find((t) => t.productionId === id.value) ?? active.value[0]);

  async function load() {
    try {
      list.value = (await getTemplates()).data;
      loaded.value = true;
      loadError.value = '';
    } catch (e) {
      loadError.value = 'Templates could not be loaded.';
    }
  }
  /** Puts a just-saved version in place of its production's older one. */
  function put(t: Template) {
    list.value = list.value.some((x) => x.productionId === t.productionId)
      ? list.value.map((x) => (x.productionId === t.productionId ? t : x))
      : [...list.value, t];
  }
  return { id, list, active, current, loadError, load, put };
});
