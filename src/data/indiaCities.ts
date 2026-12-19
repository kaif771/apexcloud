export interface IndiaCityReference {
  city: string;
  state: string;
  lat: number;
  lng: number;
  aliases: string[];
  tier: 'primary' | 'major' | 'regional';
}

/**
 * Verified city-center coordinates (WGS84 latitude/longitude) for major Indian cities.
 * Strictly geographic reference data — contains zero participant or event records.
 */
export const INDIA_CITIES: IndiaCityReference[] = [
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, aliases: ['mumbai', 'bombay', 'navi mumbai', 'thane'], tier: 'primary' },
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, aliases: ['pune', 'poona', 'pimpri'], tier: 'primary' },
  { city: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209, aliases: ['delhi', 'new delhi', 'ncr', 'noida', 'gurugram', 'gurgaon'], tier: 'primary' },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946, aliases: ['bengaluru', 'bangalore'], tier: 'primary' },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, aliases: ['hyderabad', 'secunderabad'], tier: 'primary' },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, aliases: ['chennai', 'madras'], tier: 'primary' },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639, aliases: ['kolkata', 'calcutta'], tier: 'primary' },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714, aliases: ['ahmedabad'], tier: 'major' },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, aliases: ['jaipur'], tier: 'major' },
  { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, aliases: ['lucknow'], tier: 'major' },
  { city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126, aliases: ['bhopal'], tier: 'major' },
  { city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, aliases: ['kochi', 'cochin', 'ernakulam'], tier: 'major' },
  { city: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794, aliases: ['chandigarh'], tier: 'major' },
  { city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311, aliases: ['surat'], tier: 'major' },
  { city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882, aliases: ['nagpur'], tier: 'major' },
  { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577, aliases: ['indore'], tier: 'major' },
  { city: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376, aliases: ['patna'], tier: 'major' },
  { city: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362, aliases: ['guwahati'], tier: 'major' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185, aliases: ['visakhapatnam', 'vizag'], tier: 'regional' },
  { city: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245, aliases: ['bhubaneswar'], tier: 'regional' },
  { city: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lng: 76.9366, aliases: ['thiruvananthapuram', 'trivandrum'], tier: 'regional' },
  { city: 'Vadodara', state: 'Gujarat', lat: 22.3072, lng: 73.1812, aliases: ['vadodara', 'baroda'], tier: 'regional' },
  { city: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558, aliases: ['coimbatore'], tier: 'regional' },
  { city: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739, aliases: ['varanasi', 'banaras'], tier: 'regional' },
  { city: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lng: 78.0322, aliases: ['dehradun'], tier: 'regional' },
  { city: 'Panaji', state: 'Goa', lat: 15.4909, lng: 73.8278, aliases: ['panaji', 'goa'], tier: 'regional' },
  { city: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lng: 77.1734, aliases: ['shimla'], tier: 'regional' },
  { city: 'Srinagar', state: 'Jammu and Kashmir', lat: 34.0837, lng: 74.7973, aliases: ['srinagar'], tier: 'regional' },
  { city: 'Gangtok', state: 'Sikkim', lat: 27.3314, lng: 88.6138, aliases: ['gangtok'], tier: 'regional' },
  { city: 'Imphal', state: 'Manipur', lat: 24.817, lng: 93.9368, aliases: ['imphal'], tier: 'regional' },
];

export const INDIA_GEO_ATTRIBUTION =
  'State boundaries: GADM / geohacker/india (india_telengana.geojson), simplified for 3D WebGL rendering.';
