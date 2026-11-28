<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { EventCard } from '../../domain/event'
import { encodeSnapshot, SNAPSHOT_MESSAGES, snapshotUrl, toPlainText } from './snapshot'

const props = withDefaults(defineProps<{ event: EventCard; showLink?: boolean; isExampleFallback?: boolean }>(), { showLink: true })
const url = ref('')
const error = ref('')
const status = ref('')
const text = computed(() => toPlainText(props.event))
watch(() => props.event, () => { url.value = ''; error.value = ''; status.value = '' })
function generate() {
  status.value = ''
  const result = encodeSnapshot(props.event)
  if (!result.ok) { error.value = SNAPSHOT_MESSAGES[result.reason]; url.value = ''; return }
  error.value = ''
  url.value = snapshotUrl(result.fragment, window.location.href)
  status.value = '已生成只读链接。'
}
async function copy(value: string, label: string) {
  status.value = ''
  try {
    await navigator.clipboard.writeText(value)
    status.value = '已复制' + label + '。'
  } catch {
    status.value = '浏览器未允许自动复制，请从下方手动选中复制。'
    if (label === '链接') document.getElementById('snapshot-url')?.focus()
    else {
      const details = document.getElementById('plain-details') as HTMLDetailsElement | null
      if (details) details.open = true
      document.getElementById('snapshot-text')?.focus()
    }
  }
}
</script>

<template>
  <section class="share-panel" aria-labelledby="share-heading">
    <h2 id="share-heading">{{ isExampleFallback ? '还是想看看文字版？' : '分享这张观演卡' }}</h2>
    <p v-if="showLink" class="panel-hint">链接保存当前版本；之后的编辑不会改变旧链接。请只填写可分享的活动信息。</p>
    <p v-else-if="isExampleFallback" class="panel-hint">当前链接没有可恢复的内容；下方只提供虚构样例的文字版。</p>
    <div class="share-actions">
      <button v-if="showLink" class="button primary" type="button" @click="generate">生成只读链接</button>
      <button class="button" type="button" @click="copy(text, isExampleFallback ? '样例文字版' : '文字版')">{{ isExampleFallback ? '复制样例文字版' : '复制文字版' }}</button>
    </div>
    <p v-if="error" class="field-error" role="alert">{{ error }} 可使用下方文字版。</p>
    <p class="action-status share-status" aria-live="polite">{{ status }}</p>
    <div v-if="url" class="share-url">
      <label class="field" for="snapshot-url">观演卡链接<input id="snapshot-url" type="url" :value="url" readonly @focus="($event.target as HTMLInputElement).select()" /></label>
      <button class="button" type="button" @click="copy(url, '链接')">复制链接</button>
      <a class="button" :href="url" target="_blank" rel="noopener">在新标签打开</a>
    </div>
    <details id="plain-details" class="plain-details"><summary>查看可手动复制的{{ isExampleFallback ? '样例' : '' }}文字版</summary><textarea id="snapshot-text" aria-label="观演卡文字版" readonly rows="6" :value="text" @focus="($event.target as HTMLTextAreaElement).select()"></textarea></details>
  </section>
</template>
