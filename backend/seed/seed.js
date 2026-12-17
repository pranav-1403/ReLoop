import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { connectDB } from '../config/db.js'
import { User, Product, Category, Order, Review } from '../models/index.js'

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
  'Toys and Games',
  'Cameras and Photography',
  'Accessories',
  'Other',
]

await connectDB()
await Promise.all([
  User.deleteMany({}),
  Product.deleteMany({}),
  Category.deleteMany({}),
  Order.deleteMany({}),
  Review.deleteMany({}),
])

await User.create({
  name: 'ReLoop Administrator',
  email: 'admin@reloop.demo',
  password: await bcrypt.hash('Admin123!', 12),
  role: 'admin',
})

const sellers = await User.insertMany([
  { name: 'Aarav Mehta', email: 'seller@reloop.demo', password: await bcrypt.hash('Seller123!', 12), role: 'seller', storeName: 'Aarav Finds', location: 'Bengaluru, Karnataka', sellerStatus: 'verified', phone: '+91 98450 11223', storeDescription: 'Curated tech gadgets and daily essentials in great condition.' },
  { name: 'Maya Nair', email: 'maya@reloop.demo', password: await bcrypt.hash('Seller123!', 12), role: 'seller', storeName: 'Maya Preloved', location: 'Mysuru, Karnataka', sellerStatus: 'verified', phone: '+91 98450 22334', storeDescription: 'Cameras, fashion, and study setups checked before shipping.' },
  { name: 'Kabir Verma', email: 'kabir@reloop.demo', password: await bcrypt.hash('Seller123!', 12), role: 'seller', storeName: 'Kabir Collections', location: 'Bengaluru, Karnataka', sellerStatus: 'pending', phone: '+91 98450 33445', storeDescription: 'Affordable audio gear, accessories, and college essentials.' },
  { name: 'Riya Sharma', email: 'riya@reloop.demo', password: await bcrypt.hash('Seller123!', 12), role: 'seller', storeName: 'Riya Retro Hub', location: 'Hyderabad, Telangana', sellerStatus: 'verified', phone: '+91 98450 44556', storeDescription: 'Pre-loved books, home decor, and sports & fitness gear.' },
  { name: 'Vikram Rao', email: 'vikram@reloop.demo', password: await bcrypt.hash('Seller123!', 12), role: 'seller', storeName: 'Vikram TechVault', location: 'Pune, Maharashtra', sellerStatus: 'pending', phone: '+91 98450 55667', storeDescription: 'Laptops, mechanical keyboards, and gaming peripherals.' },
  { name: 'Ananya Iyer', email: 'ananya@reloop.demo', password: await bcrypt.hash('Seller123!', 12), role: 'seller', storeName: 'Ananya Home Studio', location: 'Chennai, Tamil Nadu', sellerStatus: 'verified', phone: '+91 98450 66778', storeDescription: 'Gently used furniture, lamps, and kitchen appliances.' },
])

const buyer = await User.create({
  name: 'Demo Buyer',
  email: 'buyer@reloop.demo',
  password: await bcrypt.hash('Buyer123!', 12),
  role: 'buyer',
  location: 'Bengaluru, Karnataka',
  phone: '+91 99000 12345',
})

await Category.insertMany(categories.map(name => ({ name })))

// [title, category, price, originalPrice, condition, brand, location, img, sellerIdx, stock]
const productData = [
  ['Apple iPhone 13 (128GB, Midnight)', 'Mobile Phones', 32500, 59900, 'Excellent', 'Apple', 'Bengaluru', 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=900', 0, 3],
  ['Lenovo IdeaPad Slim 5 (i5, 16GB)', 'Laptops and Computers', 28900, 58000, 'Good', 'Lenovo', 'Pune', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=900', 4, 2],
  ['Sony WH-1000XM4 Wireless Headphones', 'Electronics', 9800, 22990, 'Like New', 'Sony', 'Bengaluru', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900', 2, 5],
  ['Nike Air Zoom Pegasus Running Shoes', 'Fashion and Clothing', 2600, 9695, 'Good', 'Nike', 'Bengaluru', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900', 0, 4],
  ['The Psychology of Money (Paperback)', 'Books and Study Materials', 220, 399, 'Excellent', 'Penguin', 'Hyderabad', 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=900', 3, 10],
  ['IKEA Green Velvet 2-Seater Sofa', 'Furniture', 12500, 28000, 'Good', 'IKEA', 'Chennai', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900', 5, 2],
  ['Noise ColorFit Pro 4 Smartwatch', 'Electronics', 1450, 3999, 'Like New', 'Noise', 'Bengaluru', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900', 0, 6],
  ['Polaroid OneStep+ Instant Camera', 'Cameras and Photography', 7900, 14500, 'Good', 'Polaroid', 'Mysuru', 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=900', 1, 2],
  ['JBL Flip 6 Bluetooth Speaker', 'Electronics', 4900, 9999, 'Excellent', 'JBL', 'Bengaluru', 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900', 2, 4],
  ['Yonex Carbonex Badminton Racket', 'Sports and Fitness', 1100, 2400, 'Good', 'Yonex', 'Hyderabad', 'https://images.unsplash.com/photo-1617083934555-ac7d4fee8909?w=900', 3, 5],
  ['Keychron K2 Mechanical Keyboard', 'Gaming', 4800, 8999, 'Like New', 'Keychron', 'Pune', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900', 4, 3],
  ['Kadence Frontier Acoustic Guitar', 'Musical Instruments', 3900, 6999, 'Good', 'Kadence', 'Mysuru', 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=900', 1, 2],
  ['Solid Wood Study Desk (120cm)', 'Furniture', 3800, 8500, 'Good', 'Urban Ladder', 'Chennai', 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900', 5, 3],
  ['Philips Daily Air Fryer (4.1L)', 'Home Appliances', 4200, 9995, 'Excellent', 'Philips', 'Chennai', 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=900', 5, 2],
  ['Wildcraft 35L Laptop Backpack', 'Accessories', 850, 2299, 'Excellent', 'Wildcraft', 'Bengaluru', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900', 2, 7],
  ['Atomic Habits by James Clear', 'Books and Study Materials', 260, 599, 'Like New', 'Penguin', 'Hyderabad', 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=900', 3, 8],
  ['Canon EOS 1500D DSLR Kit', 'Cameras and Photography', 21500, 41995, 'Excellent', 'Canon', 'Mysuru', 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900', 1, 2],
  ['Samsung Galaxy Tab A8 (Wi-Fi)', 'Electronics', 9500, 17999, 'Good', 'Samsung', 'Pune', 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=900', 4, 3],
  ['Logitech G502 HERO Gaming Mouse', 'Gaming', 2100, 4495, 'Excellent', 'Logitech', 'Pune', 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=900', 4, 5],
  ['Levi’s Classic Denim Jacket (Size M)', 'Fashion and Clothing', 1350, 3999, 'Good', 'Levis', 'Bengaluru', 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=900', 0, 3],
  ['Boldfit Anti-Slip Yoga Mat (6mm)', 'Sports and Fitness', 420, 999, 'Like New', 'Boldfit', 'Hyderabad', 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=900', 3, 9],
  ['Ergonomic Mesh Office Chair', 'Furniture', 3600, 8999, 'Good', 'Green Soul', 'Chennai', 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?w=900', 5, 4],
  ['SanDisk Extreme 1TB Portable SSD', 'Electronics', 5200, 11499, 'Excellent', 'SanDisk', 'Bengaluru', 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=900', 0, 4],
  ['Motorola Edge 40 Neo (8GB/128GB)', 'Mobile Phones', 14200, 23999, 'Excellent', 'Motorola', 'Mysuru', 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=900', 1, 3],
  ['Minimalist Brass Desk Lamp', 'Home Appliances', 750, 1899, 'Good', 'Philips', 'Chennai', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900', 5, 5],
  ['Casio Scientific Calculator FX-991EX', 'Books and Study Materials', 850, 1595, 'Like New', 'Casio', 'Hyderabad', 'https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=900', 3, 6],
  ['Bose SoundLink Micro Speaker', 'Electronics', 4100, 9900, 'Good', 'Bose', 'Bengaluru', 'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=900', 2, 0],
  ['Nike Classic Leather Watch Strap', 'Accessories', 550, 1299, 'Excellent', 'Fossil', 'Mysuru', 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=900', 1, 6],
  // === New Sports & Fitness Accessories ===
  ['SG Kashmir Willow Cricket Bat (Full Size)', 'Sports and Fitness', 1450, 2999, 'Good', 'SG', 'Bengaluru', 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=900', 3, 6],
  ['Nivia Storm Football (Size 5)', 'Sports and Fitness', 520, 1099, 'Like New', 'Nivia', 'Hyderabad', 'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=900', 3, 10],
  ['Adjustable Dumbbells Pair (2 x 10kg)', 'Sports and Fitness', 2400, 4999, 'Good', 'Kore', 'Bengaluru', 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=900', 0, 4],
  ['Padded Gym Lifting Gloves & Wrist Wraps', 'Sports and Fitness', 380, 899, 'Like New', 'Boldfit', 'Mysuru', 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900', 1, 12],
  ['Wilson US Open Tennis Racket', 'Sports and Fitness', 2900, 6499, 'Excellent', 'Wilson', 'Chennai', 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=900', 5, 3],
  ['Speed Skipping Jump Rope (Adjustable)', 'Sports and Fitness', 250, 599, 'Like New', 'Boldfit', 'Hyderabad', 'https://images.unsplash.com/photo-1598289431512-b97b0917affc?w=900', 3, 15],
  ['Resistance Bands Set (5 Levels)', 'Sports and Fitness', 490, 1199, 'Excellent', 'Strauss', 'Pune', 'https://images.unsplash.com/photo-1598971639058-fab3c3109a00?w=900', 4, 8],
  ['Cosco Basketball (Size 7, Rubber)', 'Sports and Fitness', 680, 1399, 'Good', 'Cosco', 'Bengaluru', 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=900', 2, 5],
  ['Cycling Helmet (Matte Black, Adjustable)', 'Sports and Fitness', 850, 1899, 'Excellent', 'BTWIN', 'Mysuru', 'https://images.unsplash.com/photo-1557803175-2f8c73f05e3a?w=900', 1, 4],
  ['Insulated Sports Water Bottle (1L)', 'Sports and Fitness', 390, 899, 'Like New', 'Cello', 'Hyderabad', 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=900', 3, 14],
  ['Badminton Shuttlecocks Tube (10 pcs)', 'Sports and Fitness', 420, 799, 'Like New', 'Yonex', 'Bengaluru', 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=900', 2, 0],
  ['Knee Compression Sleeve Pair (Support)', 'Sports and Fitness', 340, 799, 'Good', 'Nivia', 'Chennai', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=900', 5, 9],
]

const createdProducts = await Product.insertMany(
  productData.map(([title, category, price, originalPrice, condition, brand, location, img, sIdx, stock]) => ({
    seller: sellers[sIdx]._id,
    title,
    category,
    price,
    originalPrice,
    condition,
    brand,
    location,
    images: [img],
    stock,
    status: stock > 0 ? 'active' : 'sold',
    views: Math.floor(Math.random() * 140) + 15,
    description: `Pre-owned ${title} in ${condition.toLowerCase()} condition. Inspected and carefully maintained. Cash on Delivery (COD) available across India.`,
    tags: [category.toLowerCase(), brand.toLowerCase(), condition.toLowerCase()],
  }))
)

// Seed sample delivered orders + seller/product reviews
const sampleReviews = [
  { pIdx: 0, rating: 5, comment: 'Battery health was great and the phone arrived neatly packed. Smooth COD experience!' },
  { pIdx: 2, rating: 5, comment: 'Noise cancellation works like new. Honest seller and quick response.' },
  { pIdx: 4, rating: 4, comment: 'Pages are crisp with no markings. Great value for money.' },
  { pIdx: 5, rating: 5, comment: 'Very sturdy sofa and exact match to the photos.' },
  { pIdx: 7, rating: 4, comment: 'Cute camera, works properly. Seller answered all my questions politely.' },
  { pIdx: 10, rating: 5, comment: 'Typing feel is awesome! Every key works properly.' },
  { pIdx: 28, rating: 5, comment: 'Great balance and knock on the SG bat. Ready for weekend matches!' },
]

for (const r of sampleReviews) {
  const prod = createdProducts[r.pIdx]
  const order = await Order.create({
    buyer: buyer._id,
    items: [{ product: prod._id, seller: prod.seller, title: prod.title, image: prod.images[0], price: prod.price, quantity: 1 }],
    subtotal: prod.price,
    deliveryFee: 79,
    total: prod.price + 79,
    paymentStatus: 'cod',
    paymentMode: 'cod',
    status: 'delivered',
    address: { fullName: 'Demo Buyer', phone: '+91 99000 12345', line1: 'MG Road', city: 'Bengaluru', state: 'Karnataka', postalCode: '560001', country: 'India' },
  })
  await Review.create({
    order: order._id,
    product: prod._id,
    buyer: buyer._id,
    seller: prod.seller,
    rating: r.rating,
    comment: r.comment,
  })
}

console.log(`Seed complete! 6 sellers, ${createdProducts.length} products (with stock & sports accessories), ${sampleReviews.length} reviews.`)
console.log('Accounts: admin@reloop.demo, seller@reloop.demo, maya@reloop.demo, kabir@reloop.demo, riya@reloop.demo, vikram@reloop.demo, ananya@reloop.demo, buyer@reloop.demo')
process.exit(0)
