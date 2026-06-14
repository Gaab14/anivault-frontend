import { WatchStatus, Reaction } from './anime-response.model';

export interface AnimeUpdate {
  status?: WatchStatus;
  reaction?: Reaction;
  userRating?: number;
  currentEpisode?: number;
  userReview?: string;
  wouldRecommend?: boolean;
  tags?: string[];
  startedDate?: string;
  completedDate?: string;
}
