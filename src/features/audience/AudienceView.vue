<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { confirmedReentry, FILTER_NAMES, formatDate, highlightSegment, REENTRY_NAMES, sortedSegments, STATUS_NAMES, type EventCard, type Filter } from '../../domain/event'
import type { WatchChoice } from '../../domain/advice'
import HallPlanner from '../hall/HallPlanner.vue'
import ShowStickers from './ShowStickers.vue'
import VisitGuide from './VisitGuide.vue'
import CardImageExport from '../share/CardImageExport.vue'
import type { HallSelection } from '../../domain/hall'
import { CalendarDays, ChevronDown, Headphones, ListChecks, MapPin, Ticket, Info, DoorOpen } from '@lucide/vue'

const props = defineProps<{ event: EventCard; mode?: 'sample' | 'preview' | 'shared'; createdAt?: string }>()
const concerns = ref<Filter[]>([])
const choices = ref<Record<string, WatchChoice>>({})
const hallSelection = ref<HallSelection>({ programId: '', seatId: '' })
watch(() => props.event, () => { concerns.value = []; choices.value = {}; hallSelection.value = { programId: '', seatId: '' } })
const rows = computed(() => sortedSegments(props.event.segments).map(segment => ({ segment, choice: choices.value[segment.id] ?? ('pending' as WatchChoice), ...highlightSegment(segment, concerns.value) })))
const reentry = computed(() => confirmedReentry(props.event.segments))
const unconfirmedRows = computed(() => rows.value.filter(row => row.unconfirmed.length))
const relatedRows = computed(() => rows.value.filter(row => row.confirmed.length || row.unconfirmed.length))
const skippedRows = computed(() => rows.value.filter(row => row.choice === 'skip'))
const planCounts = computed(() => {
  const counts: Record<WatchChoice, number> = { watch: 0, skip: 0, pending: 0 }
  for (const row of rows.value) counts[row.choice]++
  return counts
})
const versionTime = computed(() => props.createdAt ? new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(props.createdAt)) : '')
function setChoice(id: string, choice: WatchChoice) {
  choices.value = { ...choices.value, [id]: choice }
}
function jumpToHall() {
  const heading = document.getElementById('hall-title')
  heading?.focus({ preventScroll: true })
  heading?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <article class="audience">
    <section class="hero" :class="{ 'hero-hall': event.hall }" aria-labelledby="page-title">
      <div class="hero-copy">
        <p class="eyebrow light"><Ticket :size="16" aria-hidden="true" /> 校园演出 · 观众指南</p>
        <h1 id="page-title" tabindex="-1">{{ event.title }}</h1>
        <p class="hero-tagline">{{ event.hall ? '先说你在意什么，再挑个座位；每段节目都照常呈现。' : '先看一眼，再决定怎么到场。' }}</p>
      </div>
      <ShowStickers />
      <div class="hero-actions">
        <a v-if="event.hall" class="hero-jump" href="#hall-title" @click.prevent="jumpToHall">去看看座位 <ChevronDown :size="17" aria-hidden="true" /></a>
        <CardImageExport :event="event" :selection="hallSelection" />
      </div>
      <div class="ticket-stub">
        <p class="event-meta"><span><CalendarDays :size="15" aria-hidden="true" /><time :datetime="event.date">{{ formatDate(event.date) }}</time></span><span v-if="event.venue"><MapPin :size="15" aria-hidden="true" />{{ event.venue }}</span></p>
        <span v-if="event.isDemo && mode === 'sample'" class="hero-badge">虚构场次</span>
        <span v-else-if="mode === 'preview'" class="hero-badge">编辑预览</span>
        <span v-else-if="mode === 'shared'" class="hero-badge">只读观演卡</span>
      </div>
    </section>

    <div v-if="event.isDemo || versionTime" class="audience-note">
      <p v-if="event.isDemo"><strong>演示样例</strong> · 时间与场地均为虚构，请勿据此出行。</p>
      <p v-if="versionTime">快照生成于 <time :datetime="createdAt">{{ versionTime }}</time>，后续编辑不会改变此版本。</p>
    </div>

    <VisitGuide :event="event" />

    <section class="filter-box concern-box" aria-label="你在意什么">
      <fieldset>
        <legend>我在意</legend>
        <div class="filter-options">
          <label class="filter-option"><input v-model="concerns" type="checkbox" value="sound" />突发强声</label>
          <label class="filter-option"><input v-model="concerns" type="checkbox" value="flash" />闪光</label>
          <button v-if="concerns.length" class="button quiet reset-filters" type="button" @click="concerns = []">清除</button>
        </div>
      </fieldset>
      <p class="filter-description" role="status">{{ concerns.length ? '已在时间线标注 ' + relatedRows.length + ' 段与你有关的节目，并据此推荐受影响较少的座位。' : '勾选你在意的类型。节目不会被隐藏：时间线逐段标注，由你标记想看、跳过或待定。' }}</p>
    </section>

    <HallPlanner v-if="event.hall" :hall="event.hall" :segments="event.segments" :concerns="concerns" :choices="choices" @selection="hallSelection = $event" />

    <div class="audience-grid">
      <section class="timeline" aria-labelledby="timeline-heading">
        <div class="section-heading"><div><p class="eyebrow">PROGRAM</p><h2 id="timeline-heading">节目时间线</h2></div><span class="section-detail">预计时间 · {{ rows.length }} 段</span></div>
        <section v-if="concerns.length && unconfirmedRows.length" class="unknown-summary" aria-labelledby="unknown-heading">
          <h3 id="unknown-heading">需要再确认</h3>
          <ul><li v-for="row in unconfirmedRows" :key="row.segment.id">{{ row.segment.start }} {{ row.segment.title }}：{{ row.unconfirmed.map(filter => FILTER_NAMES[filter]).join('、') }}未确认</li></ul>
        </section>
        <ol class="program-list">
          <li v-for="(row, index) in rows" :id="'program-' + row.segment.id" :key="row.segment.id" class="program-row" :class="['tone-' + row.tone, 'choice-' + row.choice]" :data-segment-id="row.segment.id" tabindex="-1">
            <div class="program-time"><time :datetime="row.segment.start">{{ row.segment.start }}</time><span>至 {{ row.segment.end }}</span></div>
            <div class="program-details">
              <h3><span class="program-index" aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>{{ row.segment.title }}<span v-if="concerns.length && (row.confirmed.length || row.unconfirmed.length)" class="concern-badge" :class="row.confirmed.length ? 'concern-alert' : 'concern-uncertain'">与你有关</span></h3>
              <p v-if="row.segment.cue" class="program-cue"><strong>注意时机：</strong>{{ row.segment.cue }}</p>
              <p v-if="row.segment.note">{{ row.segment.note }}</p>
              <ul class="tag-list" aria-label="现场提示">
                <li v-for="f in (['sound', 'flash'] as const)" :key="f" class="tag" :class="{ hot: row.confirmed.includes(f), uncertain: row.unconfirmed.includes(f) }">{{ FILTER_NAMES[f] }}{{ row.segment[f] === 'unknown' ? '未确认' : '：' + STATUS_NAMES[row.segment[f]] }}</li>
                <li class="tag" :class="{ positive: row.segment.reentry === 'yes' }">{{ REENTRY_NAMES[row.segment.reentry] }}</li>
              </ul>
              <div class="choice-group" role="group" :aria-label="'「' + row.segment.title + '」的观看选择'">
                <button type="button" class="choice-button" :class="{ 'choice-active': row.choice === 'watch' }" :aria-pressed="row.choice === 'watch'" @click="setChoice(row.segment.id, 'watch')">想看</button>
                <button type="button" class="choice-button" :class="{ 'choice-active': row.choice === 'skip' }" :aria-pressed="row.choice === 'skip'" @click="setChoice(row.segment.id, 'skip')">跳过</button>
                <button type="button" class="choice-button" :class="{ 'choice-active': row.choice === 'pending' }" :aria-pressed="row.choice === 'pending'" @click="setChoice(row.segment.id, 'pending')">待定</button>
              </div>
              <p v-if="row.segment.reentryNote" class="reentry-note">{{ row.segment.reentryNote }}</p>
            </div>
          </li>
        </ol>
      </section>

      <aside class="audience-aside" aria-label="观演计划、休息、返场与信息来源">
        <section class="aside-card plan-card">
          <p class="eyebrow"><ListChecks :size="16" aria-hidden="true" /> 00 / MY PLAN</p>
          <h2>我的观演计划</h2>
          <dl class="plan-counts" aria-label="观看选择统计">
            <div><dt>想看</dt><dd>{{ planCounts.watch }}</dd></div>
            <div><dt>跳过</dt><dd>{{ planCounts.skip }}</dd></div>
            <div><dt>待定</dt><dd>{{ planCounts.pending }}</dd></div>
          </dl>
          <ul v-if="skippedRows.length" class="plan-skip-list">
            <li v-for="row in skippedRows" :key="row.segment.id"><strong>{{ row.segment.start }}</strong> {{ row.segment.title }}</li>
          </ul>
          <p v-else-if="!planCounts.watch" class="small-copy">在时间线里为每段节目标记想看、跳过或待定。</p>
          <p v-else class="small-copy">已标记 {{ planCounts.watch }} 段想看。座位推荐会排除跳过节目。</p>
        </section>
        <section class="aside-card quiet-area"><p class="eyebrow"><Headphones :size="16" aria-hidden="true" /> 01 / REST</p><h2>安静区</h2><p>{{ event.quietArea || '位置未确认，可向现场工作人员询问。' }}</p></section>
        <section class="aside-card"><p class="eyebrow"><DoorOpen :size="16" aria-hidden="true" /> 02 / RETURN</p><h2>什么时候能回来</h2>
          <ul v-if="reentry.length" class="return-list">
            <li v-for="segment in reentry" :key="segment.id"><strong>{{ segment.start }}–{{ segment.end }} · {{ segment.title }}</strong><span v-if="segment.reentryNote">{{ segment.reentryNote }}</span></li>
          </ul>
          <p v-else>尚无已确认的返场时段，请向主办方核实。</p>
          <p class="small-copy">只列主办方明确标注可返回的时段。</p>
        </section>
        <section class="aside-card source-card"><p class="eyebrow"><Info :size="16" aria-hidden="true" /> 03 / SOURCE</p><h2>信息来源</h2><p>{{ event.source || '来源未填写' }}<span class="source-time">{{ event.checkedAt ? '核实时间：' + event.checkedAt.replace('T', ' ') : '核实时间未填写' }}</span></p></section>
      </aside>
    </div>
  </article>
</template>
