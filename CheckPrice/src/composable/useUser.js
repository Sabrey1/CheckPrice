import { ref } from 'vue'
import axios from '../../services/axios.js'
const user = ref([])

export function useUser(){
   async function getUser(){
        const res = await axios.get('api/user')
        if(res.data.success){
            user.value = res.data.data
        }
    }
   async function deleteUser(id){
        const res = await axios.delete('api/user/' + id)
        if(res.data.success){
            await getUser()
        }
        return res.data
    }
   async function updateUser(id, patch){
        const res = await axios.put('api/user/' + id, patch)
        if(res.data.success){
            await getUser()
        }
        return res.data
    }
    return {
        user,
        getUser,
        deleteUser,
        updateUser
    }
}
