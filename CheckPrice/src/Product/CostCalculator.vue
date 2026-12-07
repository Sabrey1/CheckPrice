<template>
  <Dialog visible modal header="គណនាថ្លៃដើម" class="calculator" @update:visible="$emit('close')">
    <div class="calculator-search">
      <InputText v-model="search" type="search" class="w-full" aria-label="ស្វែងរកតាមឈ្មោះផលិតផល"
        placeholder="ស្វែងរកតាមឈ្មោះផលិតផល" />
    </div>
    <p v-if="!filteredItems.length" role="status">{{ items.length ? 'រកមិនឃើញផលិតផល' : 'គ្មានផលិតផល' }}</p>
    <div v-for="item in filteredItems" :key="item.id" class="product-row">
      <label class="product">
        <input type="checkbox" :checked="quantities.has(item.id)" :disabled="item.price === null"
          @change="toggle(item.id, $event.target.checked)" />
        <span>
          <strong>{{ item.product_name }}</strong>
          <small>{{ item.cost }}<template v-if="item.price === null"> · មិនអាចគណនាថ្លៃនេះបានទេ</template></small>
        </span>
      </label>
      <div v-if="quantities.has(item.id)" class="quantity">
        <label :for="'qty-' + item.id">ចំនួន</label>
        <input :id="'qty-' + item.id" type="number" min="1" step="1" required
          :value="quantities.get(item.id)" :aria-label="'ចំនួន ' + item.product_name"
          @input="quantities.set(item.id, $event.target.value)" />
        <span v-if="item.subtotal !== null">{{ formatAmount(item.subtotal) }} ៛</span>
        <small v-else>សូមបញ្ចូលចំនួនគត់ចាប់ពី ១</small>
      </div>
    </div>
    <template #footer>
      <div class="total" role="status">
        <strong>សរុប</strong>
        <strong>{{ total === null ? '—' : formatAmount(total) + ' ៛' }}</strong>
      </div>
    </template>
  </Dialog>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'

const props = defineProps({ products: { type: Array, required: true } })
defineEmits(['close'])
const quantities = reactive(new Map())
const search = ref('')
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 12 })
const formatAmount = value => formatter.format(value)

function parseCost(cost) {
  const text = String(cost).trim().replace(/[០-៩]/g, digit => String('០១២៣៤៥៦៧៨៩'.indexOf(digit)))
  const match = /^((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(?:៛|KHR|រៀល)?$/i.exec(text)
  if (!match) return null
  const price = Number(match[1].replaceAll(',', ''))
  return price <= Number.MAX_SAFE_INTEGER ? price : null
}

function toggle(id, selected) {
  if (selected) quantities.set(id, '1')
  else quantities.delete(id)
}

const items = computed(() => props.products.map(product => {
  const price = parseCost(product.cost)
  const qty = Number(quantities.get(product.id))
  const valid = price !== null && Number.isSafeInteger(qty) && qty > 0
  return { ...product, price, subtotal: valid ? price * qty : null }
}))

const filteredItems = computed(() => {
  const query = search.value.trim().toLowerCase()
  return query ? items.value.filter(item => item.product_name.toLowerCase().includes(query)) : items.value
})

const total = computed(() => {
  let sum = 0
  for (const item of items.value) {
    if (!quantities.has(item.id)) continue
    if (item.subtotal === null) return null
    sum += item.subtotal
  }
  return sum
})
</script>

<style scoped>
:global(.p-dialog.calculator) { width: min(34rem, calc(100vw - 2rem)); }
.calculator-search {
  position: sticky;
  top: 0;
  z-index: 1;
  padding-bottom: .5rem;
  background: var(--p-dialog-background, white);
}
.product-row { padding: .9rem 0; border-bottom: 1px solid var(--p-content-border-color); }
.product { display: flex; align-items: center; gap: .8rem; overflow-wrap: anywhere; }
.product input { width: 1.15rem; height: 1.15rem; flex: none; accent-color: #147650; }
.product small { display: block; margin-top: .2rem; }
.quantity { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin: .7rem 0 0 2rem; }
.quantity input { width: 5rem; padding: .4rem; border: 1px solid #a6b6ae; border-radius: .4rem; font: inherit; }
.quantity span { margin-left: auto; }
.total { display: flex; justify-content: space-between; width: 100%; font-size: 1.15rem; }
</style>
