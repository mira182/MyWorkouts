import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {map, Observable, shareReplay} from 'rxjs';
import {CatalogExercise} from '../../model/exercise/catalog-exercise';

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
}
