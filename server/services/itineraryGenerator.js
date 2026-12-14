import Destination from '../models/Destination.js';
import Hotel from '../models/Hotel.js';
import { isDBConnected } from '../config/db.js';
import { indianDestinations, internationalDestinations } from '../seed/destinationsData.js';
import { hotelsData } from '../seed/hotelsData.js';
import { fetchRealHotels } from './hotelService.js';

const allSeedDestinations = [...indianDestinations, ...internationalDestinations];

function findSeedDestination(destinationName) {
  if (!destinationName) return null;
  const target = destinationName.trim().toLowerCase();
  const shortTarget = target.replace(/^(north|south)\s+/i, '').split(/&|\(/)[0].trim();

  return (
    allSeedDestinations.find((d) => d.name.toLowerCase() === target) ||
    allSeedDestinations.find((d) => d.name.toLowerCase().includes(target)) ||
    (shortTarget && allSeedDestinations.find((d) => d.name.toLowerCase().includes(shortTarget))) ||
    allSeedDestinations.find((d) => d.state && d.state.toLowerCase().includes(shortTarget)) ||
    allSeedDestinations.find((d) => d.country && d.country.toLowerCase().includes(shortTarget)) ||
    null
  );
}

function matchSeedHotels(destName) {
  if (!destName) return [];
  const target = destName.trim().toLowerCase();
  const shortTarget = target.replace(/^(north|south)\s+/i, '').split(/&|\(/)[0].trim();

  return hotelsData.filter((h) => {
    const hDest = (h.destination || '').toLowerCase();
    const hCountry = (h.country || '').toLowerCase();
    return (
      hDest.includes(target) ||
      (shortTarget && (hDest.includes(shortTarget) || hCountry === shortTarget))
    );
  });
}

function mergeUniqueStays(primary, secondary) {
  const seen = new Set();
  const out = [];
  for (const item of [...primary, ...secondary]) {
    const key = (item.name || '').trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

export const generateItinerary = async (params) => {
  const {
    destinationName = 'Manali',
    budgetINR = 25000,
    durationDays = 3,
    travelers = { adults: 2, children: 0 },
    travelStyles = ['Adventure', 'Nature'],
    weatherCondition = 'Sunny'
  } = params;

  const numericBudget = Math.max(3000, Number(budgetINR) || 25000);
  const totalPeople = (Number(travelers.adults) || 1) + (Number(travelers.children) || 0);
  const days = Math.max(1, Math.min(14, Number(durationDays) || 3));
  const nights = Math.max(1, days);

  // 1. Resolve destination record safely (DB if connected, else seed catalog)
  let dest = null;
  if (isDBConnected()) {
    try {
      dest = await Destination.findOne({
        name: { $regex: destinationName, $options: 'i' }
      }).lean();
    } catch (err) {
      console.warn('[ItineraryGenerator] DB destination lookup skipped:', err.message);
    }
  }

  if (!dest) {
    dest = findSeedDestination(destinationName);
  }

  if (!dest) {
    dest = {
      name: destinationName,
      state: 'Curated Destination',
      country: 'Travel Spot',
      category: travelStyles[0] || 'Sightseeing & Culture',
      estimatedBudgetINR: numericBudget,
      activities: ['Local Sightseeing', 'Food Tasting', 'Culture Walk', 'Photography'],
      bestTime: 'Oct - Mar',
      attractions: [
        { name: `${destinationName} Heritage Square & Walk`, category: 'Heritage', estimatedCost: 300, weatherSuitability: 'All Weather' },
        { name: `${destinationName} Panoramic Viewpoint`, category: 'Nature', estimatedCost: 450, weatherSuitability: 'Sunny' },
        { name: `${destinationName} Local Craft Bazaar`, category: 'Shopping', estimatedCost: 400, weatherSuitability: 'Indoor' },
        { name: `${destinationName} Cultural Museum & Gallery`, category: 'Culture', estimatedCost: 250, weatherSuitability: 'Rainy' },
        { name: `${destinationName} Botanical Gardens & Promenade`, category: 'Relaxation', estimatedCost: 200, weatherSuitability: 'Sunny' },
        { name: `${destinationName} Sunset Cafe & Food Street`, category: 'Food', estimatedCost: 550, weatherSuitability: 'Sunny' }
      ]
    };
  }

  // 2. Gather matching hotels & hostels (DB + seed + live OpenStreetMap Overpass)
  let dbStays = [];
  if (isDBConnected()) {
    try {
      dbStays = await Hotel.find({
        destination: { $regex: dest.name.split(/&|\(/)[0].trim(), $options: 'i' }
      })
        .sort({ pricePerNight: 1 })
        .lean();
    } catch (err) {
      console.warn('[ItineraryGenerator] DB hotel lookup skipped:', err.message);
    }
  }

  const seedStays = matchSeedHotels(dest.name);
  const liveOsmStays = await fetchRealHotels(dest.name, 14);
  const allStays = mergeUniqueStays([...dbStays, ...seedStays], liveOsmStays);

  // Target accommodation allocation (~50% of trip budget, with full-budget ceiling)
  const stayBudgetCap = Math.round(numericBudget * 0.55);

  const enrichedStays = allStays
    .map((stay) => {
      const pricePerNight = Number(stay.pricePerNight) || 3000;
      const totalStayCost = pricePerNight * nights;
      const isHostelOrBudget = ['Hostel', 'Budget', 'Boutique', '3-Star'].includes(stay.category);
      const isIdealBudget = totalStayCost <= stayBudgetCap;
      const withinBudget = totalStayCost <= numericBudget;

      return {
        ...stay,
        nights,
        totalStayCost,
        isHostelOrBudget,
        isIdealBudget,
        withinBudget
      };
    })
    .sort((a, b) => {
      // Prioritize stays within ideal budget, then total budget, then hostels/affordable options
      if (a.isIdealBudget !== b.isIdealBudget) return a.isIdealBudget ? -1 : 1;
      if (a.withinBudget !== b.withinBudget) return a.withinBudget ? -1 : 1;
      if (a.isHostelOrBudget !== b.isHostelOrBudget) return a.isHostelOrBudget ? -1 : 1;
      return a.pricePerNight - b.pricePerNight;
    });

  const staysInBudget = enrichedStays.filter((s) => s.withinBudget);
  const sampleHotel = staysInBudget[0] || enrichedStays[0] || null;

  const estPricePerNight = sampleHotel
    ? sampleHotel.pricePerNight
    : Math.max(800, Math.round((numericBudget * 0.35) / nights));

  // 3. Calculate Cost Breakdown
  const accommodationCost = Math.round(estPricePerNight * nights);
  const foodCostPerDayPerPerson = Math.round(Math.max(450, (numericBudget * 0.22) / (days * totalPeople)));
  const totalFoodCost = foodCostPerDayPerPerson * days * totalPeople;

  const transportCost = Math.round(Math.max(1000, numericBudget * 0.15));
  const activitiesCost = Math.round(Math.max(1200, numericBudget * 0.16));
  const miscCost = Math.round(Math.max(800, numericBudget * 0.07));

  const totalEstimatedCost = accommodationCost + totalFoodCost + transportCost + activitiesCost + miscCost;

  // 4. Build Day-wise activities tailored to destination, weather, and preferences
  const baseAttractions =
    dest.attractions && dest.attractions.length > 0
      ? dest.attractions
      : [
          { name: `Historic City Tour of ${dest.name}`, category: 'Sightseeing', estimatedCost: 500, weatherSuitability: 'Sunny' },
          { name: `${dest.name} Popular Local Market`, category: 'Shopping', estimatedCost: 300, weatherSuitability: 'Indoor' },
          { name: `${dest.name} Nature Trail & Gardens`, category: 'Nature', estimatedCost: 200, weatherSuitability: 'Sunny' },
          { name: `${dest.name} Iconic Landmark & Photo Spot`, category: 'Heritage', estimatedCost: 400, weatherSuitability: 'All Weather' },
          { name: `${dest.name} Local Specialty Food Walk`, category: 'Food', estimatedCost: 600, weatherSuitability: 'All Weather' },
          { name: `${dest.name} Scenic Sunset Viewpoint`, category: 'Relaxation', estimatedCost: 250, weatherSuitability: 'Sunny' }
        ];

  const extraActivities = (dest.activities || []).map((act) => ({
    name: act,
    category: travelStyles[0] || 'Experience',
    estimatedCost: 450,
    weatherSuitability: 'All Weather'
  }));

  const attractionsPool = [...baseAttractions, ...extraActivities];
  while (attractionsPool.length < days * 3) {
    attractionsPool.push(
      { name: `${dest.name} Neighborhood Discovery Walk`, category: 'Culture', estimatedCost: 250, weatherSuitability: 'All Weather' },
      { name: `${dest.name} Regional Cuisine Tasting`, category: 'Food', estimatedCost: 500, weatherSuitability: 'Indoor' },
      { name: `${dest.name} Evening Promenade & Crafts`, category: 'Relaxation', estimatedCost: 300, weatherSuitability: 'All Weather' }
    );
  }

  const itineraryDays = [];
  const weatherIsRainy = weatherCondition.toLowerCase().includes('rain');
  const weatherIsCold = weatherCondition.toLowerCase().includes('cold') || weatherCondition.toLowerCase().includes('snow');
  const styleLabel = travelStyles.length > 0 ? travelStyles.slice(0, 2).join(' & ') : 'Discovery';

  for (let i = 1; i <= days; i++) {
    const morningAttr = attractionsPool[(i * 3 - 3) % attractionsPool.length];
    const afternoonAttr = attractionsPool[(i * 3 - 2) % attractionsPool.length];
    const eveningAttr = attractionsPool[(i * 3 - 1) % attractionsPool.length];

    const morningActivity = {
      timeSlot: 'Morning',
      title: morningAttr.name,
      place: `${dest.name} — ${morningAttr.category || 'Sightseeing'} Zone`,
      description:
        weatherIsRainy && morningAttr.weatherSuitability === 'Outdoor'
          ? `Explore ${morningAttr.name} with rain gear or visit the nearby covered heritage gallery.`
          : `Start Day ${i} with ${morningAttr.name}, ideal for ${styleLabel.toLowerCase()} travelers.`,
      estimatedCost: Math.round(morningAttr.estimatedCost || 300) * totalPeople,
      weatherSuitability: weatherIsRainy ? 'Covered / Indoor' : weatherIsCold ? 'Warm Attire Needed' : 'Sunny Outdoor',
      duration: '3 Hours'
    };

    const afternoonActivity = {
      timeSlot: 'Afternoon',
      title: `Local Lunch & ${afternoonAttr.name}`,
      place: `${dest.name} Central District`,
      description: `Enjoy authentic regional cuisine followed by a guided afternoon session at ${afternoonAttr.name}.`,
      estimatedCost: Math.round((afternoonAttr.estimatedCost || 350) + 350) * totalPeople,
      weatherSuitability: 'All Weather',
      duration: '3.5 Hours'
    };

    const eveningActivity = {
      timeSlot: 'Evening',
      title: `${eveningAttr.name} & Evening Leisure`,
      place: `${dest.name} Downtown & Promenade`,
      description:
        i === 1 && sampleHotel
          ? `Check in at ${sampleHotel.name} (${sampleHotel.category}) and unwind at ${eveningAttr.name}.`
          : `Relax during your Day ${i} evening at ${eveningAttr.name} with local snacks and sunset views.`,
      estimatedCost: Math.round(eveningAttr.estimatedCost || 300) * totalPeople,
      weatherSuitability: weatherIsCold ? 'Fireside / Cozy Indoor' : 'Pleasant Evening Outdoor',
      duration: '2.5 Hours'
    };

    const dayPhase =
      i === 1
        ? 'Arrival, Check-in & Orientation'
        : i === days
          ? 'Final Highlights & Departure'
          : `${styleLabel} Exploration`;

    itineraryDays.push({
      dayNumber: i,
      title: `Day ${i}: ${dest.name} — ${dayPhase}`,
      activities: [morningActivity, afternoonActivity, eveningActivity]
    });
  }

  return {
    destination: dest.name,
    country: dest.country || 'India',
    state: dest.state || '',
    durationDays: days,
    nights,
    budgetINR: numericBudget,
    travelersCount: totalPeople,
    travelStyles,
    weatherCondition,
    itinerary: itineraryDays,
    costBreakdown: {
      accommodation: accommodationCost,
      food: totalFoodCost,
      transport: transportCost,
      activities: activitiesCost,
      miscellaneous: miscCost,
      totalEstimated: totalEstimatedCost
    },
    sampleHotel,
    recommendedStays: enrichedStays
  };
};
