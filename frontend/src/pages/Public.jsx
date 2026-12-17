import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom'
import {
  ArrowRight, Search, ShieldCheck, Sparkles, Recycle, Truck,
  Heart, Leaf, SlidersHorizontal, ShoppingBag, Eye, EyeOff, CheckCircle2
} from 'lucide-react'
import api from '../services/api'
import { useApp } from '../context/AppContext'
import { ProductCard, SectionTitle, Footer, Empty, ReLoopLogo } from '../components/UI'

const categories = [
  'Electronics',
  'Mobile Phones',
  'Laptops and Computers',
  'Fashion and Clothing',
  'Books and Study Materials',
  'Furniture',
  'Home Appliances',
  'Sports and Fitness',
  'Gaming',
  'Musical Instruments',
  'Accessories',
  'Other',
]

export function Home() {
  const [products, setProducts] = useState([])
  const [q, setQ] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/products/featured').then(r => setProducts(r.data)).catch(() => {})
  }, [])

  return (
    <>
      <main>
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <span className="pill"><Sparkles size={14} /> The smarter way to shop pre-loved</span>
              <h1>Good things deserve <em>another life.</em></h1>
              <p>Discover quality pre-owned finds, sell what you no longer need, and make every purchase a little more planet-friendly.</p>
              <form
                className="hero-search"
                onSubmit={e => {
                  e.preventDefault()
                  navigate(`/products?q=${encodeURIComponent(q)}`)
                }}
              >
                <Search size={19} />
                <input
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  placeholder="What are you looking for?"
                />
                <button className="btn btn-primary">Search</button>
              </form>
              <div className="hero-proof">
                <span><ShieldCheck size={16} /> Verified sellers</span>
                <span><Truck size={16} /> Doorstep delivery</span>
                <span><Recycle size={16} /> Shop more sustainably</span>
              </div>
            </div>
            <div className="hero-art">
              <div className="hero-photo">
                <img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1000" alt="Carefully curated pre-loved fashion" />
              </div>
              <div className="floating-note">
                <span className="note-icon"><Leaf size={18} /></span>
                <div>
                  <strong>Small choices. Big impact.</strong>
                  <small>Give pre-loved a new home.</small>
                </div>
              </div>
              <div className="hero-sticker">PRE-LOVED<br />FEELS GOOD</div>
            </div>
          </div>
        </section>

        <section className="trust-strip">
          <div className="wrap trust-grid">
            <div><strong>Thoughtful finds</strong><span>Unique products, fair prices</span></div>
            <div><strong>Shop with confidence</strong><span>Seller profiles and reviews</span></div>
            <div><strong>Delivered to you</strong><span>Track your order every step</span></div>
            <div><strong>Less waste, more life</strong><span>Keep useful things in use</span></div>
          </div>
        </section>

        <section className="section wrap">
          <SectionTitle
            eyebrow="Browse your way"
            title="Find your next favourite"
            description="Explore categories full of things ready for their next chapter."
          />
          <div className="category-grid">
            {categories.slice(0, 8).map((c, i) => (
              <Link to={`/products?category=${encodeURIComponent(c)}`} className={`category-tile cat-${i}`} key={c}>
                <span className="category-symbol">{['⌁', '◉', '▱', '✳', '▤', '⌂', '◌', '✦'][i]}</span>
                <strong>{c}</strong>
                <span>Explore <ArrowRight size={14} /></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="section section-soft">
          <div className="wrap">
            <SectionTitle
              eyebrow="Handpicked for you"
              title="Worth a second look"
              description="A few good finds from the ReLoop community."
              action="Explore all"
            />
            <div className="product-grid">
              {products.slice(0, 8).map(p => <ProductCard key={p._id} product={p} />)}
            </div>
            {!products.length && (
              <Empty title="Fresh finds are on their way" text="Seed the demo catalogue to see products here." />
            )}
          </div>
        </section>

        <section className="section wrap" id="how">
          <SectionTitle eyebrow="Simple by design" title="A better loop, in three steps" />
          <div className="steps-grid">
            <div className="step-card">
              <span>01</span>
              <div className="step-icon"><Search /></div>
              <h3>Find something good</h3>
              <p>Search by category, price or condition and discover items that fit your life.</p>
            </div>
            <div className="step-card">
              <span>02</span>
              <div className="step-icon"><Heart /></div>
              <h3>Buy with confidence</h3>
              <p>Check seller details, product information and reviews before you decide.</p>
            </div>
            <div className="step-card">
              <span>03</span>
              <div className="step-icon"><Truck /></div>
              <h3>Get it delivered</h3>
              <p>Place your order and follow its journey right to your doorstep.</p>
            </div>
          </div>
        </section>

        <section className="impact-section" id="impact">
          <div className="wrap impact-grid">
            <div>
              <span className="eyebrow">The ReLoop difference</span>
              <h2>Good for your wallet.<br /><em>Better for the planet.</em></h2>
              <p>Buying pre-owned helps useful products stay in circulation for longer. Every thoughtful purchase is a small step towards less waste.</p>
              <Link className="btn btn-light" to="/products">Explore pre-loved <ArrowRight size={16} /></Link>
            </div>
            <div className="impact-art">
              <div className="impact-circle"><Recycle size={78} /><strong>Reuse<br />more.</strong></div>
              <span className="impact-caption">A little less waste,<br />one good find at a time.</span>
            </div>
          </div>
        </section>

        <section className="section wrap seller-cta">
          <div>
            <span className="eyebrow">Have something to pass on?</span>
            <h2>Make space. Make someone’s day.</h2>
            <p>List the things you no longer use and help them find a new home.</p>
          </div>
          <Link to="/register?role=seller" className="btn btn-primary">Start selling <ArrowRight size={16} /></Link>
        </section>
      </main>
      <Footer />
    </>
  )
}

export function Products() {
  const loc = useLocation()
  const [data, setData] = useState({ items: [], pages: 1 })
  const [q, setQ] = useState(new URLSearchParams(loc.search).get('q') || '')
  const [category, setCategory] = useState(new URLSearchParams(loc.search).get('category') || '')
  const [condition, setCondition] = useState('')
  const [sort, setSort] = useState('newest')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')

  const load = (overrides = {}) => {
    const params = { q, category, condition, sort, min, max, ...overrides }
    api.get('/products', { params }).then(r => setData(r.data)).catch(() => setData({ items: [] }))
  }

  useEffect(() => { load() }, [])

  return (
    <main className="wrap page-space">
      <div className="browse-heading">
        <div>
          <span className="eyebrow">The marketplace</span>
          <h1>Find something good.</h1>
          <p>Second-hand treasures, ready for their next chapter.</p>
        </div>
        <span className="result-count">{data.total || 0} finds</span>
      </div>
      <div className="browse-toolbar">
        <form className="search-box" onSubmit={e => { e.preventDefault(); load() }}>
          <Search />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search products, brands, keywords..." />
          <button className="btn btn-primary">Search</button>
        </form>
        <div className="filter-row">
          <select value={category} onChange={e => { setCategory(e.target.value); load({ category: e.target.value }) }}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <select value={condition} onChange={e => { setCondition(e.target.value); load({ condition: e.target.value }) }}>
            <option value="">Any condition</option>
            {['Like New', 'Excellent', 'Good', 'Fair'].map(c => <option key={c}>{c}</option>)}
          </select>
          <input className="price-input" placeholder="Min ₹" value={min} onChange={e => setMin(e.target.value)} />
          <input className="price-input" placeholder="Max ₹" value={max} onChange={e => setMax(e.target.value)} />
          <select value={sort} onChange={e => { setSort(e.target.value); load({ sort: e.target.value }) }}>
            <option value="newest">Newest</option>
            <option value="cheapest">Price: low to high</option>
            <option value="expensive">Price: high to low</option>
            <option value="popular">Popular</option>
          </select>
          <button className="btn btn-outline" onClick={() => load()}><SlidersHorizontal size={15} /> Apply</button>
        </div>
      </div>
      <div className="product-grid browse-grid">
        {data.items?.map(p => <ProductCard key={p._id} product={p} />)}
      </div>
      {!data.items?.length && <Empty title="No matches just yet" text="Try a different search or clear some filters." />}
    </main>
  )
}

export function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, setToast } = useApp()
  const [p, setP] = useState(null)
  const [offer, setOffer] = useState('')
  const [tab, setTab] = useState('details')

  useEffect(() => {
    api.get(`/products/${id}`).then(r => setP(r.data)).catch(() => setP(false))
  }, [id])

  const action = async path => {
    if (!user) { navigate('/login'); return }
    try {
      await api.post(path)
      setToast('Added successfully.')
    } catch (e) {
      setToast(e.response?.data?.message || 'Please try again.')
    }
  }

  const buy = () => {
    if (!user) { navigate('/login'); return }
    navigate(`/checkout?product=${id}`)
  }

  const makeOffer = async () => {
    if (!user) { navigate('/login'); return }
    try {
      await api.post('/offers', { productId: id, amount: Number(offer) })
      setToast('Offer sent to seller.')
      setOffer('')
    } catch (e) {
      setToast(e.response?.data?.message || 'Could not send offer.')
    }
  }

  if (p === null) return <div className="wrap page-space">Loading product…</div>
  if (!p) return <div className="wrap page-space"><Empty title="Product not found" /></div>

  return (
    <main className="wrap page-space">
      <div className="detail-grid">
        <div className="detail-image">
          <img src={p.images?.[0]} alt={p.title} />
        </div>
        <div className="detail-copy">
          <span className="eyebrow">{p.category} · {p.condition}</span>
          <h1>{p.title}</h1>
          <div className="detail-price">₹{Number(p.price).toLocaleString('en-IN')}</div>
          <p className="muted" style={{ fontWeight: 700, color: (p.stock <= 0 || p.status === 'sold') ? '#ef4444' : '#0fa37f' }}>
            {(p.stock <= 0 || p.status === 'sold') ? 'Out of Stock' : `${p.stock} available in stock`}
          </p>
          {p.originalPrice > p.price && <p className="muted">Original price ₹{Number(p.originalPrice).toLocaleString('en-IN')}</p>}
          <p>{p.description}</p>
          <div className="seller-box">
            <div className="avatar">{(p.seller?.storeName || p.seller?.name || 'S')[0]}</div>
            <div>
              <strong>{p.seller?.storeName || p.seller?.name}</strong>
              <small>{p.seller?.sellerStatus === 'verified' ? '✓ Verified seller' : 'Seller'} · {p.location}</small>
            </div>
          </div>
          <div className="detail-actions">
            <button className="btn btn-primary btn-wide" onClick={buy} disabled={p.stock <= 0 || p.status === 'sold'}>{(p.stock <= 0 || p.status === 'sold') ? 'Out of Stock' : 'Buy now'}</button>
            <button
              className="btn btn-outline btn-wide"
              onClick={async () => {
                if (!user) { navigate('/login'); return }
                try {
                  await api.post('/cart', { productId: p._id })
                  setToast('Added to cart.')
                } catch (e) {
                  setToast(e.response?.data?.message || 'Could not add to cart.')
                }
              }}
            >
              <ShoppingBag size={17} /> Add to cart
            </button>
            <button className="btn btn-outline btn-wide" onClick={() => action(`/wishlist/${p._id}`)}>
              <Heart size={17} /> Wishlist
            </button>
          </div>
          <div className="offer-box">
            <strong>Want a better price?</strong>
            <div className="offer-input">
              <input type="number" value={offer} onChange={e => setOffer(e.target.value)} placeholder="Your offer in ₹" />
              <button className="btn btn-outline" onClick={makeOffer}>Make offer</button>
            </div>
          </div>
          <div className="delivery-note">
            <Truck size={18} />
            <span>
              <strong>Delivered to your doorstep</strong>
              <small>Shipping updates are available after your order is placed.</small>
            </span>
          </div>
          <div className="tabs">
            <button className={tab === 'details' ? 'active' : ''} onClick={() => setTab('details')}>Details</button>
            <button className={tab === 'seller' ? 'active' : ''} onClick={() => setTab('seller')}>Seller</button>
          </div>
          {tab === 'details'
            ? <p className="muted">Condition: {p.condition}. Brand: {p.brand || 'Not specified'}. Product availability is subject to checkout confirmation.</p>
            : <p className="muted">Listed by {p.seller?.name}. Seller verification: {p.seller?.sellerStatus || 'pending'}.</p>
          }
        </div>
      </div>
    </main>
  )
}

export function Auth({ kind = 'login' }) {
  const navigate = useNavigate()
  const loc = useLocation()
  const { login, register, setToast } = useApp()
  const isLogin = kind === 'login'

  const [role, setRole] = useState(() => {
    const qRole = new URLSearchParams(loc.search).get('role')
    return qRole === 'seller' ? 'seller' : 'buyer'
  })
  const [showPw, setShowPw] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm: '',
    location: '',
    deliveryAddress: '',
    preferredCategories: [],
    storeName: '',
    storeDescription: '',
    primaryCategory: categories[0],
    pickupAddress: '',
  })

  useEffect(() => {
    const qRole = new URLSearchParams(loc.search).get('role')
    if (qRole === 'seller') setRole('seller')
    else if (qRole === 'buyer') setRole('buyer')
    else if (!isLogin && role === 'admin') setRole('buyer')
  }, [kind, loc.search])

  const change = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))

  const toggleCategory = cat => {
    setForm(prev => {
      const exists = prev.preferredCategories.includes(cat)
      return {
        ...prev,
        preferredCategories: exists
          ? prev.preferredCategories.filter(c => c !== cat)
          : [...prev.preferredCategories, cat],
      }
    })
  }

  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    try {
      if (!isLogin) {
        if (form.password !== form.confirm) throw new Error('Passwords do not match.')
        if (!agreed) throw new Error('Please agree to the ReLoop Terms & Community Guidelines.')
        if (role === 'seller' && !form.storeName.trim()) {
          throw new Error('Please enter your store or display name.')
        }
        await register({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role,
          location: form.location,
          ...(role === 'buyer'
            ? {
                deliveryAddress: form.deliveryAddress,
                preferredCategories: form.preferredCategories,
              }
            : {
                storeName: form.storeName,
                storeDescription: form.storeDescription,
                primaryCategory: form.primaryCategory,
                pickupAddress: form.pickupAddress,
              }),
        })
        setToast('Registration successful! Please sign in.')
        navigate('/login')
      } else {
        const u = await login({ email: form.email, password: form.password, role })
        navigate(`/${u.role}`)
      }
    } catch (err) {
      setToast(err.response?.data?.message || err.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-visual">
        <Link to="/" className="brand" aria-label="ReLoop Home">
          <ReLoopLogo size={76} stacked light />
        </Link>
        <div>
          <span className="pill pill-glass">A marketplace with a second life</span>
          <h1>{isLogin ? 'Good to see you again.' : 'Your next chapter starts here.'}</h1>
          <p>
            {isLogin
              ? 'Sign in to discover good finds and manage your ReLoop journey.'
              : 'Create a buyer or seller account and join a community giving pre-loved products a new home.'}
          </p>
        </div>
        <small>Buy. Sell. Reuse.</small>
      </div>

      <div className="auth-panel">
        <div className={`auth-card ${!isLogin ? 'auth-card-wide' : ''}`}>
          <Link to="/" className="back-link">← Back to ReLoop</Link>
          <span className="eyebrow">{isLogin ? 'Welcome back' : 'Create your account'}</span>
          <h2>{isLogin ? 'Sign in to your account' : 'Join ReLoop'}</h2>
          <p className="muted">
            {isLogin ? 'Choose your account type to continue.' : 'Choose how you want to use ReLoop.'}
          </p>

          <div className="role-select">
            {(isLogin ? ['buyer', 'seller', 'admin'] : ['buyer', 'seller']).map(r => (
              <button
                key={r}
                type="button"
                className={role === r ? 'selected' : ''}
                onClick={() => setRole(r)}
              >
                <span>{r === 'buyer' ? '🛍️' : r === 'seller' ? '🏪' : '🛡️'}</span>
                {r[0].toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="form-stack">
            {!isLogin && (
              <>
                <div className="form-grid-2">
                  <label>
                    Full name *
                    <input name="name" value={form.name} onChange={change} required placeholder="Your full name" />
                  </label>
                  <label>
                    Phone number *
                    <input
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={change}
                      required
                      placeholder="+91 98765 43210"
                    />
                  </label>
                </div>

                <label>
                  City &amp; state *
                  <input name="location" value={form.location} onChange={change} required placeholder="e.g. Bengaluru, Karnataka" />
                </label>

                {role === 'buyer' && (
                  <div className="role-section">
                    <span className="role-section-title">
                      <CheckCircle2 size={15} /> Buyer preferences
                    </span>
                    <label>
                      Default delivery address / landmark
                      <input
                        name="deliveryAddress"
                        value={form.deliveryAddress}
                        onChange={change}
                        placeholder="Area, street, or pincode (optional)"
                      />
                    </label>
                    <div className="chip-field">
                      <span className="chip-label">Interested categories (select any)</span>
                      <div className="chip-grid">
                        {categories.slice(0, 8).map(cat => (
                          <button
                            type="button"
                            key={cat}
                            className={`cat-chip ${form.preferredCategories.includes(cat) ? 'active' : ''}`}
                            onClick={() => toggleCategory(cat)}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {role === 'seller' && (
                  <div className="role-section">
                    <span className="role-section-title">
                      <CheckCircle2 size={15} /> Seller store details
                    </span>
                    <div className="form-grid-2">
                      <label>
                        Store / display name *
                        <input
                          name="storeName"
                          value={form.storeName}
                          onChange={change}
                          required
                          placeholder="e.g. Urban Finds Store"
                        />
                      </label>
                      <label>
                        Primary category *
                        <select name="primaryCategory" value={form.primaryCategory} onChange={change}>
                          {categories.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </label>
                    </div>
                    <label>
                      Pickup / dispatch address *
                      <input
                        name="pickupAddress"
                        value={form.pickupAddress}
                        onChange={change}
                        required
                        placeholder="Street, area, city, pincode"
                      />
                    </label>
                    <label>
                      Store bio / what you sell
                      <textarea
                        name="storeDescription"
                        value={form.storeDescription}
                        onChange={change}
                        rows={2}
                        placeholder="Briefly describe the items you list on ReLoop..."
                      />
                    </label>
                  </div>
                )}
              </>
            )}

            <label>
              Email address *
              <input type="email" name="email" value={form.email} onChange={change} required placeholder="you@example.com" />
            </label>

            <div className={!isLogin ? 'form-grid-2' : ''}>
              <label>
                Password *
                <span className="pw-wrap">
                  <input
                    type={showPw ? 'text' : 'password'}
                    name="password"
                    value={form.password}
                    onChange={change}
                    required
                    minLength="8"
                    placeholder="At least 8 characters"
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPw(v => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </span>
              </label>

              {!isLogin && (
                <label>
                  Confirm password *
                  <span className="pw-wrap">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      name="confirm"
                      value={form.confirm}
                      onChange={change}
                      required
                      placeholder="Repeat password"
                    />
                    <button
                      type="button"
                      className="pw-toggle"
                      onClick={() => setShowConfirm(v => !v)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    >
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </span>
                </label>
              )}
            </div>

            {!isLogin && (
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={e => setAgreed(e.target.checked)}
                />
                <span>I agree to ReLoop’s Terms of Service and Community Guidelines.</span>
              </label>
            )}

            <button disabled={busy} className="btn btn-primary btn-wide">
              {busy ? 'Please wait…' : isLogin ? 'Sign in' : `Create ${role} account`}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? 'New to ReLoop?' : 'Already have an account?'}{' '}
            <Link to={isLogin ? '/register' : '/login'}>
              {isLogin ? 'Create an account' : 'Sign in'}
            </Link>
          </p>

          {isLogin && (
            <div className="demo-hint">
              <strong>Local demo accounts</strong>
              <small>Buyer: buyer@reloop.demo / Buyer123!</small>
              <small>Seller: seller@reloop.demo / Seller123!</small>
              <small>Admin: admin@reloop.demo / Admin123!</small>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
