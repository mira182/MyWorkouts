import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {map, Observable, shareReplay} from 'rxjs';
import {CatalogExercise} from '../../model/exercise/catalog-exercise';

@Injectable({
  providedIn: 'root'
})
export class ExerciseCatalogService {

  private readonly http = inject(HttpClient);

  // Static data shipped with the app, so it is fetched once and only when first needed.
  // A failed request is not kept: shareReplay resets on error and the next caller retries.
  private readonly catalog$ = this.http.get<CatalogExercise[]>('assets/exercise-catalog/exercises.json')
    .pipe(shareReplay(1));

  public getAll(): Observable<CatalogExercise[]> {
    return this.catalog$;
  }

  public getById(id: string): Observable<CatalogExercise | undefined> {
    return this.catalog$.pipe(map(exercises => exercises.find(exercise => exercise.id === id)));
  }
}
