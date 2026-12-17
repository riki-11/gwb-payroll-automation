import { defineStore } from 'pinia';
import { computed, ref, watch } from 'vue';
import { PRODUCTIONS } from '../payslip/productions';

// The production picked in the header; remembered on this computer.
export const useProductionStore = defineStore('production', () => {
  const id = ref(localStorage.getItem('production') ?? PRODUCTIONS[0].productionId);
  watch(id, (v) => localStorage.setItem('production', v));
  const current = computed(() => PRODUCTIONS.find((p) => p.productionId === id.value) ?? PRODUCTIONS[0]);
  return { id, current };
});
