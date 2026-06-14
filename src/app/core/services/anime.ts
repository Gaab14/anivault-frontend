import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AnimeResponse } from '../../shared/models/anime-response.model';
import { AnimeRequest } from '../../shared/models/anime-request.model';
import { AnimeUpdate } from '../../shared/models/anime-update.model';

@Injectable({
  providedIn: 'root',
})
export class AnimeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/animes';

  getAll(): Observable<AnimeResponse[]> {
    return this.http.get<AnimeResponse[]>(this.baseUrl);
  }

  getById(id: number): Observable<AnimeResponse> {
    return this.http.get<AnimeResponse>(`${this.baseUrl}/${id}`);
  }

  add(request: AnimeRequest): Observable<AnimeResponse> {
    return this.http.post<AnimeResponse>(this.baseUrl, request);
  }

  update(id: number, update: AnimeUpdate): Observable<AnimeResponse> {
    return this.http.put<AnimeResponse>(`${this.baseUrl}/${id}`, update);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
