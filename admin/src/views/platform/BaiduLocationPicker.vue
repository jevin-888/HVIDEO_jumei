<template>
  <el-dialog
    :model-value="modelValue"
    title="地图选点"
    width="min(1000px, 96vw)"
    destroy-on-close
    @update:model-value="emit('update:modelValue', $event)"
    @opened="initializeMap"
    @closed="disposeMap"
  >
    <p class="picker-guide">点击地图或拖动标记即可自动回填位置，关闭后点击页面“保存”。</p>
    <div class="search-row">
      <el-input v-model.trim="keyword" placeholder="输入商场名称或详细地址" aria-label="搜索位置" @keyup.enter="searchLocation" />
      <el-button :disabled="!ready" :loading="searching" @click="searchLocation">搜索</el-button>
    </div>
    <el-alert v-if="errorMessage" :title="errorMessage" type="error" :closable="false" show-icon />
    <div v-loading="loading" ref="mapContainer" class="picker-map" />
    <div v-if="results.length" class="search-results" aria-label="地点搜索结果">
      <button v-for="(item, index) in results" :key="index" class="search-result" type="button" @click="selectResult(item)">
        <strong>{{ item.title }}</strong>
        <span>{{ item.address }}</span>
      </button>
    </div>
    <p v-if="selected" class="selected-location">已回填：经度 {{ selected.longitude }}，纬度 {{ selected.latitude }}</p>
    <template #footer>
      <el-button v-if="errorMessage && !ready" @click="initializeMap">重试加载</el-button>
      <el-button type="primary" @click="emit('update:modelValue', false)">完成</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, onBeforeUnmount } from 'vue'
import { loadBaiduMap, baiduToGcj02, gcj02ToBaidu } from '@/utils/baiduMap'

const props = defineProps({
  modelValue: Boolean,
  longitude: { type: String, default: '' },
  latitude: { type: String, default: '' },
  address: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue', 'select'])
const mapContainer = ref()
const keyword = ref('')
const loading = ref(false)
const ready = ref(false)
const searching = ref(false)
const errorMessage = ref('')
const results = ref([])
const selected = ref(null)
let api
let map
let marker
let searchTimer
let generation = 0
let searchId = 0

const placeMarker = (point) => {
  if (marker) map.removeOverlay(marker)
  marker = new api.Marker(point)
  marker.enableDragging()
  marker.addEventListener('dragend', event => updateLocation(event.point))
  map.addOverlay(marker)
}

const updateLocation = (point) => {
  if (!props.modelValue || !map || !point) return
  if (!Number.isFinite(point.lng) || !Number.isFinite(point.lat)) return
  if (Math.abs(point.lng) > 180 || Math.abs(point.lat) > 90) return
  placeMarker(point)
  const location = baiduToGcj02(point.lng, point.lat)
  selected.value = {
    longitude: location.longitude.toFixed(8),
    latitude: location.latitude.toFixed(8)
  }
  emit('select', selected.value)
}

const initializeMap = async () => {
  disposeMap()
  const current = generation
  loading.value = true
  errorMessage.value = ''
  keyword.value = props.address
  selected.value = null
  try {
    api = await loadBaiduMap()
    if (current !== generation || !props.modelValue || !mapContainer.value) return
    map = new api.Map(mapContainer.value)
    map.enableScrollWheelZoom(true)
    map.addControl(new api.NavigationControl())
    map.addControl(new api.ScaleControl())
    const longitude = Number(props.longitude)
    const latitude = Number(props.latitude)
    if (props.longitude.trim() && props.latitude.trim() && Number.isFinite(longitude) && Number.isFinite(latitude) && Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90) {
      const location = gcj02ToBaidu(longitude, latitude)
      const point = new api.Point(location.longitude, location.latitude)
      map.centerAndZoom(point, 17)
      placeMarker(point)
    } else {
      map.centerAndZoom(new api.Point(104.2, 35.9), 5)
    }
    map.addEventListener('click', event => updateLocation(event.point))
    ready.value = true
  } catch (error) {
    if (current === generation && props.modelValue) errorMessage.value = error.message || '地图加载失败，请重试'
  } finally {
    if (current === generation) loading.value = false
  }
}

const searchLocation = () => {
  if (!ready.value || !keyword.value) return
  const current = generation
  const request = ++searchId
  clearTimeout(searchTimer)
  results.value = []
  errorMessage.value = ''
  searching.value = true
  searchTimer = setTimeout(() => {
    if (current === generation && request === searchId) {
      searchId++
      searching.value = false
      errorMessage.value = '搜索超时，请检查地图授权或稍后重试'
    }
  }, 10000)
  const search = new api.LocalSearch(map, {
    pageCapacity: 6,
    onSearchComplete: data => {
      if (current !== generation || request !== searchId || !props.modelValue) return
      clearTimeout(searchTimer)
      searching.value = false
      if (search.getStatus() !== 0) {
        errorMessage.value = '没有找到地点，请补充城市和详细地址后重试'
        return
      }
      results.value = Array.from({ length: data.getCurrentNumPois() }, (_, index) => data.getPoi(index))
      if (!results.value.length) errorMessage.value = '没有找到地点，请换一个名称或地址'
    }
  })
  search.search(keyword.value)
}

const selectResult = (item) => {
  updateLocation(item.point)
  map.centerAndZoom(item.point, 18)
  results.value = []
}

function disposeMap() {
  generation++
  searchId++
  clearTimeout(searchTimer)
  if (map) map.clearOverlays()
  if (mapContainer.value) mapContainer.value.replaceChildren()
  map = null
  marker = null
  ready.value = false
  searching.value = false
  results.value = []
}

onBeforeUnmount(disposeMap)
</script>

<style scoped>
.picker-guide { margin: 0 0 16px; line-height: 1.6; }
.search-row { display: flex; gap: 12px; margin-bottom: 16px; }
.picker-map { height: 50vh; min-height: 320px; margin-top: 12px; border: 1px solid #dcdfe6; }
.search-results { max-height: 180px; overflow-y: auto; }
.search-result { display: block; width: 100%; padding: 12px; border: 0; border-bottom: 1px solid #ebeef5; text-align: left; background: #fff; cursor: pointer; }
.search-result:hover, .search-result:focus-visible { background: #ecf5ff; }
.search-result span { display: block; margin-top: 4px; color: #606266; }
.selected-location { margin: 12px 0 0; color: #606266; }
</style>
