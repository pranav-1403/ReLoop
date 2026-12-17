import axios from 'axios'

const defaultBaseURL = typeof window !== 'undefined'
  ? `http://${window.location.hostname}:5000/api`
  : 'http://localhost:5000/api'

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || defaultBaseURL })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('reloop_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api
