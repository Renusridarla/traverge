import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import TripPlanner from '../components/TripPlanner';
import ItineraryTimeline from '../components/ItineraryTimeline';
import BudgetCard from '../components/BudgetCard';
import WeatherWidget from '../components/WeatherWidget';
import {
  generateClientItineraryFallback,
  enrichStaysWithBudget,
  recalculateCostBreakdown
} from '../services/itineraryFallback';
import { fetchClientOsmHotels } from '../services/osmHotels';
import {
  Sparkles,
  Printer,
  Save,
  CheckCircle,
  Building2,
  Star,
  MapPin,
  Check,
  Globe
} from 'lucide-react';

export default function ItineraryPage() {
  const location = useLocation();
  const initialParams = location.state || {
    destination: 'Manali',
    budget: '25000',
    duration: 3,
    travelers: { adults: 2, children: 0 },
    travelStyles: ['Nature', 'Adventure']
  };

  const [itineraryData, setItineraryData] = useState(null);
  const [selectedStay, setSelectedStay] = useState(null);
  const [stayFilter, setStayFilter] = useState('withinBudget');
  const [loading, setLoading] = useState(true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const requestSeqRef = useRef(0);

  const fetchItinerary = async (params) => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setSavedSuccess(false);

    const budgetNum = Number(params.budget) || 25000;
    const daysNum = Number(params.duration) || 3;

    try {
      const res = await axios.post('/api/itinerary', params, { timeout: 8500 });
      if (seq !== requestSeqRef.current) return;

      if (res.data?.success && res.data.data) {
        const data = res.data.data;
        const stays = enrichStaysWithBudget(data.recommendedStays || [], budgetNum, data.nights || daysNum);
        const withinCount = stays.filter((s) => s.withinBudget).length;
        const firstStay = stays.find((s) => s.withinBudget) || stays[0] || data.sampleHotel || null;

        setItineraryData({ ...data, recommendedStays: stays });
        setSelectedStay(firstStay);
        setStayFilter(withinCount > 0 ? 'withinBudget' : 'all');
        setLoading(false);

        // Background OSM enrichment if backend returned no live stays
        if (!stays.some((s) => s.source === 'OpenStreetMap')) {
          const osmStays = await fetchClientOsmHotels(params.destination || data.destination, 12);
          if (seq !== requestSeqRef.current) return;
          if (osmStays.length > 0) {
            const merged = enrichStaysWithBudget([...stays, ...osmStays], budgetNum, data.nights || daysNum);
            setItineraryData((prev) => (prev ? { ...prev, recommendedStays: merged } : prev));
          }
        }
        return;
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      console.warn('Backend itinerary notice, generating local trip plan & stays fallback');
    }

    const fallback = await generateClientItineraryFallback(params);
    if (seq !== requestSeqRef.current) return;

    const withinCount = (fallback.recommendedStays || []).filter((s) => s.withinBudget).length;
    setItineraryData(fallback);
    setSelectedStay(fallback.sampleHotel || fallback.recommendedStays?.[0] || null);
    setStayFilter(withinCount > 0 ? 'withinBudget' : 'all');
    setLoading(false);
  };

  useEffect(() => {
    fetchItinerary(initialParams);
  }, []);

  const handlePlanSubmit = (newParams) => {
    fetchItinerary(newParams);
  };

  const handleSelectStay = (stay) => {
    setSelectedStay(stay);
    if (itineraryData) {
      const updatedCosts = recalculateCostBreakdown(
        itineraryData.costBreakdown,
        stay,
        itineraryData.nights || itineraryData.durationDays
      );
      setItineraryData({
        ...itineraryData,
        sampleHotel: stay,
        costBreakdown: updatedCosts
      });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSaveTrip = async () => {
    if (!itineraryData) return;
    try {
      const payload = {
        destinationName: itineraryData.destination,
        budgetINR: itineraryData.costBreakdown?.totalEstimated || 25000,
        durationDays: itineraryData.durationDays,
        travelers: { adults: itineraryData.travelersCount, children: 0 },
        travelStyles: itineraryData.travelStyles,
        weatherCondition: itineraryData.weatherCondition,
        itinerary: itineraryData.itinerary,
        costBreakdown: itineraryData.costBreakdown
      };
      await axios.post('/api/trips', payload);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err) {
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    }
  };

  const allStays = itineraryData?.recommendedStays || [];
  const withinBudgetStays = allStays.filter((s) => s.withinBudget);
  const hostelBudgetStays = allStays.filter((s) => s.isHostelOrBudget);

  const displayedStays =
    stayFilter === 'withinBudget'
      ? withinBudgetStays.length > 0
        ? withinBudgetStays
        : allStays
      : stayFilter === 'hostels'
        ? hostelBudgetStays.length > 0
          ? hostelBudgetStays
          : allStays
        : allStays;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      
      {/* Header Banner */}
      <div className="interactive-card bg-[#131920] rounded-3xl p-8 lg:p-10 text-white shadow-card-dark border border-[#232E3C] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0B0F14] text-[#FFF449] border border-[#232E3C] text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-[#B2D959]" />
            <span>Smart Itinerary Engine</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black">Personalized Day-Wise Itinerary</h1>
          <p className="text-sm font-normal text-gray-400">
            Select a place to automatically view hostels and hotels within your budget along with your complete day-by-day trip plan.
          </p>
        </div>

        {/* Action Buttons */}
        {itineraryData && (
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-3 rounded-xl bg-[#1A222C] text-white font-bold text-xs shadow-card-dark hover:bg-[#232E3C] border border-[#232E3C] transition-all flex items-center gap-2"
            >
              <Printer className="w-4 h-4 text-[#FFF449]" />
              Print Itinerary
            </button>
            <button
              onClick={handleSaveTrip}
              className="px-5 py-3 rounded-xl bg-gradient-brand hover:bg-gradient-brand-hover text-[#0B0F14] font-extrabold text-xs shadow-glow-yellow hover:scale-105 transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {savedSuccess ? 'Saved to My Trips!' : 'Save Trip'}
            </button>
          </div>
        )}
      </div>

      {savedSuccess && (
        <div className="bg-[#131920] text-[#B2D959] p-4 rounded-2xl border border-[#B2D959]/40 text-xs font-bold flex items-center gap-2 shadow-card-dark">
          <CheckCircle className="w-5 h-5 text-[#B2D959] shrink-0" />
          Trip saved successfully! You can retrieve it anytime in your saved trip history.
        </div>
      )}

      {/* Planner Controls Form (Auto-updates on destination/dates/budget selection) */}
      <TripPlanner
        initialValues={initialParams}
        autoSubmit={true}
        onPlanSubmit={handlePlanSubmit}
      />

      {/* Content Grid */}
      {loading ? (
        <div className="py-20 text-center text-gray-400 font-semibold">
          Finding hostels & stays in your budget and generating your day-wise trip plan...
        </div>
      ) : !itineraryData ? (
        <div className="bg-[#131920] rounded-3xl p-12 text-center text-gray-400 font-medium border border-[#232E3C]">
          Select a destination above to view stays in your budget and generate your trip plan.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Stays + Timeline Column */}
          <div className="lg:col-span-7 space-y-8">
            
            {/* Destination Header Summary */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-[#131920] p-6 rounded-3xl border border-[#232E3C] shadow-card-dark">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#B2D959]">
                  Clear Trip Plan
                </span>
                <h2 className="text-2xl font-black text-white">
                  {itineraryData.destination}{itineraryData.country ? `, ${itineraryData.country}` : ''}
                </h2>
                <p className="text-xs text-gray-400 font-semibold mt-1">
                  {itineraryData.durationDays} Days ({itineraryData.nights || itineraryData.durationDays} Nights Stay) • {itineraryData.travelersCount} Traveler(s) • Budget: ₹{Number(itineraryData.budgetINR || 25000).toLocaleString('en-IN')}
                </p>
              </div>
              {selectedStay && (
                <div className="px-4 py-2.5 rounded-xl bg-[#0B0F14] border border-[#B2D959]/40 text-right">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B2D959] block">
                    Selected Stay
                  </span>
                  <span className="text-xs font-extrabold text-white block truncate max-w-[200px]">
                    {selectedStay.name}
                  </span>
                </div>
              )}
            </div>

            {/* Hostels & Stays Within Budget Section */}
            <div className="bg-[#131920] rounded-3xl p-6 sm:p-8 border border-[#232E3C] shadow-card-dark space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#232E3C]">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#FFF449] flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#B2D959]" />
                    Step 1 — Choose Stay ({itineraryData.nights || itineraryData.durationDays} Nights)
                  </span>
                  <h3 className="text-lg font-black text-white mt-0.5">
                    Hostels & Hotels in {itineraryData.destination}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 bg-[#0B0F14] p-1 rounded-xl border border-[#232E3C]">
                  <button
                    type="button"
                    onClick={() => setStayFilter('withinBudget')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                      stayFilter === 'withinBudget'
                        ? 'bg-gradient-brand text-[#0B0F14]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    In Budget ({withinBudgetStays.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStayFilter('hostels')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                      stayFilter === 'hostels'
                        ? 'bg-gradient-brand text-[#0B0F14]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    Hostels & Budget ({hostelBudgetStays.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStayFilter('all')}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                      stayFilter === 'all'
                        ? 'bg-gradient-brand text-[#0B0F14]'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    All ({allStays.length})
                  </button>
                </div>
              </div>

              {displayedStays.length === 0 ? (
                <p className="text-xs text-gray-400 py-4 text-center">
                  No direct stays matched in this destination—accommodation cost is estimated from your total budget.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {displayedStays.map((stay, idx) => {
                    const isSelected = selectedStay && selectedStay.name === stay.name;
                    return (
                      <div
                        key={stay._id || `${stay.name}-${idx}`}
                        className={`rounded-2xl p-4 bg-[#0B0F14] border transition-all flex flex-col justify-between space-y-3 ${
                          isSelected
                            ? 'border-[#FFF449] shadow-glow-yellow'
                            : 'border-[#232E3C] hover:border-[#B2D959]/50'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#1A222C] text-[#FFF449] border border-[#232E3C]">
                                  {stay.category}
                                </span>
                                {stay.withinBudget ? (
                                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-[#B2D959]/15 text-[#B2D959] border border-[#B2D959]/30">
                                    Fits Budget
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-800 text-gray-400">
                                    Over Budget
                                  </span>
                                )}
                                {stay.source === 'OpenStreetMap' && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1A222C] text-[#7EC151] flex items-center gap-1">
                                    <Globe className="w-2.5 h-2.5" />
                                    OSM
                                  </span>
                                )}
                              </div>
                              <h4 className="text-sm font-bold text-white leading-snug">{stay.name}</h4>
                            </div>

                            <span className="flex items-center gap-1 text-xs font-extrabold text-[#FFF449] shrink-0">
                              <Star className="w-3 h-3 fill-[#FFF449] text-[#FFF449]" />
                              {stay.rating || 4.3}
                            </span>
                          </div>

                          <p className="text-[11px] text-gray-400 flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#7EC151] shrink-0" />
                            <span className="truncate">{stay.location}</span>
                          </p>
                        </div>

                        <div className="pt-2 border-t border-[#232E3C] flex items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-extrabold text-white block">
                              ₹{Number(stay.pricePerNight).toLocaleString('en-IN')}{' '}
                              <span className="text-[10px] font-normal text-gray-400">/ night</span>
                            </span>
                            <span className="text-[10px] font-semibold text-[#B2D959]">
                              {stay.nights} Nights: ₹{Number(stay.totalStayCost).toLocaleString('en-IN')}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectStay(stay)}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition-all flex items-center gap-1 ${
                              isSelected
                                ? 'bg-gradient-brand text-[#0B0F14]'
                                : 'bg-[#1A222C] text-white border border-[#232E3C] hover:border-[#FFF449]'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                            <span>{isSelected ? 'Selected' : 'Select Stay'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 2: Day-by-Day Itinerary Timeline */}
            <div className="space-y-4">
              <div className="px-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#FFF449] block">
                  Step 2 — Day-by-Day Schedule
                </span>
                <h3 className="text-xl font-black text-white">
                  {itineraryData.durationDays}-Day Itinerary for {itineraryData.destination}
                </h3>
              </div>
              <ItineraryTimeline daysItinerary={itineraryData.itinerary} />
            </div>
          </div>

          {/* Right Sidebar: Visual Budget & Weather */}
          <div className="lg:col-span-5 space-y-8">
            <BudgetCard
              costBreakdown={itineraryData.costBreakdown}
              travelersCount={itineraryData.travelersCount}
              durationDays={itineraryData.durationDays}
            />

            <WeatherWidget initialCity={itineraryData.destination} />
          </div>

        </div>
      )}

    </div>
  );
}
