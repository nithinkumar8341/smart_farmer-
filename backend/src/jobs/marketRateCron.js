const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// MOCK market data — replace with real Agmarknet API call
const MOCK_MARKET_DATA = [
  { crop: 'Tomato',  district: 'Chennai',    state: 'Tamil Nadu', minPrice: 800,  maxPrice: 1200, modalPrice: 1000 },
  { crop: 'Onion',   district: 'Chennai',    state: 'Tamil Nadu', minPrice: 600,  maxPrice: 900,  modalPrice: 750  },
  { crop: 'Rice',    district: 'Chennai',    state: 'Tamil Nadu', minPrice: 1800, maxPrice: 2200, modalPrice: 2000 },
  { crop: 'Brinjal', district: 'Coimbatore', state: 'Tamil Nadu', minPrice: 400,  maxPrice: 700,  modalPrice: 550  },
  { crop: 'Potato',  district: 'Coimbatore', state: 'Tamil Nadu', minPrice: 900,  maxPrice: 1300, modalPrice: 1100 },
  { crop: 'Carrot',  district: 'Ooty',       state: 'Tamil Nadu', minPrice: 1200, maxPrice: 1800, modalPrice: 1500 },
  { crop: 'Cabbage', district: 'Ooty',       state: 'Tamil Nadu', minPrice: 300,  maxPrice: 600,  modalPrice: 450  },
  { crop: 'Banana',  district: 'Trichy',     state: 'Tamil Nadu', minPrice: 1000, maxPrice: 1600, modalPrice: 1300 },
];

async function fetchAndStoreMarketRates() {
  try {
    console.log('[MarketRateCron] Running market rate update...');

    // TODO: Replace mock with real API call
    // const response = await fetch(
    //   `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?api-key=${process.env.AGMARKNET_API_KEY}&format=json&limit=100`
    // );
    // const data = await response.json();
    // const records = data.records.map(r => ({ crop: r.commodity, district: r.district, ... }));

    const today = new Date().toISOString().split('T')[0];
    const records = MOCK_MARKET_DATA.map(r => ({ ...r, date: today, unit: 'Quintal', source: 'Agmarknet (Mock)' }));

    for (const record of records) {
      await prisma.marketPrice.upsert({
        where: { crop_district: { crop: record.crop, district: record.district } },
        update: { minPrice: record.minPrice, maxPrice: record.maxPrice, modalPrice: record.modalPrice, date: record.date },
        create: record
      });
    }

    console.log(`[MarketRateCron] Updated ${records.length} market prices`);
  } catch (error) {
    console.error('[MarketRateCron] Error:', error.message);
  }
}

function startMarketRateCron() {
  // Run every day at 6 AM
  cron.schedule('0 6 * * *', fetchAndStoreMarketRates);
  // Also run immediately on startup to seed initial data
  fetchAndStoreMarketRates();
  console.log('[MarketRateCron] Scheduled — runs daily at 6 AM');
}

module.exports = { startMarketRateCron, fetchAndStoreMarketRates };
