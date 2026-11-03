import { ref } from 'vue'
import axios from '../../services/axios.js'
const branch = ref([])

export function useBranch(){
   async function getBranch(){
        const res = await axios.get('api/branch')
        if(res.data.success){
            branch.value = res.data.data
        }
    }
   async function deleteBranch(id){
        const res = await axios.delete('api/branch/' + id)
        if(res.data.success){
            await getBranch()
        }
        return res.data
    }
   async function updateBranch(id, patch){
        const res = await axios.put('api/branch/' + id, patch)
        if(res.data.success){
            await getBranch()
        }
        return res.data
    }
    return {
        branch,
        getBranch,
        deleteBranch,
        updateBranch
    }
}
