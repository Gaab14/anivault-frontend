import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  input,
  effect,
  OnInit,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AnimeService } from '../../core/services/anime';
import { AnimeResponse, WatchStatus, Reaction } from '../../shared/models/anime-response.model';
import { AnimeUpdate } from '../../shared/models/anime-update.model';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';

@Component({
  selector: 'app-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ReactiveFormsModule, StatusBadge],
  templateUrl: './detail.html',
  styleUrl: './detail.css',
})
export default class Detail implements OnInit {
  private readonly animeService = inject(AnimeService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  id = input<string>('');

  anime = signal<AnimeResponse | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  saving = signal(false);
  saveSuccess = signal(false);
  deleting = signal(false);
  confirmDelete = signal(false);
  tagInput = signal('');

  readonly statusOptions: { value: WatchStatus; label: string }[] = [
    { value: 'PENDING', label: 'Pendiente' },
    { value: 'WATCHING', label: 'Viendo' },
    { value: 'COMPLETED', label: 'Completado' },
    { value: 'DROPPED', label: 'Abandonado' },
  ];

  readonly reactionOptions: { value: Reaction; label: string; emoji: string }[] = [
    { value: 'LIKED', label: 'Me gustó', emoji: '👍' },
    { value: 'LOVED', label: 'La amé', emoji: '❤️' },
    { value: 'DISAPPOINTED', label: 'Decepcionante', emoji: '😞' },
  ];

  form = this.fb.group({
    status: ['PENDING' as WatchStatus, Validators.required],
    reaction: [null as Reaction | null],
    userRating: [null as number | null, [Validators.min(1), Validators.max(10)]],
    currentEpisode: [null as number | null, [Validators.min(0)]],
    userReview: [''],
    wouldRecommend: [null as boolean | null],
    tags: [[] as string[]],
    startedDate: [null as string | null],
    completedDate: [null as string | null],
  });

  constructor() {
    effect(() => {
      const idStr = this.id();
      if (idStr) this.loadAnime(Number(idStr));
    });
  }

  ngOnInit(): void {}

  private loadAnime(id: number): void {
    this.loading.set(true);
    this.animeService.getById(id).subscribe({
      next: (data) => {
        this.anime.set(data);
        this.form.patchValue({
          status: data.status,
          reaction: data.reaction,
          userRating: data.userRating,
          currentEpisode: data.currentEpisode,
          userReview: data.userReview ?? '',
          wouldRecommend: data.wouldRecommend,
          tags: data.tags ?? [],
          startedDate: data.startedDate,
          completedDate: data.completedDate,
        });
        this.loading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(err.statusText || 'Anime no encontrado.');
        this.loading.set(false);
      },
    });
  }

  addTag(): void {
    const tag = this.tagInput().trim();
    if (!tag) return;
    const current = this.form.value.tags ?? [];
    if (!current.includes(tag)) {
      this.form.patchValue({ tags: [...current, tag] });
    }
    this.tagInput.set('');
  }

  removeTag(tag: string): void {
    const current = this.form.value.tags ?? [];
    this.form.patchValue({ tags: current.filter((t) => t !== tag) });
  }

  onTagKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addTag();
    }
  }

  onTagInput(event: Event): void {
    this.tagInput.set((event.target as HTMLInputElement).value);
  }

  save(): void {
    if (this.form.invalid || !this.anime()) return;
    this.saving.set(true);
    this.saveSuccess.set(false);

    const val = this.form.value;
    const update: AnimeUpdate = {
      status: val.status as WatchStatus,
      reaction: val.reaction ?? undefined,
      userRating: val.userRating ?? undefined,
      currentEpisode: val.currentEpisode ?? undefined,
      userReview: val.userReview || undefined,
      wouldRecommend: val.wouldRecommend ?? undefined,
      tags: val.tags ?? [],
      startedDate: val.startedDate ?? undefined,
      completedDate: val.completedDate ?? undefined,
    };

    this.animeService.update(this.anime()!.id, update).subscribe({
      next: (updated) => {
        this.anime.set(updated);
        this.saving.set(false);
        this.saveSuccess.set(true);
        setTimeout(() => this.saveSuccess.set(false), 2500);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(err.statusText || 'Error al guardar.');
        this.saving.set(false);
      },
    });
  }

  deleteAnime(): void {
    if (!this.confirmDelete()) {
      this.confirmDelete.set(true);
      return;
    }
    this.deleting.set(true);
    this.animeService.remove(this.anime()!.id).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err: HttpErrorResponse) => {
        this.error.set(err.statusText || 'Error al eliminar.');
        this.deleting.set(false);
        this.confirmDelete.set(false);
      },
    });
  }

  cancelDelete(): void {
    this.confirmDelete.set(false);
  }

  setReaction(reaction: Reaction): void {
    const current = this.form.value.reaction;
    this.form.patchValue({ reaction: current === reaction ? null : reaction });
  }
}
