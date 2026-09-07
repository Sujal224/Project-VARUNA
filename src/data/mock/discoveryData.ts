/**
 * VARUNA Live Discovery & Weather News Data
 * Curated real-time maritime bulletins, satellite remote sensing reports, and oceanographic discoveries.
 */

import { WeatherNewsArticle, MarineDiscoveryItem } from '../../domain/models/discovery';

export const MOCK_WEATHER_ARTICLES: WeatherNewsArticle[] = [
  {
    id: 'news-01',
    title: 'Southwest Monsoon Wind Shear Eases: 48-Hour Favorable Coastal Swell Window Opens',
    summary: 'A localized atmospheric ridge across the western Bay of Bengal has dampened offshore gusts to 12-14 km/h, reducing coastal wave chop to 0.8m.',
    content: `The India Meteorological Department (IMD) marine monitoring station confirms a noticeable deceleration in regional wind shear across nautical sectors 3 through 7. 

Satellite scatterometer data verifies that surface wind speeds have dropped below 15 km/h, accompanied by an organized swell period extending to 9.2 seconds. This produces exceptionally coherent sea conditions suited for all vessel tonnage.

Captains departing from Visakhapatnam and adjacent harbors can expect negligible drift angle and optimal fuel economy on eastward routes over the next 48 hours.`,
    category: 'meteorology',
    severity: 'favorable',
    source: 'IMD Marine Division',
    sourceBadge: 'MET OFFICIAL',
    timestamp: '14m ago',
    readTimeMinutes: 2,
    author: 'Chief Meteorologist Dr. R. Sengupta',
    telemetrySnapshot: {
      windSpeedKmh: 13.5,
      windDirection: 'WSW (245°)',
      swellHeightM: 0.9,
      swellPeriodSec: 9.2,
      seaTemperatureC: 28.6,
      barometricPressureHpa: 1013.8,
    },
    keyTakeaway: 'Serene 48-hour navigation window with minimal swell turbulence.',
    recommendedAction: 'Execute scheduled offshore transit or longline operations within the next 48h to capitalize on low hydrodynamic resistance.',
    coordinates: { latitude: 17.68, longitude: 83.32 },
    tags: ['Calm Sea', 'Monsoon Drift', 'Fuel Economy', 'Bay of Bengal'],
  },
  {
    id: 'news-02',
    title: 'High-Density Chlorophyll Bloom Detected along 200m Shelf: Pelagic Migration Surge',
    summary: 'Ocean color radiometry from the Oceansat-3 satellite reveals a massive chlorophyll-a plume 22 NM east of the continental shelf break.',
    content: `INCOIS (Indian National Centre for Ocean Information Services) has issued an updated Potential Fishing Zone advisory following high-resolution thermal front mapping.

A pronounced thermal divergence (28.4°C vs 26.8°C) along the outer continental shelf has triggered significant vertical mixing, resulting in chlorophyll-a densities exceeding 2.6 mg/m³. Pelagic schools including Yellowfin Tuna and Indian Mackerel are aggregating in high densities along the boundary shear line.

Commercial fishing vessels operating within coordinates 17°42'N, 83°48'E report catch-per-unit-effort (CPUE) increases of up to 40% over baseline.`,
    category: 'pfz',
    severity: 'hotspot',
    source: 'INCOIS Remote Sensing',
    sourceBadge: 'PFZ SATELLITE',
    timestamp: '48m ago',
    readTimeMinutes: 3,
    author: 'Oceanographer K. Murthy',
    telemetrySnapshot: {
      seaTemperatureC: 28.2,
      chlorophyllDensity: '2.6 mg/m³',
      swellHeightM: 1.1,
      swellPeriodSec: 8.4,
      windSpeedKmh: 15.0,
      windDirection: 'SW (220°)',
    },
    keyTakeaway: 'High-probability pelagic aggregation zone along the 200-meter isobath.',
    recommendedAction: 'Deploy surface gillnets and midwater lines parallel to the 28.2°C thermal boundary gradient for maximum strike rate.',
    coordinates: { latitude: 17.70, longitude: 83.80 },
    tags: ['PFZ Intel', 'Chlorophyll Surge', 'Yellowfin Tuna', 'Shelf Break'],
  },
  {
    id: 'news-03',
    title: 'Cyclonic Circulation Watch: Low-Pressure Disturbance Forming in South Andaman Basin',
    summary: 'Satellite multi-sensor radar tracks an early-stage convective cluster 420 NM southeast; current trajectories suggest minimal coastal impact.',
    content: `Regional Maritime Early Warning Sentinel systems have picked up persistent cyclonic vortices in the south Andaman basin at latitude 9.4°N, longitude 89.2°E.

Current barometric telemetry registers a modest central depression of 1006 hPa with peripheral wind speeds near 35 km/h. Global forecasting models indicate a steady north-northwestward track that keeps coastal shipping lanes in a safe envelope for at least 96 hours.

Captains planning deep sea voyages past the 88th meridian should monitor hourly barometric telemetry updates and maintain radio watch on VHF Ch-16.`,
    category: 'warnings',
    severity: 'warning',
    source: 'Coast Guard Maritime Safety',
    sourceBadge: 'EARLY WATCH',
    timestamp: '2h ago',
    readTimeMinutes: 4,
    author: 'Naval Operations Commander S. Iyer',
    telemetrySnapshot: {
      barometricPressureHpa: 1006.4,
      windSpeedKmh: 34.0,
      windDirection: 'ENE (065°)',
      swellHeightM: 2.3,
      swellPeriodSec: 6.8,
    },
    keyTakeaway: 'Distant low-pressure cluster monitored; nearshore waters remain unaffected.',
    recommendedAction: 'Check daily synoptic forecasts prior to long-range departures toward the Andaman Sea.',
    coordinates: { latitude: 11.20, longitude: 88.50 },
    tags: ['Low Pressure', 'Synoptic Watch', 'Andaman Basin', 'VHF Watch'],
  },
  {
    id: 'news-04',
    title: 'Mesoscale Cold-Core Eddy Enhances Surface Nutrient Upwelling in Central Bay',
    summary: 'Autonomous Argo buoyancy floats document a 65 km diameter cyclonic eddy generating upward vertical transport of cold nutrient-rich waters.',
    content: `A mesoscale cold-core eddy has been cataloged by autonomous marine glider fleets operating in the central ocean transect. 

The eddy exhibits a sea-surface height anomaly of -14 cm and sea surface temperature depressions of approximately 1.5°C relative to surrounding waters. This cyclonic rotation drives dynamic upwelling from 180m depth, supplying silicates and nitrates to upper photic zones.

Marine researchers and fleet coordinators can expect rapid biological productivity blooms to mature across the next 3 to 5 operational days.`,
    category: 'currents',
    severity: 'discovery',
    source: 'Global Ocean AI Consortium',
    sourceBadge: 'OCEAN DISCOVERY',
    timestamp: '4h ago',
    readTimeMinutes: 3,
    author: 'Dr. Elena Rostova',
    telemetrySnapshot: {
      seaTemperatureC: 26.9,
      chlorophyllDensity: '3.1 mg/m³',
      swellHeightM: 1.3,
      swellPeriodSec: 7.9,
      windSpeedKmh: 18.2,
      windDirection: 'S (185°)',
    },
    keyTakeaway: 'Active cyclonic upwelling eddy creating a fertile nursery zone.',
    recommendedAction: 'Chart waypoint coordinates at the periphery of the eddy where drift current velocity aids troll speed.',
    coordinates: { latitude: 16.45, longitude: 84.80 },
    tags: ['Cold-Core Eddy', 'Argo Buoy', 'Upwelling', 'Marine Biology'],
  },
  {
    id: 'news-05',
    title: 'Marine Barometric Stability Report: Optimal Navigational Index for Coastal Fisherfolk',
    summary: 'Atmospheric pressure holds steady at 1013.2 hPa with 72% relative humidity; zero turbulence projected across night voyages.',
    content: `Coastal automated weather stations along the Eastern Seaboard confirm outstanding atmospheric equilibrium.

Barometric pressure fluctuations remain within a tight +/- 0.4 hPa diurnal envelope. Dewpoint depression and surface water temperatures indicate negligible risk of maritime sea fog or low-visibility inversion layers during evening departures.

Night navigation conditions are graded 9.8/10 on the VARUNA Marine Safety Index.`,
    category: 'meteorology',
    severity: 'favorable',
    source: 'VARUNA Meteorological Sentinel',
    sourceBadge: 'AI TELEMETRY',
    timestamp: '6h ago',
    readTimeMinutes: 2,
    author: 'VARUNA AI Core Telemetry',
    telemetrySnapshot: {
      barometricPressureHpa: 1013.2,
      seaTemperatureC: 28.4,
      windSpeedKmh: 11.2,
      windDirection: 'SW (215°)',
      swellHeightM: 0.8,
      swellPeriodSec: 9.8,
    },
    keyTakeaway: 'Pristine nocturnal visibility and stable atmospheric pressure.',
    recommendedAction: 'Ideal for nighttime gillnet setting and illuminated squid jigging voyages.',
    coordinates: { latitude: 17.38, longitude: 83.25 },
    tags: ['Night Navigation', 'Visibility', 'Barometer', 'Safety Index'],
  },
];

export const MOCK_MARINE_DISCOVERIES: MarineDiscoveryItem[] = [
  {
    id: 'disc-01',
    title: 'Thermal Front Convergence',
    metricLabel: 'Front Gradient',
    metricValue: '+1.6°C / 2 NM',
    description: 'Distinct sea surface temperature boundary concentrating baitfish schools.',
    coordinates: { latitude: 17.65, longitude: 83.62 },
    zoneName: 'Shelf Zone Alpha',
    confidencePercent: 94,
    iconName: 'thermometer',
  },
  {
    id: 'disc-02',
    title: 'Subsurface Boundary Current',
    metricLabel: 'Drift Rate',
    metricValue: '2.1 Knots East',
    description: 'Strong coastal boundary jet facilitating low-fuel outbound transit.',
    coordinates: { latitude: 17.48, longitude: 83.45 },
    zoneName: 'Coastal Corridor 4',
    confidencePercent: 91,
    iconName: 'waves',
  },
  {
    id: 'disc-03',
    title: 'Atmospheric Pressure Trench',
    metricLabel: 'Stability',
    metricValue: '1013.4 hPa (Flat)',
    description: 'Zero synoptic turbulence across the local maritime quadrant.',
    coordinates: { latitude: 17.38, longitude: 83.25 },
    zoneName: 'Harbor Approaching Basin',
    confidencePercent: 98,
    iconName: 'wind',
  },
];
