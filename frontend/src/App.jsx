import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import { Header } from './components/UI'
import { Home, Products, ProductDetail, Auth } from './pages/Public'
import { DashboardRouter, Checkout } from './pages/Dashboard'
import './styles.css'

function Guard({roles}){const {user}=useApp();const loc=useLocation();if(!user)return <Navigate to="/login" state={{from:loc}} replace/>;if(roles&&!roles.includes(user.role))return <Navigate to={`/${user.role}`} replace/>;return <Outlet/>}
function PublicLayout({children}){return <><Header/>{children}</>}
function AppRoutes(){return <Routes>
 <Route path="/" element={<PublicLayout><Home/></PublicLayout>}/>
 <Route path="/products" element={<PublicLayout><Products/></PublicLayout>}/>
 <Route path="/products/:id" element={<PublicLayout><ProductDetail/></PublicLayout>}/>
 <Route path="/login" element={<Auth kind="login"/>}/>
 <Route path="/register" element={<Auth kind="register"/>}/>
 <Route element={<Guard roles={['buyer']}/>}>
  <Route path="/buyer" element={<DashboardRouter/>}/><Route path="/buyer/:section" element={<DashboardRouter/>}/>
  <Route path="/checkout" element={<Checkout/>}/>
 </Route>
 <Route element={<Guard roles={['seller']}/>}>
  <Route path="/seller" element={<DashboardRouter/>}/><Route path="/seller/:section" element={<DashboardRouter/>}/>
 </Route>
 <Route element={<Guard roles={['admin']}/>}>
  <Route path="/admin" element={<DashboardRouter/>}/><Route path="/admin/:section" element={<DashboardRouter/>}/>
 </Route>
 <Route path="*" element={<Navigate to="/" replace/>}/>
 </Routes>}
export default function App(){return <BrowserRouter><AppProvider><AppRoutes/></AppProvider></BrowserRouter>}
