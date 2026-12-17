import { Link, useNavigate } from 'react-router-dom'
import { Heart, Sun, Moon, ShoppingBag, ArrowRight, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../context/AppContext'
import api from '../services/api'

export function ReLoopLogo({ size = 34, stacked = false, light = false }) {
  return (
    <span className={`reloop-brand ${stacked ? 'reloop-brand-stacked' : ''} ${light ? 'reloop-brand-light' : ''}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="reloop-logo-mark"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill="#0fa37f" />
        <path
          d="M21 26.5C22.6 21.4 27.1 17.8 32.5 17.8C36.8 17.8 40.6 19.9 42.8 23.2"
          stroke="#FFFFFF"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M43.8 15.8V23.8H35.8"
          stroke="#FFFFFF"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M43 37.5C41.4 42.6 36.9 46.2 31.5 46.2C27.2 46.2 23.4 44.1 21.2 40.8"
          stroke="#FFFFFF"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M20.2 48.2V40.2H28.2"
          stroke="#FFFFFF"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="reloop-wordmark">ReLoop</span>
    </span>
  )
}

export function Header() {
  const { user, theme, setTheme, logout } = useApp()
  const [open, setOpen] = useState(false)
  const home = user ? `/${user.role}` : '/'
  return (
    <header className="header">
      <div className="nav wrap">
        <Link to="/" className="brand" aria-label="ReLoop Home">
          <ReLoopLogo size={34} />
        </Link>
        <button className="mobile-menu icon-btn" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? 'nav-links open' : 'nav-links'}>
          <Link to="/" onClick={() => setOpen(false)}>Home</Link>
          <Link to="/products" onClick={() => setOpen(false)}>Explore</Link>
          <a href="/#how" onClick={() => setOpen(false)}>How it works</a>
          <a href="/#impact" onClick={() => setOpen(false)}>Our impact</a>
        </nav>
        <div className="nav-actions">
          <button
            className="icon-btn"
            title="Toggle theme"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
          {user ? (
            <>
              <Link className="nav-user" to={home}>{(user.name || 'Account').split(' ')[0]}</Link>
              <button className="btn btn-outline btn-sm" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <Link className="nav-login" to="/login">Log in</Link>
              <Link className="btn btn-primary btn-sm" to="/register">
                Get started <ArrowRight size={15} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export function ProductCard({ product, onWish, initialSaved = false }) {
  const { user, setToast } = useApp()
  const navigate = useNavigate()
  const [saved, setSaved] = useState(initialSaved)

  const handleWish = async e => {
    e.preventDefault()
    e.stopPropagation()
    if (onWish) {
      await onWish(product._id)
      setSaved(v => !v)
      return
    }
    if (!user) {
      setToast('Please log in as a buyer to save items to your wishlist.')
      navigate('/login')
      return
    }
    if (user.role !== 'buyer') {
      setToast('Wishlist is available for buyer accounts.')
      return
    }
    try {
      const { data } = await api.post(`/wishlist/${product._id}`)
      setSaved(Boolean(data.saved))
      setToast(data.saved ? 'Saved to your wishlist!' : 'Removed from wishlist.')
    } catch (err) {
      setToast(err.response?.data?.message || 'Could not update wishlist.')
    }
  }

  const savingsPct =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0

  return (
    <article className="product-card">
      <div className="product-image">
        <Link to={`/products/${product._id}`}>
          <img
            src={product.images?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'}
            alt={product.title}
          />
        </Link>
        <button
          type="button"
          className={`wish-btn ${saved ? 'wish-active' : ''}`}
          onClick={handleWish}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          title={saved ? 'Saved in wishlist' : 'Save to wishlist'}
        >
          <Heart size={17} fill={saved ? '#0fa37f' : 'none'} color={saved ? '#0fa37f' : 'currentColor'} />
        </button>
        <span className="condition-tag">{product.condition}</span>
        {product.stock <= 0 || product.status === 'sold' ? (
          <span className="deal-badge" style={{ background: '#ef4444' }}>Out of Stock</span>
        ) : (
          savingsPct >= 20 && <span className="deal-badge">-{savingsPct}%</span>
        )}
      </div>
      <div className="product-info">
        <div className="product-meta">
          <span>{product.category}</span>
          <span>{product.location || 'India'}</span>
        </div>
        <Link to={`/products/${product._id}`} className="product-title" title={product.title}>
          {product.title}
        </Link>
        <div className="product-bottom">
          <strong>₹{Number(product.price).toLocaleString('en-IN')}</strong>
          <span className="seller-mini" style={{ color: (product.stock <= 0 || product.status === 'sold') ? '#ef4444' : 'var(--green)' }}>
            {(product.stock <= 0 || product.status === 'sold') ? 'Out of Stock' : `${product.stock} in stock`}
          </span>
        </div>
      </div>
    </article>
  )
}

export function SectionTitle({ eyebrow, title, description, action, href = '/products' }) {
  return (
    <div className="section-title">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && (
        <Link to={href} className="text-link">
          {action} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div>
          <Link to="/" className="brand" aria-label="ReLoop Home">
            <ReLoopLogo size={32} />
          </Link>
          <p>A better way to buy pre-loved. Give good things another life.</p>
        </div>
        <div className="footer-links">
          <Link to="/products">Explore products</Link>
          <Link to="/register?role=seller">Become a seller</Link>
          <Link to="/login">Account</Link>
        </div>
        <small>© {new Date().getFullYear()} ReLoop. Buy. Sell. Reuse.</small>
      </div>
    </footer>
  )
}

export function Empty({ title = 'Nothing here yet', text = 'Your activity will appear here once you get started.' }) {
  return (
    <div className="empty">
      <ShoppingBag size={30} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}

export function PageTitle({ title, sub, action }) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  )
}
