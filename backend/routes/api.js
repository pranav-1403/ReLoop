import express from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { protect, allow } from '../middleware/auth.js'
import { User, Product, Order, Offer, Review, Notification, Message, Complaint, Category, Payment, Shipment, Wishlist, Cart, AuditLog } from '../models/index.js'
import { notify } from '../utils/notify.js'

const router = express.Router()
const tokenFor = user => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' })
const publicUser = u => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role, location: u.location, deliveryAddress: u.deliveryAddress, preferredCategories: u.preferredCategories, storeName: u.storeName, storeDescription: u.storeDescription, primaryCategory: u.primaryCategory, pickupAddress: u.pickupAddress, sellerStatus: u.sellerStatus, avatar: u.avatar })
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next)

router.get('/health', (req,res) => res.json({ status: 'ok', app: 'ReLoop API' }))

router.post('/auth/register', asyncRoute(async (req,res) => {
  const { name, email, phone, password, role, location, deliveryAddress, preferredCategories, storeName, storeDescription, primaryCategory, pickupAddress } = req.body
  if (!name || !email || !password || !['buyer','seller'].includes(role)) return res.status(400).json({ message: 'Complete all required fields.' })
  if (password.length < 8) return res.status(400).json({ message: 'Password must contain at least 8 characters.' })
  if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'An account with this email already exists.' })
  const user = await User.create({ name, email, phone, password: await bcrypt.hash(password, 12), role, location, deliveryAddress, preferredCategories, storeName, storeDescription, primaryCategory, pickupAddress, sellerStatus: role === 'seller' ? 'pending' : 'not_applicable' })
  res.status(201).json({ message: 'Registration successful. Please log in.', user: publicUser(user) })
}))

router.post('/auth/login', asyncRoute(async (req,res) => {
  const { email, password, role } = req.body
  if (!['buyer','seller','admin'].includes(role)) return res.status(400).json({ message: 'Select a valid login role.' })
  const user = await User.findOne({ email: email?.toLowerCase(), role }).select('+password')
  if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Invalid credentials for the selected role.' })
  if (!user.isActive) return res.status(403).json({ message: 'This account has been suspended.' })
  res.json({ token: tokenFor(user), user: publicUser(user) })
}))
router.get('/auth/me', protect, (req,res) => res.json({ user: publicUser(req.user) }))

router.get('/categories', asyncRoute(async (req,res) => res.json(await Category.find({ active: true }).sort('name'))))
router.get('/products', asyncRoute(async (req,res) => {
  const { q, category, condition, min, max, sort='newest', page=1, limit=12 } = req.query
  const filter = { status: { $in: ['active', 'sold'] } }
  if (category) filter.category = category
  if (condition) filter.condition = condition
  if (min || max) filter.price = { ...(min ? { $gte: Number(min) } : {}), ...(max ? { $lte: Number(max) } : {}) }
  if (q) filter.$text = { $search: q }
  const sortMap = { newest: { createdAt: -1 }, cheapest: { price: 1 }, expensive: { price: -1 }, popular: { views: -1 } }
  const p = Math.max(1, Number(page)), l = Math.min(40, Math.max(1, Number(limit)))
  const [items,total] = await Promise.all([Product.find(filter).populate('seller','name storeName sellerStatus').sort(sortMap[sort] || sortMap.newest).skip((p-1)*l).limit(l), Product.countDocuments(filter)])
  res.json({ items, total, page: p, pages: Math.ceil(total/l) })
}))
router.get('/products/mine', protect, allow('seller'), asyncRoute(async (req,res) => res.json(await Product.find({ seller: req.user._id }).populate('seller','name storeName sellerStatus').sort({ createdAt:-1 }))))
router.get('/reviews/seller/:sellerId', asyncRoute(async (req,res) => { const reviews = await Review.find({ seller:req.params.sellerId }).populate('buyer','name').populate('product','title').sort({ createdAt:-1 }); const avg = reviews.length ? Number((reviews.reduce((s,r)=>s+r.rating,0)/reviews.length).toFixed(1)) : 0; res.json({ reviews, averageRating: avg, totalReviews: reviews.length }) }))
router.get('/products/featured', asyncRoute(async (req,res) => res.json(await Product.find({ status:{ $in:['active','sold'] } }).sort({ views:-1, createdAt:-1 }).limit(8).populate('seller','name storeName sellerStatus'))))
router.get('/products/:id', asyncRoute(async (req,res) => {
  const p = await Product.findById(req.params.id).populate('seller','name storeName sellerStatus location')
  if (!p || !['active','sold'].includes(p.status)) return res.status(404).json({ message:'Product not found.' })
  p.views += 1; await p.save()
  res.json(p)
}))
router.post('/products', protect, allow('seller'), asyncRoute(async (req,res) => {
  const { title, description, category, price, images=[] } = req.body
  if (!title || !description || !category || Number(price) <= 0) return res.status(400).json({ message:'Title, description, category and a valid price are required.' })
  const p = await Product.create({ ...req.body, seller:req.user._id, images, status:'active' })
  res.status(201).json(p)
}))
router.put('/products/:id', protect, allow('seller','admin'), asyncRoute(async (req,res) => {
  const p = await Product.findById(req.params.id)
  if (!p) return res.status(404).json({ message:'Product not found.' })
  if (req.user.role !== 'admin' && String(p.seller) !== String(req.user._id)) return res.status(403).json({ message:'Not your listing.' })
  Object.assign(p, req.body); await p.save(); res.json(p)
}))
router.delete('/products/:id', protect, allow('seller','admin'), asyncRoute(async (req,res) => {
  const p = await Product.findById(req.params.id)
  if (!p) return res.status(404).json({ message:'Product not found.' })
  if (req.user.role !== 'admin' && String(p.seller) !== String(req.user._id)) return res.status(403).json({ message:'Not your listing.' })
  p.status = 'inactive'; await p.save(); res.json({ message:'Listing deactivated.' })
}))

router.get('/cart', protect, allow('buyer'), asyncRoute(async (req,res) => {
  const cart = await Cart.findOne({ user:req.user._id }).populate({ path:'items.product', populate:{ path:'seller', select:'name storeName' } })
  res.json(cart || { items:[] })
}))
router.post('/cart', protect, allow('buyer'), asyncRoute(async (req,res) => {
  const { productId } = req.body
  const p = await Product.findOne({ _id:productId, status:'active', stock:{$gt:0} })
  if (!p) return res.status(404).json({ message:'Product unavailable.' })
  let cart = await Cart.findOne({ user:req.user._id }) || await Cart.create({ user:req.user._id, items:[] })
  if (!cart.items.some(i => String(i.product) === String(productId))) cart.items.push({ product:productId, quantity:1 })
  await cart.save(); res.json(await cart.populate('items.product'))
}))
router.delete('/cart/:productId', protect, allow('buyer'), asyncRoute(async (req,res) => {
  const cart = await Cart.findOne({ user:req.user._id })
  if (cart) { cart.items = cart.items.filter(i => String(i.product) !== req.params.productId); await cart.save() }
  res.json({ message:'Removed from cart.' })
}))
router.get('/wishlist', protect, allow('buyer'), asyncRoute(async (req,res) => {
  const w = await Wishlist.findOne({ user:req.user._id }).populate('products')
  res.json(w?.products || [])
}))
router.post('/wishlist/:productId', protect, allow('buyer'), asyncRoute(async (req,res) => {
  let w = await Wishlist.findOne({ user:req.user._id }) || await Wishlist.create({ user:req.user._id, products:[] })
  const exists = w.products.some(x => String(x) === req.params.productId)
  w.products = exists ? w.products.filter(x => String(x) !== req.params.productId) : [...w.products, req.params.productId]
  await w.save(); res.json({ saved:!exists })
}))

router.post('/orders/checkout', protect, allow('buyer'), asyncRoute(async (req,res) => {
  const { address, productIds, paymentMode='demo' } = req.body
  if (!address?.line1 || !address?.city || !address?.postalCode || !address?.phone) return res.status(400).json({ message:'Complete delivery address is required.' })
  const ids = productIds?.length ? productIds : (await Cart.findOne({ user:req.user._id }))?.items.map(i=>i.product) || []
  if (!ids.length) return res.status(400).json({ message:'Your cart is empty.' })
  const products = await Product.find({ _id:{ $in:ids }, status:'active', stock:{$gt:0} })
  if (products.length !== ids.length) return res.status(409).json({ message:'One or more products are no longer available. Refresh your cart.' })
  // Check if this buyer has an accepted or countered offer for any of these products
  // Original product.price is NEVER modified; only this customer's order price changes.
  const myOffers = await Offer.find({
    buyer: req.user._id,
    product: { $in: ids },
    status: { $in: ['accepted', 'countered'] }
  }).sort({ updatedAt: -1 })
  const agreedPriceMap = new Map()
  for (const off of myOffers) {
    const pid = String(off.product)
    if (!agreedPriceMap.has(pid)) {
      agreedPriceMap.set(pid, off.status === 'countered' && off.counterAmount ? off.counterAmount : off.amount)
    }
  }
  const orderItems = products.map(p => ({
    product: p._id,
    seller: p.seller,
    title: p.title,
    image: p.images[0],
    price: agreedPriceMap.has(String(p._id)) ? agreedPriceMap.get(String(p._id)) : p.price,
    quantity: 1
  }))
  const subtotal = orderItems.reduce((s, i) => s + i.price, 0), deliveryFee = orderItems.length ? 79 : 0
  const order = await Order.create({ buyer:req.user._id, items:orderItems, subtotal, deliveryFee, total:subtotal+deliveryFee, address, paymentStatus:'cod', paymentMode:'cod', status:'placed' })
  // Stock is subtracted when the order is marked as delivered.
  await Payment.create({ order:order._id, buyer:req.user._id, amount:order.total, status:'cod', provider:'cod', reference:`COD-${Date.now()}` })
  await Shipment.create({ order:order._id, provider:'ReLoop Demo Logistics', trackingNumber:`RL${Date.now().toString().slice(-9)}`, status:'Order Placed', events:[{ status:'Order Placed', note:'Order received by ReLoop.', at:new Date() }] })
  for (const sellerId of new Set(products.map(p=>String(p.seller)))) await notify(sellerId,'New order','A buyer has placed an order for your listing.','order','/seller/orders')
  await Cart.findOneAndUpdate({ user:req.user._id }, { $pull:{ items:{ product:{ $in:ids } } } })
  res.status(201).json({ order, message:'Order placed successfully with Cash on Delivery (COD).' })
}))
router.get('/orders', protect, asyncRoute(async (req,res) => {
  const filter = req.user.role === 'admin' ? {} : req.user.role === 'buyer' ? { buyer:req.user._id } : { 'items.seller':req.user._id }
  const orders = await Order.find(filter).populate('buyer','name email phone').populate('items.seller','name storeName').sort({ createdAt:-1 })
  if (req.user.role === 'seller') {
    const filtered = orders.map(o => {
      const obj = o.toObject()
      obj.items = obj.items.filter(i => String(i.seller?._id || i.seller) === String(req.user._id))
      obj.sellerSubtotal = obj.items.reduce((s, i) => s + (i.price * (i.quantity || 1)), 0)
      return obj
    }).filter(o => o.items.length > 0)
    return res.json(filtered)
  }
  res.json(orders)
}))
router.get('/orders/:id', protect, asyncRoute(async (req,res) => {
  const o = await Order.findById(req.params.id).populate('buyer','name email')
  if (!o) return res.status(404).json({ message:'Order not found.' })
  const allowed = req.user.role==='admin' || String(o.buyer._id)===String(req.user._id) || o.items.some(i=>String(i.seller)===String(req.user._id))
  if (!allowed) return res.status(403).json({ message:'Not authorized.' })
  res.json(o)
}))
router.patch('/orders/:id/status', protect, allow('seller','admin'), asyncRoute(async (req,res) => {
  const { status, trackingNumber } = req.body
  const allowed = ['confirmed','processing','shipped','in_transit','out_for_delivery','delivered','cancelled','failed_delivery']
  if (!allowed.includes(status)) return res.status(400).json({ message:'Invalid status.' })
  const o = await Order.findById(req.params.id)
  if (!o) return res.status(404).json({ message:'Order not found.' })
  if (req.user.role==='seller' && !o.items.some(i=>String(i.seller)===String(req.user._id))) return res.status(403).json({ message:'Not authorized.' })
  const prevStatus = o.status
  o.status=status; if (trackingNumber) o.trackingNumber=trackingNumber; await o.save()
  if (status === 'delivered' && prevStatus !== 'delivered') {
    for (const item of o.items) {
      const prod = await Product.findById(item.product)
      if (!prod) continue
      const qty = Math.max(1, Number(item.quantity) || 1)
      prod.stock = Math.max(0, (prod.stock || 0) - qty)
      if (prod.stock === 0) prod.status = 'sold'
      await prod.save()
    }
  }
  const labels = { confirmed:'Order Confirmed', processing:'Processing', shipped:'Shipped', in_transit:'In Transit', out_for_delivery:'Out for Delivery', delivered:'Delivered', cancelled:'Cancelled', failed_delivery:'Delivery Failed' }
  let shipment = await Shipment.findOne({ order:o._id }) || await Shipment.create({ order:o._id, trackingNumber:o.trackingNumber })
  shipment.status=labels[status]; if (trackingNumber) shipment.trackingNumber=trackingNumber
  shipment.events.push({ status:shipment.status, note:'Shipment status updated.', at:new Date() }); await shipment.save()
  await notify(o.buyer,'Order update',`Your order is now: ${labels[status]}.`,'order',`/buyer/orders/${o._id}`)
  res.json(o)
}))
router.get('/shipments/:orderId', protect, asyncRoute(async (req,res) => {
  const o = await Order.findById(req.params.orderId)
  if (!o) return res.status(404).json({ message:'Order not found.' })
  if (req.user.role!=='admin' && String(o.buyer)!==String(req.user._id) && !o.items.some(i=>String(i.seller)===String(req.user._id))) return res.status(403).json({ message:'Not authorized.' })
  res.json(await Shipment.findOne({ order:o._id }))
}))

router.post('/offers', protect, allow('buyer'), asyncRoute(async (req,res) => {
  const p = await Product.findOne({ _id:req.body.productId, status:'active', stock:{$gt:0} })
  if (!p) return res.status(404).json({ message:'Product unavailable.' })
  if (String(p.seller)===String(req.user._id)) return res.status(400).json({ message:'You cannot make an offer on your own listing.' })
  const offer = await Offer.create({ product:p._id, buyer:req.user._id, seller:p.seller, amount:Number(req.body.amount), message:req.body.message, expiresAt:new Date(Date.now()+48*60*60*1000) })
  await notify(p.seller,'New price offer',`A buyer offered ₹${offer.amount} for ${p.title}.`,'offer',`/seller/offers?offerId=${offer._id}`)
  res.status(201).json(offer)
}))
router.get('/offers', protect, asyncRoute(async (req,res) => {
  const filter = req.user.role==='admin' ? {} : req.user.role==='buyer' ? { buyer:req.user._id } : { seller:req.user._id }
  res.json(await Offer.find(filter).populate('product','title price images').populate('buyer seller','name').sort({ createdAt:-1 }))
}))
router.patch('/offers/:id', protect, allow('seller'), asyncRoute(async (req,res) => {
  const o = await Offer.findById(req.params.id).populate('product','title price')
  if (!o || String(o.seller)!==String(req.user._id)) return res.status(404).json({ message:'Offer not found.' })
  const { action, counterAmount } = req.body
  let title = 'Offer update'
  let msg = ''
  if (action==='accept') {
    o.status='accepted'
    title = 'Offer Accepted!'
    msg = `Your offer of ₹${o.amount} for ${o.product?.title || 'the item'} was accepted! You can now order it at ₹${o.amount}, add to cart, or save to wishlist.`
  } else if (action==='reject') {
    o.status='rejected'
    title = 'Offer Rejected'
    msg = `Your offer of ₹${o.amount} for ${o.product?.title || 'the item'} was rejected by the seller.`
  } else if (action==='counter' && Number(counterAmount)>0) {
    o.status='countered'
    o.counterAmount=Number(counterAmount)
    title = 'Counter Offer Received'
    msg = `Seller countered your offer for ${o.product?.title || 'the item'} at ₹${o.counterAmount}. You can accept it, order now at ₹${o.counterAmount}, add to cart, or wishlist.`
  } else {
    return res.status(400).json({ message:'Invalid offer action.' })
  }
  await o.save()
  // Update seller's notification for this offer so its status changes from Accept/Reject buttons to Accepted/Rejected/Countered
  await Notification.updateMany(
    { user: req.user._id, link: `/seller/offers?offerId=${o._id}` },
    { $set: { type: `offer_${o.status}`, title: `Offer ${o.status}` } }
  )
  await notify(o.buyer, title, msg, `offer_${o.status}`, (o.status === 'accepted' || o.status === 'countered') && o.product?._id ? `/checkout?product=${o.product._id}` : '/buyer/offers')
  res.json(o)
}))

router.post('/reviews', protect, allow('buyer'), asyncRoute(async (req,res) => {
  const { orderId, productId, rating, comment } = req.body
  const o = await Order.findOne({ _id:orderId, buyer:req.user._id, status:'delivered' })
  if (!o || !o.items.some(i=>String(i.product)===String(productId))) return res.status(400).json({ message:'A delivered purchase is required to review this product.' })
  const item = o.items.find(i=>String(i.product)===String(productId))
  const review = await Review.create({ order:orderId, product:productId, buyer:req.user._id, seller:item.seller, rating, comment })
  res.status(201).json(review)
}))
router.get('/reviews/product/:id', asyncRoute(async (req,res) => res.json(await Review.find({ product:req.params.id }).populate('buyer','name').sort({ createdAt:-1 }))))

router.get('/notifications', protect, asyncRoute(async (req,res) => res.json(await Notification.find({ user:req.user._id }).sort({ createdAt:-1 }).limit(50))))
router.get('/notifications/unread-count', protect, asyncRoute(async (req,res) => {
  const count = await Notification.countDocuments({ user: req.user._id, read: false })
  const offersCount = req.user.role === 'seller'
    ? await Offer.countDocuments({ seller: req.user._id, status: 'pending' })
    : req.user.role === 'buyer'
      ? await Notification.countDocuments({ user: req.user._id, read: false, type: { $in: ['offer_accepted', 'offer_rejected', 'offer_countered'] } })
      : 0
  res.json({ count, offersCount })
}))
router.patch('/notifications/read-all', protect, asyncRoute(async (req,res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true })
  res.json({ message: 'All notifications marked as read.' })
}))
router.patch('/notifications/:id/read', protect, asyncRoute(async (req,res) => {
  await Notification.updateOne({ _id:req.params.id, user:req.user._id }, { read:true }); res.json({ message:'Marked as read.' })
}))
router.post('/messages', protect, asyncRoute(async (req,res) => {
  const { recipientId, productId, body } = req.body
  const recipient = await User.findById(recipientId)
  if (!recipient || recipient.role==='admin') return res.status(404).json({ message:'Recipient not found.' })
  const conversationKey = [String(req.user._id),String(recipientId)].sort().join(':')
  const m = await Message.create({ conversationKey, sender:req.user._id, recipient:recipientId, product:productId, body })
  await notify(recipientId,'New message',`You have a new message from ${req.user.name}.`,'message','/messages')
  res.status(201).json(m)
}))
router.get('/messages', protect, asyncRoute(async (req,res) => {
  const messages = await Message.find({ $or:[{ sender:req.user._id },{ recipient:req.user._id }] }).populate('sender recipient','name').sort({ createdAt:1 })
  res.json(messages)
}))
router.post('/complaints', protect, asyncRoute(async (req,res) => {
  const c = await Complaint.create({ reporter:req.user._id, ...req.body })
  const admins = await User.find({ role:'admin', isActive:true }).select('_id')
  for (const a of admins) await notify(a._id,'New marketplace report','A new report requires review.','warning','/admin/complaints')
  res.status(201).json(c)
}))
router.get('/complaints', protect, asyncRoute(async (req,res) => {
  const filter = req.user.role==='admin' ? {} : { reporter:req.user._id }
  res.json(await Complaint.find(filter).populate('reporter','name email').sort({ createdAt:-1 }))
}))

router.post('/smart/listing-assist', protect, allow('seller'), asyncRoute(async (req,res) => {
  const { name, brand, category, condition, details } = req.body
  const title = [brand,name].filter(Boolean).join(' ') || 'Pre-owned item'
  const description = `${title} in ${condition || 'Good'} condition. ${details || 'Carefully used and ready for a new owner.'} Please review the photos and specifications before purchasing.`
  const tags = [name,brand,category,condition].filter(Boolean).map(x=>String(x).toLowerCase())
  res.json({ title, description, tags, note:"Generated with ReLoop local listing assistant. Review and edit before publishing." })
}))
router.post('/smart/price', protect, allow('seller'), asyncRoute(async (req,res) => {
  const { category, condition, originalPrice, ageMonths=12 } = req.body
  const factors = { 'Like New':0.75, Excellent:0.65, Good:0.52, Fair:0.38 }
  const base = Number(originalPrice)||0
  const ageFactor = Math.max(0.55, 1-Math.max(0,Number(ageMonths))/120)
  const suggested = Math.max(1, Math.round(base*(factors[condition]||0.52)*ageFactor))
  const comparable = await Product.find({ category, status:'active', price:{$gt:0} }).select('price').limit(30)
  const avg = comparable.length ? comparable.reduce((s,p)=>s+p.price,0)/comparable.length : suggested
  const blended = Math.round(suggested*0.7+avg*0.3)
  res.json({ suggestedPrice:blended, minPrice:Math.round(blended*.9), maxPrice:Math.round(blended*1.12), explanation:comparable.length ? 'Estimate blends condition/age depreciation with current ReLoop listings in this category.' : 'Estimate uses condition and age because there are not enough comparable listings yet.', sampleSize:comparable.length })
}))
router.get('/smart/recommendations', protect, asyncRoute(async (req,res) => {
  const mine = await Order.find({ buyer:req.user._id }).select('items.product')
  const ids = mine.flatMap(o=>o.items.map(i=>i.product))
  const products = await Product.find({ status:'active', stock:{$gt:0}, _id:{$nin:ids} }).sort({ views:-1, createdAt:-1 }).limit(8).populate('seller','name storeName sellerStatus')
  res.json(products)
}))

router.get('/seller/summary', protect, allow('seller'), asyncRoute(async (req,res) => {
  const products = await Product.find({ seller:req.user._id })
  const orders = await Order.find({ 'items.seller':req.user._id })
  const revenue = orders.filter(o=>o.status!=='cancelled').reduce((s,o)=>s+o.items.filter(i=>String(i.seller)===String(req.user._id)).reduce((a,i)=>a+i.price*i.quantity,0),0)
  res.json({ totalProducts:products.length, activeProducts:products.filter(p=>p.status==='active').length, soldProducts:products.filter(p=>p.status==='sold').length, orders:orders.length, revenue })
}))
router.get('/admin/summary', protect, allow('admin'), asyncRoute(async (req,res) => {
  const [users,buyers,sellers,products,orders,complaints] = await Promise.all([User.countDocuments(),User.countDocuments({role:'buyer'}),User.countDocuments({role:'seller'}),Product.countDocuments(),Order.countDocuments(),Complaint.countDocuments({status:'open'})])
  const paid = await Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }])
  res.json({ users,buyers,sellers,products,orders,openComplaints:complaints,grossValue:paid[0]?.total||0 })
}))
router.get('/admin/users', protect, allow('admin'), asyncRoute(async (req,res) => res.json(await User.find().select('-password').sort({createdAt:-1}))))
router.patch('/admin/users/:id', protect, allow('admin'), asyncRoute(async (req,res) => {
  const { isActive, sellerStatus } = req.body
  const u = await User.findById(req.params.id)
  if (!u || u.role==='admin') return res.status(404).json({ message:'User not found.' })
  if (typeof isActive==='boolean') u.isActive=isActive
  if (['verified','rejected','pending'].includes(sellerStatus)) u.sellerStatus=sellerStatus
  await u.save(); await AuditLog.create({ admin:req.user._id, action:'USER_UPDATE', targetType:'User', targetId:String(u._id), details:JSON.stringify(req.body) })
  await notify(u._id,'Account update','Your account status has been updated by ReLoop administration.','info')
  res.json(publicUser(u))
}))
router.get('/admin/products', protect, allow('admin'), asyncRoute(async (req,res) => res.json(await Product.find().populate('seller','name storeName email sellerStatus').sort({createdAt:-1}))))
router.patch('/admin/products/:id', protect, allow('admin'), asyncRoute(async (req,res) => {
  const p = await Product.findByIdAndUpdate(req.params.id,{ status:req.body.status },{new:true})
  if (!p) return res.status(404).json({message:'Product not found.'})
  await AuditLog.create({ admin:req.user._id, action:'PRODUCT_MODERATION', targetType:'Product', targetId:String(p._id), details:req.body.status })
  res.json(p)
}))
router.patch('/admin/complaints/:id', protect, allow('admin'), asyncRoute(async (req,res) => {
  const { status, adminNote } = req.body
  const allowed = ['open','investigating','resolved','dismissed']
  if (!allowed.includes(status)) return res.status(400).json({ message:'Invalid complaint status.' })
  const c = await Complaint.findByIdAndUpdate(req.params.id,{ status, adminNote },{ new:true })
  if (!c) return res.status(404).json({ message:'Complaint not found.' })
  await AuditLog.create({ admin:req.user._id, action:'COMPLAINT_UPDATE', targetType:'Complaint', targetId:String(c._id), details:status })
  return res.json(c)
}))
router.get('/admin/audit', protect, allow('admin'), asyncRoute(async (req,res) => res.json(await AuditLog.find().populate('admin','name').sort({createdAt:-1}).limit(100))))
router.post('/admin/categories', protect, allow('admin'), asyncRoute(async (req,res) => res.status(201).json(await Category.create(req.body))))
router.patch('/admin/categories/:id', protect, allow('admin'), asyncRoute(async (req,res) => res.json(await Category.findByIdAndUpdate(req.params.id,req.body,{new:true}))))



router.get('/smart/pincode/:pin', asyncRoute(async (req, res) => {
  const pin = String(req.params.pin || '').replace(/\D/g, '').slice(0, 6)
  if (pin.length !== 6) return res.status(400).json({ message: 'Enter a valid 6-digit PIN code.' })

  // Complete Indian 2-digit & 3-digit PIN prefix fallback map (including ALL of Bihar 800-855)
  const local3 = {
    '560': { city: 'Bengaluru', state: 'Karnataka' },
    '561': { city: 'Bengaluru Rural', state: 'Karnataka' },
    '562': { city: 'Ramanagara', state: 'Karnataka' },
    '570': { city: 'Mysuru', state: 'Karnataka' },
    '571': { city: 'Mysuru / Mandya', state: 'Karnataka' },
    '575': { city: 'Mangaluru', state: 'Karnataka' },
    '580': { city: 'Hubballi-Dharwad', state: 'Karnataka' },
    '590': { city: 'Belagavi', state: 'Karnataka' },
    '800': { city: 'Patna', state: 'Bihar' },
    '801': { city: 'Patna / Danapur', state: 'Bihar' },
    '802': { city: 'Bhojpur / Arrah', state: 'Bihar' },
    '803': { city: 'Nalanda / Bihar Sharif', state: 'Bihar' },
    '804': { city: 'Jehanabad', state: 'Bihar' },
    '805': { city: 'Nawada', state: 'Bihar' },
    '811': { city: 'Munger', state: 'Bihar' },
    '812': { city: 'Bhagalpur', state: 'Bihar' },
    '813': { city: 'Bhagalpur / Banka', state: 'Bihar' },
    '814': { city: 'Dumka', state: 'Jharkhand' },
    '815': { city: 'Giridih', state: 'Jharkhand' },
    '816': { city: 'Sahibganj', state: 'Jharkhand' },
    '821': { city: 'Rohtas / Sasaram', state: 'Bihar' },
    '822': { city: 'Palamu / Daltonganj', state: 'Jharkhand' },
    '823': { city: 'Gaya', state: 'Bihar' },
    '824': { city: 'Aurangabad', state: 'Bihar' },
    '825': { city: 'Hazaribagh', state: 'Jharkhand' },
    '826': { city: 'Dhanbad', state: 'Jharkhand' },
    '827': { city: 'Bokaro', state: 'Jharkhand' },
    '828': { city: 'Dhanbad / Jharia', state: 'Jharkhand' },
    '829': { city: 'Ramgarh', state: 'Jharkhand' },
    '831': { city: 'Jamshedpur', state: 'Jharkhand' },
    '834': { city: 'Ranchi', state: 'Jharkhand' },
    '841': { city: 'Saran / Chhapra', state: 'Bihar' },
    '842': { city: 'Muzaffarpur', state: 'Bihar' },
    '843': { city: 'Sitamarhi / Muzaffarpur', state: 'Bihar' },
    '844': { city: 'Vaishali / Hajipur', state: 'Bihar' },
    '845': { city: 'Motihari / West Champaran', state: 'Bihar' },
    '846': { city: 'Darbhanga', state: 'Bihar' },
    '847': { city: 'Madhubani / Darbhanga', state: 'Bihar' },
    '848': { city: 'Samastipur', state: 'Bihar' },
    '851': { city: 'Begusarai', state: 'Bihar' },
    '852': { city: 'Saharsa / Madhepura', state: 'Bihar' },
    '853': { city: 'Khagaria', state: 'Bihar' },
    '854': { city: 'Purnia / Katihar', state: 'Bihar' },
    '855': { city: 'Kishanganj', state: 'Bihar' },
    '400': { city: 'Mumbai', state: 'Maharashtra' },
    '411': { city: 'Pune', state: 'Maharashtra' },
    '440': { city: 'Nagpur', state: 'Maharashtra' },
    '110': { city: 'New Delhi', state: 'Delhi' },
    '500': { city: 'Hyderabad', state: 'Telangana' },
    '600': { city: 'Chennai', state: 'Tamil Nadu' },
    '641': { city: 'Coimbatore', state: 'Tamil Nadu' },
    '682': { city: 'Kochi', state: 'Kerala' },
    '695': { city: 'Thiruvananthapuram', state: 'Kerala' },
    '700': { city: 'Kolkata', state: 'West Bengal' },
    '380': { city: 'Ahmedabad', state: 'Gujarat' },
    '395': { city: 'Surat', state: 'Gujarat' },
    '302': { city: 'Jaipur', state: 'Rajasthan' },
    '226': { city: 'Lucknow', state: 'Uttar Pradesh' },
    '160': { city: 'Chandigarh', state: 'Chandigarh' },
    '462': { city: 'Bhopal', state: 'Madhya Pradesh' },
    '452': { city: 'Indore', state: 'Madhya Pradesh' },
    '751': { city: 'Bhubaneswar', state: 'Odisha' },
    '781': { city: 'Guwahati', state: 'Assam' },
  }

  // 2-digit fallback so any valid Indian postal circle still resolves state
  const local2 = {
    '11': 'Delhi', '12': 'Haryana', '13': 'Haryana', '14': 'Punjab', '15': 'Punjab', '16': 'Chandigarh',
    '17': 'Himachal Pradesh', '18': 'Jammu & Kashmir', '19': 'Jammu & Kashmir',
    '20': 'Uttar Pradesh', '21': 'Uttar Pradesh', '22': 'Uttar Pradesh', '23': 'Uttar Pradesh',
    '24': 'Uttarakhand', '25': 'Uttar Pradesh', '26': 'Uttar Pradesh', '27': 'Uttar Pradesh', '28': 'Uttar Pradesh',
    '30': 'Rajasthan', '31': 'Rajasthan', '32': 'Rajasthan', '33': 'Rajasthan', '34': 'Rajasthan',
    '36': 'Gujarat', '37': 'Gujarat', '38': 'Gujarat', '39': 'Gujarat',
    '40': 'Maharashtra', '41': 'Maharashtra', '42': 'Maharashtra', '43': 'Maharashtra', '44': 'Maharashtra',
    '45': 'Madhya Pradesh', '46': 'Madhya Pradesh', '47': 'Madhya Pradesh', '48': 'Madhya Pradesh', '49': 'Chhattisgarh',
    '50': 'Telangana', '51': 'Andhra Pradesh', '52': 'Andhra Pradesh', '53': 'Andhra Pradesh',
    '56': 'Karnataka', '57': 'Karnataka', '58': 'Karnataka', '59': 'Karnataka',
    '60': 'Tamil Nadu', '61': 'Tamil Nadu', '62': 'Tamil Nadu', '63': 'Tamil Nadu', '64': 'Tamil Nadu',
    '67': 'Kerala', '68': 'Kerala', '69': 'Kerala',
    '70': 'West Bengal', '71': 'West Bengal', '72': 'West Bengal', '73': 'West Bengal', '74': 'West Bengal',
    '75': 'Odisha', '76': 'Odisha', '77': 'Odisha', '78': 'Assam', '79': 'North East',
    '80': 'Bihar', '81': 'Bihar', '82': 'Bihar', '83': 'Jharkhand', '84': 'Bihar', '85': 'Bihar',
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6000)
    const r = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { signal: controller.signal })
    clearTimeout(timer)
    if (r.ok) {
      const json = await r.json()
      const office = json?.[0]?.PostOffice?.[0]
      if (office) {
        return res.json({
          pin,
          city: office.District || office.Block || office.Name,
          state: office.State,
          area: office.Name || '',
          source: 'live',
        })
      }
    }
  } catch {
    // Fall through to local prefix maps
  }

  const p3 = pin.slice(0, 3)
  if (local3[p3]) {
    return res.json({ pin, city: local3[p3].city, state: local3[p3].state, area: '', source: 'local' })
  }
  const p2 = pin.slice(0, 2)
  if (local2[p2]) {
    return res.json({ pin, city: '', state: local2[p2], area: '', source: 'local-state' })
  }
  return res.json({ pin, city: '', state: '', area: '', source: 'manual', message: 'Enter your city & state manually for this PIN code.' })
}))

router.post('/smart/support', asyncRoute(async (req, res) => {
  const q = String(req.body?.message || '').toLowerCase().trim()
  const role = req.body?.role === 'seller' ? 'seller' : 'buyer'

  if (!q) {
    return res.json({
      reply: role === 'seller'
        ? 'Hi! I am your ReLoop Seller AI Assistant. Ask me about pricing, live stock updates, order fulfillment, camera uploads, or seller verification.'
        : 'Hi! I am your ReLoop Buyer AI Assistant. Ask me about tracking orders, COD payments, making offers, stock alerts, or raising a complaint.'
    })
  }

  let reply = ''
  let suggestComplaint = false

  if (role === 'seller') {
    reply = "Here is what I can help you with as a Seller:\n• Pricing & ReLoop AI price suggestions\n• Updating order status (shipped / delivered)\n• How stock auto-deducts on delivery\n• Uploading images or using live camera capture\n• Getting verified by ReLoop Admin"
    if (/price|suggest|cost|value|how much/.test(q)) {
      reply = "Use the **Suggest price** button in **Add product**. It estimates a fair second-hand price using item condition, age depreciation, and comparable ReLoop listings in the same category."
    } else if (/stock|inventory|out of stock|deduct|subtract/.test(q)) {
      reply = "Your stock stays intact when a buyer places an order. The moment you mark an order as **delivered** in your Orders tab, ReLoop automatically subtracts the quantity and marks the item **Out of Stock** if it hits 0."
    } else if (/photo|image|camera|upload|pic/.test(q)) {
      reply = "On the **Add product** page, you can **Upload from device**, **Take live photo** (via your webcam/phone camera), or paste an image URL. Clear photos help items sell faster."
    } else if (/verify|verified|badge|pending/.test(q)) {
      reply = "New seller accounts start as **pending**. Once a ReLoop Admin verifies your account in the Users panel, your store displays a green **✓ Verified** badge on every listing."
    } else if (/order|ship|deliver|fulfill|cod/.test(q)) {
      reply = "Your **Orders** tab only shows items from your own store. Update statuses step-by-step (*placed -> confirmed -> processing -> shipped -> in_transit -> out_for_delivery -> delivered*). Payments are collected as **Cash on Delivery (COD)**."
    } else if (/complaint|dispute|buyer|issue|problem|fraud/.test(q)) {
      reply = "If you have an issue with a buyer or order, please submit details in the **Raise a Complaint** form on the right so the Admin team can review it."
      suggestComplaint = true
    } else if (/hello|hi|hey/.test(q)) {
      reply = "Hello! Ready to manage your store? Ask me about pricing, stock auto-deduction, seller verification, or order fulfillment."
    }
  } else {
    reply = "Here is what I can help you with as a Buyer:\n• Tracking your orders & delivery status\n• Cash on Delivery (COD) payments\n• Making price offers to sellers\n• Wishlist & Stock / Out of Stock items\n• Pan-India PIN code auto-fill\n• Raising a complaint with Admin"
    if (/complaint|scam|fraud|fake|broken|damaged|missing|issue|problem|dispute|wrong item/.test(q)) {
      reply = "I'm sorry you ran into an issue! Please describe the order/product and reason in the **Raise a Complaint** form on the right and click **Submit Complaint** to send it to the ReLoop Admin team."
      suggestComplaint = true
    } else if (/refund|return|cancel|replace/.test(q)) {
      reply = "Since ReLoop uses **Cash on Delivery (COD)**, you can cancel before an order is shipped or refuse delivery if the item does not match the listing. For delivered items with issues, raise a complaint on the right."
      suggestComplaint = true
    } else if (/cod|cash|payment|pay|money|upi|card/.test(q)) {
      reply = "ReLoop supports **Cash on Delivery (COD)**. You only pay in cash when your pre-loved item arrives at your doorstep—no online card or UPI charge is taken at checkout."
    } else if (/track|where is|order|delivery|deliver|shipping|ship/.test(q)) {
      reply = "Open **My orders** in your sidebar to follow your order from *placed* to *delivered*. When marked *delivered*, the item's stock count is automatically updated."
    } else if (/offer|negotiate|discount|bargain|better price/.test(q)) {
      reply = "On any product page, enter your offer in the **Want a better price?** box and click **Make offer**. The seller can accept, reject, or counter your offer—check your **Offers** tab for updates."
    } else if (/stock|out of stock|available|quantity/.test(q)) {
      reply = "Every product card displays live stock availability (e.g., *5 in stock*). When stock hits **0**, it shows a red **Out of Stock** badge and disables checkout."
    } else if (/pin|pincode|city|state|address/.test(q)) {
      reply = "At Checkout, enter any 6-digit Indian PIN code (like **560001** for Bengaluru or **842001** for Muzaffarpur, Bihar). ReLoop auto-fills your City & State without blocking checkout."
    } else if (/hello|hi|hey/.test(q)) {
      reply = "Hello! I'm your ReLoop Buyer Assistant. Ask me about tracking orders, COD, price offers, wishlist, or raising a complaint."
    }
  }

  return res.json({ reply, suggestComplaint })
}))

router.get('/smart/eco-impact', asyncRoute(async (req, res) => {
  const [totalProducts, soldOrders] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments({ status: { $ne: 'cancelled' } }),
  ])
  const co2SavedKg = Number((soldOrders * 14.5 + totalProducts * 2.2).toFixed(1))
  const wasteDivertedKg = Number((soldOrders * 3.8 + totalProducts * 0.6).toFixed(1))
  const moneySavedINR = soldOrders * 4250
  res.json({ co2SavedKg, wasteDivertedKg, moneySavedINR, ordersCompleted: soldOrders, activeListings: totalProducts })
}))

router.get('/admin/export-orders', protect, allow('admin'), asyncRoute(async (req, res) => {
  const orders = await Order.find().populate('buyer', 'name email').sort({ createdAt: -1 })
  const header = 'OrderID,Buyer,Email,Total,Payment,Status,Date\n'
  const rows = orders.map(o =>
    `${o._id},${(o.buyer?.name || '').replace(/,/g, ' ')},${o.buyer?.email || ''},${o.total},${o.paymentMode || 'cod'},${o.status},${new Date(o.createdAt).toISOString().slice(0, 10)}`
  ).join('\n')
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="reloop-orders.csv"')
  res.send(header + rows)
}))

export default router
