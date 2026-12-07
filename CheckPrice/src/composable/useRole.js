import { ref } from 'vue'
import axios from '../../services/axios.js'
const role = ref([])

export function useRole(){
   async function getRole(){
        const user = JSON.parse(localStorage.getItem('user') || 'null')
        const res = await axios.get('api/role', { params: { branch_id: user?.branch_id } })
        if(res.data.success){
            role.value = res.data.data
        }
    }
   async function deleteRole(id){
        const res = await axios.delete('api/role/' + id)
        if(res.data.success){
            await getRole()
        }
        return res.data
    }
   async function updateRole(id, patch){
        const res = await axios.put('api/role/' + id, patch)
        if(res.data.success){
            await getRole()
        }
        return res.data
    }
    return {
        role,
        getRole,
        deleteRole,
        updateRole
    }
}
