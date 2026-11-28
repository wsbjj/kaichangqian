<script setup lang="ts">
import { Sparkle, Star } from '@lucide/vue'
import tickets from '../../assets/fluent/tickets.png'
import headphones from '../../assets/fluent/headphones.png'
import microphone from '../../assets/fluent/microphone.png'
import notes from '../../assets/fluent/notes.png'
</script>

<template>
  <div class="show-stickers" aria-hidden="true">
    <div class="sticker-orbit"></div>
    <span class="show-sticker sticker-headphones"><img :src="headphones" alt="" /></span>
    <span class="show-sticker sticker-ticket"><img :src="tickets" alt="" /></span>
    <span class="show-sticker sticker-microphone"><img :src="microphone" alt="" /></span>
    <img class="sticker-notes" :src="notes" alt="" />
    <Sparkle class="sticker-sparkle" :size="30" :stroke-width="2.5" />
    <Star class="sticker-star" :size="21" :stroke-width="2.5" />
    <span class="sticker-caption">LIVE AT SCHOOL</span>
  </div>
</template>
