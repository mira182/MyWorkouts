import {Component, inject, OnInit, signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatIcon} from '@angular/material/icon';
import {MatActionList, MatListItem, MatListItemIcon} from '@angular/material/list';
import {MatStepperModule} from '@angular/material/stepper';
import {TranslateModule} from '@ngx-translate/core';
import {Observable, take} from 'rxjs';
import {Exercise} from '../../../model/exercise/exercise';
import {ExerciseService} from '../../../services/rest/exercise/exercise.service';
import {ExerciseListComponent} from '../../exercise-list/exercise-list.component';

@Component({
  selector: 'app-select-exercise-dialog',
  templateUrl: './select-exercise-dialog.component.html',
  styleUrl: './select-exercise-dialog.component.scss',
  imports: [
    MatDialogModule,
    MatStepperModule,
    TranslateModule,
    MatActionList,
    MatButton,
    MatIcon,
    MatListItem,
    MatListItemIcon,
    ExerciseListComponent,
  ]
})
export class SelectExerciseDialogComponent implements OnInit {

  private readonly exerciseService = inject(ExerciseService);
  private readonly dialogRef = inject(MatDialogRef<SelectExerciseDialogComponent, Exercise>);

  protected readonly exerciseCategories = signal<string[]>([]);
  protected readonly exercisesBySelectedCategory = signal<Exercise[]>([]);

  public ngOnInit(): void {
    this.exerciseService.getAllCategories()
      .subscribe(categories => this.exerciseCategories.set(categories));
  }

  protected setSelectedExercise(exercise: Exercise): void {
    this.dialogRef.close(exercise);
  }

  protected selectAll(): void {
    this.show(this.exerciseService.getAllExercises());
  }

  protected selectCategory(category: string): void {
    this.show(this.exerciseService.getAllExercisesByCategory(category));
  }

  private show(exercises$: Observable<Exercise[]>): void {
    exercises$
      .pipe(take(1))
      .subscribe(exercises => this.exercisesBySelectedCategory.set(exercises));
  }
}
