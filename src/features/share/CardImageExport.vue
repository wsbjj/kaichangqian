<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { Download, ImageDown, X } from '@lucide/vue'
import type { EventCard } from '../../domain/event'
import type { HallSelection } from '../../domain/hall'

const props = defineProps<{ event: EventCard; selection: HallSelection }>()
const dialog = ref<HTMLDialogElement>()
const url = ref('')
const filename = ref('')
const loading = ref(false)
const failed = ref(false)
let generation = 0

function release() {
  generation++
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
}

async function render() {
  release()
  const request = generation
  loading.value = true; failed.value = false
  const event = props.event
  const selection = { ...props.selection }
  try {
    const { cardImageFilename, renderCardImage } = await import('./cardImage')
    const blob = await renderCardImage(event, selection)
    if (request !== generation) return
    filename.value = cardImageFilename(event.title)
    url.value = URL.createObjectURL(blob)
  } catch {
    if (request === generation) failed.value = true
  } finally {
    if (request === generation) loading.value = false
  }
}

function open() {
  dialog.value?.showModal()
  void render()
}
onUnmounted(release)
</script>

<template>
  <button class="button primary hero-export" type="button" aria-haspopup="dialog" @click="open"><ImageDown :size="17" aria-hidden="true" /> 导出卡通卡片</button>
  <dialog ref="dialog" class="card-image-dialog" aria-labelledby="card-image-title" @close="release">
    <header class="card-image-header">
      <div><h2 id="card-image-title">卡通观演卡</h2><p>预览并下载图片，发给同学或保存到手机。</p></div>
      <button class="button card-image-close" type="button" aria-label="关闭预览" autofocus @click="dialog?.close()"><X :size="19" aria-hidden="true" /></button>
    </header>
    <div class="card-image-preview" :aria-busy="loading">
      <p v-if="loading" class="card-image-message" role="status">正在生成 PNG…</p>
      <p v-else-if="failed" class="card-image-message" role="alert">暂时无法生成图片，请重试。</p>
      <img v-else-if="url" :src="url" :alt="event.title + '的卡通观演卡预览'" />
    </div>
    <footer class="card-image-footer">
      <span>PNG 图片 · 可离线查看</span>
      <button v-if="failed" class="button primary" type="button" @click="render">重新生成</button>
      <a v-if="url" class="button primary" :href="url" :download="filename"><Download :size="17" aria-hidden="true" /> 下载 PNG</a>
    </footer>
  </dialog>
</template>

<style scoped>
.hero-export { min-height: 36px; padding: 5px 11px; font-size: .8rem; }
.card-image-dialog { width: min(632px, calc(100% - 28px)); max-height: min(840px, calc(100dvh - 30px)); padding: 0; color: var(--ink); background: var(--paper); border: var(--poster-line); border-radius: 16px; box-shadow: var(--poster-shadow); overflow: hidden; }
.card-image-dialog[open] { display: flex; flex-direction: column; }
.card-image-dialog::backdrop { background: #2b2340a3; }
.card-image-header, .card-image-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 16px; }
.card-image-header { background: var(--lilac); border-bottom: var(--poster-line); }
.card-image-header h2 { font-size: 1.12rem; }
.card-image-header p, .card-image-footer span { font-size: .77rem; color: var(--muted); }
.card-image-close { width: 36px; min-height: 36px; padding: 0; flex-shrink: 0; }
.card-image-preview { min-height: 110px; overflow: auto; overscroll-behavior: contain; background: #e8dfed; }
.card-image-preview img { display: block; width: 100%; height: auto; }
.card-image-message { padding: 30px 15px; text-align: center; }
.card-image-footer { border-top: var(--poster-line); }
</style>
