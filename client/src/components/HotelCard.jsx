import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Star, MapPin, Check, ArrowRight, X, ExternalLink, Globe, Phone, Compass, Sparkles } from 'lucide-react';

export default function HotelCard({ hotel }) {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);

  const {
    name,
    destination,
    city,
    country,
    location,
    pricePerNight,
    rating = 4.5,
    reviewsCount = 120,
    amenities = [],
    roomType = 'Deluxe Room',
    category = '3-Star',
    image,
    distanceFromCenter = '1.2 km from center',
    website,
    phone,
    coordinates,
    source
  } = hotel;

  const isLiveOsm = source === 'OpenStreetMap';
  const mapUrl =
    coordinates && typeof coordinates.lat === 'number' && typeof coordinates.lon === 'number'
      ? `https://www.openstreetmap.org/?mlat=${coordinates.lat}&mlon=${coordinates.lon}#map=17/${coordinates.lat}/${coordinates.lon}`
      : null;

  const handlePlanHere = () => {
    setShowModal(false);
    navigate('/itinerary', {
      state: {
        destination: city || destination || 'Manali',
        budget: Math.max(Number(pricePerNight || 5000) * 4, 15000),
        duration: 3
      }
    });
  };

  return (
    <>
      <div className="interactive-card bg-[#131920] rounded-2xl overflow-hidden shadow-card-dark border border-[#232E3C] hover:border-[#B2D959]/50 hover:shadow-glow-green transition-all duration-300 group flex flex-col md:flex-row h-full">
        
        {/* Image */}
        <div className="relative md:w-2/5 h-48 md:h-auto overflow-hidden bg-[#0B0F14]">
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
          />
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
            <span className="bg-[#0B0F14]/85 backdrop-blur-md text-[#FFF449] border border-[#232E3C] text-[10px] font-extrabold px-2.5 py-1 rounded-lg">
              {category}
            </span>
            {isLiveOsm && (
              <span className="bg-[#0B0F14]/85 backdrop-blur-md text-[#B2D959] border border-[#B2D959]/40 text-[10px] font-extrabold px-2 py-1 rounded-lg flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B2D959]" />
                <span>Live OSM</span>
              </span>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="p-5 md:w-3/5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#B2D959] block">
                  {city || destination}{country ? `, ${country}` : ''}
                </span>
                <h3 className="text-base font-bold text-white group-hover:text-[#FFF449] transition-colors mt-0.5">
                  {name}
                </h3>
              </div>
              
              <div className="flex items-center gap-1 bg-[#0B0F14] text-[#FFF449] px-2.5 py-1 rounded-lg text-xs font-extrabold border border-[#232E3C] shrink-0">
                <Star className="w-3.5 h-3.5 fill-[#FFF449] text-[#FFF449]" />
                <span>{rating}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium mt-2">
              <MapPin className="w-3.5 h-3.5 text-[#7EC151] shrink-0" />
              <span className="truncate">{location} • {distanceFromCenter}</span>
            </div>

            {/* Amenities */}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {amenities.slice(0, 4).map((amenity, idx) => (
                <span
                  key={idx}
                  className="text-[10px] font-semibold bg-[#1A222C] text-gray-300 border border-[#232E3C] px-2.5 py-0.5 rounded-md flex items-center gap-1"
                >
                  <Check className="w-3 h-3 text-[#B2D959]" />
                  {amenity}
                </span>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-[#232E3C] flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                Estimated Price / Night
              </span>
              <div className="text-lg font-extrabold text-white">
                ₹{Number(pricePerNight).toLocaleString('en-IN')}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="px-4 py-2 rounded-xl bg-gradient-brand hover:bg-gradient-brand-hover text-[#0B0F14] font-extrabold text-xs shadow-glow-yellow hover:scale-105 active:scale-95 transition-all flex items-center gap-1"
            >
              <span>View Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

      </div>

      {/* Hotel Detail Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-[#131920] border border-[#232E3C] rounded-3xl max-w-lg w-full overflow-hidden shadow-card-dark text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-52 bg-[#0B0F14]">
              <img src={image} alt={name} className="w-full h-full object-cover opacity-85" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#131920] via-transparent to-black/30" />
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close details"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#0B0F14]/85 border border-[#232E3C] flex items-center justify-center text-white hover:text-[#FFF449] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-3 left-5 flex items-center gap-2">
                <span className="bg-[#0B0F14]/90 text-[#FFF449] border border-[#232E3C] text-[10px] font-extrabold px-2.5 py-1 rounded-lg">
                  {category}
                </span>
                {isLiveOsm && (
                  <span className="bg-[#0B0F14]/90 text-[#B2D959] border border-[#B2D959]/40 text-[10px] font-extrabold px-2.5 py-1 rounded-lg">
                    Live OpenStreetMap Data
                  </span>
                )}
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#B2D959]">
                      {city || destination}{country ? `, ${country}` : ''}
                    </span>
                    <h3 className="text-xl font-black text-white mt-0.5">{name}</h3>
                  </div>
                  <div className="flex items-center gap-1 bg-[#0B0F14] text-[#FFF449] px-3 py-1 rounded-lg text-xs font-extrabold border border-[#232E3C] shrink-0">
                    <Star className="w-3.5 h-3.5 fill-[#FFF449] text-[#FFF449]" />
                    <span>{rating}</span>
                    <span className="text-gray-400 font-normal">({reviewsCount})</span>
                  </div>
                </div>

                <p className="text-xs text-gray-400 flex items-center gap-1.5 mt-2">
                  <MapPin className="w-3.5 h-3.5 text-[#7EC151] shrink-0" />
                  <span>{location} • {distanceFromCenter}</span>
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#0B0F14] border border-[#232E3C] flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                    Room Style
                  </span>
                  <span className="text-xs font-bold text-white">{roomType}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                    Estimated Price / Night
                  </span>
                  <span className="text-lg font-black text-[#FFF449]">
                    ₹{Number(pricePerNight).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-300 block">
                  Amenities & Facilities
                </span>
                <div className="flex flex-wrap gap-2">
                  {amenities.map((amenity, idx) => (
                    <span
                      key={idx}
                      className="text-xs font-semibold bg-[#1A222C] text-gray-200 border border-[#232E3C] px-3 py-1 rounded-lg flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5 text-[#B2D959]" />
                      {amenity}
                    </span>
                  ))}
                </div>
              </div>

              {(website || phone || mapUrl) && (
                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  {mapUrl && (
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F14] border border-[#232E3C] text-[#B2D959] hover:border-[#B2D959] font-semibold transition-colors"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      <span>View on Map</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {website && (
                    <a
                      href={website.startsWith('http') ? website : `https://${website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F14] border border-[#232E3C] text-[#FFF449] hover:border-[#FFF449] font-semibold transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>Official Website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {phone && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B0F14] border border-[#232E3C] text-gray-300 font-medium">
                      <Phone className="w-3.5 h-3.5 text-[#7EC151]" />
                      <span>{phone}</span>
                    </span>
                  )}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#232E3C]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#1A222C] text-gray-200 font-bold text-xs border border-[#232E3C] hover:bg-[#232E3C] transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handlePlanHere}
                  className="px-5 py-2.5 rounded-xl bg-gradient-brand hover:bg-gradient-brand-hover text-[#0B0F14] font-black text-xs shadow-glow-yellow transition-all flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Plan Trip Here</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
