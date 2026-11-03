<template>
  <div>
    <!-- SEARCH + ADD -->
    <div
      class="flex align-items-center gap-1 justify-content-between mb-1 btn"
    >
      <div  >
        <IconField>
          <InputIcon class="pi pi-search" />
          <InputText
            v-model="searchTerm"
            class="w-full"
            placeholder="ស្វែងរកផលិតផល"
          />
        </IconField>
      </div>

      <div class="flex gap-2">
        <!-- ADD -->
        <Button
          label="បញ្ចូលទំនិញ"
          severity="success"
          :disabled="userRole !== 'admin'"
          @click="checkLoginAndOpenAdd"
        />

        <div class="flex gap-2" v-if="!isMobile">

        <!-- IMPORT -->
        <Button
          label="នាំចូល CSV"
          icon="pi pi-upload"
          :loading="importing"
          :disabled="userRole !== 'admin'"
          @click="openImport"
        />

        <!-- EXPORT -->
        <Button
          label="នាំចេញ CSV"
          icon="pi pi-download"
          severity="success"
          :loading="exporting"
          @click="exportProductCsv"
        />

        <!-- TEMPLATE -->
        <Button
          label="Template"
          icon="pi pi-file"
          severity="secondary"
          :loading="downloadingTemplate"
          @click="downloadProductCsvTemplate"
        />
        </div>

        <!-- MOBILE ACTIONS -->
<div v-else>
  <Button
    icon="pi pi-ellipsis-v"
    text
    rounded
    @click="toggleProductActionMenu"
  />

  <Menu
    ref="productActionMenu"
    :model="productActionItems"
    :popup="true"
  />
</div>
      </div>

      <!-- HIDDEN FILE INPUT -->
      <input
        ref="fileInput"
        type="file"
        accept=".csv"
        style="display: none"
        @change="handleImport"
      />
    </div>

    <!-- FILTER -->
    <div class="flex gap-2 mb-3 mx-3">
      <Select
        v-model="filterCategory"
        :options="categories"
        optionLabel="name"
        optionValue="id"
        placeholder="Filter by category"
        class="w-full"
      />

      <Button
        label="Clear"
        severity="secondary"
        @click="clearFilter"
      />
    </div>

    <!-- ADD / EDIT DIALOG -->
    <Dialog
      v-model:visible="visible"
      modal
      :header="editingProduct ? 'កែប្រែផលិតផល' : 'បន្ថែមផលិតផល'"
      :style="{ width: '30rem' }"
    >
      <!-- PRODUCT NAME -->
      <div class="mb-2">
        <label class="font-semibold w-24">
          ឈ្មោះ
        </label>

        <InputText
          v-model="productName"
          class="w-full mt-2"
          placeholder="បញ្ចូលឈ្មោះផលិតផល"
        />
      </div>

      <!-- CATEGORY -->
      <div class="mb-2">
        <label class="font-semibold w-24">
          ប្រភេទ
        </label>

        <Select
          v-model="selectedCategory"
          :options="categories"
          optionLabel="name"
          optionValue="id"
          placeholder="ជ្រើសរើសប្រភេទ"
          class="w-full mt-2"
        />
      </div>

      <!-- PRICE -->
      <div class="mb-4">
        <label class="font-semibold w-24">
          ថ្លៃដើម
        </label>

        <InputText
          v-model="costPrice"
          class="w-full mt-2"
          placeholder="បញ្ចូលថ្លៃដើម"
        />
      </div>
      <!-- PRICE -->
      <div class="mb-4">
        <label class="font-semibold w-24">
          តម្លៃ
        </label>

        <InputText
          v-model="productPrice"
          class="w-full mt-2"
          placeholder="បញ្ចូលតម្លៃ"
        />
      </div>
      <div class="mb-4">
        <label class="font-semibold w-24">
          ពិពណ៌នា
        </label>

        <InputText
          v-model="productDescription"
          class="w-full mt-2"
          placeholder="បញ្ចូលពិពណ៌នា"
        />
      </div>

      <!-- BUTTONS -->
      <div class="flex justify-content-end gap-2">
        <Button
          label="បោះបង់"
          severity="secondary"
          @click="closeDialog"
        />

        <Button
          :label="editingProduct ? 'កែប្រែ' : 'រក្សាទុក'"
          :loading="saving"
          @click="saveProduct"
        />
      </div>
    </Dialog>

    <!-- TABLE -->
    <DataTable
      :value="filteredProducts"
      stripedRows
      :loading="loading"
    >
      <template #empty>
        <div class="text-center p-3">
          មិនមានទិន្នន័យ
        </div>
      </template>

      <!-- NUMBER -->
      <Column header="ល.រ">
        <template #body="slotProps">
          {{ slotProps.index + 1 }}
        </template>
      </Column>

      <!-- NAME -->
      <Column
        field="name"
        header="ឈ្មោះ"
      />

      <!-- PRICE -->
      <Column
        field="sale_price"
        header="តម្លៃ"
      />

      <!-- CREATED DATE -->
      <Column
        v-if="!isMobile"
        header="ថ្ងៃបង្កើត"
      >
        <template #body="slotProps">
          {{
            slotProps.data.created_at
              ? new Date(slotProps.data.created_at).toLocaleDateString()
              : ''
          }}
        </template>
      </Column>

      <!-- ACTION -->
      <Column headerClass="justify-content-end">
        <template #body="slotProps">
          <div
            class="flex gap-2 items-center align-items-center justify-content-end"
          >
            <!-- DESKTOP -->
            <template v-if="!isMobile">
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
            </template>

            <!-- MOBILE -->
            <template v-else>
              <div
                class="flex align-items-center justify-content-center rounded-full w-full"
              >
                <Button
                  icon="pi pi-ellipsis-v"
                  text
                  rounded
                  @click="mobileMenu(slotProps.data, $event)"
                />
              </div>
            </template>
          </div>
        </template>
      </Column>
    </DataTable>

    <ConfirmDialog />
    <Toast />

    <Menu
      ref="menu"
      :model="menuItems"
      :popup="true"
    />
  </div>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from '../../services/axios.js'
import Menu from 'primevue/menu'
import ConfirmDialog from 'primevue/confirmdialog'
import Toast from 'primevue/toast'
import { useDevice } from '@/hook/useDevice.js'
import { useProduct } from '@/composable/useProduct.js'
import { useToast } from 'primevue/usetoast'
 
const { isMobile } = useDevice()
const toast = useToast()

const {
  product,
  loading,
  importing,
  exporting,
  downloadingTemplate,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct: removeProduct,
  importProduct,
  exportProduct,
  downloadProductTemplate
} = useProduct()


const fileInput = ref(null)
const visible = ref(false)
const saving = ref(false)
const categories = ref([])
const menu = ref(null)
const menuItems = ref([])
const productActionMenu = ref(null)
const productName = ref('')
const costPrice = ref('')
const productPrice = ref('')
const selectedCategory = ref(null)
const productDescription = ref('')
const editingProduct = ref(null)
const searchTerm = ref('')
const filterCategory = ref(null)
const selectedProduct = ref(null)
const userRole = ref('')
const isLoggedIn = ref(false)
 
function getUser() {
  const userString = localStorage.getItem('user')
  if (!userString) {
    return null
  }

  try {
    return JSON.parse(userString)
  } catch (error) {
    console.error('Invalid user data:', error)
    return null
  }
}

function checkLogin() {
  const user = getUser()
  if (!user) {
    isLoggedIn.value = false
    return false
  }

  isLoggedIn.value = true
  userRole.value = user?.role_name || ''
  return true
}

const productActionItems = computed(() => [
  {
    label: 'នាំចូល CSV',
    icon: 'pi pi-upload',
    disabled: userRole.value !== 'admin',
    command: () => {
      openImport()
    }
  },
  {
    label: 'នាំចេញ CSV',
    icon: 'pi pi-download',
    command: () => {
      exportProductCsv()
    }
  },
  {
    label: 'Template',
    icon: 'pi pi-file',
    command: () => {
      downloadProductCsvTemplate()
    }
  }
])

function toggleProductActionMenu(event) {
  productActionMenu.value?.toggle(event)
}
 
async function getCategories() {
  const user = getUser()
  if (!user?.branch_id) {
    categories.value = []
    return
  }

  try {
    const res = await axios.get('api/category', {
      params: {
        branch_id: user.branch_id
      }
    })

    if (res.data.success) {
      categories.value = res.data.data || []
    } else {
      categories.value = []
    }
  } catch (error) {
    console.error('Get categories error:', error)
    categories.value = []
  }
}
 
function openImport() {
  if (userRole.value !== 'admin') {
    toast.add({ severity: 'warn', summary: 'Access Denied', detail: 'អ្នកគ្មានសិទ្ធិនាំចូលទំនិញ', life: 3000 })
    return
  }

  fileInput.value?.click()
}

async function handleImport(event) {
  const file = event.target.files?.[0]

  if (!file) {
    return
  }

  try {
    const result = await importProduct(file)

    if (result?.success) {
      toast.add({ severity: 'success', summary: 'ជោគជ័យ', detail: 'នាំចូលទំនិញបានជោគជ័យ', life: 3000 })
    } else {
      toast.add({ severity: 'error', summary: 'បរាជ័យ', detail: result?.message || 'នាំចូលទំនិញមិនបានជោគជ័យ', life: 3000 })
    }
  } catch (error) {
    console.error('Import error:', error)

    toast.add({
      severity: 'error',
      summary: 'បរាជ័យ',
      detail:
        error?.response?.data?.message ||
        error?.message ||
        'Import failed',
      life: 3000
    })
  }

  event.target.value = ''
}
 
async function exportProductCsv() {
  try {
    await exportProduct()
  } catch (error) {
    console.error('Export error:', error)

    toast.add({
      severity: 'error',
      summary: 'បរាជ័យ',
      detail:
        error?.response?.data?.message ||
        error?.message ||
        'Export failed',
      life: 3000
    })
  }
}
async function downloadProductCsvTemplate() {
  try {
    await downloadProductTemplate()
  } catch (error) {
    console.error('Template error:', error)

    toast.add({
      severity: 'error',
      summary: 'បរាជ័យ',
      detail:
        error?.response?.data?.message ||
        error?.message ||
        'Template download failed',
      life: 3000
    })
  }
}

function checkLoginAndOpenAdd() {
  if (!checkLogin()) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូម Login ជាមុនសិន', life: 3000 })
    return
  }

  if (userRole.value !== 'admin') {
    toast.add({ severity: 'warn', summary: 'Access Denied', detail: 'អ្នកគ្មានសិទ្ធិបន្ថែមផលិតផល', life: 3000 })
    return
  }

  openAdd()
}

function checkLoginAndEdit(item) {
  if (!checkLogin()) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូម Login ជាមុនសិន', life: 3000 })
    return
  }

  if (userRole.value !== 'admin') {
    toast.add({ severity: 'warn', summary: 'Access Denied', detail: 'អ្នកគ្មានសិទ្ធិកែប្រែផលិតផល', life: 3000 })
    return
  }
  openEdit(item)
}

function checkLoginAndDelete(item) {
  if (!checkLogin()) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូម Login ជាមុនសិន', life: 3000 })
    return
  }

  if (userRole.value !== 'admin') {
    toast.add({ severity: 'warn', summary: 'Access Denied', detail: 'អ្នកគ្មានសិទ្ធិលុបផលិតផល', life: 3000 })
    return
  }

  deleteProduct(item)
}

function openAdd() {
  editingProduct.value = null

  productName.value = ''
  costPrice.value = ''
  productPrice.value = ''
  selectedCategory.value = null
  productDescription.value = ''

  visible.value = true
}

function openEdit(item) {
  editingProduct.value = item

  productName.value = item.name || ''
  costPrice.value = item.cost_price ?? ''
  productPrice.value = item.sale_price ?? ''
 selectedCategory.value = item.category_id ?? null
  productDescription.value = item.description

  visible.value = true
}

function closeDialog() {
  visible.value = false

  editingProduct.value = null

  productName.value = ''
  costPrice.value = ''
  productPrice.value = ''
  selectedCategory.value = null
  productDescription.value = ''
}

async function saveProduct() {
  if (!productName.value.trim()) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូមបញ្ចូលឈ្មោះផលិតផល', life: 3000 })
    return
  }

  if (
    productPrice.value === '' ||
    productPrice.value === null
  ) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូមបញ្ចូលតម្លៃ', life: 3000 })
    return
  }

  if (!selectedCategory.value) {
    toast.add({ severity: 'warn', summary: 'Warning', detail: 'សូមជ្រើសរើសប្រភេទ', life: 3000 })
    return
  }

  saving.value = true

  try {
    const payload = {
      name: productName.value.trim(),
      sale_price: productPrice.value.trim(),
      cost_price: costPrice.value.trim(),
      description: productDescription.value,
      category_id: Number(selectedCategory.value),

      created_at: Date.now()
    }

    let result

    // UPDATE
    if (editingProduct.value) {
      result = await updateProduct(
        editingProduct.value.id,
        payload
      )
    }

    // CREATE
    else {
      result = await createProduct(payload)
    }

    if (result?.success) {
      closeDialog()
    } else {
      toast.add({
        severity: 'error',
        summary: 'បរាជ័យ',
        detail:
          result?.message ||
          'រក្សាទុកផលិតផលមិនបានជោគជ័យ',
        life: 3000
      })
    }
  } catch (error) {
    console.error('Save product error:', error)

    toast.add({
      severity: 'error',
      summary: 'បរាជ័យ',
      detail:
        error?.response?.data?.message ||
        error?.message ||
        'Save failed',
      life: 3000
    })
  } finally {
    saving.value = false
  }
}

async function deleteProduct(item) {
  if (!item?.id) {
    return
  }

  const confirmed = confirm(
    `តើអ្នកចង់លុបផលិតផល "${item.name}" មែនទេ?`
  )

  if (!confirmed) {
    return
  }

  try {
    const result = await removeProduct(item.id)

    if (!result?.success) {
      toast.add({
        severity: 'error',
        summary: 'បរាជ័យ',
        detail:
          result?.message ||
          'លុបផលិតផលមិនបានជោគជ័យ',
        life: 3000
      })
    }
  } catch (error) {
    console.error('Delete product error:', error)

    toast.add({
      severity: 'error',
      summary: 'បរាជ័យ',
      detail:
        error?.response?.data?.message ||
        error?.message ||
        'Delete failed',
      life: 3000
    })
  }
}

function mobileMenu(item, event) {
  selectedProduct.value = item

  menuItems.value = [
    {
      label: 'Edit',
      icon: 'pi pi-pencil',
      disabled: userRole.value !== 'admin',
      command: () => {
        checkLoginAndEdit(selectedProduct.value)
      }
    },
    {
      label: 'Delete',
      icon: 'pi pi-trash',
      disabled: userRole.value !== 'admin',
      command: () => {
        checkLoginAndDelete(selectedProduct.value)
      }
    }
  ]

  menu.value?.toggle(event)
}

const filteredProducts = computed(() => {
  return product.value.filter((item) => {
    const search = searchTerm.value.trim().toLowerCase()

    const matchSearch =
      !search ||
      item.name
        ?.toLowerCase()
        .includes(search)

    const matchCategory =
      !filterCategory.value ||
      Number(item.category_id) ===
        Number(filterCategory.value)

    return matchSearch && matchCategory
  })
})

function clearFilter() {
  filterCategory.value = null
  searchTerm.value = ''
}
 
onMounted(async () => {
  checkLogin()

  await Promise.all([
    getProduct(),
    getCategories()
  ])
})
</script>

<style scoped>
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.btn {
  padding: 12px;
}
</style> 