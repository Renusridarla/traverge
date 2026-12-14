import {
  CURATED_HOTELS_FALLBACK,
  fetchClientOsmHotels,
  filterAndSortClientHotels
} from './osmHotels';

export function enrichStaysWithBudget(stays, budgetINR, nights = 3) {
  const numericBudget = Math.max(3000, Number(budgetINR) || 25000);
  const safeNights = Math.max(1, Number(nights) || 3);
  const stayBudgetCap = Math.round(numericBudget * 0.55);

  const seen = new Set();
  return stays
    .filter((stay) => {
      const key = (stay.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((stay) => {
      const pricePerNight = Number(stay.pricePerNight) || 3000;
      const totalStayCost = pricePerNight * safeNights;
      const isHostelOrBudget = ['Hostel', 'Budget', 'Boutique', '3-Star'].includes(stay.category);
      const isIdealBudget = totalStayCost <= stayBudgetCap;
      const withinBudget = totalStayCost <= numericBudget;

      return {
        ...stay,
        nights: safeNights,
        totalStayCost,
        isHostelOrBudget,
        isIdealBudget,
        withinBudget
      };
    })
    .sort((a, b) => {
      if (a.isIdealBudget !== b.isIdealBudget) return a.isIdealBudget ? -1 : 1;
      if (a.withinBudget !== b.withinBudget) return a.withinBudget ? -1 : 1;
      if (a.isHostelOrBudget !== b.isHostelOrBudget) return a.isHostelOrBudget ? -1 : 1;
      return a.pricePerNight - b.pricePerNight;
    });
}

export function recalculateCostBreakdown(currentBreakdown, selectedStay, nights) {
  if (!currentBreakdown || !selectedStay) return currentBreakdown;
  const safeNights = Math.max(1, Number(nights) || 3);
  const accommodation = Math.round(Number(selectedStay.pricePerNight) * safeNights);
  const food = Number(currentBreakdown.food) || 0;
  const transport = Number(currentBreakdown.transport) || 0;
  const activities = Number(currentBreakdown.activities) || 0;
  const miscellaneous = Number(currentBreakdown.miscellaneous) || 0;

  return {
    accommodation,
    food,
    transport,
    activities,
    miscellaneous,
    totalEstimated: accommodation + food + transport + activities + miscellaneous
  };
}

export async function generateClientItineraryFallback(params) {
  const {
    destination = 'Manali',
    budget = 25000,
    duration = 3,
    travelers = { adults: 2, children: 0 },
    travelStyles = ['Nature', 'Adventure']
  } = params;

  const numericBudget = Math.max(3000, Number(budget) || 25000);
  const days = Math.max(1, Math.min(14, Number(duration) || 3));
  const nights = days;
  const totalPeople = (Number(travelers?.adults) || 1) + (Number(travelers?.children) || 0);

  const curatedMatches = filterAndSortClientHotels(CURATED_HOTELS_FALLBACK, { destination });
  const osmMatches = await fetchClientOsmHotels(destination, 12);
  const recommendedStays = enrichStaysWithBudget([...curatedMatches, ...osmMatches], numericBudget, nights);

  const staysInBudget = recommendedStays.filter((s) => s.withinBudget);
  const sampleHotel = staysInBudget[0] || recommendedStays[0] || null;
  const estPricePerNight = sampleHotel
    ? sampleHotel.pricePerNight
    : Math.max(800, Math.round((numericBudget * 0.35) / nights));

  const accommodationCost = Math.round(estPricePerNight * nights);
  const foodCost = Math.round(Math.max(450, (numericBudget * 0.22) / (days * totalPeople))) * days * totalPeople;
  const transportCost = Math.round(Math.max(1000, numericBudget * 0.15));
  const activitiesCost = Math.round(Math.max(1200, numericBudget * 0.16));
  const miscCost = Math.round(Math.max(800, numericBudget * 0.07));

  const styleLabel = travelStyles.length > 0 ? travelStyles.slice(0, 2).join(' & ') : 'Discovery';
  const templates = [
    { name: `${destination} Central Heritage & Landmark Walk`, category: 'Heritage', cost: 300 },
    { name: `${destination} Scenic Viewpoint & Nature Trail`, category: 'Nature', cost: 450 },
    { name: `${destination} Local Craft Bazaar & Street Food`, category: 'Food & Culture', cost: 500 },
    { name: `${destination} Cultural Museum & Architecture Tour`, category: 'Culture', cost: 250 },
    { name: `${destination} Sunset Promenade & Waterfront`, category: 'Relaxation', cost: 200 },
    { name: `${destination} Signature Dining & Evening Market`, category: 'Food', cost: 550 }
  ];

  const itinerary = [];
  for (let i = 1; i <= days; i++) {
    const m = templates[(i * 3 - 3) % templates.length];
    const a = templates[(i * 3 - 2) % templates.length];
    const e = templates[(i * 3 - 1) % templates.length];

    const dayPhase =
      i === 1
        ? 'Arrival, Check-in & Orientation'
        : i === days
          ? 'Final Highlights & Departure'
          : `${styleLabel} Exploration`;

    itinerary.push({
      dayNumber: i,
      title: `Day ${i}: ${destination} — ${dayPhase}`,
      activities: [
        {
          timeSlot: 'Morning',
          title: m.name,
          place: `${destination} — ${m.category} Zone`,
          description: `Start Day ${i} with ${m.name}, tailored for ${styleLabel.toLowerCase()} travelers.`,
          estimatedCost: m.cost * totalPeople,
          weatherSuitability: 'Sunny Outdoor',
          duration: '3 Hours'
        },
        {
          timeSlot: 'Afternoon',
          title: `Local Lunch & ${a.name}`,
          place: `${destination} Central District`,
          description: `Enjoy regional cuisine followed by an afternoon exploration of ${a.name}.`,
          estimatedCost: (a.cost + 350) * totalPeople,
          weatherSuitability: 'All Weather',
          duration: '3.5 Hours'
        },
        {
          timeSlot: 'Evening',
          title: `${e.name} & Evening Leisure`,
          place: `${destination} Downtown & Promenade`,
          description:
            i === 1 && sampleHotel
              ? `Check in at ${sampleHotel.name} (${sampleHotel.category}) and unwind at ${e.name}.`
              : `Spend your Day ${i} evening at ${e.name} exploring local specialties.`,
          estimatedCost: e.cost * totalPeople,
          weatherSuitability: 'Pleasant Evening Outdoor',
          duration: '2.5 Hours'
        }
      ]
    });
  }

  return {
    destination,
    country: sampleHotel?.country || 'Travel Spot',
    state: '',
    durationDays: days,
    nights,
    budgetINR: numericBudget,
    travelersCount: totalPeople,
    travelStyles,
    weatherCondition: 'Sunny',
    itinerary,
    costBreakdown: {
      accommodation: accommodationCost,
      food: foodCost,
      transport: transportCost,
      activities: activitiesCost,
      miscellaneous: miscCost,
      totalEstimated: accommodationCost + foodCost + transportCost + activitiesCost + miscCost
    },
    sampleHotel,
    recommendedStays
  };
}
