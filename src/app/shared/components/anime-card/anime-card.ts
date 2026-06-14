import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnimeResponse } from '../../models/anime-response.model';
import { StatusBadge } from '../status-badge/status-badge';

@Component({
  selector: 'app-anime-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, StatusBadge],
  templateUrl: './anime-card.html',
  styleUrl: './anime-card.css',
})
export class AnimeCard {
  anime = input.required<AnimeResponse>();

  progress = computed(() => {
    const a = this.anime();
    if (a.status === 'COMPLETED') return null;
    if (!a.currentEpisode || !a.totalEpisodes) return null;
    return { current: a.currentEpisode, total: a.totalEpisodes };
  });

  progressPercent = computed(() => {
    const p = this.progress();
    if (!p || !p.total) return 0;
    return Math.round((p.current / p.total) * 100);
  });
}
