import axios from 'axios';

// Cache live OpenStreetMap hotel responses per city for 30 minutes
const hotelCache = new Map();
const hotelByIdCache = new Map();
const CACHE_TTL = 30 * 60 * 1000;

const OVERPASS_ENDPOINTS = [
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter'
];

const CATEGORY_IMAGES = {
  Luxury: [
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80'
  ],
  '5-Star': [
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=800&q=80'
  ],
  Resort: [
    'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80'
  ],
  '4-Star': [
    'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80'
  ],
  '3-Star': [
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80'
  ],
  Boutique: [
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=800&q=80'
  ],
  Hostel: [
    'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1596276020587-8044fe049813?auto=format&fit=crop&w=800&q=80'
  ],
  Budget: [
    'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80'
  ]
};

/**
 * Normalize composite Traverge destination labels into clean city names for geocoding.
 */
function normalizeCityQuery(rawCity) {
  if (!rawCity) return 'Goa';
  const cleaned = rawCity
    .replace(/^(North|South)\s+/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .split(/&|,|\//)[0]
    .trim();

  const aliases = {
    Ladakh: 'Leh',
    Andaman: 'Port Blair',
    Switzerland: 'Interlaken'
  };

  return aliases[cleaned] || cleaned || rawCity.trim();
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function mapCategory(tags) {
  const tourism = (tags.tourism || '').toLowerCase();
  const stars = parseInt(tags.stars, 10);

  if (tourism === 'hostel') return 'Hostel';
  if (tourism === 'resort') return 'Resort';
  if (!Number.isNaN(stars)) {
    if (stars >= 5) return '5-Star';
    if (stars === 4) return '4-Star';
    if (stars === 3) return '3-Star';
    if (stars <= 2) return 'Budget';
  }
  if (tourism === 'guest_house') return 'Boutique';
  if (tourism === 'motel') return 'Budget';

  const nameLower = (tags.name || '').toLowerCase();
  if (nameLower.includes('resort')) return 'Resort';
  if (
    nameLower.includes('palace') ||
    nameLower.includes('taj') ||
    nameLower.includes('oberoi') ||
    nameLower.includes('marriott') ||
    nameLower.includes('hyatt') ||
    nameLower.includes('hilton')
  ) {
    return 'Luxury';
  }
  if (nameLower.includes('hostel') || nameLower.includes('zostel')) return 'Hostel';
  if (nameLower.includes('boutique') || nameLower.includes('villa')) return 'Boutique';
  return '3-Star';
}

function estimatePriceINR(category, country, seedHash) {
  const isIndia = (country || '').toLowerCase() === 'india';
  const baseRanges = {
    Hostel: isIndia ? [700, 1600] : [2200, 4500],
    Budget: isIndia ? [1400, 2800] : [4500, 7500],
    '3-Star': isIndia ? [2800, 5500] : [7500, 12500],
    Boutique: isIndia ? [3800, 7500] : [9000, 15000],
    '4-Star': isIndia ? [5500, 9500] : [13000, 21000],
    Resort: isIndia ? [7000, 15000] : [16000, 32000],
    '5-Star': isIndia ? [9500, 19000] : [22000, 42000],
    Luxury: isIndia ? [14000, 28000] : [28000, 55000]
  };
  const [min, max] = baseRanges[category] || [3000, 6000];
  const raw = min + (seedHash % (max - min));
  return Math.round(raw / 100) * 100;
}

function extractAmenities(tags, category) {
  const list = [];
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') list.push('Free Wi-Fi');
  if (tags.swimming_pool === 'yes') list.push('Swimming Pool');
  if (tags.air_conditioning === 'yes') list.push('Air Conditioning');
  if (tags.restaurant === 'yes' || tags.amenity === 'restaurant') list.push('In-House Dining');
  if (tags.bar === 'yes') list.push('Lounge & Bar');
  if (tags.breakfast === 'yes') list.push('Complimentary Breakfast');
  if (tags.parking === 'yes' || tags.parking === 'private') list.push('Private Parking');
  if (tags.wheelchair === 'yes') list.push('Wheelchair Accessible');

  const defaults = {
    Luxury: ['Concierge Service', 'Spa & Wellness', 'Fine Dining', 'Free Wi-Fi'],
    '5-Star': ['24/7 Room Service', 'Fitness Center', 'Restaurant', 'Free Wi-Fi'],
    Resort: ['Scenic Grounds', 'Outdoor Pool', 'Airport Transfer', 'Free Wi-Fi'],
    '4-Star': ['Complimentary Breakfast', 'Air Conditioning', 'Lounge', 'Free Wi-Fi'],
    '3-Star': ['Free Wi-Fi', 'Air Conditioning', 'Daily Housekeeping', '24h Front Desk'],
    Boutique: ['Local Decor', 'Curated Dining', 'Free Wi-Fi', 'Terrace Access'],
    Hostel: ['Social Lounge', 'Shared Kitchen', 'High-Speed Wi-Fi', 'Lockers'],
    Budget: ['Clean Bedding', 'Free Wi-Fi', '24h Reception', 'Luggage Storage']
  };

  for (const fallback of defaults[category] || defaults['3-Star']) {
    if (list.length >= 4) break;
    if (!list.includes(fallback)) list.push(fallback);
  }
  return list.slice(0, 4);
}

function formatLocation(tags, resolvedCity) {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city']
  ].filter(Boolean);
  if (parts.length > 0) return parts.join(', ');
  if (tags['addr:full']) return tags['addr:full'];
  return `${resolvedCity} Central Area`;
}

function roomTypeFor(category) {
  const map = {
    Luxury: 'Executive Luxury Suite',
    '5-Star': 'Premier King Suite',
    Resort: 'Garden / Poolside Villa',
    '4-Star': 'Superior Deluxe Room',
    '3-Star': 'Deluxe Double Room',
    Boutique: 'Artisan Heritage Room',
    Hostel: 'Private Room / Shared Dorm',
    Budget: 'Standard Comfort Room'
  };
  return map[category] || 'Deluxe Room';
}

async function geocodeDestination(cityQuery) {
  const geoRes = await axios.get(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1`,
    { timeout: 3000 }
  );
  const first = geoRes.data?.results?.[0];
  if (!first) return null;
  return {
    latitude: first.latitude,
    longitude: first.longitude,
    name: first.name,
    country: first.country || 'International'
  };
}

async function queryOverpass(lat, lon) {
  const overpassQL = `[out:json][timeout:10];(node["tourism"~"^(hotel|resort|hostel|guest_house|motel)$"]["name"](around:10000,${lat},${lon});way["tourism"~"^(hotel|resort|hostel|guest_house|motel)$"]["name"](around:10000,${lat},${lon}););out body center qt 20;`;

  try {
    const requests = OVERPASS_ENDPOINTS.map(async (endpoint) => {
      const res = await axios.post(
        endpoint,
        `data=${encodeURIComponent(overpassQL)}`,
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 4500
        }
      );
      if (Array.isArray(res.data?.elements) && res.data.elements.length > 0) {
        return res.data.elements;
      }
      throw new Error(`Empty response from ${endpoint}`);
    });
    return await Promise.any(requests);
  } catch (err) {
    console.warn(`[HotelService] All Overpass mirrors failed or timed out: ${err.message}`);
    return [];
  }
}

/**
 * Fetch real hotel listings near a destination from OpenStreetMap (Overpass API).
 * Results are cached for 30 minutes and include estimated INR pricing.
 */
export const fetchRealHotels = async (rawDestination, limit = 16) => {
  const cleanQuery = normalizeCityQuery(rawDestination);
  const cacheKey = cleanQuery.toLowerCase();

  const cached = hotelCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data.slice(0, limit);
  }

  try {
    const geo = await geocodeDestination(cleanQuery);
    if (!geo) return [];

    const elements = await queryOverpass(geo.latitude, geo.longitude);
    if (!elements.length) return [];

    const seenNames = new Set();
    const mapped = [];

    for (const el of elements) {
      const tags = el.tags || {};
      const name = (tags.name || '').trim();
      if (!name) continue;

      const normName = name.toLowerCase();
      if (seenNames.has(normName)) continue;
      seenNames.add(normName);

      const elLat = el.lat ?? el.center?.lat;
      const elLon = el.lon ?? el.center?.lon;
      const distKm =
        typeof elLat === 'number' && typeof elLon === 'number'
          ? haversineKm(geo.latitude, geo.longitude, elLat, elLon)
          : 1.5;

      const category = mapCategory(tags);
      const seedHash = name
        .split('')
        .reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 1), el.id % 1000);
      const pricePerNight = estimatePriceINR(category, geo.country, seedHash);

      const starNum = parseInt(tags.stars, 10);
      const baseRating = !Number.isNaN(starNum)
        ? Math.min(4.9, 3.8 + starNum * 0.2)
        : 4.1 + (seedHash % 8) * 0.1;
      const rating = Number(baseRating.toFixed(1));

      const imagePool = CATEGORY_IMAGES[category] || CATEGORY_IMAGES['3-Star'];
      const image = imagePool[mapped.length % imagePool.length];

      const hotelDoc = {
        _id: `osm-${el.type}-${el.id}`,
        name,
        destination: rawDestination || geo.name,
        city: geo.name,
        country: geo.country,
        location: formatLocation(tags, geo.name),
        pricePerNight,
        rating,
        reviewsCount: 45 + (seedHash % 280),
        amenities: extractAmenities(tags, category),
        roomType: roomTypeFor(category),
        category,
        image,
        distanceFromCenter: `${distKm.toFixed(1)} km from ${geo.name} center`,
        website: tags.website || tags['contact:website'] || null,
        phone: tags.phone || tags['contact:phone'] || null,
        coordinates:
          typeof elLat === 'number' && typeof elLon === 'number'
            ? { lat: elLat, lon: elLon }
            : null,
        source: 'OpenStreetMap',
        isSampleData: false
      };

      hotelByIdCache.set(hotelDoc._id, hotelDoc);
      mapped.push(hotelDoc);
    }

    hotelCache.set(cacheKey, { timestamp: Date.now(), data: mapped });
    return mapped.slice(0, limit);
  } catch (err) {
    console.warn(`[HotelService] Failed to fetch live hotels for ${cleanQuery}: ${err.message}`);
    return [];
  }
};

export const findCachedHotelById = (id) => {
  return hotelByIdCache.get(id) || null;
};
