import Destination from '../models/Destination.js';
import Hotel from '../models/Hotel.js';
import { isDBConnected } from '../config/db.js';
import { indianDestinations, internationalDestinations } from '../seed/destinationsData.js';
import { hotelsData } from '../seed/hotelsData.js';

const allSeedDestinations = [...indianDestinations, ...internationalDestinations];

export const getRecommendations = async (params) => {
  const {
    budgetINR = 30000,
    destinationName = '',
    durationDays = 3,
    weatherCondition = 'Sunny',
    travelStyles = [],
    travelersCount = 1
  } = params;

  let dests = [];
  if (isDBConnected()) {
    try {
      let destQuery = {};
      if (destinationName) {
        destQuery = { name: { $regex: destinationName, $options: 'i' } };
      }
      dests = await Destination.find(destQuery).lean();
    } catch (err) {
      console.warn('[RecommendationEngine] DB destination lookup skipped:', err.message);
    }
  }

  if (dests.length === 0) {
    dests = destinationName
      ? allSeedDestinations.filter((d) => d.name.toLowerCase().includes(destinationName.toLowerCase()))
      : allSeedDestinations;
  }

  // Sort destinations based on budget suitability & category match with travelStyles
  const scoredDests = dests.map((dest) => {
    let score = 50;

    if (dest.estimatedBudgetINR <= budgetINR) {
      score += 30;
    } else if (dest.estimatedBudgetINR <= budgetINR * 1.25) {
      score += 15;
    } else {
      score -= 20;
    }

    if (travelStyles.length > 0) {
      const matchCount = travelStyles.filter(
        (style) =>
          (dest.activities || []).some((act) => act.toLowerCase().includes(style.toLowerCase())) ||
          (dest.category || '').toLowerCase().includes(style.toLowerCase())
      ).length;
      score += matchCount * 15;
    }

    score += (dest.rating || 4.5) * 5;
    return { ...dest, matchScore: Math.round(score) };
  });

  scoredDests.sort((a, b) => b.matchScore - a.matchScore);

  const targetDestName = destinationName || (scoredDests[0] ? scoredDests[0].name : 'Goa');
  let hotels = [];

  if (isDBConnected()) {
    try {
      hotels = await Hotel.find({
        destination: { $regex: targetDestName, $options: 'i' }
      })
        .sort({ rating: -1 })
        .limit(6)
        .lean();
    } catch (err) {
      console.warn('[RecommendationEngine] DB hotel lookup skipped:', err.message);
    }
  }

  if (hotels.length === 0) {
    const shortTarget = targetDestName.toLowerCase().replace(/^(north|south)\s+/i, '').split(/&|\(/)[0].trim();
    hotels = hotelsData
      .filter((h) => h.destination && h.destination.toLowerCase().includes(shortTarget))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 6);
  }

  return {
    topDestinations: scoredDests.slice(0, 6),
    recommendedHotels: hotels,
    querySummary: {
      budgetINR,
      durationDays,
      weatherCondition,
      travelStyles,
      travelersCount
    }
  };
};
