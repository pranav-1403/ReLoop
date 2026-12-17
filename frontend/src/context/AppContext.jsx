import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api'
const Ctx = createContext(null)
export function AppProvider({ children }) {
  const [user,setUser] = useState(()=>{ try{return JSON.parse(localStorage.getItem('reloop_user'))}catch{return null} })
  const [theme,setTheme] = useState(()=>localStorage.getItem('reloop_theme') || 'light')
  const [toast,setToast] = useState('')
  useEffect(()=>{ document.documentElement.dataset.theme=theme; localStorage.setItem('reloop_theme',theme) },[theme])
  useEffect(()=>{ if (toast) { const t=setTimeout(()=>setToast(''),3200); return ()=>clearTimeout(t) } },[toast])
  const login = async (payload) => { const {data}=await api.post('/auth/login',payload); localStorage.setItem('reloop_token',data.token); localStorage.setItem('reloop_user',JSON.stringify(data.user)); setUser(data.user); return data.user }
  const register = async payload => (await api.post('/auth/register',payload)).data
  const logout = () => { localStorage.removeItem('reloop_token'); localStorage.removeItem('reloop_user'); setUser(null) }
  const value = useMemo(()=>({user,setUser,theme,setTheme,toast,setToast,login,register,logout}),[user,theme,toast])
  return <Ctx.Provider value={value}>{children}{toast && <div className="toast">{toast}</div>}</Ctx.Provider>
}
export const useApp = () => useContext(Ctx)
