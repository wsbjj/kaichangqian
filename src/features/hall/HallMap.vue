<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Check, Focus, LampCeiling, Map, Minus, Plus, Speaker, Spotlight } from '@lucide/vue'
import { COVERAGE_LABELS, DEVICE_LABELS, HALL_DEPTH, HALL_WIDTH, HALL_WINDOW_ROWS, coverageType, covers, hallFacilities, hallSeats, isCeilingLight, sectorPath, type Device, type Hall, type Point, type Seat } from '../../domain/hall'

const props = defineProps<{ hall: Hall; devices: Device[]; overlays: Device[]; seatId: string; deviceId: string; editable: boolean; placing: boolean; showLights: boolean; highlighted?: string[] }>()
const emit = defineEmits<{ seat: [id: string]; device: [id: string]; place: [point: Point] }>()
const clip = useId()
const map = ref<HTMLElement>()
const scroller = ref<HTMLElement>()
const zoom = ref(0)
const zoomLevels = [{ min: 0, scale: 1 }, { min: 670, scale: 1.2 }, { min: 930, scale: 1.5 }, { min: 1250, scale: 1.9 }]
const zoomLevel = computed(() => zoomLevels[zoom.value])
const focusedSeat = ref('')
const seats = computed(() => hallSeats(props.hall))
const columns = computed(() => 2 * props.hall.side + props.hall.center)
const facilities = computed(() => hallFacilities(props.hall))
const windows = computed(() => facilities.value.windows)
const exits = computed(() => facilities.value.exits)
const markers = computed(() => {
  const active = new Set(props.devices.map(device => device.id))
  const shown = new Set(props.overlays.map(device => device.id))
  const off = props.showLights ? props.hall.devices.filter(device => isCeilingLight(device) && !shown.has(device.id)) : []
  return [...props.overlays, ...off].map(device => ({ device, off: isCeilingLight(device) && !active.has(device.id) }))
})
const annotatedSeats = computed(() => seats.value.map(seat => ({ ...seat, tone: coverageType(props.devices.filter(device => covers(device, seat))) })))
const idealSeat = computed(() => seats.value[Math.floor(props.hall.rows / 2) * columns.value + Math.floor(columns.value / 2)]?.id)
watch(seats, () => { if (!seats.value.some(seat => seat.id === focusedSeat.value)) focusedSeat.value = idealSeat.value ?? '' }, { immediate: true })

function position(point: Point) { return { left: (point.x / HALL_WIDTH * 100) + '%', top: (point.y / HALL_DEPTH * 100) + '%' } }
function deviceIcon(device: Device) { return device.kind === 'sound' ? Speaker : isCeilingLight(device) ? LampCeiling : Spotlight }
function moveFocus(event: KeyboardEvent, seat: Seat) {
  let { row, col } = seat
  switch (event.key) {
    case 'ArrowLeft': col--; break
    case 'ArrowRight': col++; break
    case 'ArrowUp': row--; break
    case 'ArrowDown': row++; break
    case 'Home': col = 0; break
    case 'End': col = columns.value - 1; break
    default: return
  }
  event.preventDefault()
  if (row < 0 || row >= props.hall.rows || col < 0 || col >= columns.value) return
  const next = seats.value[row * columns.value + col]
  map.value?.querySelector<HTMLButtonElement>('[data-seat="' + next.id + '"]')?.focus()
}
function place(event: MouseEvent) {
  if (!props.placing || !map.value) return
  const rect = map.value.getBoundingClientRect()
  emit('place', { x: Math.round((event.clientX - rect.left) / rect.width * HALL_WIDTH), y: Math.round((event.clientY - rect.top) / rect.height * HALL_DEPTH) })
}
watch(zoom, (value, old) => {
  const el = scroller.value
  if (!el) return
  if (!value) { el.scrollLeft = 0; return }
  const widthAt = (level: number) => Math.max(zoomLevels[level].min, el.clientWidth * zoomLevels[level].scale)
  const priorWidth = widthAt(old)
  const nextWidth = widthAt(value)
  el.scrollLeft = (el.scrollLeft + el.clientWidth / 2) / priorWidth * nextWidth - el.clientWidth / 2
}, { flush: 'post' })
</script>

<template>
  <div class="hall-canvas" :class="{ 'hall-placing': placing }">
    <div class="hall-canvas-top">
      <span><Map :size="15" aria-hidden="true" /> 礼堂平面图</span>
      <div class="hall-zoom" role="group" aria-label="座位图缩放">
        <button type="button" aria-label="缩小座位" title="缩小座位" :disabled="zoom === 0" @click="zoom--"><Minus :size="15" aria-hidden="true" /></button>
        <span aria-live="polite">{{ zoom ? zoom + ' 级' : '适应' }}</span>
        <button type="button" aria-label="放大座位" title="放大座位" :disabled="zoom === zoomLevels.length - 1" @click="zoom++"><Plus :size="15" aria-hidden="true" /></button>
        <button type="button" aria-label="适应宽度" title="适应宽度" :disabled="zoom === 0" @click="zoom = 0"><Focus :size="15" aria-hidden="true" /></button>
      </div>
    </div>
    <div ref="scroller" class="hall-map-scroll">
      <div ref="map" class="hall-map" :style="{ width: 'max(' + zoomLevel.min + 'px, ' + zoomLevel.scale * 100 + '%)', '--seat-size': Math.min(4.16, 69 / columns, 57 / hall.rows) + '%' }" @click="place">
        <svg class="hall-drawing" :viewBox="'0 0 ' + HALL_WIDTH + ' ' + HALL_DEPTH" aria-hidden="true">
          <defs><clipPath :id="clip"><rect x="2" y="2" width="96" height="61" rx="2.5" /></clipPath></defs>
          <rect class="hall-outline" x="2" y="2" width="96" height="61" rx="2.5" />
          <path class="hall-stage" d="M 29 2 H 71 V 9 Q 50 14 29 9 Z" />
          <g :clip-path="'url(#' + clip + ')'">
            <template v-for="device in overlays" :key="device.id">
              <circle v-if="isCeilingLight(device)" :cx="device.x" :cy="device.y" :r="device.range" class="hall-sector light ceiling-pool" :class="{ 'sector-current': device.id === deviceId }" />
              <path v-else :d="sectorPath(device)" :class="['hall-sector', device.kind, { 'sector-current': device.id === deviceId }]" />
            </template>
          </g>
          <text class="hall-stage-label" x="50" y="7.2" text-anchor="middle">舞 台</text>
          <g class="hall-row-letters">
            <template v-for="seat in seats.filter(seat => seat.col === 0)" :key="seat.id">
              <text x="4.8" :y="seat.y" dominant-baseline="central" text-anchor="middle">{{ seat.id[0] }}</text>
              <text x="95.2" :y="seat.y" dominant-baseline="central" text-anchor="middle">{{ seat.id[0] }}</text>
            </template>
          </g>
          <g v-for="wall in windows" :key="wall.name" class="hall-window" :data-landmark="wall.name">
            <template v-for="y in HALL_WINDOW_ROWS" :key="y">
              <rect :x="wall.x" :y="y - 3.6" width="1.75" height="7.2" rx=".45" />
              <path :d="'M ' + wall.x + ' ' + y + ' h 1.75 m -.875 -3.6 v 7.2'" />
            </template>
          </g>
          <g v-for="exit in exits" :key="exit.name" class="hall-exit" :data-landmark="exit.name" :transform="'translate(' + exit.x + ' 61.4)'">
            <rect x="-5.2" y="-1.95" width="10.4" height="3.9" rx=".95" />
            <path d="M -2.1 -.85 v 1.7 h -1.45 v -1.7 z M -2.95 0 h 1.45 m -.44 -.43 .44 .43 -.44 .43" />
            <text x=".8" y=".05" dominant-baseline="central" text-anchor="middle">{{ exit.label }}</text>
          </g>
          <template v-if="!facilities.hasRearExit">
            <path class="hall-entry" d="M 39 62.8 H 61" />
            <text class="hall-entry-label" x="50" y="61" text-anchor="middle">入口 / 后场</text>
          </template>
        </svg>
        <div class="hall-seats" role="group" aria-label="座位，使用方向键移动焦点">
          <button v-for="seat in annotatedSeats" :key="seat.id" type="button" :data-seat="seat.id" :class="['hall-seat', 'seat-' + seat.tone, { 'seat-recommended': props.highlighted?.includes(seat.id) }]" :style="position(seat)" :tabindex="!placing && focusedSeat === seat.id ? 0 : -1" :aria-label="(props.highlighted?.includes(seat.id) ? '推荐座位，' : '') + seat.label + '，' + COVERAGE_LABELS[seat.tone]" :title="(props.highlighted?.includes(seat.id) ? '推荐 · ' : '') + seat.label + ' · ' + COVERAGE_LABELS[seat.tone]" :aria-pressed="seat.id === seatId" @focus="focusedSeat = seat.id" @keydown="moveFocus($event, seat)" @click="!placing && emit('seat', seat.id)"><Check v-if="seat.id === seatId" aria-hidden="true" :stroke-width="3" /><span v-else>{{ seat.id }}</span></button>
        </div>
        <template v-for="{ device, off } in markers" :key="device.id">
          <button v-if="editable" type="button" :class="['hall-marker', device.kind, { 'marker-ceiling': isCeilingLight(device), 'marker-off': off, 'marker-current': device.id === deviceId }]" :style="position(device)" :title="device.name" :aria-label="'选取 ' + device.name" :aria-pressed="device.id === deviceId" :tabindex="placing ? -1 : 0" @click="!placing && emit('device', device.id)"><component :is="deviceIcon(device)" aria-hidden="true" /></button>
          <span v-else :class="['hall-marker', device.kind, { 'marker-ceiling': isCeilingLight(device), 'marker-off': off }]" :style="position(device)" :title="DEVICE_LABELS[device.kind] + ' · ' + device.name + (off ? '（本段未启用）' : '')" aria-hidden="true"><component :is="deviceIcon(device)" /></span>
        </template>
      </div>
    </div>
    <div class="hall-canvas-bottom"><span>左侧区</span><span>中央区</span><span>右侧区</span></div>
    <ul v-if="windows.length || exits.length || (showLights && hall.devices.some(isCeilingLight))" class="hall-map-key" aria-label="礼堂设施">
      <li v-if="showLights && hall.devices.some(isCeilingLight)"><LampCeiling :size="15" aria-hidden="true" /> 顶灯 <span>· 灰色为本段未开启</span></li>
      <li v-if="windows.length"><i class="key-window" aria-hidden="true"></i>{{ windows.map(item => item.name).join('、') }}</li>
      <li v-if="exits.length"><i class="key-exit" aria-hidden="true"></i>{{ exits.map(item => item.name).join('、') }}</li>
    </ul>
  </div>
</template>
