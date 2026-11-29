<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Armchair, ChevronDown, CircleHelp, Crosshair, DoorOpen, LampCeiling, Layers, Music2, Plus, SlidersHorizontal, Sparkles, Speaker, Spotlight, Trash2 } from '@lucide/vue'
import { recommendSeats, seatExposureItems, skippedIds, type WatchChoice } from '../../domain/advice'
import { FILTER_NAMES, sortedSegments, type Filter, type Segment } from '../../domain/event'
import { COVERAGE_LABELS, DEVICE_LABELS, EMPTY_LANDMARKS, HALL_LIMITS, MAX_DEVICES, covers, coverageType, devicesForProgram, hallSeats, isCeilingLight, newDevice, type Device, type DeviceKind, type Hall, type HallSelection, type Landmarks, type Point } from '../../domain/hall'
import HallMap from './HallMap.vue'

const props = defineProps<{ hall: Hall; segments: Segment[]; editable?: boolean; concerns?: Filter[]; choices?: Record<string, WatchChoice> }>()
const emit = defineEmits<{ update: [hall: Hall]; selection: [selection: HallSelection] }>()
const program = ref('')
const selectedSeat = ref('')
const selectedDevice = ref(props.editable ? props.hall.devices[0]?.id ?? '' : '')
const placing = ref(false)
const layers = ref<DeviceKind[]>(['sound', 'light'])

const programs = computed(() => sortedSegments(props.segments))
const activeDevices = computed(() => devicesForProgram(props.hall, program.value || null))
const current = computed(() => props.hall.devices.find(device => device.id === selectedDevice.value))
const ceiling = computed(() => !!current.value && isCeilingLight(current.value))
const floor = computed(() => props.hall.landmarks ?? EMPTY_LANDMARKS)
const visibleDevices = computed(() => activeDevices.value.filter(device => layers.value.includes(device.kind)))
const overlays = computed(() => {
  const device = current.value
  return device && layers.value.includes(device.kind) && !visibleDevices.value.some(item => item.id === device.id) ? [...visibleDevices.value, device] : visibleDevices.value
})
const seats = computed(() => hallSeats(props.hall))
const seat = computed(() => seats.value.find(item => item.id === selectedSeat.value))
const seatDevices = computed(() => seat.value ? activeDevices.value.filter(device => covers(device, seat.value!)) : [])
const seatTone = computed(() => coverageType(seatDevices.value))
const totals = computed(() => {
  let sound = 0, light = 0, both = 0
  for (const seat of seats.value) {
    const tone = coverageType(activeDevices.value.filter(device => covers(device, seat)))
    if (tone === 'sound' || tone === 'both') sound++
    if (tone === 'light' || tone === 'both') light++
    if (tone === 'both') both++
  }
  return { sound, light, both }
})
const currentCount = computed(() => current.value ? seats.value.filter(seat => covers(current.value!, seat)).length : 0)
const exclude = computed(() => skippedIds(props.choices))
const advice = computed(() => !props.editable && (props.concerns?.length ?? 0) ? recommendSeats(props.hall, props.segments, props.concerns!, exclude.value) : [])
const picks = computed(() => advice.value.slice(0, 3))
const recommendedIds = computed(() => picks.value.map(item => item.seat.id))
const seatExposure = computed(() => seat.value && (props.concerns?.length ?? 0) ? seatExposureItems(props.hall, props.segments, props.concerns!, seat.value, exclude.value) : [])
const concernsText = computed(() => (props.concerns ?? []).map(concern => FILTER_NAMES[concern]).join('、'))

watch(programs, () => { if (program.value && !programs.value.some(item => item.id === program.value)) program.value = '' })
watch(seats, () => { if (selectedSeat.value && !seat.value) selectedSeat.value = '' })
watch(() => props.hall, () => { if (!props.editable) { program.value = ''; selectedSeat.value = '' } })
watch([program, selectedSeat], ([programId, seatId]) => emit('selection', { programId, seatId }))

const geometry = [
  { key: 'x', label: '横向位置', suffix: '' }, { key: 'y', label: '纵向位置', suffix: '' },
  { key: 'direction', label: '朝向', suffix: '°' }, { key: 'range', label: '覆盖距离', suffix: '' },
  { key: 'spread', label: '张角', suffix: '°' },
] as const
const layout = [ { key: 'rows', label: '排数' }, { key: 'side', label: '每侧座数' }, { key: 'center', label: '中间座数' } ] as const
const landmarks = [
  { key: 'leftWindows', label: '左侧窗户' }, { key: 'rightWindows', label: '右侧窗户' },
  { key: 'leftExit', label: '左侧出口' }, { key: 'rearExit', label: '后场出口' }, { key: 'rightExit', label: '右侧出口' },
] as const
const deviceGeometry = computed(() => ceiling.value ? geometry.filter(item => item.key !== 'direction' && item.key !== 'spread') : geometry)

function selectDevice(id: string) { selectedDevice.value = id; placing.value = false }
function setDevices(devices: Device[]) { emit('update', { ...props.hall, devices }) }
function updateDevice(patch: Partial<Device>) {
  setDevices(props.hall.devices.map(device => device.id === selectedDevice.value ? { ...device, ...patch } : device))
}
function addDevice(kind: DeviceKind, mount?: 'ceiling') {
  if (props.hall.devices.length >= MAX_DEVICES) return
  const device = newDevice(kind, props.hall.devices.filter(d => d.kind === kind && d.mount === mount).length + 1, mount)
  if (program.value) device.segments = [program.value]
  if (!layers.value.includes(kind)) layers.value = [...layers.value, kind]
  setDevices([...props.hall.devices, device]); selectDevice(device.id)
}
function setLandmark(key: keyof Landmarks, checked: boolean) {
  emit('update', { ...props.hall, landmarks: { ...floor.value, [key]: checked } })
}
function removeDevice() {
  const others = props.hall.devices.filter(device => device.id !== selectedDevice.value)
  setDevices(others); selectDevice(others[0]?.id ?? '')
}
function placeDevice(point: Point) {
  const clamp = (value: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, value))
  updateDevice({ x: clamp(point.x, HALL_LIMITS.x), y: clamp(point.y, HALL_LIMITS.y) })
  placing.value = false
}
function toggleProgram(id: string, checked: boolean) {
  const ids = current.value?.segments ?? []
  updateDevice({ segments: checked ? [...ids, id] : ids.filter(item => item !== id) })
}
</script>

<template>
  <section class="hall-planner" aria-labelledby="hall-title">
    <header class="hall-heading">
      <div>
        <p class="hall-kicker"><Armchair :size="16" aria-hidden="true" /> {{ editable ? '主办方 / 实时布场' : '进场前 / 座位预览' }}</p>
        <h2 id="hall-title" tabindex="-1">{{ editable ? '布置礼堂声光' : '先挑一个座位' }}</h2>
        <p>{{ editable ? '选择设备，调整位置和覆盖范围；座位会随设置即时变色。' : '切换节目，点一下座位，看看这里落在哪些声光覆盖区。' }}</p>
      </div>
      <span class="hall-capacity"><Armchair :size="16" aria-hidden="true" /><strong>{{ seats.length }}</strong> 座</span>
    </header>

    <div class="hall-toolbar">
      <label class="hall-program"><Music2 :size="16" aria-hidden="true" /> 当前节目
        <select v-model="program" aria-label="当前节目"><option value="">全部节目（覆盖叠加）</option><option v-for="item in programs" :key="item.id" :value="item.id">{{ item.start ? item.start + ' · ' : '' }}{{ item.title || '未命名节目' }}</option></select>
      </label>
      <fieldset class="hall-layers">
        <legend class="sr-only">显示哪些覆盖图层</legend>
        <label><input v-model="layers" type="checkbox" value="sound" /><span class="hall-dot sound"></span> 音响</label>
        <label><input v-model="layers" type="checkbox" value="light" /><span class="hall-dot light"></span> 灯光</label>
      </fieldset>
    </div>

    <div class="hall-workspace">
      <div class="hall-map-column">
        <HallMap :hall="hall" :devices="visibleDevices" :overlays="overlays" :seat-id="selectedSeat" :device-id="selectedDevice" :editable="!!editable" :placing="placing" :show-lights="layers.includes('light')" :highlighted="recommendedIds" @seat="selectedSeat = $event" @device="selectDevice" @place="placeDevice" />
        <ul class="hall-legend" aria-label="座位颜色图例">
          <li v-for="(label, tone) in COVERAGE_LABELS" :key="tone"><span :class="['hall-dot', tone]"></span>{{ label }}</li>
          <li v-if="recommendedIds.length"><span class="hall-dot recommended"></span>推荐座位</li>
        </ul>
        <p v-if="placing" class="hall-map-notice" role="status">点击平面图中的新位置，或使用设备设置中的位置滑杆。</p>
        <p v-else-if="layers.length < 2" class="hall-map-notice">图上只显示所选图层；座位详情和统计仍包含当前节目的全部覆盖。</p>
      </div>

      <div class="hall-side">
        <div v-if="editable" class="hall-device-panel">
          <div class="hall-side-heading"><h3><SlidersHorizontal :size="17" aria-hidden="true" /> 设备设置</h3><span>{{ hall.devices.length }} / {{ MAX_DEVICES }}</span></div>
          <div class="hall-add-buttons">
            <button type="button" class="button hall-add-sound" :disabled="hall.devices.length >= MAX_DEVICES" @click="addDevice('sound')"><Plus :size="14" aria-hidden="true" /><Speaker :size="14" aria-hidden="true" /> 音响</button>
            <button type="button" class="button hall-add-light" :disabled="hall.devices.length >= MAX_DEVICES" @click="addDevice('light')"><Plus :size="14" aria-hidden="true" /><Spotlight :size="14" aria-hidden="true" /> 灯光</button>
            <button type="button" class="button hall-add-ceiling" :disabled="hall.devices.length >= MAX_DEVICES" @click="addDevice('light', 'ceiling')"><Plus :size="14" aria-hidden="true" /><LampCeiling :size="14" aria-hidden="true" /> 顶灯</button>
          </div>
          <label v-if="hall.devices.length" class="hall-field">选取设备<select aria-label="选取设备" :value="selectedDevice" @change="selectDevice(($event.target as HTMLSelectElement).value)"><option v-for="device in hall.devices" :key="device.id" :value="device.id">{{ isCeilingLight(device) ? '顶灯' : DEVICE_LABELS[device.kind] }} · {{ device.name }}</option></select></label>
          <div v-if="current" class="hall-device-settings">
            <label class="hall-field">设备名称<input :value="current.name" maxlength="24" @input="updateDevice({ name: ($event.target as HTMLInputElement).value })" /></label>
            <p v-if="!activeDevices.some(device => device.id === current?.id)" class="hall-control-hint">此设备未在当前节目启用。图上保留它的范围，方便调整。</p>
            <button class="button hall-place" type="button" :aria-pressed="placing" @click="placing = !placing"><Crosshair :size="15" aria-hidden="true" /> {{ placing ? '取消放置' : '在图上重新定位' }}</button>
            <label v-for="item in deviceGeometry" :key="item.key" class="hall-slider">
              <span>{{ ceiling && item.key === 'range' ? '覆盖半径' : item.label }} <output>{{ current[item.key] }}{{ item.suffix }}</output></span>
              <input :aria-label="ceiling && item.key === 'range' ? '覆盖半径' : item.label" type="range" :min="HALL_LIMITS[item.key][0]" :max="HALL_LIMITS[item.key][1]" :value="current[item.key]" @input="updateDevice({ [item.key]: Number(($event.target as HTMLInputElement).value) })" />
            </label>
            <p class="hall-control-hint">{{ ceiling ? '顶灯向下照射，用平面图上的圆形表示覆盖范围。' : '0° 朝后场；角度为正时向图右转。距离使用平面图单位。' }}</p>
            <details class="hall-detail">
              <summary><ChevronDown :size="15" aria-hidden="true" /> 启用节目</summary>
              <label class="hall-check"><input type="checkbox" :checked="current.segments === undefined" @change="updateDevice({ segments: ($event.target as HTMLInputElement).checked ? undefined : [] })" /> 所有节目</label>
              <template v-if="current.segments !== undefined">
                <label v-for="item in programs" :key="item.id" class="hall-check"><input type="checkbox" :checked="current.segments.includes(item.id)" @change="toggleProgram(item.id, ($event.target as HTMLInputElement).checked)" /> {{ item.start }} {{ item.title || '未命名节目' }}</label>
                <p v-if="!current.segments.length" class="hall-control-hint">当前未在任何节目启用。</p>
              </template>
            </details>
            <div class="hall-device-footer"><span>范围内 <b>{{ currentCount }}</b> 座</span><button type="button" class="button danger" @click="removeDevice"><Trash2 :size="14" aria-hidden="true" /> 删除设备</button></div>
          </div>
          <p v-else class="hall-control-hint">添加音响或灯光，在图上查看第一块覆盖区。</p>
          <details class="hall-detail hall-layout">
            <summary><Layers :size="15" aria-hidden="true" /> 调整座位布局</summary>
            <label v-for="item in layout" :key="item.key" class="hall-slider">
              <span>{{ item.label }} <output>{{ hall[item.key] }}</output></span>
              <input :aria-label="item.label" type="range" :min="HALL_LIMITS[item.key][0]" :max="HALL_LIMITS[item.key][1]" :value="hall[item.key]" @input="emit('update', { ...hall, [item.key]: Number(($event.target as HTMLInputElement).value) })" />
            </label>
          </details>
          <details class="hall-detail hall-layout">
            <summary><DoorOpen :size="15" aria-hidden="true" /> 窗户与出口</summary>
            <label v-for="item in landmarks" :key="item.key" class="hall-check"><input type="checkbox" :checked="floor[item.key]" @change="setLandmark(item.key, ($event.target as HTMLInputElement).checked)" /> {{ item.label }}</label>
          </details>
        </div>

        <aside v-if="!editable && picks.length" class="hall-advice-panel" aria-label="推荐座位">
          <div class="hall-side-heading"><h3><Sparkles :size="17" aria-hidden="true" /> 帮你挑座位</h3><span>受{{ concernsText }}影响较少</span></div>
          <ol class="hall-advice-list">
            <li v-for="(pick, index) in picks" :key="pick.seat.id">
              <button type="button" class="hall-advice-seat" :aria-pressed="selectedSeat === pick.seat.id" @click="selectedSeat = pick.seat.id">
                <span class="hall-advice-rank">{{ index + 1 }}</span>
                <span class="hall-advice-name">{{ pick.seat.label }}</span>
                <span class="hall-advice-reason">{{ pick.items.length ? pick.items.length + ' 个节目与你有关' : '无相关覆盖' }}</span>
              </button>
            </li>
          </ol>
          <p class="hall-advice-hint">按你关注的「{{ concernsText }}」计算；已跳过的节目不参与推荐。</p>
        </aside>

        <aside class="hall-seat-panel" aria-label="座位详情">
          <div class="hall-side-heading"><h3><Armchair :size="18" aria-hidden="true" /> 座位详情</h3><span>点选查看</span></div>
          <div v-if="seat" class="hall-seat-detail" aria-live="polite">
            <p class="hall-seat-name">{{ seat.label }}</p>
            <p class="hall-seat-status"><span :class="['hall-dot', seatTone]"></span>{{ seat.block }} · {{ seatDevices.length ? COVERAGE_LABELS[seatTone] : '当前节目未标记覆盖' }}</p>
            <ul v-if="seatDevices.length" class="hall-affectors"><li v-for="device in seatDevices" :key="device.id"><span :class="['hall-dot', device.kind]"></span>{{ device.name }}</li></ul>
            <div v-if="concerns?.length" class="hall-seat-concerns">
              <h4>整场与你有关</h4>
              <ul v-if="seatExposure.length">
                <li v-for="item in seatExposure" :key="item.segment.id">
                  <span class="hall-concern-time">{{ item.segment.start }}</span>
                  <span class="hall-concern-title">{{ item.segment.title }}</span>
                  <span class="hall-concern-detail">{{ item.concerns.map(concern => FILTER_NAMES[concern]).join('、') }} · {{ item.devices.join('、') }}</span>
                </li>
              </ul>
              <p v-else class="hall-control-hint">这个座位在所选节目范围内没有相关覆盖。</p>
            </div>
            <button class="hall-clear" type="button" @click="selectedSeat = ''">取消选择</button>
          </div>
          <div v-else class="hall-seat-placeholder"><Armchair :size="36" :stroke-width="1.5" aria-hidden="true" /><p class="hall-seat-empty">点一下座位，查看哪些设备的覆盖范围会到这里。</p></div>
          <dl class="hall-totals" aria-label="当前节目覆盖统计">
            <div><dt>音响</dt><dd>{{ totals.sound }} <small>座</small></dd></div>
            <div><dt>灯光</dt><dd>{{ totals.light }} <small>座</small></dd></div>
            <div><dt>重叠</dt><dd>{{ totals.both }} <small>座</small></dd></div>
          </dl>
        </aside>
      </div>
    </div>
    <p class="hall-footnote"><CircleHelp :size="16" aria-hidden="true" /> 座位颜色表示主办方标记的覆盖范围。未标记区域仍可能受到现场声光影响；突发强声和闪光请查看节目时间线。</p>
  </section>
</template>
