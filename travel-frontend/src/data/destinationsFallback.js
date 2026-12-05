// Local fallback destinations so Explore & Home render immediately while backend wakes up
export const FALLBACK_DESTINATIONS = [
  {
    id: "goa",
    name: "Goa",
    country: "India",
    region: "South Asia",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=900&q=80",
    tags: ["Beaches", "Nightlife", "Food"],
    bestMonths: "Nov – Feb",
    avgCost: 15000,
    vibe: "Relaxed Coastal",
    description: "Sun-drenched beaches, Portuguese heritage quarters, spice plantations, and vibrant coastal shacks.",
    highlights: ["Baga & Palolem Beaches", "Fontainhas Latin Quarter", "Dudhsagar Falls"],
    lat: 15.2993,
    lng: 74.124,
  },
  {
    id: "jaipur",
    name: "Jaipur",
    country: "India",
    region: "South Asia",
    image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=900&q=80",
    tags: ["Heritage", "Culture", "Shopping"],
    bestMonths: "Oct – Mar",
    avgCost: 12000,
    vibe: "Royal Heritage",
    description: "The Pink City blends sandstone palaces, hilltop forts, bustling bazaars, and Rajasthani hospitality.",
    highlights: ["Amber Fort", "Hawa Mahal", "Johari Bazaar"],
    lat: 26.9124,
    lng: 75.7873,
  },
  {
    id: "manali",
    name: "Manali",
    country: "India",
    region: "South Asia",
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=900&q=80",
    tags: ["Mountains", "Adventure", "Nature"],
    bestMonths: "Mar – Jun, Dec – Jan",
    avgCost: 18000,
    vibe: "Alpine Escape",
    description: "Cedar valleys, snow-dusted passes, riverside cafes, and high-altitude trekking trails.",
    highlights: ["Solang Valley", "Old Manali Cafes", "Atal Tunnel & Sissu"],
    lat: 32.2432,
    lng: 77.1892,
  },
  {
    id: "kerala",
    name: "Alleppey & Munnar",
    country: "India",
    region: "South Asia",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=80",
    tags: ["Nature", "Wellness", "Food"],
    bestMonths: "Sep – Mar",
    avgCost: 22000,
    vibe: "Tropical Serenity",
    description: "Emerald tea plantations, tranquil backwater houseboats, and Ayurvedic retreats.",
    highlights: ["Alleppey Backwaters", "Munnar Tea Estates", "Fort Kochi"],
    lat: 9.4981,
    lng: 76.3388,
  },
  {
    id: "bali",
    name: "Bali",
    country: "Indonesia",
    region: "Southeast Asia",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80",
    tags: ["Beaches", "Wellness", "Nature"],
    bestMonths: "Apr – Oct",
    avgCost: 45000,
    vibe: "Island Sanctuary",
    description: "Terraced rice paddies in Ubud, cliffside temples, surf breaks, and boutique villas.",
    highlights: ["Ubud Rice Terraces", "Uluwatu Temple", "Nusa Penida"],
    lat: -8.4095,
    lng: 115.1889,
  },
  {
    id: "kyoto",
    name: "Kyoto",
    country: "Japan",
    region: "East Asia",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80",
    tags: ["Culture", "Heritage", "Food"],
    bestMonths: "Mar – May, Oct – Nov",
    avgCost: 85000,
    vibe: "Zen & Craftsmanship",
    description: "Vermilion torii gates, bamboo groves, kaiseki dining, and centuries-old wooden shrines.",
    highlights: ["Fushimi Inari", "Arashiyama Bamboo Grove", "Gion District"],
    lat: 35.0116,
    lng: 135.7681,
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    region: "Europe",
    image: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80",
    tags: ["Romantic", "Culture", "Food"],
    bestMonths: "Apr – Jun, Sep – Oct",
    avgCost: 95000,
    vibe: "Art & Cafe Culture",
    description: "Haussmann boulevards, world-class museums, riverside bookstalls, and neighborhood patisseries.",
    highlights: ["Louvre Museum", "Montmartre", "Seine River Cruise"],
    lat: 48.8566,
    lng: 2.3522,
  },
  {
    id: "dubai",
    name: "Dubai",
    country: "UAE",
    region: "Middle East",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80",
    tags: ["Luxury", "City", "Shopping"],
    bestMonths: "Nov – Mar",
    avgCost: 65000,
    vibe: "Futuristic Oasis",
    description: "Record-breaking skylines, desert dune safaris, traditional souks, and waterfront dining.",
    highlights: ["Burj Khalifa", "Al Fahidi Historic District", "Desert Safari"],
    lat: 25.2048,
    lng: 55.2708,
  },
];

export function getWishlist() {
  try {
    return JSON.parse(localStorage.getItem("trippulse-wishlist") || "[]");
  } catch {
    return [];
  }
}

export function toggleWishlistItem(id) {
  const current = getWishlist();
  const next = current.includes(id)
    ? current.filter((x) => x !== id)
    : [...current, id];
  localStorage.setItem("trippulse-wishlist", JSON.stringify(next));
  return next;
}
