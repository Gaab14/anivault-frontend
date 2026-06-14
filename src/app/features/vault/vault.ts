import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
} from '@angular/core';
import { AnimeService } from '../../core/services/anime';
import { AnimeResponse, WatchStatus } from '../../shared/models/anime-response.model';
import { RouterLink } from '@angular/router';
import { AnimeCard } from '../../shared/components/anime-card/anime-card';
import { HttpErrorResponse } from '@angular/common/http';

type Filter = 'ALL' | WatchStatus;

@Component({
  selector: 'app-vault',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AnimeCard, RouterLink],
  templateUrl: './vault.html',
  styleUrl: './vault.css',
})
export default class Vault implements OnInit {
  private readonly animeService = inject(AnimeService);

  animes = signal<AnimeResponse[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  activeFilter = signal<Filter>('ALL');
  searchQuery = signal('');

  filters: { value: Filter; label: string; color?: string }[] = [
    { value: 'ALL', label: 'Todos' },
    { value: 'WATCHING', label: 'Viendo', color: '#4ade80' },
    { value: 'COMPLETED', label: 'Completados', color: '#60a5fa' },
    { value: 'PENDING', label: 'Pendientes', color: '#fbbf24' },
    { value: 'DROPPED', label: 'Abandonados', color: '#f87171' },
  ];

  countByStatus = computed(() => {
    const all = this.animes();
    return {
      ALL: all.length,
      WATCHING: all.filter((a) => a.status === 'WATCHING').length,
      COMPLETED: all.filter((a) => a.status === 'COMPLETED').length,
      PENDING: all.filter((a) => a.status === 'PENDING').length,
      DROPPED: all.filter((a) => a.status === 'DROPPED').length,
    };
  });

  filteredAnimes = computed(() => {
    let list = this.animes();
    const filter = this.activeFilter();
    const query = this.searchQuery().toLowerCase().trim();

    if (filter !== 'ALL') {
      list = list.filter((a) => a.status === filter);
    }
    if (query) {
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(query) ||
          a.titleJapanese?.toLowerCase().includes(query) ||
          a.genre?.toLowerCase().includes(query)
      );
    }
    return list;
  });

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

  setFilter(filter: Filter): void {
    this.activeFilter.set(filter);
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }
}
