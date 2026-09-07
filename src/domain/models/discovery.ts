/**
 * VARUNA Discovery & Weather News Models
 */

export type DiscoveryCategory = 'all' | 'meteorology' | 'pfz' | 'currents' | 'warnings';

export type AlertSeverity = 'advisory' | 'hotspot' | 'discovery' | 'favorable' | 'warning';

export interface TelemetrySnapshot {
  windSpeedKmh?: number;
  windDirection?: string;
  swellHeightM?: number;
  swellPeriodSec?: number;
  seaTemperatureC?: number;
  barometricPressureHpa?: number;
  chlorophyllDensity?: string;
}

export interface WeatherNewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: DiscoveryCategory;
  severity: AlertSeverity;
  source: string;
  sourceBadge: string;
  timestamp: string;
  readTimeMinutes: number;
  author: string;
  telemetrySnapshot?: TelemetrySnapshot;
  keyTakeaway: string;
  recommendedAction: string;
  coordinates?: { latitude: number; longitude: number };
  tags: string[];
}

export interface MarineDiscoveryItem {
  id: string;
  title: string;
  metricLabel: string;
  metricValue: string;
  description: string;
  coordinates: { latitude: number; longitude: number };
  zoneName: string;
  confidencePercent: number;
  iconName: 'waves' | 'compass' | 'wind' | 'thermometer' | 'sparkles';
}
