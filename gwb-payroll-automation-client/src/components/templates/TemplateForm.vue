<script setup lang="ts">
import { computed } from 'vue';
import type { Template } from '../../payslip/productions';

// Edits the draft in place; the page saves it.
const t = defineModel<Template>({ required: true });

const address = computed({
  get: () => t.value.companyAddress.join('\n'),
  set: (v: string) => (t.value.companyAddress = v.split('\n')),
});

function move(i: number, by: number) {
  const items = t.value.items;
  [items[i], items[i + by]] = [items[i + by], items[i]];
}
const upper = (e: Event) => (e.target as HTMLInputElement).value.toUpperCase();

const HEADINGS: [keyof Template['headings'], string][] = [
  ['title', 'Title'], ['paymentPeriod', 'Payment period'], ['amount', 'Amount'], ['message', 'Message'], ['net', 'Net payment'],
];
const SHOW: [keyof Template['show'], string][] = [['address', 'Worker address'], ['paymentPeriod', 'Payment period'], ['message', 'Message']];
const COLOURS: [keyof Template['colours'], string][] = [
  ['header', 'Header band and net payment'], ['bar', 'Item bar'], ['rows', 'Item rows'], ['message', 'Message box'], ['frame', 'Frame'],
];
</script>

<template>
  <div class="card">
    <div class="blk">
      <h3>Production</h3>
      <div class="two">
        <div><label class="lbl" for="t-name">Name</label><input id="t-name" v-model="t.name" class="inp" /></div>
        <div><label class="lbl" for="t-prefix">Worker number prefix</label><input id="t-prefix" v-model="t.prefix" class="inp" /></div>
      </div>
    </div>

    <div class="blk">
      <h3>Header</h3>
      <div><label class="lbl" for="t-company">Company</label><input id="t-company" v-model="t.company" class="inp" /></div>
      <div><label class="lbl" for="t-addr">Company address, one line each</label><textarea id="t-addr" v-model="address" class="inp" rows="3"></textarea></div>
      <div><label class="lbl" for="t-title">Production title</label><input id="t-title" v-model="t.productionTitle" class="inp" /></div>
    </div>

    <div class="blk">
      <h3>Dates and money</h3>
      <div class="two">
        <div><label class="lbl" for="t-date">Date label</label><input id="t-date" v-model="t.dateLabel" class="inp" /></div>
        <div><label class="lbl" for="t-cur">Currency symbol</label><input id="t-cur" v-model="t.currency" class="inp" /></div>
      </div>
      <div>
        <label class="lbl" for="t-subj">Email subject</label>
        <input id="t-subj" v-model="t.emailSubject" class="inp" />
        <p class="hint">{period} becomes the payment period.</p>
      </div>
    </div>

    <div class="blk flush">
      <div class="bh pad"><h3>Items</h3><span class="sp"></span><button class="btn o sm" @click="t.items.push({ code: '', label: '' })">Add item</button></div>
      <table class="t">
        <thead><tr><th>Code</th><th>Label</th><th><span class="vh">Order</span></th></tr></thead>
        <tbody>
          <tr v-for="(it, i) in t.items" :key="i">
            <td class="code"><input :value="it.code" @input="it.code = upper($event)" class="inp" :aria-label="`Code ${i + 1}`" /></td>
            <td><input v-model="it.label" class="inp" :aria-label="`Label ${i + 1}`" /></td>
            <td class="acts">
              <button class="lnk" :disabled="i === 0" @click="move(i, -1)" :aria-label="`Move ${it.code} up`">Up</button>
              <button class="lnk" :disabled="i === t.items.length - 1" @click="move(i, 1)" :aria-label="`Move ${it.code} down`">Down</button>
              <button class="lnk" @click="t.items.splice(i, 1)" :aria-label="`Remove ${it.code}`">Remove</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="blk">
      <h3>Headings</h3>
      <div class="two">
        <div v-for="[k, label] in HEADINGS" :key="k"><label class="lbl" :for="`t-h-${k}`">{{ label }}</label><input :id="`t-h-${k}`" v-model="t.headings[k]" class="inp" /></div>
      </div>
    </div>

    <div class="blk">
      <h3>Show</h3>
      <label v-for="[k, label] in SHOW" :key="k" class="check"><input type="checkbox" v-model="t.show[k]" /> {{ label }}</label>
    </div>

    <div class="blk">
      <h3>Colours</h3>
      <label v-for="[k, label] in COLOURS" :key="k" class="check"><input type="color" v-model="t.colours[k]" /> {{ label }}</label>
    </div>
  </div>
</template>

<style scoped>
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.hint { font-size: 12.5px; color: var(--text-secondary); margin-top: 4px; }
.flush { padding-left: 0; padding-right: 0; }
.pad { padding: 0 22px; }
.t td { padding-top: 6px; padding-bottom: 6px; vertical-align: middle; }
.t .inp { height: 34px; padding: 5px 10px; }
.code { width: 130px; }
.acts { white-space: nowrap; width: 1%; }
.acts .lnk + .lnk { margin-left: 10px; }
.lnk:disabled { color: var(--text-secondary); cursor: default; text-decoration: none; }
.check { display: flex; align-items: center; gap: 10px; font-size: 14px; }
input[type='color'] { width: 44px; height: 30px; padding: 2px; border: 1px solid var(--border-strong); border-radius: 8px; background: var(--bg-surface); }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
</style>
