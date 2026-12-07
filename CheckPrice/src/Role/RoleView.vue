<template>
  <div>
    <slot name="trigger" :open="open">
    <Button
      icon="pi pi-eye"
      label="មើល"
      class="p-button-secondary"
      @click="open"
    />
    </slot>
    <Dialog
      v-model:visible="visible"
      header="ព័ត៌មាន"
      modal
      :style="{ width: '400px' }"
    >
      <div v-if="role" class="flex flex-column gap-2">
        <div v-for="[key, value] in entries" :key="key" class="flex gap-2" :class="{ 'flex-column': key === stackedField }">
          <strong class="shrink-0">{{ labelFor(key) }}:</strong>
          <div class="min-w-0"><slot :name="key" :value="value">{{ display(value) }}</slot></div>
        </div>
      </div>
    </Dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

const props = defineProps({
  stackedField: String,
  role: {
    type: Object,
    default: null
  }
})

const visible = ref(false)
const open = () => { visible.value = true }

const LABELS = {
  id: 'ID',
  name: 'ឈ្មោះ',
  description: 'ការពិពណ៌នា',
  username: 'ឈ្មោះអ្នកប្រើ',
  full_name: 'ឈ្មោះពេញ',
  phone: 'លេខទូរស័ព្ទ',
  email: 'អ៊ីមែល',
  address: 'អាសយដ្ឋាន',
  status: 'ស្ថានភាព',
  branch_id: 'សាខា',
  role_id: 'តួនាទី',
  created_at: 'ថ្ងៃបង្កើត'
}

// Never show credentials: the password hash is filtered out of the row.
const entries = computed(() =>
  Object.entries(props.role ?? {}).filter(([key]) => key !== 'password')
)

const labelFor = (key) => LABELS[key] ?? key

const display = (value) =>
  value === null || value === undefined || value === '' ? '-' : String(value)
</script>
