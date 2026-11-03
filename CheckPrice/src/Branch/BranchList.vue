<template>
    <div class="w-full">
        <DataTable :value="branch" stripedRows :loading="loading"  >
            <Column header="ល.រ">
                <template #body="slotProps">
                    {{ slotProps.index + 1 }}
                </template>
            </Column>
            <Column field="name" header="ឈ្មោះ" /> 
            <Column field="phone" header="លេខទូរស័ព្ទ" /> 
            <Column field="address" header="អាសយដ្ឋាន" />  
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
            header="កែប្រែសាខា"
            modal
            :style="{ width: '450px' }"
        >
            <div class="flex flex-column gap-3">
                <div class="flex flex-column gap-1">
                    <label>ឈ្មោះ</label>
                    <InputText v-model="branchName" />
                </div>
                <div class="flex flex-column gap-1">
                    <label>អាសយដ្ឋាន</label>
                    <InputText v-model="branchAddress" />
                </div>
                <div class="flex flex-column gap-1">
                    <label>លេខទូរស័ព្ទ</label>
                    <InputText v-model="branchPhone" />
                </div>
                <div class="flex flex-column gap-1">
                    <label>ស្ថានភាព</label>
                    <InputText v-model="branchStatus" />
                </div>
            </div>
            <template #footer>
                <Button label="រក្សាទុក" icon="pi pi-check" @click="saveBranch" />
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
import { useBranch } from '@/composable/useBranch.js'
import RoleView from '@/Role/RoleView.vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Button from 'primevue/button'

const { getBranch, branch, deleteBranch, updateBranch } = useBranch()
const confirm = useConfirm()
const toast = useToast()

const loading = ref(false)
const userRole = ref('')
const editing = ref(null)
const editVisible = ref(false)
const branchName = ref('')
const branchAddress = ref('')
const branchPhone = ref('')
const branchStatus = ref('')

const openEdit = (row) => {
  editing.value = row
  branchName.value = row.name ?? ''
  branchAddress.value = row.address ?? ''
  branchPhone.value = row.phone ?? ''
  branchStatus.value = row.status ?? ''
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

const saveBranch = async () => {
  if (
    !branchName.value.trim() ||
    !branchAddress.value.trim() ||
    !branchPhone.value.trim() ||
    !branchStatus.value.trim()
  ) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូមបំពេញព័ត៌មានទាំងអស់', life: 3000 })
    return
  }

  const payload = {
    name: branchName.value.trim(),
    address: branchAddress.value.trim(),
    phone: branchPhone.value.trim(),
    status: branchStatus.value.trim()
  }

  try {
    const result = await updateBranch(editing.value.id, payload)
    if (result?.success) {
      toast.add({ severity: 'success', summary: 'ជោគជ័យ', detail: 'បានកែប្រែសាខាជោគជ័យ', life: 3000 })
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
        const result = await deleteBranch(row.id)
        if (result?.success) {
          toast.add({ severity: 'success', summary: 'ជោគជ័យ', detail: 'បានលុបសាខាជោគជ័យ', life: 3000 })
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
      await getBranch()
    } finally {
      loading.value = false
    }
})
</script>
