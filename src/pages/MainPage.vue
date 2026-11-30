<template>
  <q-page class="q-pa-lg text-white">
    <!-- แถบค้นหาและตัวกรอง -->
    <div class="filter-bar">
      <q-btn no-caps unelevated class="add-btn" icon="add" label="เพิ่มเรื่อง" @click="onAdd" />

      <!-- ค้นหาชื่อเรื่อง -->
      <q-input v-model="search" dark outlined dense clearable class="search-input" placeholder="ค้นหาชื่อเรื่อง">
        <template #prepend><q-icon name="search" /></template>
      </q-input>

      <!-- สถานะ (เลือกได้อันเดียว) -->
      <q-btn-dropdown no-caps unelevated class="f-btn" :class="statusActive ? 'f-active' : 'f-grey'" :label="statusLabel">
        <q-list>
          <q-item v-for="s in statusOptions" :key="s" clickable v-close-popup @click="statusFilter = s">
            <q-item-section>{{ s }}</q-item-section>
            <q-item-section v-if="statusFilter === s" side><q-icon name="check" color="primary" /></q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>

      <!-- ปีฉาย ค.ศ. (เลือกได้อันเดียว) -->
      <q-btn-dropdown no-caps unelevated class="f-btn" :class="yearActive ? 'f-active' : 'f-grey'" :label="yearLabel">
        <q-list>
          <q-item v-for="y in yearOptions" :key="y" clickable v-close-popup @click="yearFilter = y">
            <q-item-section>{{ y }}</q-item-section>
            <q-item-section v-if="yearFilter === y" side><q-icon name="check" color="primary" /></q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>

      <!-- แนว (เลือกได้หลายอัน เมนูไม่ปิดเมื่อเลือก) -->
      <q-btn-dropdown no-caps unelevated class="f-btn" :class="genreActive ? 'f-active' : 'f-grey'" :label="genreLabel">
        <q-list>
          <q-item v-for="g in GENRES" :key="g" clickable @click="toggleGenre(g)">
            <q-item-section>{{ g }}</q-item-section>
            <q-item-section v-if="genreFilter.includes(g)" side><q-icon name="check" color="primary" /></q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>

      <!-- เรียงตาม -->
      <q-btn-dropdown no-caps unelevated class="f-btn f-grey" :label="sortLabel">
        <q-list>
          <q-item v-for="s in SORTS" :key="s.value" clickable v-close-popup @click="sortBy = s.value">
            <q-item-section>{{ s.label }}</q-item-section>
            <q-item-section v-if="sortBy === s.value" side><q-icon name="check" color="primary" /></q-item-section>
          </q-item>
        </q-list>
      </q-btn-dropdown>
    </div>

    <!-- ชิปแนวที่เลือก + ปุ่มล้างตัวกรอง -->
    <div v-if="hasFilters" class="row items-center q-gutter-sm q-mt-sm">
      <q-chip v-for="g in genreFilter" :key="g" removable dark color="blue-grey-9" @remove="toggleGenre(g)">
        {{ g }}
      </q-chip>
      <q-btn flat dense no-caps color="red-3" icon="filter_alt_off" label="ล้างตัวกรอง" @click="clearFilters" />
    </div>

    <!-- Loading / Error / Empty -->
    <div v-if="store.loading" class="row justify-center q-mt-xl">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <q-banner v-else-if="store.errorMessage" class="bg-red-1 text-negative q-mt-md" rounded>
      {{ store.errorMessage }}
    </q-banner>

    <div v-else-if="store.items.length === 0" class="text-center q-pa-xl text-grey-5">
      <q-icon name="movie_filter" size="4rem" />
      <div class="text-h6 q-mt-sm">ยังไม่มีรายการ</div>
    </div>

    <div v-else-if="filteredItems.length === 0" class="text-center q-pa-xl text-grey-5">
      <q-icon name="search_off" size="4rem" />
      <div class="text-h6 q-mt-sm">ไม่พบเรื่องที่ตรงกับตัวกรอง</div>
      <q-btn flat no-caps color="red-3" label="ล้างตัวกรอง" class="q-mt-sm" @click="clearFilters" />
    </div>

    <!-- Grid ของโปสเตอร์ -->
    <div v-else class="poster-grid q-mt-lg">
      <div v-for="item in filteredItems" :key="item.id" class="poster-card">
        <!-- ชื่อเรื่องและรูป: คลิกแล้วเปิดลิงค์ที่แนบไว้ -->
        <div class="poster-main" @click="openLink(item)">
          <div class="poster-title ellipsis">{{ item.title }}</div>
          <div class="poster-img">
            <img v-if="item.image" :src="item.image" :alt="item.title" />
            <q-icon v-else name="image" size="48px" class="poster-empty" />
          </div>
        </div>

        <!-- สถานะ ปี และแนว -->
        <div class="poster-info">
          <div class="status-chip" :class="statusClass(item.status)">{{ item.status }}</div>
          <div v-if="metaText(item)" class="poster-meta ellipsis" :title="metaText(item)">{{ metaText(item) }}</div>
        </div>

        <!-- ปุ่มแก้ไข / ลบ -->
        <div class="poster-actions">
          <q-btn flat round dense color="white" icon="edit" aria-label="แก้ไข" @click="onEdit(item)">
            <q-tooltip>แก้ไข</q-tooltip>
          </q-btn>
          <q-btn flat round dense color="red-4" icon="delete" aria-label="ลบ" @click="confirmDelete(item)">
            <q-tooltip>ลบ</q-tooltip>
          </q-btn>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'

import { useWatchlistStore } from '@/stores/watchlist-store'
import { normalizeLink } from '@/utils/link.js'
import { GENRES, BEFORE_2000, parseGenres, toYear, yearGroup } from '@/utils/genres.js'

const router = useRouter()
const $q = useQuasar()
const store = useWatchlistStore()

const ALL = 'ทั้งหมด'
const statusOptions = [ALL, 'ยังไม่ได้ดู', 'กำลังดู', 'ดูจบแล้ว']
const SORTS = [
  { value: 'latest', label: 'ล่าสุด' },
  { value: 'title', label: 'ชื่อ ก-ฮ' },
  { value: 'year', label: 'ปีใหม่สุด' }
]

// ค่าตัวกรองที่เลือก
const search = ref('')
const statusFilter = ref('')  // '' หรือ ALL = ทุกสถานะ
const yearFilter = ref('')    // '' หรือ ALL = ทุกปี (ค่าเป็นตัวเลขปี หรือ 'ก่อนปี 2000')
const genreFilter = ref([])   // เลือกได้หลายแนว
const sortBy = ref('latest')

// ตัวเลือกปี: เฉพาะปีที่มีเรื่องอยู่จริง ใหม่ -> เก่า และ 'ก่อนปี 2000' ไว้ท้ายสุด
const yearOptions = computed(() => {
  const groups = new Set(store.items.map(i => yearGroup(i.year)).filter(g => g !== null))
  const years = [...groups].filter(g => g !== BEFORE_2000).sort((a, b) => b - a)
  return [ALL, ...years, ...(groups.has(BEFORE_2000) ? [BEFORE_2000] : [])]
})

// สถานะของตัวกรอง (ใช้เปลี่ยนสีและข้อความบนปุ่ม)
const statusActive = computed(() => !!statusFilter.value && statusFilter.value !== ALL)
const yearActive = computed(() => yearFilter.value !== '' && yearFilter.value !== ALL)
const genreActive = computed(() => genreFilter.value.length > 0)
const hasFilters = computed(() =>
  statusActive.value || yearActive.value || genreActive.value || !!(search.value || '').trim()
)

const statusLabel = computed(() => (statusActive.value ? statusFilter.value : 'สถานะ'))
const yearLabel = computed(() => (yearActive.value ? String(yearFilter.value) : 'ปีฉาย (ค.ศ.)'))
const genreLabel = computed(() => (genreActive.value ? `แนว (${genreFilter.value.length})` : 'แนว'))
const sortLabel = computed(() => 'เรียง: ' + SORTS.find(s => s.value === sortBy.value).label)

const idNum = (item) => Number(item.id) || 0

// รายการที่แสดง = ผ่านทุกตัวกรองพร้อมกัน แล้วเรียงลำดับ
const filteredItems = computed(() => {
  const q = (search.value || '').trim().toLowerCase()

  const list = store.items.filter(i => {
    if (statusActive.value && i.status !== statusFilter.value) return false
    if (yearActive.value && yearGroup(i.year) !== yearFilter.value) return false
    // หลายแนว: ตรงอย่างน้อย 1 แนวที่เลือก
    if (genreActive.value && !parseGenres(i.genres).some(g => genreFilter.value.includes(g))) return false
    if (q && !(i.title || '').toLowerCase().includes(q)) return false
    return true
  })

  if (sortBy.value === 'title') {
    list.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'th'))
  } else if (sortBy.value === 'year') {
    list.sort((a, b) => (toYear(b.year) ?? -1) - (toYear(a.year) ?? -1) || idNum(b) - idNum(a))
  } else {
    list.sort((a, b) => idNum(b) - idNum(a)) // ล่าสุด = id มากสุดก่อน
  }
  return list
})

// เลือก/เอาออก แนว (ใช้ทั้งในเมนูและตอนกดกากบาทที่ชิป)
const toggleGenre = (g) => {
  genreFilter.value = genreFilter.value.includes(g)
    ? genreFilter.value.filter(x => x !== g)
    : [...genreFilter.value, g]
}

const clearFilters = () => {
  search.value = ''
  statusFilter.value = ''
  yearFilter.value = ''
  genreFilter.value = []
}

// ข้อความบนการ์ด
const statusClass = (s) => (s === 'กำลังดู' ? 'st-watching' : s === 'ดูจบแล้ว' ? 'st-done' : 'st-todo')

const metaText = (item) => {
  const parts = []
  const y = toYear(item.year)
  if (y) parts.push(y)
  const g = parseGenres(item.genres)
  if (g.length) parts.push(g.join(', '))
  return parts.join(' · ')
}

// ADD ไปหน้าฟอร์มเพิ่มรายการ (FormPage.vue)
const onAdd = () => {
  router.push({ name: 'add' })
}

// EDIT ไปหน้าฟอร์มเดียวกัน แต่เป็นโหมดแก้ไข (/edit/:id)
const onEdit = (item) => {
  router.push({ name: 'edit', params: { id: item.id } })
}

// คลิกชื่อเรื่อง/โปสเตอร์ แล้วเปิดลิงค์ที่แนบไว้ในแท็บใหม่
const openLink = (item) => {
  const url = normalizeLink(item.link)
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer')
  } else {
    $q.notify({ type: 'info', message: 'รายการนี้ยังไม่ได้แนบลิงค์' })
  }
}

// ถามยืนยันก่อนลบ
const confirmDelete = (item) => {
  $q.dialog({
    message: `ต้องการลบ "${item.title}" ใช่หรือไม่`,
    cancel: { label: 'ยกเลิก', flat: true },
    ok: { label: 'ตกลง(ลบ)', color: 'negative' },
    persistent: true
  }).onOk(async () => {
    const ok = await store.deleteItem(item.id)
    if (ok) {
      $q.notify({ type: 'positive', message: 'ลบรายการแล้ว' })
    } else {
      $q.notify({ type: 'negative', message: store.errorMessage })
    }
  })
}

onMounted(() => store.fetchAll())
</script>

<style scoped>
/* แถบค้นหาและตัวกรอง */
.filter-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.add-btn { background: #c0462d; color: #fff; border-radius: 12px; height: 40px; padding: 0 20px; font-size: 1rem; }
.search-input { flex: 1 1 240px; min-width: 200px; }
.f-btn { height: 40px; border-radius: 12px; font-size: 1rem; color: #fff; }
.f-grey { background: #343b4d; }
.f-active { background: #c0462d; }

/* Grid ของโปสเตอร์ */
.poster-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 28px; }
.poster-card { min-width: 0; background: #343b4d; display: flex; flex-direction: column; transition: box-shadow .15s; }
.poster-card:hover { box-shadow: 0 6px 18px rgba(0, 0, 0, .5); }
.poster-main { cursor: pointer; }
.poster-title { padding: 8px 12px; text-align: center; font-size: 1.15rem; background: #343b4d; }
.poster-img { position: relative; aspect-ratio: 347 / 427; overflow: hidden; background: #cbd2dc; }
.poster-img img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.poster-empty { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); color: #7b8396; }

/* สถานะ ปี แนว */
.poster-info { padding: 8px 12px 0; display: flex; flex-direction: column; gap: 6px; }
.status-chip { align-self: flex-start; padding: 2px 10px; border-radius: 999px; font-size: .85rem; color: #fff; }
.st-todo { background: #6b7385; }
.st-watching { background: #f2c037; color: #1d1d1d; }
.st-done { background: #21ba45; }
.poster-meta { font-size: .9rem; color: #aeb6c8; }

/* ปุ่มแก้ไข / ลบ */
.poster-actions { margin-top: auto; display: flex; justify-content: flex-end; gap: 4px; padding: 6px 8px 8px; }

@media (max-width: 1200px) { .poster-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (max-width: 800px) {
  .poster-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .search-input { flex-basis: 100%; }
}
</style>