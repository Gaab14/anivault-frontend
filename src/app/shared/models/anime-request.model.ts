import { WatchStatus } from './anime-response.model';

export interface AnimeRequest {
  malId: number;
  title: string;
  titleJapanese: string;
  imageUrl: string;
  synopsis: string;
  genre: string;
  studio: string;
  year: number;
  totalEpisodes: number;
  episodeDuration: number;
  malScore: number;
  type: string;
  airedStatus: string;
  status: WatchStatus;
}
