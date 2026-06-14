export type WatchStatus = 'PENDING' | 'WATCHING' | 'COMPLETED' | 'DROPPED';
export type Reaction = 'LIKED' | 'LOVED' | 'DISAPPOINTED';

export interface AnimeResponse {
  id: number;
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
  reaction: Reaction | null;
  userRating: number | null;
  currentEpisode: number | null;
  userReview: string | null;
  wouldRecommend: boolean | null;
  tags: string[];
  startedDate: string | null;
  completedDate: string | null;
  addedAt: string;
}
