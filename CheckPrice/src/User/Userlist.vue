<template>
    <div class="w-full"> 
        <DataTable class="responsive-records" :value="user"  >
            <Column header="ល.រ">
                <template #body="slotProps">
                    {{ slotProps.index + 1 }}
                </template>
            </Column>
            <Column field="username" header="ឈ្មោះ" /> 
            <Column field="phone" header="លេខទូរស័ព្ទ" /> 
            <Column v-if="!isMobile" field="email" header="អ៊ីមែល" />
            <Column headerClass="record-actions" bodyClass="record-actions" :header="isMobile ? undefined : 'សកម្មភាព'">
                <template #body="slotProps">
                    <div class="flex gap-2 items-center justify-content-end">
                        <RoleView :role="slotProps.data">
                          <template #trigger="{ open }">
                            <RowActions :can-manage="userRole === 'admin'"
                              @view="open" @edit="checkLoginAndEdit(slotProps.data)" @delete="checkLoginAndDelete(slotProps.data)" />
                          </template>
                            <template #role_id="{ value }">{{ role.find(item => item.id === value)?.name ?? '-' }}</template>
                            <template #branch_id="{ value }">{{ branch.find(item => item.id === value)?.name ?? '-' }}</template>
                        </RoleView>
                    </div>
                </template>
            </Column>
        </DataTable>

        <Dialog
            v-model:visible="editVisible"
            header="កែប្រែអ្នកប្រើ"
            modal
            :style="{ width: '450px' }"
        >
            <div class="flex flex-column gap-3">
                <div class="flex flex-column gap-1">
                    <label>ឈ្មោះអ្នកប្រើ</label>
                    <InputText :model-value="editing?.username" disabled />
                </div>
                <div class="flex flex-column gap-1">
                    <label>ឈ្មោះពេញ</label>
                    <InputText v-model="fullName" />
                </div>
                <div class="flex flex-column gap-1">
                    <label>លេខទូរស័ព្ទ</label>
                    <InputText v-model="phone" />
                </div>
                <div class="flex flex-column gap-1">
                    <label>អ៊ីមែល</label>
                    <InputText v-model="email" />
                </div>
                <div class="flex flex-column gap-1">
                    <label>តួនាទី</label>
                    <Select
                        v-model="roleId"
                        :options="role"
                        option-label="name"
                        option-value="id"
                        placeholder="ជ្រើសរើសតួនាទី"
                        class="w-full"
                    />
                </div>
                <div class="flex flex-column gap-1">
                    <label>សាខា</label>
                    <Select
                        v-model="branchId"
                        :options="branch"
                        option-label="name"
                        option-value="id"
                        placeholder="ជ្រើសរើសសាខា"
                        class="w-full"
                    />
                </div>
                <div class="flex flex-column gap-1">
                    <label>ពាក្យសម្ងាត់</label>
                    <Password
                        v-model="password"
                        placeholder="ទុកទំនេរ មិនផ្លាស់ប្តូរ"
                        :feedback="false"
                        toggleMask
                        class="w-full"
                        input-class="w-full"
                    />
                </div>
            </div>
            <template #footer>
                <Button label="រក្សាទុក" icon="pi pi-check" @click="saveUser" />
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
import { useUser } from '@/composable/useUser.js'
import { useDevice } from '@/hook/useDevice.js'
import { useRole } from '@/composable/useRole.js'
import { useBranch } from '@/composable/useBranch.js'
import RowActions from '@/Layouts/RowActions.vue'
import RoleView from '@/Role/RoleView.vue'
import { useConfirm } from 'primevue/useconfirm'
import { useToast } from 'primevue/usetoast'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Select from 'primevue/select'
import Button from 'primevue/button'

const { getUser, user, deleteUser, updateUser } = useUser()
const { isMobile } = useDevice()
const { role, getRole } = useRole()
const { branch, getBranch } = useBranch()
const confirm = useConfirm()
const toast = useToast()

const userRole = ref('')
const editing = ref(null)
const editVisible = ref(false)

const fullName = ref('')
const phone = ref('')
const email = ref('')
const roleId = ref(null)
const branchId = ref(null)
const password = ref('')

const openEdit = (row) => {
  editing.value = row
  fullName.value = row.full_name ?? ''
  phone.value = row.phone ?? ''
  email.value = row.email ?? ''
  roleId.value = row.role_id ?? null
  branchId.value = row.branch_id ?? null
  password.value = ''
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

const saveUser = async () => {
  if (!roleId.value || !branchId.value) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូមជ្រើសរើសតួនាទីនិងសាខា', life: 3000 })
    return
  }

  const payload = {
    full_name: fullName.value || null,
    phone: phone.value || null,
    email: email.value || null,
    role_id: Number(roleId.value),
    branch_id: Number(branchId.value)
  }
  if (password.value) payload.password = password.value

  try {
    const result = await updateUser(editing.value.id, payload)
    if (result?.success) {
      toast.add({ severity: 'success', summary: 'ជោគជ័យ', detail: 'បានកែប្រែអ្នកប្រើជោគជ័យ', life: 3000 })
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
    message: `តើអ្នកពិតជាចង់លុប "${row.username}" មែនទេ?`,
    header: 'បញ្ជាក់ការលុប',
    icon: 'pi pi-exclamation-triangle',
    acceptLabel: 'លុប',
    rejectLabel: 'បោះបង់',
    accept: async () => {
      try {
        const result = await deleteUser(row.id)
        if (result?.success) {
          toast.add({ severity: 'success', summary: 'ជោគជ័យ', detail: 'បានលុបអ្នកប្រើជោគជ័យ', life: 3000 })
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

onMounted(() => {
    userRole.value = JSON.parse(localStorage.getItem('user'))?.role_name || ''
    getUser()
    getRole()
    getBranch()
})
</script>
