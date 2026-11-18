require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create admin user
  const admin = await prisma.user.upsert({
    where: { phone: '+919999999999' },
    update: {},
    create: { phone: '+919999999999', name: 'Admin User', role: 'ADMIN', isVerified: true }
  });

  // Create a farmer
  const farmer = await prisma.user.upsert({
    where: { phone: '+919876543210' },
    update: {},
    create: { phone: '+919876543210', name: 'Ravi Kumar', role: 'FARMER', district: 'Chennai', state: 'Tamil Nadu', isVerified: true }
  });

  // Create a buyer
  const buyer = await prisma.user.upsert({
    where: { phone: '+919123456789' },
    update: {},
    create: { phone: '+919123456789', name: 'Priya Sharma', role: 'BUYER', district: 'Chennai', state: 'Tamil Nadu' }
  });

  console.log(`   Admin  created: id=${admin.id}`);
  console.log(`   Farmer created: id=${farmer.id}`);
  console.log(`   Buyer  created: id=${buyer.id}`);

  // Create products for the farmer
  const productData = [
    {
      farmerId: farmer.id,
      name: 'Tomato',
      category: 'Vegetables',
      description: 'Fresh organic tomatoes from our farm',
      price: 30,
      unit: 'kg',
      quantityAvailable: 50,
      status: 'ACTIVE',
      district: 'Chennai',
      state: 'Tamil Nadu',
      imageUrls: JSON.stringify(['https://images.unsplash.com/photo-1542838132-92c53300491e?w=400'])
    },
    {
      farmerId: farmer.id,
      name: 'Organic Rice',
      category: 'Grains',
      description: 'Traditional Ponni rice, grown without pesticides',
      price: 60,
      unit: 'kg',
      quantityAvailable: 200,
      status: 'ACTIVE',
      district: 'Chennai',
      state: 'Tamil Nadu',
      imageUrls: JSON.stringify(['https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400'])
    },
    {
      farmerId: farmer.id,
      name: 'Banana',
      category: 'Fruits',
      description: 'Robusta bananas, naturally ripened',
      price: 45,
      unit: 'dozen',
      quantityAvailable: 80,
      status: 'ACTIVE',
      district: 'Chennai',
      state: 'Tamil Nadu',
      imageUrls: JSON.stringify(['https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400'])
    },
  ];

  for (const p of productData) {
    const created = await prisma.product.create({ data: p });
    console.log(`   Product created: ${created.name} (id=${created.id})`);
  }

  // Seed market prices
  const marketPrices = [
    { crop: 'Tomato',  district: 'Chennai', state: 'Tamil Nadu', minPrice: 800,  maxPrice: 1200, modalPrice: 1000, unit: 'Quintal', date: new Date().toISOString().split('T')[0], source: 'Agmarknet (Mock)' },
    { crop: 'Onion',   district: 'Chennai', state: 'Tamil Nadu', minPrice: 600,  maxPrice: 900,  modalPrice: 750,  unit: 'Quintal', date: new Date().toISOString().split('T')[0], source: 'Agmarknet (Mock)' },
    { crop: 'Rice',    district: 'Chennai', state: 'Tamil Nadu', minPrice: 1800, maxPrice: 2200, modalPrice: 2000, unit: 'Quintal', date: new Date().toISOString().split('T')[0], source: 'Agmarknet (Mock)' },
    { crop: 'Banana',  district: 'Trichy',  state: 'Tamil Nadu', minPrice: 1000, maxPrice: 1600, modalPrice: 1300, unit: 'Quintal', date: new Date().toISOString().split('T')[0], source: 'Agmarknet (Mock)' },
  ];

  for (const mp of marketPrices) {
    await prisma.marketPrice.upsert({
      where: { crop_district: { crop: mp.crop, district: mp.district } },
      update: { minPrice: mp.minPrice, maxPrice: mp.maxPrice, modalPrice: mp.modalPrice, date: mp.date },
      create: mp
    });
    console.log(`   MarketPrice upserted: ${mp.crop} / ${mp.district}`);
  }

  console.log('\n✅ Seed complete!');
  console.log('   Admin:  +919999999999');
  console.log('   Farmer: +919876543210 (verified)');
  console.log('   Buyer:  +919123456789');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
