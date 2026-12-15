<script setup lang="ts">
import { onBeforeUnmount } from 'vue';
import { EditorContent, useEditor } from '@tiptap/vue-3';
import StarterKit from '@tiptap/starter-kit';
import { SIGNATURES } from './signatures';

const subject = defineModel<string>('subject', { required: true });
const body = defineModel<string>('body', { required: true }); // HTML
const signature = defineModel<string>('signature', { required: true }); // template title

// Rich text so the email keeps paragraphs; Cmd/Ctrl+B and I still work.
const editor = useEditor({
  content: body.value,
  extensions: [StarterKit],
  onUpdate: ({ editor }) => (body.value = editor.getHTML()),
});
onBeforeUnmount(() => editor.value?.destroy());
</script>

<template>
  <section class="card">
    <div class="blk">
      <div class="bh"><h3>Message</h3></div>
      <div>
        <label class="lbl" for="subj">Subject</label>
        <input id="subj" v-model="subject" class="inp" />
      </div>
      <div>
        <span class="lbl" id="body-lbl">Body</span>
        <EditorContent :editor="editor" class="body" aria-labelledby="body-lbl" />
      </div>
      <div class="sig">
        <label class="lbl" for="sig">Signature</label>
        <select id="sig" v-model="signature" class="inp">
          <option v-for="s in SIGNATURES" :key="s.title" :value="s.title">{{ s.title }}</option>
        </select>
      </div>
    </div>
  </section>
</template>

<style scoped>
.sig { max-width: 360px; }
.body :deep(.ProseMirror) {
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  background: var(--bg-surface);
  padding: 9px 14px;
  min-height: 120px;
  max-height: 320px;
  overflow-y: auto;
  line-height: 22px;
  outline: 0;
}
.body :deep(.ProseMirror:focus) { border-color: var(--brand-solid); box-shadow: 0 0 0 3px var(--focus-ring); }
.body :deep(.ProseMirror p) { margin: 0 0 8px; }
</style>
