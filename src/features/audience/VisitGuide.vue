<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownRight, CircleHelp, Clock3, DoorOpen, Headphones, MapPin, Route, Volume2, Zap } from '@lucide/vue'
import type { EventCard } from '../../domain/event'
import { visitGuide } from '../../domain/visitGuide'

const props = defineProps<{ event: EventCard }>()
const guide = computed(() => visitGuide(props.event))
const stopIcons = { arrival: DoorOpen, rest: Headphones, facilities: MapPin, help: CircleHelp }
function jumpTo(id: string) {
  const target = document.getElementById(id)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: 'start' })
}
</script>

<template>
  <section class="visit-guide" aria-labelledby="visit-guide-title">
    <div class="visit-guide-head">
      <div><p class="eyebrow">BEFORE YOU GO</p><h2 id="visit-guide-title">开场前，一眼看重点</h2></div>
      <p v-if="guide.time" class="guide-time"><Clock3 :size="14" aria-hidden="true" />预计演出 <strong>{{ guide.time }}</strong></p>
    </div>
    <div class="guide-highlights">
      <article v-for="cue in guide.cues" :key="cue.filter" class="guide-highlight" :class="'guide-' + cue.tone">
        <p class="guide-kicker"><component :is="cue.filter === 'sound' ? Volume2 : Zap" :size="17" aria-hidden="true" />{{ cue.label }}<span>{{ cue.known.length ? '已标记 ' + cue.known.length + ' 段' : cue.unknown.length ? '待确认 ' + cue.unknown.length + ' 段' : '各段均标无' }}</span></p>
        <h3>{{ cue.title }}</h3><p>{{ cue.detail }}</p>
        <p v-if="cue.known.length > 1 || (cue.known.length && cue.unknown.length) || cue.unknown.length > 1" class="guide-extra">其余提示见时间线。</p>
        <a v-if="cue.known.length || cue.unknown.length" :href="'#program-' + (cue.known[0] ?? cue.unknown[0]).id" @click.prevent="jumpTo('program-' + (cue.known[0] ?? cue.unknown[0]).id)">看这段节目 <ArrowDownRight :size="13" aria-hidden="true" /></a>
      </article>
      <article class="guide-highlight guide-return">
        <p class="guide-kicker"><DoorOpen :size="17" aria-hidden="true" />重新入场</p>
        <h3>{{ guide.next ? guide.next.start + '–' + guide.next.end + ' · ' + guide.next.title : '暂无已确认的时段' }}</h3>
        <p>{{ guide.next ? guide.next.reentryNote || '可在这个时段返回主厅。' : '如需中途离开，请先问现场工作人员。' }}</p>
        <a v-if="guide.next" :href="'#program-' + guide.next.id" @click.prevent="jumpTo('program-' + guide.next.id)">看返回安排 <ArrowDownRight :size="13" aria-hidden="true" /></a>
      </article>
    </div>

    <div v-if="guide.stops.length" class="guide-route">
      <h3><Route :size="19" aria-hidden="true" /> 到场路线与设施</h3>
      <ol>
        <li v-for="(stop, index) in guide.stops" :key="stop.key">
          <span class="guide-stop-icon" aria-hidden="true"><component :is="stopIcons[stop.key as keyof typeof stopIcons]" :size="17" /></span>
          <div><span v-if="index === 0 && stop.key === 'arrival'" class="guide-route-step">入场</span><strong>{{ stop.title }}</strong><p v-if="stop.detail">{{ stop.detail }}</p></div>
        </li>
      </ol>
    </div>
  </section>
</template>
