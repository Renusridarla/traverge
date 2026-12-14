import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, IndianRupee, Calendar, Users, Sliders, Check, Sparkles } from 'lucide-react';

const DOMESTIC_OPTIONS = [
  { value: 'Manali', label: 'Manali (Himachal Pradesh)' },
  { value: 'North Goa', label: 'Goa (North & South)' },
  { value: 'Hyderabad', label: 'Hyderabad (Telangana)' },
  { value: 'Jaipur', label: 'Jaipur (Rajasthan)' },
  { value: 'Udaipur', label: 'Udaipur (Rajasthan)' },
  { value: 'Shimla', label: 'Shimla (Himachal Pradesh)' },
  { value: 'Munnar', label: 'Munnar (Kerala)' },
  { value: 'Alleppey & Wayanad', label: 'Alleppey & Wayanad (Kerala)' },
  { value: 'Visakhapatnam', label: 'Visakhapatnam (Andhra Pradesh)' },
  { value: 'Mumbai & Lonavala', label: 'Mumbai & Lonavala (Maharashtra)' },
  { value: 'Coorg & Chikmagalur', label: 'Coorg (Karnataka)' },
  { value: 'Ladakh (Leh)', label: 'Leh Ladakh' },
  { value: 'Tawang', label: 'Tawang (Arunachal Pradesh)' },
  { value: 'Kaziranga National Park', label: 'Kaziranga (Assam)' },
  { value: 'Shillong & Cherrapunji', label: 'Shillong & Cherrapunji (Meghalaya)' },
  { value: 'Agra & Mathura', label: 'Agra & Mathura (Uttar Pradesh)' },
  { value: 'Varanasi & Ayodhya', label: 'Varanasi & Ayodhya (Uttar Pradesh)' },
  { value: 'Rishikesh & Haridwar', label: 'Rishikesh & Haridwar (Uttarakhand)' }
];

const INTERNATIONAL_OPTIONS = [
  { value: 'Maldives', label: 'Maldives' },
  { value: 'Bangkok & Phuket', label: 'Thailand (Bangkok & Phuket)' },
  { value: 'Bali & Ubud', label: 'Indonesia (Bali & Ubud)' },
  { value: 'Singapore', label: 'Singapore' },
  { value: 'Dubai & Abu Dhabi', label: 'UAE (Dubai & Abu Dhabi)' },
  { value: 'Paris', label: 'France (Paris)' },
  { value: 'Switzerland (Interlaken & Zurich)', label: 'Switzerland' },
  { value: 'Tokyo', label: 'Japan (Tokyo)' },
  { value: 'London', label: 'United Kingdom (London)' },
  { value: 'Kuala Lumpur & Langkawi', label: 'Malaysia' },
  { value: 'Santorini & Athens', label: 'Greece (Santorini & Athens)' },
  { value: 'Istanbul & Cappadocia', label: 'Turkey' },
  { value: 'Sydney & Melbourne', label: 'Australia' },
  { value: 'New York & Las Vegas', label: 'United States' }
];

export default function TripPlanner({ onPlanSubmit, initialValues = null, autoSubmit = false }) {
  const navigate = useNavigate();

  const initialDest = initialValues?.destination || 'Manali';
  const isInitIntl = INTERNATIONAL_OPTIONS.some(
    (o) => o.value.toLowerCase() === initialDest.toLowerCase()
  );
  const isPresetDom = DOMESTIC_OPTIONS.some(
    (o) => o.value.toLowerCase() === initialDest.toLowerCase()
  );

  const [tripType, setTripType] = useState(
    initialValues?.tripType || (isInitIntl ? 'international' : 'domestic')
  );
  const [useCustomPlace, setUseCustomPlace] = useState(!isPresetDom && !isInitIntl);
  const [destination, setDestination] = useState(initialDest);
  const [customCity, setCustomCity] = useState(!isPresetDom && !isInitIntl ? initialDest : '');
  const [budget, setBudget] = useState(String(initialValues?.budget || '25000'));
  const [startDate, setStartDate] = useState(initialValues?.startDate || '2026-10-15');
  const [endDate, setEndDate] = useState(() => {
    if (initialValues?.endDate) return initialValues.endDate;
    const days = Number(initialValues?.duration) || 3;
    const end = new Date('2026-10-15');
    end.setDate(end.getDate() + days);
    return end.toISOString().split('T')[0];
  });
  const [adults, setAdults] = useState(Number(initialValues?.travelers?.adults) || 2);
  const [children, setChildren] = useState(Number(initialValues?.travelers?.children) || 0);
  const [selectedStyles, setSelectedStyles] = useState(
    initialValues?.travelStyles || ['Nature', 'Adventure']
  );

  const budgetOptions = [
    { label: '₹10,000', value: '10000' },
    { label: '₹15,000', value: '15000' },
    { label: '₹25,000', value: '25000' },
    { label: '₹50,000', value: '50000' },
    { label: '₹1,00,000', value: '100000' },
    { label: '₹2,00,000+', value: '200000' }
  ];

  const preferencesList = [
    'Adventure', 'Nature', 'Beaches', 'Culture', 'Food', 'Shopping', 'Relaxation', 'Luxury'
  ];

  const calculateDuration = (start, end) => {
    if (!start || !end) return 3;
    const d1 = new Date(start);
    const d2 = new Date(end);
    const diffTime = Math.abs(d2 - d1);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 1;
  };

  useEffect(() => {
    if (!initialValues?.destination) return;
    const nextDest = initialValues.destination;
    const intlMatch = INTERNATIONAL_OPTIONS.some(
      (o) => o.value.toLowerCase() === nextDest.toLowerCase()
    );
    const domMatch = DOMESTIC_OPTIONS.some(
      (o) => o.value.toLowerCase() === nextDest.toLowerCase()
    );
    setTripType(intlMatch ? 'international' : 'domestic');
    setUseCustomPlace(!domMatch && !intlMatch);
    if (!domMatch && !intlMatch) setCustomCity(nextDest);
    setDestination(nextDest);
    if (initialValues.budget) setBudget(String(initialValues.budget));
  }, [initialValues?.destination, initialValues?.budget]);

  const emitPlan = (overrides = {}) => {
    const nextDest =
      overrides.destination !== undefined
        ? overrides.destination
        : useCustomPlace
          ? customCity.trim() || destination
          : destination;
    const nextStart = overrides.startDate ?? startDate;
    const nextEnd = overrides.endDate ?? endDate;

    const tripParams = {
      destination: nextDest,
      tripType: overrides.tripType ?? tripType,
      budget: overrides.budget ?? budget,
      startDate: nextStart,
      endDate: nextEnd,
      duration: calculateDuration(nextStart, nextEnd),
      travelers: {
        adults: overrides.adults ?? adults,
        children: overrides.children ?? children
      },
      travelStyles: overrides.travelStyles ?? selectedStyles
    };

    if (onPlanSubmit) {
      onPlanSubmit(tripParams);
    } else {
      navigate('/itinerary', { state: tripParams });
    }
  };

  const toggleStyle = (styleName) => {
    let nextStyles = selectedStyles;
    if (selectedStyles.includes(styleName)) {
      if (selectedStyles.length > 1) {
        nextStyles = selectedStyles.filter((s) => s !== styleName);
      }
    } else {
      nextStyles = [...selectedStyles, styleName];
    }
    setSelectedStyles(nextStyles);
    if (autoSubmit && onPlanSubmit) {
      emitPlan({ travelStyles: nextStyles });
    }
  };

  const handleDestinationSelect = (val) => {
    if (val === '__custom__') {
      setUseCustomPlace(true);
      return;
    }
    setUseCustomPlace(false);
    setDestination(val);
    if (autoSubmit && onPlanSubmit) {
      emitPlan({ destination: val });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    emitPlan();
  };

  const activeOptions = tripType === 'domestic' ? DOMESTIC_OPTIONS : INTERNATIONAL_OPTIONS;

  return (
    <div className="interactive-card bg-[#131920]/90 backdrop-blur-xl rounded-2xl p-6 sm:p-8 shadow-card-dark border border-[#232E3C] hover:border-[#FFF449]/50 transition-all duration-300">
      
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#232E3C]">
        <div className="w-10 h-10 rounded-xl bg-gradient-brand text-[#0B0F14] flex items-center justify-center font-black shadow-glow-yellow">
          <Sliders className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">Smart Travel Dashboard</h2>
          <p className="text-xs font-normal text-gray-400">
            Select a destination, budget, and stay dates to view hostels/hotels in budget and your day-wise trip plan
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Domestic / International Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[#B2D959]">Type:</span>
          <div className="inline-flex bg-[#0B0F14] p-1 rounded-lg border border-[#232E3C]">
            <button
              type="button"
              onClick={() => {
                setTripType('domestic');
                setUseCustomPlace(false);
                setDestination('Manali');
                if (autoSubmit && onPlanSubmit) emitPlan({ tripType: 'domestic', destination: 'Manali' });
              }}
              className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
                tripType === 'domestic'
                  ? 'bg-gradient-brand text-[#0B0F14] shadow-xs'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Domestic (India)
            </button>
            <button
              type="button"
              onClick={() => {
                setTripType('international');
                setUseCustomPlace(false);
                setDestination('Maldives');
                if (autoSubmit && onPlanSubmit) emitPlan({ tripType: 'international', destination: 'Maldives' });
              }}
              className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
                tripType === 'international'
                  ? 'bg-gradient-brand text-[#0B0F14] shadow-xs'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              International
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Destination */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#FFF449]" />
              Destination
            </label>
            <select
              value={useCustomPlace ? '__custom__' : destination}
              onChange={(e) => handleDestinationSelect(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F14] border border-[#232E3C] text-white font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#FFF449] transition-all cursor-pointer"
            >
              {activeOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
              <option value="__custom__">Other / Type Any City...</option>
            </select>

            {useCustomPlace && (
              <input
                type="text"
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                placeholder="Type city (e.g. Ooty, Pune, Seoul)"
                className="w-full mt-2 px-3.5 py-2 rounded-lg bg-[#0B0F14] border border-[#B2D959]/60 text-white font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#FFF449]"
              />
            )}
          </div>

          {/* Budget */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
              <IndianRupee className="w-3.5 h-3.5 text-[#B2D959]" />
              Total Trip Budget (INR)
            </label>
            <select
              value={budgetOptions.some((b) => b.value === budget) ? budget : '25000'}
              onChange={(e) => {
                setBudget(e.target.value);
                if (autoSubmit && onPlanSubmit) emitPlan({ budget: e.target.value });
              }}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B0F14] border border-[#232E3C] text-white font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#FFF449] transition-all cursor-pointer"
            >
              {budgetOptions.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>

          {/* Dates */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#7EC151]" />
              Stay Dates ({calculateDuration(startDate, endDate)} Days)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (autoSubmit && onPlanSubmit) emitPlan({ startDate: e.target.value });
                }}
                className="w-full px-2 py-2 rounded-lg bg-[#0B0F14] border border-[#232E3C] text-white font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#FFF449]"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  if (autoSubmit && onPlanSubmit) emitPlan({ endDate: e.target.value });
                }}
                className="w-full px-2 py-2 rounded-lg bg-[#0B0F14] border border-[#232E3C] text-white font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-[#FFF449]"
              />
            </div>
          </div>

          {/* Travelers */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#FFF449]" />
              Travelers
            </label>
            <div className="flex items-center gap-3 bg-[#0B0F14] p-2 rounded-lg border border-[#232E3C] justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-300">Adults:</span>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={adults}
                  onChange={(e) => {
                    const v = Math.max(1, parseInt(e.target.value, 10) || 1);
                    setAdults(v);
                    if (autoSubmit && onPlanSubmit) emitPlan({ adults: v });
                  }}
                  className="w-12 text-center py-1 rounded bg-[#131920] border border-[#232E3C] text-white font-bold text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-300">Kids:</span>
                <input
                  type="number"
                  min="0"
                  max="10"
                  value={children}
                  onChange={(e) => {
                    const v = Math.max(0, parseInt(e.target.value, 10) || 0);
                    setChildren(v);
                    if (autoSubmit && onPlanSubmit) emitPlan({ children: v });
                  }}
                  className="w-12 text-center py-1 rounded bg-[#131920] border border-[#232E3C] text-white font-bold text-xs"
                />
              </div>
            </div>
          </div>

        </div>

        {/* Preferences */}
        <div className="space-y-2 pt-2">
          <label className="text-xs font-bold text-gray-300 block">
            Travel Preferences:
          </label>
          <div className="flex flex-wrap gap-2">
            {preferencesList.map((pref) => {
              const selected = selectedStyles.includes(pref);
              return (
                <button
                  type="button"
                  key={pref}
                  onClick={() => toggleStyle(pref)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    selected
                      ? 'bg-gradient-brand text-[#0B0F14] shadow-glow-yellow scale-[1.03]'
                      : 'bg-[#0B0F14] text-gray-300 hover:bg-[#1A222C] border border-[#232E3C]'
                  }`}
                >
                  <span>{pref}</span>
                  {selected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Generate Trip Plan CTA */}
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-brand hover:bg-gradient-brand-hover text-[#0B0F14] font-black text-sm shadow-glow-yellow hover:scale-105 transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Generate Trip Plan
          </button>
        </div>

      </form>
    </div>
  );
}
