<template>
    <div class="w-full">
        <DataTable :value="role" stripedRows :loading="loading" >
            <Column header="ល.រ">
                <template #body="slotProps">
                    {{ slotProps.index + 1 }}
                </template>
            </Column>
            <Column field="name" header="ឈ្មោះ" /> 
             
            <Column  >
                <template #body="slotProps">
                    <div class="flex gap-2 items-center justify-content-end">
                        <RoleView :role="slotProps.data" />
                        <Button
                            icon="pi pi-pencil"
                            label="កែប្រែ"
                            class="p-button-primary"
                            :disabled="userRole !== 'admin'"
                            @click="checkLoginAndEdit(slotProps.data)"
                        />
                        <Button
                            icon="pi pi-trash"
                            label="លុប"
                            class="p-button-danger"
                            :disabled="userRole !== 'admin'"
                            @click="checkLoginAndDelete(slotProps.data)"
                        />
                    </div>
                </template>
            </Column>
        </DataTable>

        <Dialog
            v-model:visible="editVisible"
            header="កែប្រែតួនាទី"
            modal
            :style="{ width: '400px' }"
        >
            <div class="flex flex-column gap-3">
                <div class="flex flex-column gap-1">
                    <label>ឈ្មោះ</label>
                    <InputText v-model="roleName" />
                </div>
            </div>
            <template #footer>
                <Button label="រក្សាទុក" icon="pi pi-check" @click="saveRole" />
                <Button
                    label="បោះបង់"
                    icon="pi pi-times"
                    class="p-button-secondary"
                    @click="closeEdit"
                />
            </template>
        </Dialog>

        <ConfirmDialog />
        <Toast />
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRole } from '@/composable/useRole.js'
import RoleView from '@/Role/RoleView.vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'

const { getRole, role, deleteRole, updateRole } = useRole()
const confirm = useConfirm()
const toast = useToast()

const loading = ref(false)
const userRole = ref('')
const editing = ref(null)
const editVisible = ref(false)
const roleName = ref('')

const openEdit = (row) => {
  editing.value = row
  roleName.value = row.name ?? ''
  editVisible.value = true
}

const closeEdit = () => {
  editVisible.value = false
  editing.value = null
}

const checkLoginAndEdit = (row) => {
  if (userRole.value !== 'admin') {
    toast.add({ severity: 'warn', summary: 'Access Denied', detail: 'អ្នកគ្មានសិទ្ធិកែប្រែ', life: 3000 })
    return
  }
  openEdit(row)
}

const checkLoginAndDelete = (row) => {
  if (userRole.value !== 'admin') {
    toast.add({ severity: 'warn', summary: 'Access Denied', detail: 'អ្នកគ្មានសិទ្ធិលុប', life: 3000 })
    return
  }
  confirmDelete(row)
}

const saveRole = async () => {
  if (!roleName.value.trim()) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូមបញ្ចូលឈ្មោះ', life: 3000 })
    return
  }

  try {
    const result = await updateRole(editing.value.id, { name: roleName.value.trim() })
    if (result?.success) {
      toast.add({ severity: 'success', summary: 'ជោគជ័យ', detail: 'បានកែប្រែតួនាទីជោគជ័យ', life: 3000 })
      closeEdit()
    }
  } catch (error) {
    toast.add({
      severity: 'error',
      summary: 'បរាជ័យ',
      detail: error?.response?.data?.message || 'រក្សាទុកមិនបានជោគជ័យ',
      life: 3000
    })
  }
}

const confirmDelete = (row) => {
  confirm.require({
    message: `តើអ្នកពិតជាចង់លុប "${row.name}" មែនទេ?`,
    header: 'បញ្ជាក់ការលុប',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'លុប',
    rejectLabel: 'បោះបង់',
    accept: async () => {
      try {
        const result = await deleteRole(row.id)
        if (result?.success) {
          toast.add({ severity: 'success', summary: 'ជោគជ័យ', detail: 'បានលុបតួនាទីជោគជ័យ', life: 3000 })
        }
      } catch (error) {
        toast.add({
          severity: 'error',
          summary: 'បរាជ័យ',
          detail: error?.response?.data?.message || 'លុបមិនបានជោគជ័យ',
          life: 3000
        })
      }
    }
  })
}

onMounted(async () => {
    userRole.value = JSON.parse(localStorage.getItem('user'))?.role_name || ''
    loading.value = true
    try {
      await getRole()
    } finally {
      loading.value = false
    }
})
</script>
