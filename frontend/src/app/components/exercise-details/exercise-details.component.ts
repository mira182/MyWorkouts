import {Component, inject, input} from '@angular/core';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {TranslateModule} from '@ngx-translate/core';
import {catchError, map, of, switchMap} from 'rxjs';
import {Exercise} from '../../model/exercise/exercise';
import {ExerciseCatalogService} from '../../services/exercise-catalog/exercise-catalog.service';

/** Target and secondary muscles, plus the instructions when the exercise is in the catalogue. */
@Component({
  selector: 'app-exercise-details',
  imports: [TranslateModule],
  templateUrl: './exercise-details.component.html',
})
export class ExerciseDetailsComponent {

  public readonly exercise = input.required<Exercise>();

  private readonly catalogService = inject(ExerciseCatalogService);

  protected readonly steps = toSignal(
    toObservable(this.exercise).pipe(
      switchMap(({catalogId}) => catalogId
        ? this.catalogService.getById(catalogId).pipe(
            map(entry => entry?.steps ?? []),
            // The instructions are an extra; without them the muscles are still shown.
            catchError(() => of([] as string[])))
        : of([] as string[]))),
    {initialValue: [] as string[]});
}
