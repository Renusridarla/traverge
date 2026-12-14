import axios from 'axios';

const clientHotelCache = new Map();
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

export const CURATED_HOTELS_FALLBACK = [
  {
    _id: 'hot-1',
    name: 'Taj Fort Aguada Resort & Spa',
    destination: 'North Goa',
    country: 'India',
    location: 'Sinquerim Beach, Candolim',
    pricePerNight: 16500,
    rating: 4.8,
    reviewsCount: 340,
    amenities: ['Ocean View Pool', 'Private Beach', 'Ayurveda Spa', 'Fine Dining'],
    roomType: 'Sea View Deluxe Cottage',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.2 km from Sinquerim Beach'
  },
  {
    _id: 'hot-2',
    name: 'BloomSuites @ Calangute',
    destination: 'North Goa',
    country: 'India',
    location: 'Calangute Beach Road',
    pricePerNight: 4200,
    rating: 4.3,
    reviewsCount: 210,
    amenities: ['Swimming Pool', 'Complimentary Breakfast', 'Air Conditioning', 'Restaurant & Bar'],
    roomType: 'Premium King Room',
    category: '3-Star',
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.8 km from Calangute Beach'
  },
  {
    _id: 'hot-3',
    name: 'Palolem Beach Resort & Huts',
    destination: 'South Goa',
    country: 'India',
    location: 'Palolem Beach Front',
    pricePerNight: 2800,
    rating: 4.4,
    reviewsCount: 185,
    amenities: ['Beach Front Access', 'Beachside Bar', 'Yoga Classes', 'Free Wi-Fi'],
    roomType: 'Wooden Beach Eco Cottage',
    category: 'Resort',
    image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.1 km from Palolem Shore'
  },
  {
    _id: 'hot-4',
    name: 'The Grand Dragon & Spa Manali',
    destination: 'Manali',
    country: 'India',
    location: 'Log Huts Area, Old Manali',
    pricePerNight: 9500,
    rating: 4.7,
    reviewsCount: 290,
    amenities: ['Mountain View Balcony', 'Heated Pool', 'Fireside Lounge', 'In-house Spa'],
    roomType: 'Luxury Snow View Suite',
    category: '5-Star',
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '1.2 km from Mall Road'
  },
  {
    _id: 'hot-4b',
    name: 'Pinecrest Heritage Lodge',
    destination: 'Manali',
    country: 'India',
    location: 'Hadimba Temple Road',
    pricePerNight: 3200,
    rating: 4.2,
    reviewsCount: 140,
    amenities: ['Free Wi-Fi', 'Mountain Views', 'Bonfire Evening', 'Room Service'],
    roomType: 'Deluxe Cedar Room',
    category: '3-Star',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.5 km from Hadimba Temple'
  },
  {
    _id: 'hot-5',
    name: 'Zostel Manali Backpacker Hostel',
    destination: 'Manali',
    country: 'India',
    location: 'Old Manali Village',
    pricePerNight: 1200,
    rating: 4.6,
    reviewsCount: 420,
    amenities: ['Cafe & Social Lounge', 'High-Speed Wi-Fi', 'Game Room', 'Laundry'],
    roomType: 'Dormitory Bed / Private Attic Room',
    category: 'Hostel',
    image: 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '1.8 km from City Center'
  },
  {
    _id: 'hot-6',
    name: 'Rambagh Palace Jaipur',
    destination: 'Jaipur',
    country: 'India',
    location: 'Bhawani Singh Road',
    pricePerNight: 35000,
    rating: 4.9,
    reviewsCount: 510,
    amenities: ['Royal Gardens', 'Indoor & Outdoor Pools', 'Jharokha Dining', 'Peacock Gardens'],
    roomType: 'Palace Chamber Suite',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '2.5 km from City Palace'
  },
  {
    _id: 'hot-7',
    name: 'Haveli Kalwara Heritage Hotel',
    destination: 'Jaipur',
    country: 'India',
    location: 'Between Johari & Bapu Bazaar',
    pricePerNight: 3600,
    rating: 4.5,
    reviewsCount: 195,
    amenities: ['Rooftop Restaurant', 'Traditional Architecture', 'Courtyard', 'Free Wi-Fi'],
    roomType: 'Heritage Deluxe Room',
    category: 'Boutique',
    image: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.3 km from Hawa Mahal'
  },
  {
    _id: 'hot-8',
    name: 'Blanket Hotel & Spa Munnar',
    destination: 'Munnar',
    country: 'India',
    location: 'Attukad Waterfalls Road',
    pricePerNight: 11000,
    rating: 4.8,
    reviewsCount: 260,
    amenities: ['Waterfall View Pool', 'Ayurvedic Spa', 'Tea Garden Walk', 'Gym'],
    roomType: 'Honeymoon Valley Suite',
    category: '5-Star',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '3.0 km from Munnar Town'
  },
  {
    _id: 'hot-9',
    name: 'Riverside Heritage Houseboat',
    destination: 'Alleppey & Wayanad',
    country: 'India',
    location: 'Punnamada Lake Jetty',
    pricePerNight: 9500,
    rating: 4.7,
    reviewsCount: 310,
    amenities: ['Private Chef', 'Air-conditioned Bedrooms', 'Sun Deck Lounge', 'All Meals Included'],
    roomType: '2-Bedroom Luxury Houseboat',
    category: 'Resort',
    image: 'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.0 km on Lake Waters'
  },
  {
    _id: 'hot-10',
    name: 'The Grand Dragon Ladakh',
    destination: 'Ladakh (Leh)',
    country: 'India',
    location: 'Old Road Sheynam, Leh',
    pricePerNight: 14500,
    rating: 4.8,
    reviewsCount: 380,
    amenities: ['Oxygen Concentrators', 'Central Heating', 'Mountain Panorama', 'Bakery'],
    roomType: 'Heritage Mountain View Suite',
    category: '5-Star',
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '1.0 km from Main Bazaar'
  },
  {
    _id: 'hot-11',
    name: 'Soneva Jani Water Villa Resort',
    destination: 'Maldives',
    country: 'Maldives',
    location: 'Noonu Atoll',
    pricePerNight: 75000,
    rating: 4.9,
    reviewsCount: 420,
    amenities: ['Overwater Water Slide', 'Private Infinity Pool', 'Personal Butler', 'Stargazing Roof'],
    roomType: '1-Bedroom Water Retreat with Slide',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: 'Direct Speedboat / Seaplane Transfer'
  },
  {
    _id: 'hot-12',
    name: 'Kaani Palm Beach Hotel',
    destination: 'Maldives',
    country: 'Maldives',
    location: 'Maafushi Island Beachfront',
    pricePerNight: 8500,
    rating: 4.5,
    reviewsCount: 230,
    amenities: ['Rooftop Infinity Pool', 'Oceanfront Restaurant', 'Excursion Desk', 'Free Wi-Fi'],
    roomType: 'Ocean View Balcony Room',
    category: '4-Star',
    image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.1 km from Maafushi Bikini Beach'
  },
  {
    _id: 'hot-13',
    name: 'Phuket Marriott Resort & Spa',
    destination: 'Bangkok & Phuket',
    country: 'Thailand',
    location: 'Merlin Beach, Patong',
    pricePerNight: 12500,
    rating: 4.7,
    reviewsCount: 390,
    amenities: ['3 Lagoon Pools', 'Private Reef Beach', 'Kids Club', 'Thai Cooking School'],
    roomType: 'Deluxe Pool View Room',
    category: '5-Star',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '3.5 km from Patong Nightlife'
  },
  {
    _id: 'hot-13b',
    name: 'The Sukosol Hotel Bangkok',
    destination: 'Bangkok & Phuket',
    country: 'Thailand',
    location: 'Phaya Thai, Bangkok City',
    pricePerNight: 5500,
    rating: 4.4,
    reviewsCount: 310,
    amenities: ['Rooftop Swimming Pool', 'Lotus Spa', 'Near Skytrain Station', 'Buffet Restaurant'],
    roomType: 'Executive City Room',
    category: '4-Star',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.2 km from BTS Skytrain'
  },
  {
    _id: 'hot-14',
    name: 'Maya Ubud Resort & Spa',
    destination: 'Bali & Ubud',
    country: 'Indonesia',
    location: 'Petanu River Valley, Ubud',
    pricePerNight: 15000,
    rating: 4.8,
    reviewsCount: 450,
    amenities: ['Riverside Infinity Pool', 'Jungle Spa Pavilion', 'Yoga Deck', 'Shuttle to Ubud'],
    roomType: 'Heavenly Jungle Pool Villa',
    category: 'Resort',
    image: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '1.5 km from Ubud Palace'
  },
  {
    _id: 'hot-15',
    name: 'Marina Bay Sands Hotel',
    destination: 'Singapore',
    country: 'Singapore',
    location: '10 Bayfront Avenue',
    pricePerNight: 42000,
    rating: 4.8,
    reviewsCount: 890,
    amenities: ['Skypark Infinity Pool', 'Direct Mall Access', 'Rooftop Fine Dining', 'Fitness Center'],
    roomType: 'Sands Premier King Room',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: 'Direct in Marina Bay'
  },
  {
    _id: 'hot-16',
    name: 'Atlantis The Palm Dubai',
    destination: 'Dubai & Abu Dhabi',
    country: 'UAE',
    location: 'Crescent Road, Palm Jumeirah',
    pricePerNight: 38000,
    rating: 4.8,
    reviewsCount: 750,
    amenities: ['Aquaventure Waterpark Pass', 'Lost Chambers Aquarium', 'Private Beach', 'Fine Dining'],
    roomType: 'Ocean King Room',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.1 km from Palm Jumeirah'
  },
  {
    _id: 'hot-17',
    name: 'Pullman Paris Tour Eiffel',
    destination: 'Paris',
    country: 'France',
    location: '18 Avenue de Suffren, 15th Arr.',
    pricePerNight: 28000,
    rating: 4.6,
    reviewsCount: 620,
    amenities: ['Eiffel Tower View Balcony', 'Fitness Center', 'Organic Bistro', 'High-Speed Wi-Fi'],
    roomType: 'Deluxe Room with Eiffel View',
    category: '4-Star',
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.3 km from Eiffel Tower'
  },
  {
    _id: 'hot-18',
    name: 'Victoria-Jungfrau Grand Hotel & Spa',
    destination: 'Switzerland (Interlaken & Zurich)',
    country: 'Switzerland',
    location: 'Höheweg 41, Interlaken',
    pricePerNight: 48000,
    rating: 4.9,
    reviewsCount: 380,
    amenities: ['Spa Nescens', 'Jungfrau Peak Views', 'Indoor Thermal Pool', 'Gourmet Dining'],
    roomType: 'Jungfrau View Junior Suite',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.1 km from Interlaken Promenade'
  },
  {
    _id: 'hot-19',
    name: 'Taj Falaknuma Palace',
    destination: 'Hyderabad',
    country: 'India',
    location: 'Engine Bowli, Falaknuma',
    pricePerNight: 36000,
    rating: 4.9,
    reviewsCount: 640,
    amenities: ['Nizam Heritage Architecture', 'Jiva Spa', 'Palace Courtyard Pool', 'Fine Dining'],
    roomType: 'Palace Room',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '5.2 km from Charminar'
  },
  {
    _id: 'hot-20',
    name: 'Taj Krishna Hyderabad',
    destination: 'Hyderabad',
    country: 'India',
    location: 'Road No. 1, Banjara Hills',
    pricePerNight: 11500,
    rating: 4.7,
    reviewsCount: 510,
    amenities: ['Outdoor Swimming Pool', 'Landscaped Gardens', 'Spa & Fitness Center', 'Free Wi-Fi'],
    roomType: 'Luxury Grande Room',
    category: '5-Star',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '2.4 km from Hussain Sagar'
  },
  {
    _id: 'hot-21',
    name: 'Trident Hyderabad',
    destination: 'Hyderabad',
    country: 'India',
    location: 'Hitec City, Madhapur',
    pricePerNight: 9800,
    rating: 4.8,
    reviewsCount: 430,
    amenities: ['Infinity Pool', 'Complimentary Breakfast', 'Spa', 'High-Speed Wi-Fi'],
    roomType: 'Premier Club Room',
    category: '5-Star',
    image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '1.0 km from Hitec City'
  },
  {
    _id: 'hot-22',
    name: 'The Golkonda Hotel Hyderabad',
    destination: 'Hyderabad',
    country: 'India',
    location: 'Banjara Hills Main Road',
    pricePerNight: 5200,
    rating: 4.4,
    reviewsCount: 310,
    amenities: ['Swimming Pool', 'Melange Restaurant', 'Air Conditioning', 'Free Wi-Fi'],
    roomType: 'Executive Suite',
    category: '4-Star',
    image: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '2.8 km from Birla Mandir'
  },
  {
    _id: 'hot-23',
    name: 'Taj Lake Palace Udaipur',
    destination: 'Udaipur',
    country: 'India',
    location: 'Lake Pichola Island',
    pricePerNight: 42000,
    rating: 4.9,
    reviewsCount: 720,
    amenities: ['Private Boat Transfer', 'Lake Pichola Views', 'Jiva Boat Spa', 'Royal Dining'],
    roomType: 'Luxury Lake View Room',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.4 km from City Palace Jetty'
  },
  {
    _id: 'hot-24',
    name: 'The Oberoi Cecil Shimla',
    destination: 'Shimla',
    country: 'India',
    location: 'Chaura Maidan Road',
    pricePerNight: 18500,
    rating: 4.9,
    reviewsCount: 390,
    amenities: ['Heated Indoor Pool', 'Colonial Heritage Atrium', 'Mountain Views', 'Spa'],
    roomType: 'Premier Valley View Room',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1597074866923-dc0589150358?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '1.4 km from Mall Road'
  },
  {
    _id: 'hot-25',
    name: 'Novotel Visakhapatnam Varun Beach',
    destination: 'Visakhapatnam',
    country: 'India',
    location: 'Beach Road, Nowroji Road',
    pricePerNight: 7800,
    rating: 4.6,
    reviewsCount: 340,
    amenities: ['Bay of Bengal Infinity Pool', 'Beachfront Dining', 'Spa', 'Free Wi-Fi'],
    roomType: 'Sea Facing Superior Room',
    category: '5-Star',
    image: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.1 km from RK Beach'
  },
  {
    _id: 'hot-26',
    name: 'The Taj Mahal Palace Mumbai',
    destination: 'Mumbai & Lonavala',
    country: 'India',
    location: 'Apollo Bunder, Colaba',
    pricePerNight: 28000,
    rating: 4.9,
    reviewsCount: 980,
    amenities: ['Gateway of India Views', 'Jiva Spa', 'Outdoor Pool', '10 Restaurants'],
    roomType: 'Luxury Grande Sea View',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.1 km from Gateway of India'
  },
  {
    _id: 'hot-27',
    name: 'Park Hyatt Tokyo',
    destination: 'Tokyo',
    country: 'Japan',
    location: '3-7-1-2 Nishi-Shinjuku, Shinjuku-ku',
    pricePerNight: 45000,
    rating: 4.9,
    reviewsCount: 610,
    amenities: ['Skyline Pool', 'New York Grill', 'Club On The Park Spa', 'High-Speed Wi-Fi'],
    roomType: 'Park View King Room',
    category: 'Luxury',
    image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.8 km from Shinjuku Station'
  },
  {
    _id: 'hot-28',
    name: 'Shinjuku Prince Hotel',
    destination: 'Tokyo',
    country: 'Japan',
    location: '1-30-1 Kabukicho, Shinjuku-ku',
    pricePerNight: 12500,
    rating: 4.4,
    reviewsCount: 540,
    amenities: ['Direct Station Access', 'City Views', 'Restaurant', 'Free Wi-Fi'],
    roomType: 'Superior Twin Room',
    category: '4-Star',
    image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.2 km from Shinjuku Hub'
  },
  {
    _id: 'hot-29',
    name: 'Park Plaza Westminster Bridge London',
    destination: 'London',
    country: 'United Kingdom',
    location: '200 Westminster Bridge Road',
    pricePerNight: 24000,
    rating: 4.6,
    reviewsCount: 820,
    amenities: ['Big Ben Views', 'Indoor Swimming Pool', 'Mandara Spa', 'Free Wi-Fi'],
    roomType: 'Studio Suite',
    category: '4-Star',
    image: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=800&q=80',
    distanceFromCenter: '0.3 km from London Eye'
  }
];

function normalizeCityQuery(rawCity) {
  if (!rawCity) return 'Goa';
  const cleaned = rawCity
    .replace(/^(North|South)\s+/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .split(/&|,|\//)[0]
    .trim();

  const aliases = { Ladakh: 'Leh', Andaman: 'Port Blair', Switzerland: 'Interlaken' };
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
  if (/palace|taj|oberoi|marriott|hyatt|hilton/.test(nameLower)) return 'Luxury';
  if (nameLower.includes('hostel') || nameLower.includes('zostel')) return 'Hostel';
  if (nameLower.includes('boutique') || nameLower.includes('villa')) return 'Boutique';
  return '3-Star';
}

function estimatePriceINR(category, country, seedHash) {
  const isIndia = (country || '').toLowerCase() === 'india';
  const ranges = {
    Hostel: isIndia ? [700, 1600] : [2200, 4500],
    Budget: isIndia ? [1400, 2800] : [4500, 7500],
    '3-Star': isIndia ? [2800, 5500] : [7500, 12500],
    Boutique: isIndia ? [3800, 7500] : [9000, 15000],
    '4-Star': isIndia ? [5500, 9500] : [13000, 21000],
    Resort: isIndia ? [7000, 15000] : [16000, 32000],
    '5-Star': isIndia ? [9500, 19000] : [22000, 42000],
    Luxury: isIndia ? [14000, 28000] : [28000, 55000]
  };
  const [min, max] = ranges[category] || [3000, 6000];
  return Math.round((min + (seedHash % (max - min))) / 100) * 100;
}

function extractAmenities(tags) {
  const list = [];
  if (tags.internet_access === 'wlan' || tags.internet_access === 'yes') list.push('Free Wi-Fi');
  if (tags.swimming_pool === 'yes') list.push('Swimming Pool');
  if (tags.air_conditioning === 'yes') list.push('Air Conditioning');
  if (tags.restaurant === 'yes') list.push('In-House Dining');
  if (tags.parking === 'yes') list.push('Private Parking');
  for (const d of ['Free Wi-Fi', 'Air Conditioning', '24h Front Desk', 'Daily Housekeeping']) {
    if (list.length >= 4) break;
    if (!list.includes(d)) list.push(d);
  }
  return list.slice(0, 4);
}

/**
 * Direct browser-side OpenStreetMap Overpass query fallback.
 */
export async function fetchClientOsmHotels(rawDestination, limit = 14) {
  const cleanQuery = normalizeCityQuery(rawDestination);
  const cacheKey = cleanQuery.toLowerCase();
  const cached = clientHotelCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data.slice(0, limit);
  }

  try {
    const geoRes = await axios.get(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanQuery)}&count=1`,
      { timeout: 5000 }
    );
    const first = geoRes.data?.results?.[0];
    if (!first) return [];

    const ql = `[out:json][timeout:10];(node["tourism"~"^(hotel|resort|hostel|guest_house|motel)$"]["name"](around:10000,${first.latitude},${first.longitude});way["tourism"~"^(hotel|resort|hostel|guest_house|motel)$"]["name"](around:10000,${first.latitude},${first.longitude}););out body center qt 20;`;

    let elements = [];
    try {
      const requests = OVERPASS_ENDPOINTS.map(async (endpoint) => {
        const res = await axios.post(endpoint, `data=${encodeURIComponent(ql)}`, {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 5000
        });
        if (Array.isArray(res.data?.elements) && res.data.elements.length > 0) {
          return res.data.elements;
        }
        throw new Error(`Empty response from ${endpoint}`);
      });
      elements = await Promise.any(requests);
    } catch {
      elements = [];
    }

    const seen = new Set();
    const mapped = [];
    for (const el of elements) {
      const tags = el.tags || {};
      const name = (tags.name || '').trim();
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());

      const elLat = el.lat ?? el.center?.lat;
      const elLon = el.lon ?? el.center?.lon;
      const distKm =
        typeof elLat === 'number' && typeof elLon === 'number'
          ? haversineKm(first.latitude, first.longitude, elLat, elLon)
          : 1.5;

      const category = mapCategory(tags);
      const seedHash = name.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 1), el.id % 1000);
      const starNum = parseInt(tags.stars, 10);
      const rating = Number(
        (!Number.isNaN(starNum) ? Math.min(4.9, 3.8 + starNum * 0.2) : 4.1 + (seedHash % 8) * 0.1).toFixed(1)
      );
      const pool = CATEGORY_IMAGES[category] || CATEGORY_IMAGES['3-Star'];

      mapped.push({
        _id: `osm-${el.type}-${el.id}`,
        name,
        destination: rawDestination || first.name,
        city: first.name,
        country: first.country || 'International',
        location: [tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean).join(', ') || `${first.name} Central Area`,
        pricePerNight: estimatePriceINR(category, first.country, seedHash),
        rating,
        reviewsCount: 45 + (seedHash % 240),
        amenities: extractAmenities(tags),
        roomType: category === 'Hostel' ? 'Private Room / Shared Dorm' : 'Deluxe Room',
        category,
        image: pool[mapped.length % pool.length],
        distanceFromCenter: `${distKm.toFixed(1)} km from ${first.name} center`,
        website: tags.website || tags['contact:website'] || null,
        phone: tags.phone || tags['contact:phone'] || null,
        coordinates: typeof elLat === 'number' && typeof elLon === 'number' ? { lat: elLat, lon: elLon } : null,
        source: 'OpenStreetMap',
        isSampleData: false
      });
    }

    clientHotelCache.set(cacheKey, { timestamp: Date.now(), data: mapped });
    return mapped.slice(0, limit);
  } catch {
    return [];
  }
}

export function filterAndSortClientHotels(hotels, { destination, category, minRating, maxPrice, sort, search }) {
  let list = [...hotels];

  if (destination && destination !== 'All') {
    const destLower = destination.toLowerCase();
    const shortDest = destLower.replace(/^(north|south)\s+/i, '').split(/&|\(/)[0].trim();
    list = list.filter((h) => {
      const hDest = (h.destination || '').toLowerCase();
      const hCity = (h.city || '').toLowerCase();
      const hLoc = (h.location || '').toLowerCase();
      return (
        hDest.includes(destLower) ||
        (shortDest && (hDest.includes(shortDest) || hCity.includes(shortDest) || hLoc.includes(shortDest)))
      );
    });
  }

  if (category && category !== 'All') {
    const catLower = category.toLowerCase();
    list = list.filter((h) => h.category && h.category.toLowerCase().includes(catLower));
  }

  if (minRating && minRating !== '0') {
    list = list.filter((h) => h.rating >= Number(minRating));
  }

  if (maxPrice) {
    list = list.filter((h) => h.pricePerNight <= Number(maxPrice));
  }

  if (search && search.trim()) {
    const s = search.trim().toLowerCase();
    list = list.filter(
      (h) =>
        (h.name && h.name.toLowerCase().includes(s)) ||
        (h.destination && h.destination.toLowerCase().includes(s)) ||
        (h.city && h.city.toLowerCase().includes(s)) ||
        (h.location && h.location.toLowerCase().includes(s)) ||
        (h.country && h.country.toLowerCase().includes(s))
    );
  }

  if (sort === 'price_asc') list.sort((a, b) => a.pricePerNight - b.pricePerNight);
  else if (sort === 'price_desc') list.sort((a, b) => b.pricePerNight - a.pricePerNight);
  else list.sort((a, b) => b.rating - a.rating);

  return list;
}
