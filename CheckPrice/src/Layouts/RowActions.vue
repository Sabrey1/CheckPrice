<template>
  <div class="flex gap-2">
    <Button class="md:hidden" icon="pi pi-ellipsis-v" text rounded aria-label="សកម្មភាព"
      aria-haspopup="menu" :aria-controls="menuId" @click="menu.toggle($event)" />
    <Menu ref="menu" :id="menuId" :model="items" popup />
    <div class="hidden md:flex gap-2">
      <Button label="មើល" icon="pi pi-eye" severity="secondary" @click="emit('view')" />
      <template v-if="canManage || !hideRestricted">
        <Button label="កែប្រែ" icon="pi pi-pencil" :disabled="!canManage" @click="emit('edit')" />
        <Button label="លុប" icon="pi pi-trash" severity="danger" :disabled="!canManage" @click="emit('delete')" />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, useId } from 'vue'
import Menu from 'primevue/menu'

const props = defineProps({ canManage: Boolean, hideRestricted: Boolean })
const emit = defineEmits(['view', 'edit', 'delete'])
const menu = ref(null)
const menuId = useId()
const items = computed(() => [
  { label: 'មើល', icon: 'pi pi-eye', command: () => emit('view') },
  ...((props.canManage || !props.hideRestricted) ? [
    { label: 'កែប្រែ', icon: 'pi pi-pencil', disabled: !props.canManage, command: () => emit('edit') },
    { label: 'លុប', icon: 'pi pi-trash', disabled: !props.canManage, command: () => emit('delete') }
  ] : [])
])
</script>
