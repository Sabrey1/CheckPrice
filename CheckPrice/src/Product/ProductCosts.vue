<template>
  <section class="p-3">
    <div class="flex align-items-center md:flex-wrap gap-2 mb-3">
      <InputText v-model="search" type="search" aria-label="ស្វែងរកតាមឈ្មោះផលិតផល"
        placeholder="ស្វែងរកតាមឈ្មោះផលិតផល" class="flex-1 min-w-0 md:flex-none md:w-20rem" />
      <Button label="គណនា" icon="pi pi-calculator" :disabled="!loaded || busy" @click="calculatorOpen = true" />
      <template v-if="isMobile">
        <Button icon="pi pi-ellipsis-v" class="flex-shrink-0" text rounded aria-label="សកម្មភាពថ្លៃដើមផលិតផល"
          aria-haspopup="menu" aria-controls="product-cost-actions" @click="toolbarMenu.toggle($event)" />
        <Menu id="product-cost-actions" ref="toolbarMenu" :model="actions" popup />
      </template>
      <template v-else>
        <Button v-for="action in actions" :key="action.label" :label="action.label" :icon="action.icon"
          :severity="action.severity" :disabled="action.disabled" @click="action.command()" />
      </template>
      <input ref="fileInput" type="file" accept=".csv,text/csv" hidden @change="importFile" />
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <Button v-if="!loaded && !busy" label="ព្យាយាមម្តងទៀត" text @click="load" />
    <p v-if="notice" role="status">{{ notice }}</p>
    <DataTable class="responsive-records" :value="filteredRows" :loading="busy" dataKey="id" stripedRows>
      <template #empty>គ្មានទិន្នន័យ</template>
      <Column field="product_name" header="ឈ្មោះផលិតផល" />
      <Column field="cost" header="ថ្លៃដើម" />
      <Column v-if="!isMobile" field="creation" header="ថ្ងៃបង្កើត">
        <template #body="{ data }">{{ formatDate(data.creation) }}</template>
      </Column>
      <Column headerClass="record-actions" bodyClass="record-actions" :header="isMobile ? undefined : 'សកម្មភាព'">
        <template #body="{ data }">
          <RowActions :can-manage="admin" hide-restricted @view="open('view', data)"
            @edit="open('edit', data)" @delete="open('delete', data)" />
        </template>
      </Column>
    </DataTable>
    <CostCalculator v-if="calculatorOpen" :products="rows" @close="calculatorOpen = false" />
    <Dialog v-model:visible="visible" modal :header="titles[mode]" :closable="!busy" :closeOnEscape="!busy" style="width: 26rem">
      <div v-if="mode === 'view'">
        <p><strong>ឈ្មោះផលិតផល</strong> {{ form.product_name }}</p>
        <p><strong>ថ្លៃដើម</strong> {{ form.cost }}</p>
        <p><strong>ថ្ងៃបង្កើត</strong> {{ formatDate(form.creation) }}</p>
      </div>
      <form v-else class="flex flex-column gap-2" @submit.prevent="save">
        <p v-if="mode === 'delete'">លុប {{ form.product_name }}?</p>
        <template v-else>
          <label for="cost-name">ឈ្មោះផលិតផល</label>
          <InputText id="cost-name" v-model.trim="form.product_name" maxlength="200" required />
          <label for="cost-value">ថ្លៃដើម</label>
          <InputText id="cost-value" v-model.trim="form.cost" required />
        </template>
        <p v-if="formError" role="alert">{{ formError }}</p>
        <div class="flex gap-2 justify-content-end">
          <Button type="button" label="បោះបង់" severity="secondary" :disabled="busy" @click="visible = false" />
          <Button type="submit" :label="mode === 'delete' ? 'លុប' : 'រក្សាទុក'" :severity="mode === 'delete' ? 'danger' : 'primary'" :loading="busy" />
        </div>
      </form>
    </Dialog>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Menu from 'primevue/menu'
import api from '../../services/axios.js'
import RowActions from '@/Layouts/RowActions.vue'
import CostCalculator from './CostCalculator.vue'
import { useDevice } from '@/hook/useDevice.js'
import { parseProductCostCsv, productCostCsv } from './productCostCsv.js'

const endpoint = 'api/product-cost'
const user = JSON.parse(localStorage.getItem('user') || 'null')
const admin = user?.role_name === 'admin'
const { isMobile } = useDevice()
const rows = ref([])
const search = ref('')
const filteredRows = computed(() => {
  const query = search.value.trim().toLowerCase()
  return query ? rows.value.filter(row => row.product_name.toLowerCase().includes(query)) : rows.value
})
const busy = ref(false)
const loaded = ref(false)
const calculatorOpen = ref(false)
const visible = ref(false)
const form = ref({})
const mode = ref('view')
const formError = ref('')
const error = ref('')
const notice = ref('')
const fileInput = ref(null)
const toolbarMenu = ref(null)
const actions = computed(() => [
  ...(admin ? [
    { label: 'បន្ថែម', icon: 'pi pi-plus', disabled: busy.value, command: () => open('create') },
    { label: 'នាំចូល CSV', icon: 'pi pi-upload', disabled: busy.value, command: () => fileInput.value.click() }
  ] : []),
  { label: 'នាំចេញ CSV', icon: 'pi pi-download', severity: 'secondary', disabled: busy.value || !loaded.value, command: () => download(false) },
  { label: 'ទាញយកគំរូ CSV', icon: 'pi pi-file', severity: 'secondary', command: () => download(true) }
])
const titles = { create: 'បន្ថែមថ្លៃដើម', edit: 'កែប្រែថ្លៃដើម', delete: 'លុបថ្លៃដើម', view: 'ព័ត៌មានថ្លៃដើម' }
const formatDate = date => new Date(date).toLocaleString()
const message = err => err.response?.data?.message || err.message

async function load() {
  busy.value = true
  error.value = ''
  try {
    rows.value = (await api.get(endpoint, { params: { branch_id: user?.branch_id } })).data.data
    loaded.value = true
  } catch (err) {
    loaded.value = false
    error.value = message(err)
  } finally {
    busy.value = false
  }
}

function open(action, row) {
  if (busy.value) return
  mode.value = action
  form.value = row ? { ...row } : { product_name: '', cost: '' }
  formError.value = ''
  visible.value = true
}

async function save() {
  if (!admin || busy.value) return
  busy.value = true
  formError.value = ''
  notice.value = ''
  const { id, product_name, cost } = form.value
  try {
    if (mode.value === 'delete') await api.delete(endpoint + '/' + id)
    else if (mode.value === 'edit') await api.put(endpoint + '/' + id, { product_name, cost })
    else await api.post(endpoint, { product_name, cost })
    visible.value = false
    await load()
  } catch (err) {
    formError.value = message(err)
  } finally {
    busy.value = false
  }
}

function download(template) {
  const csv = productCostCsv(template ? [] : rows.value)
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = template ? 'product_cost_template.csv' : 'product_costs.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

async function importFile(event) {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file || !admin || busy.value) return
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    const records = parseProductCostCsv(await file.text())
    const response = await api.post(endpoint + '/import', records)
    notice.value = 'បាននាំចូល ' + response.data.count + ' ជួរ'
    await load()
  } catch (err) {
    error.value = message(err)
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>
