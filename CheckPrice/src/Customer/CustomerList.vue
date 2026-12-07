<template>
  <section class="p-3">
    <Button v-if="admin" label="បន្ថែមអតិថិជន" icon="pi pi-plus" class="mb-3" @click="openForm()" />
    <p v-if="loadError" role="alert">{{ loadError }} <Button label="ព្យាយាមម្តងទៀត" text @click="load" /></p>
    <DataTable class="responsive-records" :value="rows" :loading="loading" dataKey="id" stripedRows>
      <template #empty>គ្មានទិន្នន័យអតិថិជន</template>
      <Column field="name" header="ឈ្មោះ" />
      <Column field="phone" header="លេខទូរស័ព្ទ" />
      <Column v-if="!isMobile" field="description" header="ការពិពណ៌នា" />
      <Column headerClass="record-actions" bodyClass="record-actions" :header="isMobile ? undefined : 'សកម្មភាព'">
        <template #body="{ data }">
          <div class="flex gap-2">
            <RoleView :role="data" stacked-field="description">
              <template #trigger="{ open }">
                <RowActions :can-manage="admin" hide-restricted
                  @view="open" @edit="openForm(data)" @delete="openDelete(data)" />
              </template>
              <template #branch_id>{{ user?.brach_name || '-' }}</template>
              <template #description="{ value }">
                <table v-if="value?.replace(/[,\s]/g, '')" class="description-table" aria-label="ការពិពណ៌នា">
                  <tbody>
                    <tr v-for="(entry, index) in value.split(',').map(text => text.trim()).filter(Boolean)" :key="index">
                      <td>{{ entry }}</td>
                    </tr>
                  </tbody>
                </table>
                <span v-else>-</span>
              </template>
            </RoleView>
          </div>
        </template>
      </Column>
    </DataTable>
    <Dialog v-model:visible="visible" modal :closable="!busy" :closeOnEscape="!busy" :header="title" style="width: 28rem; max-width: 95vw">
      <form class="flex flex-column gap-2" @submit.prevent="submit">
        <p v-if="deleting">លុបអតិថិជន {{ form.name }}?</p>
        <template v-else>
          <label for="customer-name">ឈ្មោះ</label>
          <InputText id="customer-name" v-model.trim="form.name" required maxlength="100" />
          <label for="customer-phone">លេខទូរស័ព្ទ</label>
          <InputText id="customer-phone" type="tel" v-model.trim="form.phone" required maxlength="30" />
          <label for="customer-description">ការពិពណ៌នា</label>
          <Textarea id="customer-description" v-model="form.description" rows="3" maxlength="2000" />
        </template>
        <p v-if="error" role="alert">{{ error }}</p>
        <div class="flex gap-2 justify-content-end mt-2">
          <Button type="button" label="បោះបង់" severity="secondary" :disabled="busy" @click="visible = false" />
          <Button type="submit" :label="deleting ? 'លុប' : 'រក្សាទុក'" :severity="deleting ? 'danger' : 'primary'" :loading="busy" />
        </div>
      </form>
    </Dialog>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import Textarea from 'primevue/textarea'
import RowActions from '@/Layouts/RowActions.vue'
import RoleView from '@/Role/RoleView.vue'
import api from '../../services/axios.js'
import { useDevice } from '@/hook/useDevice.js'

const endpoint = 'api/customer'
const { isMobile } = useDevice()
const user = JSON.parse(localStorage.getItem('user') || 'null')
const admin = user?.role_name === 'admin'
const rows = ref([])
const form = ref({})
const id = ref(null)
const visible = ref(false)
const deleting = ref(false)
const loading = ref(false)
const busy = ref(false)
const error = ref('')
const loadError = ref('')
const title = computed(() => deleting.value ? 'លុបអតិថិជន' : id.value ? 'កែប្រែអតិថិជន' : 'បន្ថែមអតិថិជន')

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const response = await api.get(endpoint, { params: { branch_id: user?.branch_id } })
    rows.value = response.data.data
  } catch (err) {
    loadError.value = err.response?.data?.message || 'មិនអាចទាញយកបញ្ជីអតិថិជនបានទេ'
  } finally {
    loading.value = false
  }
}

function openForm(row) {
  id.value = row?.id ?? null
  form.value = { name: row?.name ?? '', phone: row?.phone ?? '', description: row?.description ?? '' }
  deleting.value = false
  error.value = ''
  visible.value = true
}

function openDelete(row) {
  openForm(row)
  deleting.value = true
}

async function submit() {
  if (busy.value || !admin) return
  busy.value = true
  error.value = ''
  try {
    if (deleting.value) await api.delete(endpoint + '/' + id.value)
    else if (id.value) await api.put(endpoint + '/' + id.value, form.value)
    else await api.post(endpoint, form.value)
    visible.value = false
    await load()
  } catch (err) {
    error.value = err.response?.data?.message || 'ប្រតិបត្តិការបរាជ័យ សូមព្យាយាមម្តងទៀត'
  } finally {
    busy.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.description-table {
  width: 100%;
  border-collapse: collapse;
}
.description-table td {
  padding: 0.4rem 0.65rem;
  border: 1px solid var(--p-content-border-color, #ddd);
  overflow-wrap: anywhere;
}
</style>
