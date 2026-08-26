const products = [
  ['Aura Noise-Cancel Headphones','Aurora','Audio',2499,3299,18,'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80'],
  ['Mosaic Mechanical Keyboard','Keyforge','Workspace',4299,4999,32,'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80'],
  ['Arc Everyday Sneaker','Northland','Footwear',3499,4299,24,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80'],
  ['Halo Smartwatch Series 5','Halo','Wearables',5999,6999,15,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80'],
  ['Lumen Table Lamp','Lumen','Home',1899,2299,40,'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80'],
  ['Field Ceramic Pour-over Set','Field Day','Home',1699,1999,22,'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80'],
  ['Contour Travel Backpack','Wayfinder','Travel',3799,4499,19,'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80'],
  ['Terra Linen Overshirt','Terra','Apparel',2199,2899,30,'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80'],
  ['Orbit Wireless Charger','Orbit','Tech',1299,1599,50,'https://images.unsplash.com/photo-1587033411391-5d9e51cce126?auto=format&fit=crop&w=900&q=80'],
  ['Vertex 4K Desk Camera','Vertex','Tech',4899,5599,12,'https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?auto=format&fit=crop&w=900&q=80'],
  ['Form Studio Water Bottle','Form','Wellness',999,1199,36,'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=80'],
  ['Sonder Everyday Tote','Sonder','Accessories',1499,1899,28,'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80]
].map(([name,brand,category,price,originalPrice,stock,image], i) => ({ id: String(i + 1), _id: String(i + 1), name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/,''), brand, category, price, originalPrice, stock, sku: `SS-${1001 + i}`, image, images: [image], rating: +(4.1 + (i % 8) / 10).toFixed(1), reviewCount: 18 + i * 11, featured: i < 6, description: `Thoughtfully designed ${name.toLowerCase()} for dependable everyday use. Premium materials, precise details, and a calm, durable finish.`, specifications: { Material: 'Premium composite', Warranty: '1 year', Shipping: 'Free standard delivery' } }));
module.exports = { products };
