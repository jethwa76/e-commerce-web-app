const unsplash = (id, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

const categories = [
  {
    name: 'Audio',
    slug: 'audio',
    description: 'Studio-tuned headphones, speakers, and quiet listening gear.',
    image: unsplash('photo-1505740420928-5e560c06d30e'),
    displayOrder: 1,
  },
  {
    name: 'Workspace',
    slug: 'workspace',
    description: 'Tactile keyboards, desk objects, and tools built for focus.',
    image: unsplash('photo-1587829741301-dc798b83add3'),
    displayOrder: 2,
  },
  {
    name: 'Home',
    slug: 'home',
    description: 'Lighting, ceramics, and everyday rituals for calm spaces.',
    image: unsplash('photo-1507473885765-e6ed057f782c'),
    displayOrder: 3,
  },
  {
    name: 'Tech',
    slug: 'tech',
    description: 'Minimal chargers, cameras, and thoughtfully engineered accessories.',
    image: unsplash('photo-1587825140708-dfaf72ae4b04'),
    displayOrder: 4,
  },
  {
    name: 'Travel',
    slug: 'travel',
    description: 'Durable carry-ons, packs, and companions built for miles.',
    image: unsplash('photo-1553062407-98eeb64c6a62'),
    displayOrder: 5,
  },
  {
    name: 'Apparel',
    slug: 'apparel',
    description: 'Breathable everyday layers crafted from natural fibers.',
    image: unsplash('photo-1521572163474-6864f9cf17ab'),
    displayOrder: 6,
  },
  {
    name: 'Footwear',
    slug: 'footwear',
    description: 'Comfort-first silhouettes designed for city commutes.',
    image: unsplash('photo-1542291026-7eec264c27ff'),
    displayOrder: 7,
  },
  {
    name: 'Wearables',
    slug: 'wearables',
    description: 'Refined timepieces and subtle wellness trackers.',
    image: unsplash('photo-1523275335684-37898b6baf30'),
    displayOrder: 8,
  },
  {
    name: 'Wellness',
    slug: 'wellness',
    description: 'Hydration and daily balance essentials.',
    image: unsplash('photo-1602143407151-7111542de6e8'),
    displayOrder: 9,
  },
  {
    name: 'Accessories',
    slug: 'accessories',
    description: 'Versatile totes and everyday carry details.',
    image: unsplash('photo-1548036328-c9fa89d128fa'),
    displayOrder: 10,
  },
];

const rawProducts = [
  {
    name: 'Aura Noise-Cancel Headphones',
    brand: 'Aurora',
    category: 'Audio',
    price: 2499,
    originalPrice: 3299,
    stock: 18,
    photos: ['photo-1505740420928-5e560c06d30e', 'photo-1484704849700-f032a568e944'],
    description:
      'Over-ear wireless headphones with hybrid active noise cancellation, 40-hour battery life, and memory-foam cushions tuned for long focus sessions.',
    specifications: { Driver: '40mm custom neodymium', Battery: '40 hours (USB-C)', Weight: '248g', Warranty: '2 years' },
  },
  {
    name: 'Mosaic Mechanical Keyboard',
    brand: 'Keyforge',
    category: 'Workspace',
    price: 4299,
    originalPrice: 4999,
    stock: 32,
    photos: ['photo-1587829741301-dc798b83add3', 'photo-1595225476474-87563907a212'],
    description:
      'Compact 75% hot-swappable mechanical keyboard with machined aluminum top frame, PBT keycaps, and multi-device Bluetooth connectivity.',
    specifications: { Layout: '75% compact (84 keys)', Switches: 'Hot-swappable tactile', Connectivity: 'USB-C & Bluetooth 5.2', Warranty: '1 year' },
  },
  {
    name: 'Arc Everyday Sneaker',
    brand: 'Northland',
    category: 'Footwear',
    price: 3499,
    originalPrice: 4299,
    stock: 24,
    photos: ['photo-1542291026-7eec264c27ff', 'photo-1600185365926-3a2ce3cdb9eb'],
    description:
      'Lightweight knitted upper paired with dual-density EVA cushioning for effortless all-day walking and modern minimalist styling.',
    specifications: { Upper: 'Breathable knit mesh', Sole: 'Recycled rubber', Fit: 'True to size', Care: 'Wipe clean' },
  },
  {
    name: 'Halo Smartwatch Series 5',
    brand: 'Halo',
    category: 'Wearables',
    price: 5999,
    originalPrice: 6999,
    stock: 7,
    photos: ['photo-1523275335684-37898b6baf30', 'photo-1546868871-7041f2a55e12'],
    description:
      'Precision-crafted smartwatch featuring an always-on OLED display, heart-rate and sleep monitoring, and 7-day battery endurance.',
    specifications: { Display: '1.43" AMOLED', WaterResistance: '5 ATM', Battery: 'Up to 7 days', Warranty: '1 year' },
  },
  {
    name: 'Lumen Table Lamp',
    brand: 'Lumen',
    category: 'Home',
    price: 1899,
    originalPrice: 2299,
    stock: 40,
    photos: ['photo-1507473885765-e6ed057f782c', 'photo-1513506003901-1e6a229e2d15'],
    description:
      'Warm ambient desk and bedside lamp with brushed steel stem, linen diffuser shade, and stepless rotary dimmer.',
    specifications: { Material: 'Brushed steel & linen', Bulb: 'Warm LED 2700K included', Height: '38 cm', Warranty: '1 year' },
  },
  {
    name: 'Field Ceramic Pour-over Set',
    brand: 'Field Day',
    category: 'Home',
    price: 1699,
    originalPrice: 1999,
    stock: 22,
    photos: ['photo-1495474472287-4d71bcdd2085', 'photo-1514432324607-a09d9b4aefdd'],
    description:
      'Hand-glazed stoneware dripper and matching carafe engineered for balanced extraction and calm morning brewing rituals.',
    specifications: { Capacity: '600 ml carafe', Material: 'Matte stoneware', DishwasherSafe: 'Yes', Origin: 'Crafted in Jaipur' },
  },
  {
    name: 'Contour Travel Backpack',
    brand: 'Wayfinder',
    category: 'Travel',
    price: 3799,
    originalPrice: 4499,
    stock: 19,
    photos: ['photo-1553062407-98eeb64c6a62', 'photo-1622560480605-d83c853bc5c3'],
    description:
      'Weather-resistant 24L commuter and carry-on backpack with suspended 16-inch laptop sleeve, hidden passport pocket, and luggage pass-through.',
    specifications: { Capacity: '24 Liters', LaptopSleeve: 'Up to 16"', Fabric: 'Recycled ballistic nylon', Warranty: '3 years' },
  },
  {
    name: 'Terra Linen Overshirt',
    brand: 'Terra',
    category: 'Apparel',
    price: 2199,
    originalPrice: 2899,
    stock: 30,
    photos: ['photo-1521572163474-6864f9cf17ab', 'photo-1596755094514-f87e34085b2c'],
    description:
      'Relaxed garment-washed European linen overshirt that layers cleanly over tees year-round and softens with every wash.',
    specifications: { Fabric: '100% midweight linen', Fit: 'Relaxed straight', Pockets: '2 patch + 1 interior', Care: 'Machine wash cold' },
  },
  {
    name: 'Orbit Wireless Charger',
    brand: 'Orbit',
    category: 'Tech',
    price: 1299,
    originalPrice: 1599,
    stock: 50,
    photos: ['photo-1587033411391-5d9e51cce126', 'photo-1586816879360-004f5b0c51e3'],
    description:
      'Weighted matte-finish magnetic wireless charging pad delivering fast 15W Qi2 power with braided cable included.',
    specifications: { Output: 'Up to 15W Qi2', Cable: '1.5m braided USB-C', Finish: 'Anodized aluminum & silicone', Warranty: '1 year' },
  },
  {
    name: 'Vertex 4K Desk Camera',
    brand: 'Vertex',
    category: 'Tech',
    price: 4899,
    originalPrice: 5599,
    stock: 6,
    photos: ['photo-1587825140708-dfaf72ae4b04', 'photo-1516035069371-29a1b244cc32'],
    description:
      'Crisp 4K UHD webcam with large low-light Sony sensor, physical privacy shutter, and dual beamforming microphones.',
    specifications: { Resolution: '4K @ 30fps / 1080p @ 60fps', FieldOfView: '78° natural', Privacy: 'Magnetic shutter', Mount: 'Monitor clip + tripod thread' },
  },
  {
    name: 'Form Studio Water Bottle',
    brand: 'Form',
    category: 'Wellness',
    price: 999,
    originalPrice: 1199,
    stock: 36,
    photos: ['photo-1602143407151-7111542de6e8', 'photo-1523362628745-0c100150b504'],
    description:
      'Double-wall vacuum insulated stainless steel flask keeping beverages cold for 24 hours or warm for 12 with a leak-proof spout.',
    specifications: { Capacity: '750 ml', Material: '18/8 food-grade steel', Insulation: 'Double-wall vacuum', Finish: 'Powder-coated grip' },
  },
  {
    name: 'Sonder Everyday Tote',
    brand: 'Sonder',
    category: 'Accessories',
    price: 1499,
    originalPrice: 1899,
    stock: 28,
    photos: ['photo-1548036328-c9fa89d128fa', 'photo-1590874103328-eac38a683ce7'],
    description:
      'Structured heavy cotton-canvas tote reinforced with full-grain leather straps, internal bottle loop, and snap-closure laptop divider.',
    specifications: { Material: '16oz waxed canvas', Straps: 'Reinforced leather', Dimensions: '38 × 32 × 13 cm', Warranty: '1 year' },
  },
];

const products = rawProducts.map((p, i) => ({
  id: String(i + 1),
  _id: String(i + 1),
  name: p.name,
  slug: p.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, ''),
  brand: p.brand,
  category: p.category,
  price: p.price,
  originalPrice: p.originalPrice,
  stock: p.stock,
  sku: `SS-${1001 + i}`,
  image: unsplash(p.photos[0]),
  images: p.photos.map((id) => unsplash(id)),
  rating: +(4.2 + (i % 7) / 10).toFixed(1),
  reviewCount: 18 + i * 9,
  featured: i < 6,
  isActive: true,
  description: p.description,
  specifications: p.specifications,
  tags: [p.category.toLowerCase(), p.brand.toLowerCase()],
}));

const coupons = [
  {
    code: 'WELCOME10',
    description: '10% off your first order (up to ₹500)',
    type: 'PERCENT',
    value: 10,
    minOrderAmount: 999,
    maxDiscount: 500,
    isActive: true,
  },
  {
    code: 'SAVE300',
    description: 'Flat ₹300 off orders above ₹2,500',
    type: 'FIXED',
    value: 300,
    minOrderAmount: 2500,
    isActive: true,
  },
  {
    code: 'STUDIO15',
    description: '15% off workspace & tech orders above ₹3,000 (max ₹750)',
    type: 'PERCENT',
    value: 15,
    minOrderAmount: 3000,
    maxDiscount: 750,
    isActive: true,
  },
];

module.exports = { products, categories, coupons };
