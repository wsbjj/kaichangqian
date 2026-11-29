<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { Eye, Plus, Save } from '@lucide/vue'
import { emptySegment, LIMITS, MAX_SEGMENTS, STATES, STATUS_NAMES, validateEvent, type EventCard, type FieldErrors } from '../../domain/event'
import { emptyHall, type Hall } from '../../domain/hall'
import HallPlanner from '../hall/HallPlanner.vue'

const props = defineProps<{ event: EventCard; draftNotice: string }>()
const emit = defineEmits<{ change: []; save: []; preview: [event: EventCard] }>()
const form = ref<HTMLFormElement | null>(null)
const errors = ref<FieldErrors>({})
const feedback = ref('')
function edited() {
  if (Object.keys(errors.value).length) errors.value = {}
  emit('change')
}
async function addSegment() {
  if (props.event.segments.length >= MAX_SEGMENTS) return
  const segment = emptySegment()
  props.event.segments.push(segment)
  edited()
  feedback.value = '已添加节目。'
  await nextTick()
  document.getElementById('title-' + segment.id)?.focus()
}
async function removeSegment(index: number) {
  const [removed] = props.event.segments.splice(index, 1)
  if (props.event.hall && removed) {
    for (const device of props.event.hall.devices) if (device.segments) device.segments = device.segments.filter(id => id !== removed.id)
  }
  edited()
  feedback.value = '已删除节目。'
  await nextTick()
  const neighbor = props.event.segments[Math.min(index, props.event.segments.length - 1)]
  document.getElementById(neighbor ? 'title-' + neighbor.id : 'add-segment')?.focus()
}
function updateHall(hall: Hall) { props.event.hall = hall; edited() }
function updateVisit(key: 'doors' | 'arrival' | 'facilities' | 'help', value: string) {
  const visit = { ...props.event.visit, [key]: value }
  if (!value) delete visit[key]
  if (Object.keys(visit).length) props.event.visit = visit
  else delete props.event.visit
}
const hallError = computed(() => Object.entries(errors.value).find(([key]) => key === 'hall' || key.startsWith('hall.'))?.[1])
async function preview() {
  const result = validateEvent(props.event)
  if (result.ok) { emit('preview', result.value); return }
  errors.value = result.errors
  await nextTick()
  form.value?.querySelector<HTMLElement>('[aria-invalid="true"], .error-summary')?.focus()
}
const reentryLabels = { yes: '可在此段返回', no: '此段不可返回', unknown: '未确认' } as const
</script>

<template>
  <section class="editor" :class="{ 'editor-with-hall': event.hall }" aria-labelledby="page-title">
    <div class="editor-intro">
      <p class="eyebrow">ORGANIZER / 主办方</p>
      <h1 id="page-title" tabindex="-1">编辑观演卡</h1>
      <p>先布置礼堂和设备，再按节目补充声光提示与返场安排。</p>
    </div>
    <form ref="form" novalidate @submit.prevent="preview" @input="edited" @change="edited">
      <p v-if="hallError" class="field-error error-summary" tabindex="-1" role="alert">请检查礼堂设置：{{ hallError }}</p>
      <HallPlanner v-if="event.hall" :hall="event.hall" :segments="event.segments" editable @update="updateHall" />
      <section v-else class="form-panel">
        <h2>礼堂座位图</h2><p class="panel-hint">添加座位图后，可以设置音响与灯光的覆盖范围。</p>
        <button type="button" class="button" @click="updateHall(emptyHall())">添加礼堂座位图</button>
      </section>
      <section class="form-panel" aria-labelledby="event-fields">
        <h2 id="event-fields">活动信息</h2>
        <p class="panel-hint">带「必填」标记的项目需要填好才能预览。</p>
        <div class="field-grid">
          <label class="field" for="event-title">活动名称 <span class="required">必填</span>
            <input id="event-title" v-model="event.title" :maxlength="LIMITS.name" required :aria-invalid="!!errors.title" :aria-describedby="errors.title ? 'error-title' : undefined" />
            <span v-if="errors.title" id="error-title" class="field-error">{{ errors.title }}</span>
          </label>
          <label class="field" for="event-date">活动日期 <span class="required">必填</span>
            <input id="event-date" v-model="event.date" type="date" required :aria-invalid="!!errors.date" :aria-describedby="errors.date ? 'error-date' : undefined" />
            <span v-if="errors.date" id="error-date" class="field-error">{{ errors.date }}</span>
          </label>
          <label class="field" for="venue">演出地点
            <input id="venue" v-model="event.venue" :maxlength="LIMITS.location" placeholder="例如：学生活动中心" />
          </label>
          <label class="field" for="quiet-area">安静区位置
            <input id="quiet-area" v-model="event.quietArea" :maxlength="LIMITS.note" placeholder="例如：一楼侧厅，沿走廊左转" />
          </label>
          <label class="field" for="source">信息来源
            <input id="source" v-model="event.source" :maxlength="LIMITS.source" placeholder="例如：晚会彩排流程单、灯光负责人" />
          </label>
          <label class="field" for="checked-at">核实日期与时间
            <input id="checked-at" v-model="event.checkedAt" type="datetime-local" :aria-invalid="!!errors.checkedAt" :aria-describedby="errors.checkedAt ? 'error-checked' : undefined" />
            <span v-if="errors.checkedAt" id="error-checked" class="field-error">{{ errors.checkedAt }}</span>
          </label>
        </div>
        <label class="check-field"><input v-model="event.isDemo" type="checkbox" /> 在观演卡中标注「虚构场次」</label>
      </section>
      <section class="form-panel" aria-labelledby="visit-fields">
        <h2 id="visit-fields">到场指南</h2><p class="panel-hint">填写已确认的安排，留空的项目不显示在观演卡上。</p>
        <div class="field-grid">
          <label class="field">开放入场时间<input type="time" :value="event.visit?.doors" :aria-invalid="!!errors['visit.doors']" @input="updateVisit('doors', ($event.target as HTMLInputElement).value)" /><span v-if="errors['visit.doors']" class="field-error">{{ errors['visit.doors'] }}</span></label>
          <label class="field">到场路线<input :value="event.visit?.arrival" :maxlength="LIMITS.visit" placeholder="从哪个入口进，怎样找到主厅" @input="updateVisit('arrival', ($event.target as HTMLInputElement).value)" /></label>
          <label class="field">场馆设施<input :value="event.visit?.facilities" :maxlength="LIMITS.visit" placeholder="例如洗手间、电梯或无台阶路线" @input="updateVisit('facilities', ($event.target as HTMLInputElement).value)" /></label>
          <label class="field">现场求助<input :value="event.visit?.help" :maxlength="LIMITS.visit" placeholder="例如主厅入口的志愿者" @input="updateVisit('help', ($event.target as HTMLInputElement).value)" /></label>
        </div>
      </section>
      <section class="form-panel" aria-labelledby="program-fields">
        <div class="form-heading"><h2 id="program-fields">节目安排</h2><span>{{ event.segments.length }} / {{ MAX_SEGMENTS }} 段</span></div>
        <p class="panel-hint">节目按开始时间展示。首版只支持单日活动。</p>
        <p v-if="errors.segments || errors.form" class="field-error error-summary" tabindex="-1" role="alert">{{ errors.segments || errors.form }}</p>
        <fieldset v-for="(s, index) in event.segments" :key="s.id" class="segment-form">
          <legend>节目 {{ index + 1 }}</legend>
          <div class="segment-heading"><span>{{ s.title || '待命名节目' }}</span><button class="button danger" type="button" :aria-label="'删除节目 ' + (index + 1)" @click="removeSegment(index)">删除</button></div>
          <div class="field-grid three">
            <label class="field" :for="'title-' + s.id">节目名称 <span class="required">必填</span>
              <input :id="'title-' + s.id" v-model="s.title" :maxlength="LIMITS.segment" required :aria-invalid="!!errors['segments.' + index + '.title']" :aria-describedby="errors['segments.' + index + '.title'] ? 'error-name-' + s.id : undefined" />
              <span v-if="errors['segments.' + index + '.title']" :id="'error-name-' + s.id" class="field-error">{{ errors['segments.' + index + '.title'] }}</span>
            </label>
            <label v-for="clock in (['start','end'] as const)" :key="clock" class="field" :for="clock + '-' + s.id">{{ clock === 'start' ? '开始时间' : '结束时间' }} <span class="required">必填</span>
              <input :id="clock + '-' + s.id" v-model="s[clock]" type="time" required :aria-invalid="!!errors['segments.' + index + '.' + clock]" :aria-describedby="errors['segments.' + index + '.' + clock] ? 'error-' + clock + '-' + s.id : undefined" />
              <span v-if="errors['segments.' + index + '.' + clock]" :id="'error-' + clock + '-' + s.id" class="field-error">{{ errors['segments.' + index + '.' + clock] }}</span>
            </label>
            <label class="field">突发强声<select v-model="s.sound"><option v-for="key in STATES" :key="key" :value="key">{{ STATUS_NAMES[key] }}</option></select></label>
            <label class="field">闪光<select v-model="s.flash"><option v-for="key in STATES" :key="key" :value="key">{{ STATUS_NAMES[key] }}</option></select></label>
            <label class="field">重新入场<select v-model="s.reentry"><option v-for="key in STATES" :key="key" :value="key">{{ reentryLabels[key] }}</option></select></label>
          </div>
          <div class="field-grid notes-grid">
            <label class="field">感官提示与触发时机<input :value="s.cue" :maxlength="LIMITS.cue" placeholder="例如：乐队一开场就有一记重鼓声" @input="s.cue = ($event.target as HTMLInputElement).value || undefined" /></label>
            <label class="field">声光说明<textarea v-model="s.note" rows="2" :maxlength="LIMITS.note" placeholder="例如：开头有突然的重鼓声" /></label>
            <label class="field">离场或返回说明<textarea v-model="s.reentryNote" rows="2" :maxlength="LIMITS.note" placeholder="例如：中场时可从侧门返回" /></label>
          </div>
        </fieldset>
        <button id="add-segment" type="button" class="button" :disabled="event.segments.length >= MAX_SEGMENTS" @click="addSegment"><Plus :size="16" aria-hidden="true" /> 添加节目</button>
        <span class="sr-only" role="status">{{ feedback }}</span>
      </section>
      <div class="editor-actions">
        <button class="button" type="button" @click="emit('save')"><Save :size="16" aria-hidden="true" /> 保存本地草稿</button>
        <button class="button primary" type="submit"><Eye :size="16" aria-hidden="true" /> 预览观演卡</button>
        <span role="status" class="action-status">{{ draftNotice }}</span>
      </div>
    </form>
  </section>
</template>
