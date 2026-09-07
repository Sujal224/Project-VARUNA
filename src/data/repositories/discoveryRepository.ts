/**
 * VARUNA Discovery & Weather News Repository
 * Aggregates maritime meteorology bulletins, coastal news, and oceanographic discoveries.
 */

import {
  WeatherNewsArticle,
  MarineDiscoveryItem,
  DiscoveryCategory,
} from '../../domain/models/discovery';
import {
  MOCK_WEATHER_ARTICLES,
  MOCK_MARINE_DISCOVERIES,
} from '../mock/discoveryData';

class DiscoveryRepository {
  public async getArticles(
    category: DiscoveryCategory = 'all',
    searchQuery?: string
  ): Promise<WeatherNewsArticle[]> {
    let articles = [...MOCK_WEATHER_ARTICLES];

    if (category !== 'all') {
      articles = articles.filter((a) => a.category === category);
    }

    if (searchQuery && searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase().trim();
      articles = articles.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.source.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return articles;
  }

  public async getFeaturedArticle(): Promise<WeatherNewsArticle> {
    return MOCK_WEATHER_ARTICLES[0];
  }

  public async getArticleById(id: string): Promise<WeatherNewsArticle | undefined> {
    return MOCK_WEATHER_ARTICLES.find((a) => a.id === id);
  }

  public async getMarineDiscoveries(): Promise<MarineDiscoveryItem[]> {
    return MOCK_MARINE_DISCOVERIES;
  }
}

export const discoveryRepository = new DiscoveryRepository();
