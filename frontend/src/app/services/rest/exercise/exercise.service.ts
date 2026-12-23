import {Injectable} from '@angular/core';
import {Urls} from '../../../model/urls';
import {HttpClient} from '@angular/common/http';
import {Exercise} from '../../../model/exercise/exercise';
import {ExerciseStats} from '../../../model/exercise/exercise-stats';
import {ExerciseRecord} from '../../../model/exercise/exercise-record';
import {map, Observable, shareReplay, take, tap} from 'rxjs';
import {byLastUsedThenName} from '../../../model/exercise/exercise-search';

@Injectable({
  providedIn: 'root'
})
export class ExerciseService {


  private exercises$?: Observable<Exercise[]>;

  constructor(private http: HttpClient) { }

  public forgetExercises(): void {
    this.exercises$ = undefined;
  }

  public createExercise(exercise: Exercise, file?: File) {
    const formData: FormData = new FormData();

    formData.append('exercise', new Blob([JSON.stringify(exercise)], {
      type: 'application/json'
    }));
    if (file) {
      formData.append('file', file);
    }

    return this.http.post<Exercise>(Urls.API_URL + Urls.EXERCISE_URL, formData)
      .pipe(tap(() => this.forgetExercises()));
  }

  public getAllExercises(): Observable<Exercise[]> {
    this.exercises$ ??= this.http.get<Exercise[]>(Urls.API_URL + Urls.EXERCISE_URL)
      .pipe(
        map(exercises => exercises.sort(byLastUsedThenName)),
        shareReplay(1),
      );
    return this.exercises$;
  }

  public getExerciseRecords(): Observable<ExerciseRecord[]> {
    return this.http.get<ExerciseRecord[]>(Urls.API_URL + Urls.EXERCISE_URL + '/records');
  }

  public getExerciseStats(id: number, before?: string): Observable<ExerciseStats> {
    return this.http.get<ExerciseStats>(Urls.API_URL + Urls.EXERCISE_URL + '/' + id + '/stats',
      before ? { params: { before } } : {});
  }

  public getAllExercisesByCategory(category: string): Observable<Exercise[]> {
    return this.getAllExercises()
      .pipe(map(exercises => exercises.filter(exercise => exercise.category === category)));
  }

  public getAllCategories(): Observable<string[]> {
    return this.http.get<string[]>(Urls.API_URL + Urls.EXERCISE_URL + '/categories')
      .pipe(
        take(1)
      );
  }

  public getAllTypes(): Observable<string[]> {
    return this.http.get<string[]>(Urls.API_URL + Urls.EXERCISE_URL + '/types')
      .pipe(
        take(1)
      );
  }

  public updateExercise(exercise: Exercise, id: number, file: File): Observable<Exercise> {
    const formData: FormData = new FormData();

    formData.append('exercise', new Blob([JSON.stringify(exercise)], {
      type: 'application/json'
    }));
    formData.append('file', file);

    return this.http.patch<Exercise>(Urls.API_URL + Urls.EXERCISE_URL + '/' + id, formData)
      .pipe(tap(() => this.forgetExercises()));
  }

  public deleteExercise(id: number) {
    return this.http.delete<boolean>(Urls.API_URL + Urls.EXERCISE_URL + "/" + id)
      .pipe(tap(() => this.forgetExercises()));
  }
}
