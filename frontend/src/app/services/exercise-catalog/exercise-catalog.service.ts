import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {filter, map, Observable, shareReplay, switchMap} from 'rxjs';
import {CatalogExercise} from '../../model/exercise/catalog-exercise';
import {Urls} from '../../model/urls';

export type CatalogMediaKind = 'image' | 'animation';

@Injectable({
  providedIn: 'root'
})
export class ExerciseCatalogService {

  private readonly http = inject(HttpClient);

  private readonly catalog$ = this.http.get<CatalogExercise[]>('assets/exercise-catalog/exercises.json')
    .pipe(shareReplay(1));

  public getAll(): Observable<CatalogExercise[]> {
    return this.catalog$;
  }

  public getById(id: string): Observable<CatalogExercise | undefined> {
    return this.catalog$.pipe(map(exercises => exercises.find(exercise => exercise.id === id)));
  }

  public getMedia(id: string, kind: CatalogMediaKind): Observable<Blob> {
    return this.getById(id).pipe(
      filter(exercise => !!exercise),
      switchMap(({mediaId}) => this.http.get(
        `${Urls.API_URL}${Urls.EXERCISE_CATALOG_URL}/${kind}/${id}-${mediaId}`, {responseType: 'blob'})));
  }
}
