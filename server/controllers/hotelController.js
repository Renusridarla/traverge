import Hotel from '../models/Hotel.js';
import { isDBConnected } from '../config/db.js';
import { hotelsData } from '../seed/hotelsData.js';
import { fetchRealHotels, findCachedHotelById } from '../services/hotelService.js';

function filterAndSortHotels(hotelsList, { destination, category, minPrice, maxPrice, minRating, sort, search }) {
  let list = [...hotelsList];

  if (destination && destination !== 'All') {
    const destLower = destination.toLowerCase();
    const shortDest = destLower.replace(/^(north|south)\s+/i, '').split(/&|\(/)[0].trim();
    list = list.filter(h => {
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
    list = list.filter(h => h.category && h.category.toLowerCase().includes(catLower));
  }

  if (minPrice) {
    list = list.filter(h => h.pricePerNight >= Number(minPrice));
  }

  if (maxPrice) {
    list = list.filter(h => h.pricePerNight <= Number(maxPrice));
  }

  if (minRating && minRating !== '0') {
    list = list.filter(h => h.rating >= Number(minRating));
  }

  if (search) {
    const s = search.toLowerCase();
    list = list.filter(h =>
      (h.name && h.name.toLowerCase().includes(s)) ||
      (h.destination && h.destination.toLowerCase().includes(s)) ||
      (h.city && h.city.toLowerCase().includes(s)) ||
      (h.location && h.location.toLowerCase().includes(s)) ||
      (h.country && h.country.toLowerCase().includes(s)) ||
      (h.category && h.category.toLowerCase().includes(s))
    );
  }

  if (sort === 'price_asc') {
    list.sort((a, b) => a.pricePerNight - b.pricePerNight);
  } else if (sort === 'price_desc') {
    list.sort((a, b) => b.pricePerNight - a.pricePerNight);
  } else if (sort === 'rating') {
    list.sort((a, b) => b.rating - a.rating);
  } else {
    list.sort((a, b) => (b.rating - a.rating) || ((b.reviewsCount || 0) - (a.reviewsCount || 0)));
  }

  return list;
}

function mergeUniqueHotels(primaryList, liveList) {
  const seen = new Set();
  const merged = [];

  for (const item of [...primaryList, ...liveList]) {
    const key = (item.name || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  return merged;
}

export const getHotels = async (req, res) => {
  try {
    const { destination, city, category, minPrice, maxPrice, minRating, sort, search } = req.query;

    let baseHotels = [];
    if (isDBConnected()) {
      try {
        const dbHotels = await Hotel.find({}).lean();
        if (dbHotels && dbHotels.length > 0) {
          baseHotels = dbHotels;
        }
      } catch (dbErr) {
        console.warn('[Hotel DB Notice] Using seed fallback data');
      }
    }

    if (baseHotels.length === 0) {
      baseHotels = hotelsData;
    }

    // Determine target city for live OpenStreetMap Overpass lookup
    let liveHotels = [];
    const targetCity =
      (city && city.trim()) ||
      (destination && destination !== 'All' ? destination : null) ||
      (search && search.trim().length >= 3 ? search.trim() : null);

    if (targetCity) {
      liveHotels = await fetchRealHotels(targetCity, 16);
    } else if (!destination || destination === 'All') {
      // Enrich default view with live OSM hotels for a popular Indian hub
      liveHotels = await fetchRealHotels('Goa', 8);
    }

    const combined = mergeUniqueHotels(baseHotels, liveHotels);
    const filtered = filterAndSortHotels(combined, {
      destination: city && city.trim() ? city.trim() : destination,
      category,
      minPrice,
      maxPrice,
      minRating,
      sort,
      search
    });

    res.json({
      success: true,
      count: filtered.length,
      liveCount: filtered.filter(h => h.source === 'OpenStreetMap').length,
      data: filtered
    });
  } catch (err) {
    const fallbackData = filterAndSortHotels(hotelsData, req.query);
    res.json({ success: true, count: fallbackData.length, liveCount: 0, data: fallbackData });
  }
};

export const getHotelById = async (req, res) => {
  try {
    let hotel = findCachedHotelById(req.params.id);

    if (!hotel && isDBConnected()) {
      try {
        if (req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
          hotel = await Hotel.findById(req.params.id);
        }
      } catch (dbErr) {
        console.warn('[Hotel DB Notice] Using seed fallback for ID');
      }
    }

    if (!hotel) {
      hotel = hotelsData.find(h => h._id === req.params.id || h.name === req.params.id);
    }

    if (!hotel) {
      return res.status(404).json({ success: false, message: 'Hotel not found' });
    }
    res.json({ success: true, data: hotel });
  } catch (err) {
    const hotel =
      findCachedHotelById(req.params.id) ||
      hotelsData.find(h => h._id === req.params.id || h.name === req.params.id);
    if (hotel) {
      return res.json({ success: true, data: hotel });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};
