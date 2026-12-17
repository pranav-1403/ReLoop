import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Package, ShoppingBag, Heart, LogOut, Plus, Bell,
  MessageCircle, Users, ShieldCheck, Truck, ClipboardList, Search,
  Check, Eye, Tag, Wallet, FileText, Upload, Camera, X
} from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { ProductCard, PageTitle, Empty, ReLoopLogo } from '../components/UI'

const navs = {
  buyer: [
    ['Overview', 'dashboard', LayoutDashboard],
    ['Explore products', 'products', Search],
    ['Wishlist', 'wishlist', Heart],
    ['Cart', 'cart', ShoppingBag],
    ['My orders', 'orders', Package],
    ['Offers', 'offers', Tag],
    ['Messages', 'messages', MessageCircle],
    ['Notifications', 'notifications', Bell],
    ['AI Support', 'support', MessageCircle],
  ],
  seller: [
    ['Overview', 'dashboard', LayoutDashboard],
    ['My listings', 'listings', Package],
    ['Add product', 'add', Plus],
    ['Orders', 'orders', ShoppingBag],
    ['Offers', 'offers', Tag],
    ['Messages', 'messages', MessageCircle],
    ['Earnings', 'earnings', Wallet],
    ['Notifications', 'notifications', Bell],
    ['AI Support', 'support', MessageCircle],
  ],
  admin: [
    ['Overview', 'dashboard', LayoutDashboard],
    ['Users', 'users', Users],
    ['Products', 'products', Package],
    ['Orders', 'orders', ShoppingBag],
    ['Complaints', 'complaints', ShieldCheck],
    ['Categories', 'categories', ClipboardList],
    ['Audit log', 'audit', FileText],
    ['Notifications', 'notifications', Bell],
  ],
}

const money = n => `₹${Number(n || 0).toLocaleString('en-IN')}`

function SideNav({ role, active, unreadCount = 0, offersCount = 0 }) {
  const { user, logout } = useApp()
  return (
    <aside className="dash-side">
      <Link to="/" className="brand" aria-label="ReLoop Home">
        <ReLoopLogo size={30} />
      </Link>
      <div className="side-user">
        <div className="avatar">{user?.name?.[0] || 'U'}</div>
        <div>
          <strong>{user?.name}</strong>
          <small>{role} account</small>
        </div>
      </div>
      <nav className="side-nav-scroll">
        {navs[role].map(([label, key, Icon]) => (
          <Link key={key} className={active === key ? 'active' : ''} to={`/${role}/${key}`} style={{ position: 'relative' }}>
            <Icon size={17} /> {label}
            {((key === 'notifications' && unreadCount > 0) || (key === 'offers' && offersCount > 0)) && (
              <span
                title={key === 'notifications' ? `${unreadCount} unread` : `${offersCount} new offer update(s)`}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  background: '#ef4444',
                  boxShadow: '0 0 0 2px var(--surface)',
                }}
              />
            )}
          </Link>
        ))}
      </nav>
      <div className="side-footer">
        <button className="side-logout" onClick={logout}>
          <LogOut size={17} /> Sign out
        </button>
      </div>
    </aside>
  )
}

function DashboardLayout({ role, active, children }) {
  const { theme, setTheme, user } = useApp()
  const [unreadCount, setUnreadCount] = useState(0)
  const [offersCount, setOffersCount] = useState(0)

  useEffect(() => {
    let alive = true
    const fetchUnread = () => {
      if (active === 'notifications') {
        setUnreadCount(0)
      }
      if (active === 'offers' && role === 'buyer') {
        setOffersCount(0)
      }
      api.get('/notifications/unread-count')
        .then(r => {
          if (!alive) return
          if (active !== 'notifications') setUnreadCount(Number(r.data?.count || 0))
          if (!(active === 'offers' && role === 'buyer')) setOffersCount(Number(r.data?.offersCount || 0))
        })
        .catch(() => {})
    }
    fetchUnread()
    const timer = setInterval(fetchUnread, 10000)
    return () => { alive = false; clearInterval(timer) }
  }, [active, role])

  return (
    <div className="dashboard">
      <SideNav role={role} active={active} unreadCount={unreadCount} offersCount={offersCount} />
      <section className="dash-main">
        <header className="dash-top">
          <div>
            <span className="eyebrow">{role} workspace</span>
            <strong>{user?.name}</strong>
          </div>
          <div>
            <button className="icon-btn" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              {theme === 'light' ? '☾' : '☀'}
            </button>
            <Link className="icon-btn" to={`/${role}/notifications`} style={{ position: 'relative' }}>
              <Bell size={18} />
              {unreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#ef4444',
                  }}
                />
              )}
            </Link>
            <Link to="/" className="avatar">{user?.name?.[0] || 'U'}</Link>
          </div>
        </header>
        <div className="dash-content">{children}</div>
      </section>
    </div>
  )
}

function Stat({ label, value, icon: Icon, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-icon"><Icon size={19} /></div>
      <span>{label}</span>
      <strong>{value}</strong>
      {sub && <small>{sub}</small>}
    </div>
  )
}

function Overview({ role }) {
  const { user } = useApp()
  const [summary, setSummary] = useState({})
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [wishCount, setWishCount] = useState(0)
  const [eco, setEco] = useState(null)

  useEffect(() => {
    const endpoint = role === 'admin' ? '/admin/summary' : role === 'seller' ? '/seller/summary' : '/orders'
    api.get(endpoint).then(r => (role === 'buyer' ? setOrders(r.data) : setSummary(r.data))).catch(() => {})
    if (role === 'buyer') {
      api.get('/wishlist').then(r => setWishCount(Array.isArray(r.data) ? r.data.length : 0)).catch(() => {})
    }
    const pEndpoint = role === 'seller' ? '/products/mine' : role === 'admin' ? '/admin/products' : '/smart/recommendations'
    api.get(pEndpoint).then(r => setProducts(Array.isArray(r.data) ? r.data : (r.data.items || []))).catch(() => {})
    api.get('/smart/eco-impact').then(r => setEco(r.data)).catch(() => {})
  }, [role])

  const stats =
    role === 'admin'
      ? [
          ['Total users', summary.users, Users],
          ['Products', summary.products, Package],
          ['Orders', summary.orders, ShoppingBag],
          ['Gross value', money(summary.grossValue), Wallet],
        ]
      : role === 'seller'
      ? [
          ['Total listings', summary.totalProducts, Package],
          ['Active listings', summary.activeProducts, Eye],
          ['Sold products', summary.soldProducts, Check],
          ['Sales value (COD)', money(summary.revenue), Wallet],
        ]
      : [
          ['Total orders', orders.length, ShoppingBag],
          ['Active orders', orders.filter(o => !['delivered', 'cancelled'].includes(o.status)).length, Truck],
          ['Delivered', orders.filter(o => o.status === 'delivered').length, Check],
          ['Saved finds', wishCount, Heart],
        ]

  return (
    <>
      <PageTitle
        title={`Good ${new Date().getHours() < 12 ? 'morning' : 'day'}, ${user?.name?.split(' ')[0] || 'there'}`}
        sub="Here's what's happening in your ReLoop space."
      />
      <div className="stats-grid">
        {stats.map(([l, v, I]) => <Stat key={l} label={l} value={v ?? 0} icon={I} />)}
      </div>
      <div className="dash-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>{role === 'buyer' ? 'Your recent orders' : role === 'seller' ? 'Your sales pulse' : 'Marketplace overview'}</h3>
            <span className="muted">Live data</span>
          </div>
          {role === 'buyer' ? (
            orders.slice(0, 5).map(o => (
              <div className="list-row" key={o._id}>
                <div>
                  <strong>Order #{o._id.slice(-6).toUpperCase()}</strong>
                  <small>{o.status} · COD · {new Date(o.createdAt).toLocaleDateString()}</small>
                </div>
                <b>{money(o.total)}</b>
              </div>
            ))
          ) : (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart data={[{ name: 'Jan', value: 12 }, { name: 'Feb', value: 18 }, { name: 'Mar', value: 15 }, { name: 'Apr', value: 28 }, { name: 'May', value: 24 }, { name: 'Jun', value: 36 }]}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0fa37f" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#0fa37f" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="name" stroke="var(--muted)" />
                  <YAxis stroke="var(--muted)" />
                  <Tooltip />
                  <Area type="monotone" dataKey="value" stroke="#0fa37f" fill="url(#g)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="panel">
          <div className="panel-head">
            <h3>{role === 'admin' ? 'Platform pulse' : 'Quick actions'}</h3>
          </div>
          {role === 'admin' ? (
            <>
              <div className="list-row"><span>Buyers</span><b>{summary.buyers || 0}</b></div>
              <div className="list-row"><span>Sellers</span><b>{summary.sellers || 0}</b></div>
              <div className="list-row"><span>Open complaints</span><b>{summary.openComplaints || 0}</b></div>
            </>
          ) : (
            <div className="quick-links">
              {(role === 'seller'
                ? [['Add a product', 'add', Plus], ['Manage listings', 'listings', Package], ['View orders', 'orders', ShoppingBag]]
                : [['Explore products', '/products', Search], ['View wishlist', 'wishlist', Heart], ['Track orders', 'orders', Truck]]
              ).map(([l, k, I]) => (
                <Link to={k.startsWith('/') ? k : `/${role}/${k}`} key={k}>
                  <I size={17} /> {l} <span>→</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {eco && (
        <div className="panel eco-impact-banner" style={{ marginTop: 18, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, borderColor: 'rgba(15, 163, 127, 0.35)', background: 'rgba(15, 163, 127, 0.06)' }}>
          <div><small className="muted">CO2 Saved Together</small><div style={{ fontSize: 22, fontWeight: 800, color: '#0fa37f' }}>{eco.co2SavedKg} kg</div></div>
          <div><small className="muted">E-Waste &amp; Landfill Diverted</small><div style={{ fontSize: 22, fontWeight: 800, color: '#0fa37f' }}>{eco.wasteDivertedKg} kg</div></div>
          <div><small className="muted">Estimated Buyer Savings</small><div style={{ fontSize: 22, fontWeight: 800, color: '#0fa37f' }}>₹{Number(eco.moneySavedINR).toLocaleString('en-IN')}</div></div>
          <div><small className="muted">Active Pre-Loved Listings</small><div style={{ fontSize: 22, fontWeight: 800 }}>{eco.activeListings}</div></div>
        </div>
      )}

      {role === 'buyer' && (
        <section className="dash-section">
          <div className="panel-head">
            <h3>Recommended for you</h3>
            <Link to="/products" className="text-link">Explore all →</Link>
          </div>
          <div className="product-grid">
            {products.slice(0, 4).map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        </section>
      )}
    </>
  )
}

function ProductForm() {
  const { setToast } = useApp()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Electronics',
    brand: '',
    condition: 'Good',
    originalPrice: '',
    price: '',
    images: [''],
    stock: 1,
    location: 'Bengaluru',
  })
  const [ai, setAi] = useState(false)
  const [cameraOpen, setCameraOpen] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const fileInputRef = useRef(null)

  const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    setCameraOpen(false)
  }

  useEffect(() => () => stopCamera(), [])

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      streamRef.current = stream
      setCameraOpen(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }
      }, 60)
    } catch {
      setToast('Camera access denied or unavailable. Try uploading a photo instead.')
    }
  }

  const capturePhoto = () => {
    if (!videoRef.current) return
    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    set('images', [dataUrl])
    stopCamera()
    setToast('Photo captured from camera!')
  }

  const handleFileUpload = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setToast('Please select a valid image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      set('images', [reader.result])
      setToast('Image uploaded and ready!')
    }
    reader.readAsDataURL(file)
  }

  const assist = async () => {
    setAi(true)
    try {
      const { data } = await api.post('/smart/listing-assist', {
        name: form.title,
        brand: form.brand,
        category: form.category,
        condition: form.condition,
        details: form.description,
      })
      setForm(prev => ({ ...prev, title: data.title, description: data.description }))
    } catch {
      setToast('Could not generate listing assistance.')
    } finally {
      setAi(false)
    }
  }

  const price = async () => {
    try {
      const { data } = await api.post('/smart/price', {
        category: form.category,
        condition: form.condition,
        originalPrice: form.originalPrice,
      })
      set('price', data.suggestedPrice)
      setToast(`Suggested ₹${data.suggestedPrice}: ${data.explanation}`)
    } catch {
      setToast('Price estimate unavailable.')
    }
  }

  const submit = async e => {
    e.preventDefault()
    try {
      await api.post('/products', {
        ...form,
        price: Number(form.price),
        originalPrice: Number(form.originalPrice) || undefined,
        stock: Math.max(0, Number(form.stock) || 0),
        images: form.images.filter(Boolean),
      })
      setToast('Product listing created!')
      navigate('/seller/listings')
    } catch (err) {
      setToast(err.response?.data?.message || 'Could not create listing.')
    }
  }

  return (
    <>
      <PageTitle title="Add a product" sub="Give a pre-loved item its next chapter." />
      <form className="panel form-grid" onSubmit={submit}>
        <label>Product title<input required value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Apple iPhone 13" /></label>
        <label>
          Category
          <select value={form.category} onChange={e => set('category', e.target.value)}>
            {['Electronics', 'Mobile Phones', 'Laptops and Computers', 'Fashion and Clothing', 'Books and Study Materials', 'Furniture', 'Home Appliances', 'Sports and Fitness', 'Gaming', 'Musical Instruments', 'Accessories', 'Other'].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label>Brand<input value={form.brand} onChange={e => set('brand', e.target.value)} /></label>
        <label>
          Condition
          <select value={form.condition} onChange={e => set('condition', e.target.value)}>
            {['Like New', 'Excellent', 'Good', 'Fair'].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label>Original price (₹)<input type="number" value={form.originalPrice} onChange={e => set('originalPrice', e.target.value)} /></label>
        <label>
          Selling price (₹)
          <div className="inline-field">
            <input required type="number" min="1" value={form.price} onChange={e => set('price', e.target.value)} />
            <button type="button" className="btn btn-outline" onClick={price}>Suggest price</button>
          </div>
        </label>
        <label className="full">
          Description
          <textarea required rows="4" value={form.description} onChange={e => set('description', e.target.value)} />
          <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 6, width: 'fit-content' }} onClick={assist}>
            {ai ? 'Creating…' : '✦ Improve with ReLoop AI'}
          </button>
        </label>

        <div className="full image-upload-box">
          <strong style={{ fontSize: 13 }}>Product Image</strong>
          <div className="image-upload-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
            <button type="button" className="btn btn-outline btn-sm" onClick={() => fileInputRef.current?.click()}>
              <Upload size={15} /> Upload from device
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={cameraOpen ? stopCamera : openCamera}>
              {cameraOpen ? <><X size={15} /> Close camera</> : <><Camera size={15} /> Take live photo</>}
            </button>
          </div>

          {cameraOpen && (
            <div className="camera-preview-box">
              <video ref={videoRef} autoPlay playsInline className="camera-video" />
              <button type="button" className="btn btn-primary btn-sm" onClick={capturePhoto}>
                <Camera size={15} /> Capture photo
              </button>
            </div>
          )}

          {form.images[0] && (
            <div className="img-preview-row">
              <img src={form.images[0]} alt="Preview" className="img-preview-thumb" />
              <button type="button" className="btn btn-outline btn-sm" onClick={() => set('images', [''])}>
                Remove image
              </button>
            </div>
          )}

          <input
            value={form.images[0]?.startsWith('data:') ? '' : form.images[0]}
            onChange={e => set('images', [e.target.value])}
            placeholder="Or paste an image URL (https://...)"
          />
        </div>

        <label>Stock quantity<input type="number" min="0" required value={form.stock} onChange={e => set('stock', e.target.value)} /></label>
        <label>Location<input value={form.location} onChange={e => set('location', e.target.value)} /></label>
        <div className="full form-actions">
          <button className="btn btn-primary">Publish listing</button>
        </div>
      </form>
    </>
  )
}

function DataPage({ role, section }) {
  const { setToast } = useApp()
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [sellerFilter, setSellerFilter] = useState('')
  const [sellerSort, setSellerSort] = useState('')
  const [counterAmounts, setCounterAmounts] = useState({})

  const endpoint =
    section === 'listings'
      ? '/products/mine'
      : section === 'orders'
      ? '/orders'
      : section === 'offers'
      ? '/offers'
      : section === 'wishlist'
      ? '/wishlist'
      : section === 'cart'
      ? '/cart'
      : section === 'notifications'
      ? '/notifications'
      : section === 'users'
      ? '/admin/users'
      : section === 'products'
      ? (role === 'admin' ? '/admin/products' : '/products')
      : section === 'complaints'
      ? '/complaints'
      : section === 'audit'
      ? '/admin/audit'
      : '/orders'

  const load = () => {
    setLoading(true)
    api
      .get(endpoint)
      .then(r => {
        const d = r.data
        const list = Array.isArray(d) ? d : section === 'cart' ? d.items || [] : d.items || []
        setData(list)
        if (section === 'notifications' && list.some(n => !n.read)) {
          api.patch('/notifications/read-all').catch(() => {})
        }
      })
      .catch(e => setToast(e.response?.data?.message || 'Unable to load data.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    setSellerFilter('')
    setSellerSort('')
    load()
  }, [endpoint, section, role])

  const act = async (fn, msg) => {
    try {
      await fn()
      setToast(msg)
      load()
    } catch (e) {
      setToast(e.response?.data?.message || 'Action failed.')
    }
  }

  // Unique seller names for Admin -> Products filter
  const sellerNames =
    role === 'admin' && section === 'products'
      ? Array.from(new Set(data.map(p => p.seller?.storeName || p.seller?.name || 'Unknown'))).sort()
      : []

  const displayed =
    role === 'admin' && section === 'products'
      ? [...data]
          .filter(p => !sellerFilter || (p.seller?.storeName || p.seller?.name || 'Unknown') === sellerFilter)
          .sort((a, b) => {
            if (!sellerSort) return 0
            const sa = (a.seller?.storeName || a.seller?.name || '').toLowerCase()
            const sb = (b.seller?.storeName || b.seller?.name || '').toLowerCase()
            return sellerSort === 'az' ? sa.localeCompare(sb) : sb.localeCompare(sa)
          })
      : data

  return (
    <>
      <PageTitle
        title={section[0].toUpperCase() + section.slice(1)}
        sub="Manage your ReLoop activity."
        action={
          section === 'listings' ? (
            <Link className="btn btn-primary" to="/seller/add"><Plus size={16} /> Add product</Link>
          ) : role === 'admin' && section === 'orders' ? (
            <button className="btn btn-outline btn-sm" onClick={() => window.open(`${window.location.protocol}//${window.location.hostname}:5000/api/admin/export-orders`, '_blank')}>Export CSV</button>
          ) : role === 'admin' && section === 'products' ? (
            <div className="admin-filter-bar">
              <select value={sellerFilter} onChange={e => setSellerFilter(e.target.value)}>
                <option value="">All sellers</option>
                {sellerNames.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={sellerSort} onChange={e => setSellerSort(e.target.value)}>
                <option value="">Default order</option>
                <option value="az">Seller: A → Z</option>
                <option value="za">Seller: Z → A</option>
              </select>
            </div>
          ) : null
        }
      />

      {loading ? (
        <div className="panel">Loading…</div>
      ) : !displayed.length ? (
        <Empty title={`No ${section} yet`} text="Your records will appear here as you use ReLoop." />
      ) : section === 'wishlist' || (role === 'buyer' && section === 'products') ? (
        <div className="product-grid">
          {displayed.map(p => (
            <ProductCard
              key={p._id}
              product={p}
              initialSaved={section === 'wishlist'}
              onWish={section === 'wishlist' ? () => act(() => api.post(`/wishlist/${p._id}`), 'Removed from wishlist.') : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="panel table-panel">
          <table>
            <thead>
              <tr>
                {section === 'listings' || section === 'products' ? (
                  <>
                    <th>Product</th>
                    {role === 'admin' && <th>Seller</th>}
                    <th>Category</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Action</th>
                  </>
                ) : section === 'orders' ? (
                  <>
                    <th>Order</th>
                    <th>{role === 'seller' ? 'Item(s) & Buyer' : 'Buyer'}</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Payment</th>
                    {role !== 'buyer' && <th>Update</th>}
                  </>
                ) : section === 'users' ? (
                  <>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </>
                ) : (
                  <>
                    <th>Details</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Action</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {displayed.map(x => (
                <tr key={x._id || x.id}>
                  {section === 'listings' || section === 'products' ? (
                    <>
                      <td>
                        <div className="table-product">
                          {x.images?.[0] && <img src={x.images[0]} alt={x.title} />}
                          <strong>{x.title}</strong>
                        </div>
                      </td>
                      {role === 'admin' && (
                        <td>
                          <strong>{x.seller?.storeName || x.seller?.name || 'Unknown'}</strong>
                          <small className="block">{x.seller?.email || ''}</small>
                        </td>
                      )}
                      <td>{x.category}</td>
                      <td>{money(x.price)}</td>
                      <td><span className="status" style={x.stock <= 0 ? { background: 'rgba(239,68,68,0.14)', color: '#ef4444' } : undefined}>{x.stock <= 0 ? 'Out of Stock' : `${x.stock} in stock`}</span></td>
                      <td>
                        {role === 'seller' ? (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => act(() => api.delete(`/products/${x._id}`), 'Listing deactivated.')}
                          >
                            Deactivate
                          </button>
                        ) : (
                          <select
                            value={x.status}
                            onChange={e => act(() => api.patch(`/admin/products/${x._id}`, { status: e.target.value }), 'Product status updated.')}
                          >
                            <option value="active">active</option>
                            <option value="flagged">flagged</option>
                            <option value="removed">removed</option>
                          </select>
                        )}
                      </td>
                    </>
                  ) : section === 'orders' ? (
                    <>
                      <td>#{String(x._id).slice(-7).toUpperCase()}</td>
                      <td>
                        {role === 'seller'
                          ? x.items?.map(i => i.title).join(', ')
                          : x.buyer?.name || 'Buyer'}
                        {role === 'seller' && <small className="block">Buyer: {x.buyer?.name || 'Buyer'}</small>}
                      </td>
                      <td>{money(role === 'seller' ? (x.sellerSubtotal ?? x.total) : x.total)}</td>
                      <td><span className="status">{x.status}</span></td>
                      <td><span className="cod-pill">COD</span></td>
                      {role !== 'buyer' && (
                        <td>
                          <select
                            value={x.status}
                            onChange={e => act(() => api.patch(`/orders/${x._id}/status`, { status: e.target.value }), 'Order status updated.')}
                          >
                            <option value="placed">placed</option>
                            <option value="confirmed">confirmed</option>
                            <option value="processing">processing</option>
                            <option value="shipped">shipped</option>
                            <option value="in_transit">in_transit</option>
                            <option value="out_for_delivery">out_for_delivery</option>
                            <option value="delivered">delivered</option>
                          </select>
                        </td>
                      )}
                    </>
                  ) : section === 'users' ? (
                    <>
                      <td>
                        {x.name}
                        <small className="block">{x.email}</small>
                      </td>
                      <td>{x.role}</td>
                      <td>
                        <span className={`status ${x.isActive ? '' : 'status-danger'}`}>
                          {x.isActive ? 'Active' : 'Suspended'}
                        </span>
                        {x.role === 'seller' && (
                          <span
                            className={`verify-pill ${x.sellerStatus === 'verified' ? 'verified' : 'pending'}`}
                            style={{ marginLeft: 8 }}
                          >
                            {x.sellerStatus === 'verified' ? '✓ Verified' : x.sellerStatus}
                          </span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => act(() => api.patch(`/admin/users/${x._id}`, { isActive: !x.isActive }), 'User updated.')}
                        >
                          {x.isActive ? 'Suspend' : 'Reactivate'}
                        </button>{' '}
                        {x.role === 'seller' && x.sellerStatus !== 'verified' && (
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => act(() => api.patch(`/admin/users/${x._id}`, { sellerStatus: 'verified' }), 'Seller verified!')}
                          >
                            Verify
                          </button>
                        )}
                      </td>
                    </>
                  ) : section === 'cart' ? (
                    <>
                      <td>
                        <div className="table-product">
                          {x.product?.images?.[0] && <img src={x.product.images[0]} alt={x.product?.title} />}
                          <strong>{x.product?.title || 'Unavailable product'}</strong>
                        </div>
                      </td>
                      <td>{x.product?.category || '—'}</td>
                      <td>{money(x.product?.price)}</td>
                      <td>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => act(() => api.delete(`/cart/${x.product?._id}`), 'Removed from cart.')}
                        >
                          Remove
                        </button>
                      </td>
                    </>
                  ) : section === 'offers' ? (
                    <>
                      <td>
                        <strong>{x.product?.title || 'Product offer'}</strong>
                        <small className="block">
                          {role === 'seller' ? `Buyer: ${x.buyer?.name || '—'}` : `Seller: ${x.seller?.name || '—'}`}
                          {' · '}Original: {money(x.product?.price)}
                          {' · '}Your offer: {money(x.amount)}
                          {x.status === 'countered' && x.counterAmount ? ` · Counter: ${money(x.counterAmount)}` : ''}
                        </small>
                      </td>
                      <td>
                        <span
                          className="status"
                          style={
                            x.status === 'rejected'
                              ? { background: 'rgba(239,68,68,0.14)', color: '#ef4444' }
                              : x.status === 'accepted'
                              ? { background: 'rgba(15,163,127,0.18)', color: '#0fa37f' }
                              : x.status === 'countered'
                              ? { background: 'rgba(245,158,11,0.16)', color: '#d97706' }
                              : undefined
                          }
                        >
                          {x.status}
                        </span>
                      </td>
                      <td>{new Date(x.createdAt).toLocaleDateString()}</td>
                      <td>
                        {role === 'seller' && x.status === 'pending' ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            <button className="btn btn-primary btn-sm" onClick={() => act(() => api.patch(`/offers/${x._id}`, { action: 'accept' }), 'Offer accepted!')}>Accept</button>
                            <button className="btn btn-outline btn-sm" onClick={() => act(() => api.patch(`/offers/${x._id}`, { action: 'reject' }), 'Offer rejected.')}>Reject</button>
                            <input
                              type="number"
                              min="1"
                              placeholder="Counter ₹"
                              value={counterAmounts[x._id] || ''}
                              onChange={e => setCounterAmounts(prev => ({ ...prev, [x._id]: e.target.value }))}
                              style={{ width: 92, padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)', fontSize: 12 }}
                            />
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => {
                                const val = Number(counterAmounts[x._id])
                                if (!val || val <= 0) { setToast('Enter a valid counter amount.'); return }
                                act(() => api.patch(`/offers/${x._id}`, { action: 'counter', counterAmount: val }), 'Counter offer sent!')
                              }}
                            >
                              Counter
                            </button>
                          </div>
                        ) : role === 'buyer' && (x.status === 'accepted' || x.status === 'countered') ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            <Link
                              className="btn btn-primary btn-sm"
                              to={`/checkout?product=${x.product?._id}`}
                              title="Checkout at your special agreed price (original product price unchanged)"
                            >
                              Order at {money(x.status === 'countered' && x.counterAmount ? x.counterAmount : x.amount)}
                            </Link>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => act(() => api.post('/cart', { productId: x.product?._id }), 'Added to cart!')}
                            >
                              Add to Cart
                            </button>
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => act(() => api.post(`/wishlist/${x.product?._id}`), 'Saved to wishlist!')}
                            >
                              Wishlist
                            </button>
                          </div>
                        ) : role === 'buyer' && x.status === 'rejected' ? (
                          <span style={{ color: '#ef4444', fontWeight: 700, fontSize: 12 }}>Rejected by seller</span>
                        ) : (
                          <span>—</span>
                        )}
                      </td>
                    </>
                  ) : (
                    <>
                      <td>
                        <strong>{x.title || ''}</strong>
                        <div>{x.message || x.action || x.product?.title || x.body || x.reason || `Record ${String(x._id).slice(-6)}`}</div>
                      </td>
                      <td>
                        {section === 'notifications' && x.type?.startsWith('offer_') ? (
                          <span
                            className="status"
                            style={
                              x.type === 'offer_rejected'
                                ? { background: 'rgba(239,68,68,0.14)', color: '#ef4444' }
                                : x.type === 'offer_accepted'
                                ? { background: 'rgba(15,163,127,0.18)', color: '#0fa37f' }
                                : { background: 'rgba(245,158,11,0.16)', color: '#d97706' }
                            }
                          >
                            {x.type.replace('offer_', '')}
                          </span>
                        ) : (
                          x.status || (x.read ? 'Read' : 'Unread')
                        )}
                      </td>
                      <td>{new Date(x.createdAt || Date.now()).toLocaleDateString()}</td>
                      <td>
                        {section === 'notifications' ? (
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                            {role === 'seller' && x.type === 'offer' && x.link?.includes('offerId=') && (
                              <>
                                <button
                                  className="btn btn-primary btn-sm"
                                  onClick={() => {
                                    const offerId = new URLSearchParams(x.link.split('?')[1] || '').get('offerId')
                                    if (offerId) act(() => api.patch(`/offers/${offerId}`, { action: 'accept' }), 'Offer accepted! Buyer notified.')
                                  }}
                                >
                                  Accept
                                </button>
                                <button
                                  className="btn btn-outline btn-sm"
                                  onClick={() => {
                                    const offerId = new URLSearchParams(x.link.split('?')[1] || '').get('offerId')
                                    if (offerId) act(() => api.patch(`/offers/${offerId}`, { action: 'reject' }), 'Offer rejected. Buyer notified.')
                                  }}
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            {role === 'seller' && x.type === 'offer_accepted' && (
                              <span className="status" style={{ background: 'rgba(15,163,127,0.18)', color: '#0fa37f' }}>Accepted</span>
                            )}
                            {role === 'seller' && x.type === 'offer_rejected' && (
                              <span className="status" style={{ background: 'rgba(239,68,68,0.14)', color: '#ef4444' }}>Rejected</span>
                            )}
                            {role === 'seller' && x.type === 'offer_countered' && (
                              <span className="status" style={{ background: 'rgba(245,158,11,0.16)', color: '#d97706' }}>Countered</span>
                            )}
                            {role === 'buyer' && (x.type === 'offer_accepted' || x.type === 'offer_countered') && (
                              <Link className="btn btn-primary btn-sm" to={x.link || '/buyer/offers'}>
                                Buy Now
                              </Link>
                            )}
                            {role === 'buyer' && x.type === 'offer_rejected' && (
                              <span style={{ color: '#ef4444', fontWeight: 700, fontSize: 12 }}>Rejected</span>
                            )}
                          </div>
                        ) : section === 'complaints' && role === 'admin' ? (
                          <select value={x.status} onChange={e => act(() => api.patch(`/admin/complaints/${x._id}`, { status: e.target.value }), 'Complaint updated.')}>
                            <option value="open">open</option>
                            <option value="investigating">investigating</option>
                            <option value="resolved">resolved</option>
                            <option value="dismissed">dismissed</option>
                          </select>
                        ) : <span>—</span>}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}


function SupportPage({ role }) {
  const { user, setToast } = useApp()
  const isSeller = role === 'seller'

  const [messages, setMessages] = useState([
    {
      from: 'bot',
      text: isSeller
        ? `Hi ${user?.name?.split(' ')[0] || 'Seller'}! I am your ReLoop Seller AI Assistant. Ask me about pricing suggestions, live camera uploads, stock auto-deduction, or getting your store verified.`
        : `Hi ${user?.name?.split(' ')[0] || 'Buyer'}! I am your ReLoop Buyer AI Assistant. Ask me about tracking orders, COD payments, making price offers, stock alerts, or raising a complaint.`,
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [showComplaint, setShowComplaint] = useState(false)
  const [complaint, setComplaint] = useState({
    targetType: isSeller ? 'user' : 'order',
    reason: isSeller ? 'Buyer / Order Dispute' : 'Damaged / Wrong Item',
    description: '',
  })

  const quickQuestions = isSeller
    ? [
        'How does Smart Price Suggestion work?',
        'When does my stock get subtracted?',
        'How do I get the Verified Seller badge?',
        'How do I take a live product photo?',
        'Which orders appear in my seller tab?',
      ]
    : [
        'How do I track my order?',
        'How does COD work?',
        'How do I make a price offer?',
        'I received a damaged item',
        'Why is an item Out of Stock?',
        'How does PIN code lookup work?',
      ]

  const ask = async text => {
    const q = (text ?? input).trim()
    if (!q) return
    setMessages(prev => [...prev, { from: 'user', text: q }])
    if (!text) setInput('')
    setBusy(true)
    try {
      const { data } = await api.post('/smart/support', { message: q, role })
      setMessages(prev => [...prev, { from: 'bot', text: data.reply }])
      if (data.suggestComplaint) setShowComplaint(true)
    } catch {
      setMessages(prev => [
        ...prev,
        { from: 'bot', text: 'I could not reach the assistant right now, but you can still submit a complaint on the right.' },
      ])
      setShowComplaint(true)
    } finally {
      setBusy(false)
    }
  }

  const submitComplaint = async e => {
    e.preventDefault()
    if (!complaint.description.trim()) {
      setToast('Please describe your issue.')
      return
    }
    try {
      await api.post('/complaints', {
        targetType: complaint.targetType,
        targetId: user?.id || user?._id || '000000000000000000000000',
        reason: complaint.reason,
        description: complaint.description,
      })
      setToast('Complaint submitted to ReLoop Admin!')
      setComplaint({
        targetType: isSeller ? 'user' : 'order',
        reason: isSeller ? 'Buyer / Order Dispute' : 'Damaged / Wrong Item',
        description: '',
      })
      setMessages(prev => [
        ...prev,
        { from: 'bot', text: 'Your complaint has been logged and sent to the ReLoop Admin team for review.' },
      ])
      setShowComplaint(false)
    } catch (err) {
      setToast(err.response?.data?.message || 'Could not submit complaint.')
    }
  }

  return (
    <>
      <PageTitle
        title={isSeller ? 'Seller AI Assistant' : 'Buyer AI Support'}
        sub={
          isSeller
            ? 'Smart help for pricing, inventory, verification, and seller disputes.'
            : 'Instant help for orders, COD, price offers, and buyer complaints.'
        }
        action={
          <button className="btn btn-outline btn-sm" onClick={() => setShowComplaint(v => !v)}>
            {showComplaint ? 'Hide complaint form' : isSeller ? 'Report an issue' : 'Raise a complaint'}
          </button>
        }
      />

      <div className="dash-grid">
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {quickQuestions.map(q => (
              <button key={q} type="button" className="cat-chip" onClick={() => ask(q)}>
                {q}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 360, overflowY: 'auto', padding: '10px 4px', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
            {messages.map((m, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '82%',
                  padding: '10px 14px',
                  borderRadius: 14,
                  fontSize: 13,
                  lineHeight: 1.5,
                  whiteSpace: 'pre-line',
                  background: m.from === 'user' ? '#0fa37f' : 'var(--surface2)',
                  color: m.from === 'user' ? '#ffffff' : 'var(--text)',
                }}
              >
                {m.text}
              </div>
            ))}
          </div>

          <form onSubmit={e => { e.preventDefault(); ask() }} style={{ display: 'flex', gap: 8 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={isSeller ? 'Ask your Seller AI Assistant...' : 'Ask your Buyer AI Assistant...'}
              style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 12px', color: 'var(--text)' }}
            />
            <button className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? '…' : 'Send'}
            </button>
          </form>
        </div>

        <div className="panel">
          <h3>{isSeller ? 'Report a Seller Issue' : 'Raise a Complaint'}</h3>
          <p className="muted" style={{ marginTop: 4, marginBottom: 14 }}>
            {isSeller
              ? 'Report a buyer dispute, return issue, or listing concern to Admin.'
              : 'Need human review? Submit a ticket and our Admin team will investigate.'}
          </p>
          <form className="form-stack" onSubmit={submitComplaint}>
            <label>
              Related to
              <select
                value={complaint.targetType}
                onChange={e => setComplaint(prev => ({ ...prev, targetType: e.target.value }))}
              >
                <option value="order">Order</option>
                <option value="product">Product</option>
                <option value="user">{isSeller ? 'Buyer' : 'Seller'}</option>
              </select>
            </label>
            <label>
              Reason
              <select
                value={complaint.reason}
                onChange={e => setComplaint(prev => ({ ...prev, reason: e.target.value }))}
              >
                {isSeller ? (
                  <>
                    <option>Buyer / Order Dispute</option>
                    <option>False Damage Claim</option>
                    <option>COD Refusal Issue</option>
                    <option>Verification Delay</option>
                    <option>Other</option>
                  </>
                ) : (
                  <>
                    <option>Damaged / Wrong Item</option>
                    <option>Order Delayed / Not Delivered</option>
                    <option>Fake or Misleading Listing</option>
                    <option>Payment / COD Issue</option>
                    <option>Other</option>
                  </>
                )}
              </select>
            </label>
            <label>
              Describe your issue *
              <textarea
                rows={4}
                required
                value={complaint.description}
                onChange={e => setComplaint(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Include order ID, product name, and what happened..."
                style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 9, padding: 10, color: 'var(--text)' }}
              />
            </label>
            <button className="btn btn-primary btn-wide" type="submit">
              Submit Complaint
            </button>
          </form>
        </div>
      </div>
    </>
  )
}

export function DashboardRouter() {
  const loc = useLocation()
  const parts = loc.pathname.split('/').filter(Boolean)
  const actualRole = parts[0] || 'buyer'
  const section = parts[1] || 'dashboard'
  if (section === 'add') return <DashboardLayout role={actualRole} active={section}><ProductForm /></DashboardLayout>
  if (section === 'support' && actualRole !== 'admin') return <DashboardLayout role={actualRole} active={section}><SupportPage role={actualRole} /></DashboardLayout>
  if (section === 'dashboard') return <DashboardLayout role={actualRole} active={section}><Overview role={actualRole} /></DashboardLayout>
  return <DashboardLayout role={actualRole} active={section}><DataPage role={actualRole} section={section} /></DashboardLayout>
}

export function Checkout() {
  const { setToast } = useApp()
  const navigate = useNavigate()
  const [address, setAddress] = useState({
    fullName: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  })
  const [busy, setBusy] = useState(false)
  const [pinLoading, setPinLoading] = useState(false)

  const handlePinChange = async val => {
    const clean = val.replace(/\D/g, '').slice(0, 6)
    setAddress(prev => ({ ...prev, postalCode: clean }))
    if (clean.length === 6) {
      setPinLoading(true)
      try {
        const { data } = await api.get(`/smart/pincode/${clean}`)
        if (data?.city || data?.state) {
          setAddress(prev => ({
            ...prev,
            city: data.city || prev.city,
            state: data.state || prev.state,
          }))
          setToast(data.city ? `Location detected: ${data.city}, ${data.state}` : `State detected: ${data.state}`)
        }
      } catch {
        // Silently allow manual city/state entry — no error popup
      } finally {
        setPinLoading(false)
      }
    }
  }

  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    try {
      const product = new URLSearchParams(window.location.search).get('product')
      const { data } = await api.post('/orders/checkout', {
        address,
        productIds: product ? [product] : undefined,
        paymentMode: 'cod',
      })
      setToast(data.message)
      navigate('/buyer/orders')
    } catch (err) {
      setToast(err.response?.data?.message || 'Checkout failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="wrap page-space narrow">
      <PageTitle title="Delivery and checkout" sub="Enter your PIN code to auto-fill your city & state. Pay Cash on Delivery (COD)." />
      <form className="panel form-grid" onSubmit={submit}>
        <h3 className="full">Delivery address</h3>
        <label>Full name<input required value={address.fullName} onChange={e => setAddress({ ...address, fullName: e.target.value })} /></label>
        <label>Phone number<input required value={address.phone} onChange={e => setAddress({ ...address, phone: e.target.value })} /></label>
        <label className="full">Address line<input required value={address.line1} onChange={e => setAddress({ ...address, line1: e.target.value })} placeholder="House/Flat no., street, landmark" /></label>
        <label>
          PIN code {pinLoading && <small className="muted">(detecting…)</small>}
          <input required value={address.postalCode} onChange={e => handlePinChange(e.target.value)} placeholder="6-digit PIN code" maxLength={6} />
        </label>
        <label>City<input required value={address.city} onChange={e => setAddress({ ...address, city: e.target.value })} /></label>
        <label>State<input required value={address.state} onChange={e => setAddress({ ...address, state: e.target.value })} /></label>
        <div className="full demo-payment">
          <ShieldCheck />
          <div>
            <strong>Cash on Delivery (COD)</strong>
            <p>Pay in cash when your pre-loved item arrives at your doorstep.</p>
          </div>
        </div>
        <button className="btn btn-primary full" disabled={busy}>
          {busy ? 'Placing order…' : 'Confirm COD Order'}
        </button>
      </form>
    </main>
  )
}
