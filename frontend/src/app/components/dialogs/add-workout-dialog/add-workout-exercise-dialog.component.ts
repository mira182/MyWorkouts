import {Component, computed, OnInit, signal, ViewChild} from '@angular/core';
import {Exercise} from "../../../model/exercise/exercise";
import {MatStepper, MatStepperModule} from "@angular/material/stepper";
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {WorkoutExercise} from "../../../model/workout-exercise/workoutExercise";
import {SnackBarService} from "../../../services/snack-bar/snack-bar.service";
import {TranslateModule} from "@ngx-translate/core";
import {MatIcon} from "@angular/material/icon";
import {MatButton, MatIconButton} from "@angular/material/button";
import {MatActionList, MatListItem} from "@angular/material/list";
import {WeightRepsExerciseComponent} from "../../exercise-types/weight-reps-exercise/weight-reps-exercise.component";
import {RepsExerciseComponent} from "../../exercise-types/reps-exercise/reps-exercise.component";
import {TimeExerciseComponent} from "../../exercise-types/time-exercise/time-exercise.component";
import {MatTooltip} from "@angular/material/tooltip";
import {finalize, take} from "rxjs";
import {MatProgressSpinner} from "@angular/material/progress-spinner";
import {PageHeaderLayoutComponent} from "../../layouts/page-header-layout/page-header-layout.component";
import {ExerciseListComponent} from "../../exercise-list/exercise-list.component";
import {ExerciseService} from "../../../services/rest/exercise/exercise.service";
import {WorkoutSet} from "../../../model/exercise/workoutSet";

@Component({
    selector: 'app-add-workout-dialog',
    templateUrl: './add-workout-exercise-dialog.component.html',
    styleUrl: './add-workout-exercise-dialog.component.scss',
    imports: [
    MatIcon,
    MatDialogModule,
    MatStepperModule,
    MatIconButton,
    TranslateModule,
    MatActionList,
    MatListItem,
    MatButton,
    WeightRepsExerciseComponent,
    RepsExerciseComponent,
    TimeExerciseComponent,
    MatTooltip,
    PageHeaderLayoutComponent,
    MatProgressSpinner,
    ExerciseListComponent
]
})
export class AddWorkoutExerciseDialogComponent implements OnInit {

  protected exerciseCategories = signal<string[]>([]);

  protected exercisesByCategory = signal<Exercise[]>([]);

  protected loadingExercises = signal(false);

  protected allExercises = signal<Exercise[]>([]);

  protected searching = signal(false);

  protected readonly LAST_STEP = 2;

  protected stepIndex = signal(0);

  protected selectedExercise = signal<Exercise | undefined>(undefined);

  protected workoutSets: WorkoutSet[];

  protected collected = signal<WorkoutExercise[]>([]);

  protected readonly canSave = computed(() =>
    this.collected().length > 0 || (this.stepIndex() === this.LAST_STEP && !!this.selectedExercise()));

  @ViewChild(MatStepper) private stepper: MatStepper;

  constructor(protected readonly dialogRef: MatDialogRef<AddWorkoutExerciseDialogComponent>,
              protected readonly exerciseService: ExerciseService,
              private readonly snackBarService: SnackBarService) {
  }

  public ngOnInit(): void {
    this.exerciseService.getAllCategories()
      .pipe(
        take(1),
      )
      .subscribe(categories => this.exerciseCategories.set(categories));
  }

  protected selectExercise(exercise: Exercise) {
    this.selectedExercise.set(exercise);
    this.stepper.next();
  }

  protected selectFoundExercise(exercise: Exercise): void {
    this.selectCategory(exercise.category);
    this.stepper.next();
    this.selectExercise(exercise);
  }

  protected toggleSearch(): void {
    this.searching.update(searching => !searching);
    if (this.searching() && this.allExercises().length === 0) {
      this.exerciseService.getAllExercises()
        .pipe(take(1))
        .subscribe({
          next: exercises => this.allExercises.set(exercises),
          error: err => this.snackBarService.showErrorSnackBar(err),
        });
    }
  }

  protected setsUpdated(workoutSets: WorkoutSet[]) {
    this.workoutSets = workoutSets;
  }

  protected selectCategory(exerciseCategory: string): void {
    this.exercisesByCategory.set([]);
    this.loadingExercises.set(true);
    this.exerciseService.getAllExercisesByCategory(exerciseCategory)
      .pipe(
        finalize(() => this.loadingExercises.set(false)),
        take(1),
      )
      .subscribe({
        next: exercises => this.exercisesByCategory.set(exercises),
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }

  protected save(): void {
    this.collectCurrent();
    this.dialogRef.close(this.collected());
  }

  protected saveAndAddAnother(): void {
    this.collectCurrent();
    this.startAnother();
  }

  protected undoLast(): void {
    this.collected.update(list => list.slice(0, -1));
  }

  protected back(): void {
    this.stepper.previous();
  }

  private startAnother(): void {
    this.selectedExercise.set(undefined);
    this.workoutSets = undefined;
    this.exercisesByCategory.set([]);
    this.searching.set(false);
    this.stepper.reset();
    this.stepIndex.set(0);
  }

  private collectCurrent(): void {
    const exercise = this.selectedExercise();
    if (!exercise) {
      return;
    }
    this.collected.update(list => [...list, {
      exercise: exercise,
      workoutSets: this.workoutSets,
    }]);
  }
}
