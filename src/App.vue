<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { ArrowLeft, Clapperboard, SlidersHorizontal } from '@lucide/vue'
import AudienceView from './features/audience/AudienceView.vue'
import EventEditor from './features/editor/EventEditor.vue'
import SharePanel from './features/share/SharePanel.vue'
import { decodeSnapshot, SNAPSHOT_MESSAGES } from './features/share/snapshot'
import type { EventCard } from './domain/event'
import { demoEvent } from './fixtures/demo'
import { readDraft, saveDraft } from './storage/draft'

const sample = demoEvent()
const saved = readDraft()
const draft = ref(saved.event ?? demoEvent())
const draftNotice = ref(saved.problem ? '未能读取本地草稿，已载入示例。' : saved.event ? '已恢复本地草稿。' : '')
const localMode = ref<'sample' | 'editor' | 'preview'>('sample')
const hash = ref(window.location.hash)
const preview = ref<EventCard | null>(null)
const shared = computed(() => hash.value.startsWith('#card') ? decodeSnapshot(hash.value) : null)
const mode = computed(() => shared.value ? shared.value.ok ? 'shared' : 'error' : localMode.value)
const content = computed(() => shared.value?.ok ? shared.value.value.event : (mode.value === 'preview' && preview.value ? preview.value : sample))
const createdAt = computed(() => shared.value?.ok ? shared.value.value.createdAt : undefined)
const error = computed(() => shared.value && !shared.value.ok ? SNAPSHOT_MESSAGES[shared.value.reason] : '')

async function focusTitle() {
  await nextTick()
  window.scrollTo(0, 0)
  document.getElementById('page-title')?.focus({ preventScroll: true })
}
function skipToMain() { document.getElementById('main-content')?.focus() }
function syncHash() {
  if (hash.value === window.location.hash) return
  hash.value = window.location.hash
  localMode.value = 'sample'
  void focusTitle()
}
function navigate(next: typeof localMode.value) {
  if (shared.value) {
    const url = new URL(window.location.href)
    url.hash = ''
    window.history.pushState(null, '', url)
    hash.value = ''
  }
  localMode.value = next
  void focusTitle()
}
function save() { draftNotice.value = saveDraft(draft.value) ? '草稿已保存到本机。' : '未能保存草稿，请检查浏览器存储。' }
function openPreview(value: EventCard) { preview.value = value; navigate('preview') }
onMounted(() => { window.addEventListener('hashchange', syncHash); window.addEventListener('popstate', syncHash) })
onUnmounted(() => { window.removeEventListener('hashchange', syncHash); window.removeEventListener('popstate', syncHash) })
</script>

<template>
  <a href="#main-content" class="skip-link" @click.prevent="skipToMain">跳到主要内容</a>
  <header class="site-header">
    <div class="site-inner page-width">
      <button type="button" class="brand brand-button" @click="navigate('sample')"><span class="brand-icon" aria-hidden="true"><Clapperboard :size="23" :stroke-width="2.4" /></span><span><strong>开场前</strong><small>BEFORE THE SHOW</small></span></button>
      <button v-if="mode === 'preview' || mode === 'sample'" class="button" type="button" @click="navigate('editor')"><SlidersHorizontal :size="16" aria-hidden="true" /> {{ mode === 'preview' ? '返回编辑' : '主办方编辑' }}</button>
      <button v-else class="button" type="button" @click="navigate('sample')"><ArrowLeft :size="16" aria-hidden="true" /> 查看示例</button>
    </div>
  </header>
  <main id="main-content" class="page-width" tabindex="-1">
    <EventEditor v-if="mode === 'editor'" :event="draft" :draft-notice="draftNotice" @change="draftNotice = '本次修改尚未保存。'" @save="save" @preview="openPreview" />
    <div v-else-if="mode === 'error'" class="invalid-card">
      <section class="form-panel"><p class="eyebrow">观演卡</p><h1 id="page-title" tabindex="-1">未能打开这张卡</h1><p role="alert">{{ error }}</p><button type="button" class="button primary" @click="navigate('sample')">打开晚会示例</button></section>
      <SharePanel :event="sample" :show-link="false" is-example-fallback />
    </div>
    <template v-else>
      <div v-if="mode === 'preview'" class="preview-banner">主办方预览 · 可在节目列表下方生成只读链接，或返回编辑。</div>
      <AudienceView :key="mode" :event="content" :mode="mode" :created-at="createdAt" />
      <SharePanel v-if="mode !== 'sample'" :event="content" :show-link="mode === 'preview'" />
    </template>
  </main>
  <footer class="site-footer page-width"><strong>开场前</strong><span>节目时间为预计，以现场安排为准。</span></footer>
</template>
