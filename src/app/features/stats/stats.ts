import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnimeService } from '../../core/services/anime';
import { AnimeResponse } from '../../shared/models/anime-response.model';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-stats',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './stats.html',
  styleUrl: './stats.css',
})
export default class Stats implements OnInit {
  private readonly animeService = inject(AnimeService);

  animes = signal<AnimeResponse[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  total = computed(() => this.animes().length);
  watching = computed(() => this.animes().filter((a) => a.status === 'WATCHING').length);
  completed = computed(() => this.animes().filter((a) => a.status === 'COMPLETED').length);
  pending = computed(() => this.animes().filter((a) => a.status === 'PENDING').length);
  dropped = computed(() => this.animes().filter((a) => a.status === 'DROPPED').length);

  totalEpisodesWatched = computed(() =>
    this.animes().reduce((sum, a) => sum + (a.currentEpisode ?? 0), 0)
  );

  totalHoursWatched = computed(() => {
    const minutes = this.animes().reduce(
      (sum, a) => sum + (a.currentEpisode ?? 0) * (a.episodeDuration ?? 24),
      0
    );
    return Math.round(minutes / 60);
  });

  averageRating = computed(() => {
    const rated = this.animes().filter((a) => a.userRating !== null);
    if (!rated.length) return null;
    const avg = rated.reduce((sum, a) => sum + a.userRating!, 0) / rated.length;
    return Math.round(avg * 10) / 10;
  });

  topTags = computed(() => {
    const freq = new Map<string, number>();
    for (const anime of this.animes()) {
      for (const tag of anime.tags ?? []) {
        freq.set(tag, (freq.get(tag) ?? 0) + 1);
      }
    }
    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag, count]) => ({ tag, count }));
  });

  reactionStats = computed(() => {
    const all = this.animes();
    return {
      LOVED: all.filter((a) => a.reaction === 'LOVED').length,
      LIKED: all.filter((a) => a.reaction === 'LIKED').length,
      DISAPPOINTED: all.filter((a) => a.reaction === 'DISAPPOINTED').length,
    };
  });

  statusPercent = computed(() => {
    const t = this.total();
    if (!t) return { watching: 0, completed: 0, pending: 0, dropped: 0 };
    return {
      watching: Math.round((this.watching() / t) * 100),
      completed: Math.round((this.completed() / t) * 100),
      pending: Math.round((this.pending() / t) * 100),
      dropped: Math.round((this.dropped() / t) * 100),
    };
  });

  topRated = computed(() =>
    [...this.animes()]
      .filter((a) => a.userRating !== null)
      .sort((a, b) => b.userRating! - a.userRating!)
      .slice(0, 5)
  );

  ngOnInit(): void {
    this.animeService.getAll().subscribe({
      next: (data) => {
        this.animes.set(data);
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(err.statusText || 'No se pudo conectar al servidor.');
        this.loading.set(false);
      },
    });
  }
}
