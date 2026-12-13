import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe, PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { YoutubeService } from './youtube.service';
import { ChannelReport } from './models';
import { toCsv } from './metrics';
import { sampleReports } from './sample-data';

type SortKey = 'score' | 'avgViews' | 'engagementRate' | 'uploadsPer30Days';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, DecimalPipe, PercentPipe],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  private yt = inject(YoutubeService);

  query = 'budget smartphone review';
  apiKey = ''; // kept in memory only, never stored
  loading = signal(false);
  error = signal('');
  isSample = signal(false);
  reports = signal<ChannelReport[]>([]);
  sortKey = signal<SortKey>('score');
  selected = signal<Set<string>>(new Set());

  sorted = computed(() => {
    const k = this.sortKey();
    return [...this.reports()].sort((a, b) => b[k] - a[k]);
  });
  compared = computed(() => this.reports().filter(r => this.selected().has(r.channel.id)));

  analyze(): void {
    if (!this.query.trim()) return;
    if (!this.apiKey.trim()) { this.loadSample(); return; }
    this.loading.set(true); this.error.set(''); this.isSample.set(false);
    this.yt.analyze(this.query.trim(), this.apiKey.trim()).subscribe({
      next: r => { this.reports.set(r); this.selected.set(new Set()); this.loading.set(false); },
      error: (e: HttpErrorResponse) => {
        const reason = e.error?.error?.errors?.[0]?.reason;
        this.error.set(reason === 'quotaExceeded' ? 'Daily API quota used up. Try again tomorrow.'
          : reason === 'keyInvalid' || e.status === 400 ? 'The API key was rejected. Check it and that YouTube Data API v3 is enabled.'
          : `Request failed (${e.status || 'network'}).`);
        this.loading.set(false);
      },
    });
  }

  loadSample(): void {
    this.reports.set(sampleReports()); this.isSample.set(true);
    this.selected.set(new Set()); this.error.set('');
  }

  toggle(id: string): void {
    const s = new Set(this.selected());
    if (s.has(id)) s.delete(id); else if (s.size < 3) s.add(id);
    this.selected.set(s);
  }

  exportCsv(): void {
    const blob = new Blob([toCsv(this.sorted())], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'adlens-report.csv'; a.click();
    URL.revokeObjectURL(a.href);
  }

  maxOf(key: SortKey): number {
    return Math.max(...this.compared().map(r => r[key]), 1e-9);
  }
}
