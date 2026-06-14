import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import { WatchStatus } from '../../models/anime-response.model';

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="badgeClass()">{{ label() }}</span>`,
})
export class StatusBadge {
  status = input.required<WatchStatus>();

  label = computed(() => {
    const labels: Record<WatchStatus, string> = {
      WATCHING: 'Viendo',
      COMPLETED: 'Completado',
      PENDING: 'Pendiente',
      DROPPED: 'Abandonado',
    };
    return labels[this.status()];
  });

  badgeClass = computed(() => {
    const classes: Record<WatchStatus, string> = {
      WATCHING: 'badge-watching',
      COMPLETED: 'badge-completed',
      PENDING: 'badge-pending',
      DROPPED: 'badge-dropped',
    };
    return classes[this.status()];
  });
}
