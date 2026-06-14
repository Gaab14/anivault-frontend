import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  OnDestroy,
} from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { JikanService, JikanAnime } from '../../core/services/jikan';
import { AnimeService } from '../../core/services/anime';
import { WatchStatus } from '../../shared/models/anime-response.model';

type AddingState = 'idle' | 'selecting' | 'loading' | 'done' | 'error';

interface ResultState {
  state: AddingState;
  error?: string;
}

@Component({
  selector: 'app-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
  templateUrl: './search.html',
  styleUrl: './search.css',
})
export default class Search implements OnDestroy {
  private readonly jikan = inject(JikanService);
  private readonly animeService = inject(AnimeService);
  private readonly searchSubject = new Subject<string>();

  results = signal<JikanAnime[]>([]);
  loading = signal(false);
  error = signal<string | null>(null);
  hasSearched = signal(false);

  addingMap = signal<Map<number, ResultState>>(new Map());

  readonly statusOptions: { value: WatchStatus; label: string }[] = [
    { value: 'PENDING', label: 'Pendiente' },
    { value: 'WATCHING', label: 'Viendo' },
    { value: 'COMPLETED', label: 'Completado' },
    { value: 'DROPPED', label: 'Abandonado' },
  ];

  constructor() {
    this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged(),
        switchMap((query) => {
          if (!query.trim()) {
            this.results.set([]);
            this.loading.set(false);
            this.hasSearched.set(false);
            return of([]);
          }
          this.loading.set(true);
          this.error.set(null);
          this.hasSearched.set(true);
          return this.jikan.search(query);
        }),
        takeUntilDestroyed()
      )
      .subscribe({
        next: (data) => {
          this.results.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Error al buscar. Intenta de nuevo.');
          this.loading.set(false);
        },
      });
  }

  onSearch(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.loading.set(!!value.trim());
    this.searchSubject.next(value);
  }

  getState(malId: number): ResultState {
    return this.addingMap().get(malId) ?? { state: 'idle' };
  }

  startAdding(malId: number): void {
    const map = new Map(this.addingMap());
    map.set(malId, { state: 'selecting' });
    this.addingMap.set(map);
  }

  cancelAdding(malId: number): void {
    const map = new Map(this.addingMap());
    map.set(malId, { state: 'idle' });
    this.addingMap.set(map);
  }

  addToVault(anime: JikanAnime, status: WatchStatus): void {
    const map = new Map(this.addingMap());
    map.set(anime.mal_id, { state: 'loading' });
    this.addingMap.set(map);

    const request = this.jikan.toAnimeRequest(anime, status);
    this.animeService.add(request).subscribe({
      next: () => {
        const m = new Map(this.addingMap());
        m.set(anime.mal_id, { state: 'done' });
        this.addingMap.set(m);
      },
      error: (err: HttpErrorResponse) => {
        const msg =
          err.status === 409
            ? 'Ya está en tu vault'
            : err.statusText || 'Error al agregar';
        const m = new Map(this.addingMap());
        m.set(anime.mal_id, { state: err.status === 409 ? 'done' : 'error', error: msg });
        this.addingMap.set(m);
      },
    });
  }

  ngOnDestroy(): void {
    this.searchSubject.complete();
  }
}
