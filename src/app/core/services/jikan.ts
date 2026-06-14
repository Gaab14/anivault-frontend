import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AnimeRequest } from '../../shared/models/anime-request.model';
import { WatchStatus } from '../../shared/models/anime-response.model';

export interface JikanImage {
  image_url: string;
  large_image_url: string;
}

export interface JikanAnime {
  mal_id: number;
  title: string;
  title_japanese: string;
  images: { jpg: JikanImage; webp: JikanImage };
  synopsis: string | null;
  genres: Array<{ mal_id: number; name: string }>;
  studios: Array<{ mal_id: number; name: string }>;
  year: number | null;
  episodes: number | null;
  duration: string | null;
  score: number | null;
  type: string | null;
  status: string | null;
}

interface JikanSearchResponse {
  data: JikanAnime[];
}

@Injectable({
  providedIn: 'root',
})
export class JikanService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://api.jikan.moe/v4';

  search(query: string): Observable<JikanAnime[]> {
    return this.http
      .get<JikanSearchResponse>(`${this.baseUrl}/anime`, {
        params: { q: query, limit: '10', sfw: 'true' },
      })
      .pipe(map((r) => r.data));
  }

  toAnimeRequest(anime: JikanAnime, status: WatchStatus): AnimeRequest {
    return {
      malId: anime.mal_id,
      title: anime.title,
      titleJapanese: anime.title_japanese ?? '',
      imageUrl:
        anime.images.jpg.large_image_url || anime.images.jpg.image_url,
      synopsis: anime.synopsis ?? '',
      genre: anime.genres.map((g) => g.name).join(', '),
      studio: anime.studios.map((s) => s.name).join(', '),
      year: anime.year ?? 0,
      totalEpisodes: anime.episodes ?? 0,
      episodeDuration: this.parseDuration(anime.duration),
      malScore: anime.score ?? 0,
      type: anime.type ?? '',
      airedStatus: anime.status ?? '',
      status,
    };
  }

  private parseDuration(duration: string | null): number {
    if (!duration) return 0;
    const match = duration.match(/(\d+)\s*min/);
    return match ? parseInt(match[1], 10) : 0;
  }
}
