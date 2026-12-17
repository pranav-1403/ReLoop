import mongoose from 'mongoose'

const { Schema, model } = mongoose
const opts = { timestamps: true }

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], required: true },
  phone: String, location: String, deliveryAddress: String,
  preferredCategories: [String],
  storeName: String, storeDescription: String, primaryCategory: String, pickupAddress: String, avatar: String,
  sellerStatus: { type: String, enum: ['not_applicable', 'pending', 'verified', 'rejected'], default: 'not_applicable' },
  isActive: { type: Boolean, default: true },
  addresses: [{ label: String, fullName: String, phone: String, line1: String, line2: String, city: String, state: String, postalCode: String, country: { type: String, default: 'India' }, isDefault: Boolean }]
}, opts)

const productSchema = new Schema({
  seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  category: { type: String, required: true },
  brand: String, condition: { type: String, enum: ['Like New', 'Excellent', 'Good', 'Fair'], default: 'Good' },
  originalPrice: Number, price: { type: Number, required: true, min: 1 },
  images: [String], specifications: { type: Map, of: String },
  location: String, status: { type: String, enum: ['active', 'sold', 'inactive', 'flagged', 'removed'], default: 'active' },
  stock: { type: Number, default: 1, min: 0 }, views: { type: Number, default: 0 },
  tags: [String], aiGenerated: { type: Boolean, default: false }, reportCount: { type: Number, default: 0 }
}, opts)
productSchema.index({ title: 'text', description: 'text', brand: 'text', tags: 'text' })

const orderSchema = new Schema({
  buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{ product: { type: Schema.Types.ObjectId, ref: 'Product' }, seller: { type: Schema.Types.ObjectId, ref: 'User' }, title: String, image: String, price: Number, quantity: Number }],
  subtotal: Number, deliveryFee: Number, total: Number,
  paymentStatus: { type: String, enum: ['cod', 'pending', 'paid', 'failed', 'refunded'], default: 'cod' },
  paymentMode: { type: String, default: 'cod' },
  status: { type: String, enum: ['placed', 'confirmed', 'processing', 'shipped', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled', 'failed_delivery', 'return_requested', 'returned'], default: 'placed' },
  address: { fullName: String, phone: String, line1: String, line2: String, city: String, state: String, postalCode: String, country: String },
  trackingNumber: String, notes: String
}, opts)

const offerSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true }, counterAmount: Number,
  message: String, status: { type: String, enum: ['pending', 'accepted', 'rejected', 'countered', 'expired'], default: 'pending' },
  expiresAt: Date
}, opts)

const reviewSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  seller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: String
}, opts)
reviewSchema.index({ order: 1, buyer: 1 }, { unique: true })

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: String, message: String, type: { type: String, default: 'info' }, read: { type: Boolean, default: false }, link: String
}, opts)

const messageSchema = new Schema({
  conversationKey: { type: String, required: true, index: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: Schema.Types.ObjectId, ref: 'Product' },
  body: { type: String, required: true, maxlength: 3000 }, read: { type: Boolean, default: false }
}, opts)

const complaintSchema = new Schema({
  reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['product', 'user', 'order'], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true },
  reason: String, description: String,
  status: { type: String, enum: ['open', 'investigating', 'resolved', 'dismissed'], default: 'open' },
  adminNote: String
}, opts)

const categorySchema = new Schema({ name: { type: String, unique: true }, description: String, active: { type: Boolean, default: true } }, opts)
const paymentSchema = new Schema({ order: { type: Schema.Types.ObjectId, ref: 'Order' }, buyer: { type: Schema.Types.ObjectId, ref: 'User' }, amount: Number, status: String, provider: { type: String, default: 'demo' }, reference: String }, opts)
const shipmentSchema = new Schema({ order: { type: Schema.Types.ObjectId, ref: 'Order', unique: true }, provider: String, trackingNumber: String, status: String, events: [{ status: String, note: String, at: Date }] }, opts)
const wishlistSchema = new Schema({ user: { type: Schema.Types.ObjectId, ref: 'User', unique: true }, products: [{ type: Schema.Types.ObjectId, ref: 'Product' }] }, opts)
const cartSchema = new Schema({ user: { type: Schema.Types.ObjectId, ref: 'User', unique: true }, items: [{ product: { type: Schema.Types.ObjectId, ref: 'Product' }, quantity: { type: Number, default: 1 } }] }, opts)
const recentlySchema = new Schema({ user: { type: Schema.Types.ObjectId, ref: 'User' }, product: { type: Schema.Types.ObjectId, ref: 'Product' } }, opts)
const auditSchema = new Schema({ admin: { type: Schema.Types.ObjectId, ref: 'User' }, action: String, targetType: String, targetId: String, details: String }, opts)

export const User = model('User', userSchema)
export const Product = model('Product', productSchema)
export const Order = model('Order', orderSchema)
export const Offer = model('Offer', offerSchema)
export const Review = model('Review', reviewSchema)
export const Notification = model('Notification', notificationSchema)
export const Message = model('Message', messageSchema)
export const Complaint = model('Complaint', complaintSchema)
export const Category = model('Category', categorySchema)
export const Payment = model('Payment', paymentSchema)
export const Shipment = model('Shipment', shipmentSchema)
export const Wishlist = model('Wishlist', wishlistSchema)
export const Cart = model('Cart', cartSchema)
export const RecentlyViewed = model('RecentlyViewed', recentlySchema)
export const AuditLog = model('AuditLog', auditSchema)
