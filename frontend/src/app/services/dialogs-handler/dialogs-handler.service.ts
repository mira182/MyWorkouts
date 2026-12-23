import {WorkoutExercise} from '../../model/workout-exercise/workoutExercise';
import {Injectable} from '@angular/core';
import {
  AddWorkoutExerciseDialogComponent
} from '../../components/dialogs/add-workout-dialog/add-workout-exercise-dialog.component';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {ConfirmationDialogComponent} from "../../components/dialogs/confirmation-dialog/confirmation-dialog.component";
import {DateDialogComponent} from "../../components/dialogs/date-dialog/date-dialog.component";
import {
  EditExerciseDialogComponent
} from "../../components/dialogs/edit-exercise-dialog/edit-exercise-dialog.component";
import {CreateTrainingComponent} from "../../components/dialogs/create-training/create-training.component";
import {
  CreateExerciseDialogComponent
} from "../../components/dialogs/create-exercise-dialog/create-exercise-dialog.component";
import {
  ExerciseCatalogDialogComponent
} from "../../components/dialogs/exercise-catalog-dialog/exercise-catalog-dialog.component";
import {Exercise} from "../../model/exercise/exercise";
import {
  SelectExerciseDialogComponent
} from "../../components/dialogs/select-exercise-dialog/select-exercise-dialog.component";
import {
  ExerciseHistoryDialogComponent
} from "../../components/dialogs/exercise-history-dialog/exercise-history-dialog.component";
import {
  FitImportReviewDialogComponent
} from "../../components/dialogs/fit-import-review/fit-import-review-dialog.component";
import {FitWorkout} from "../../model/workout/fit-workout";

@Injectable({
  providedIn: 'root'
})
export class DialogsHandlerService {

  constructor(private readonly dialog: MatDialog) { }

  public openAddWorkoutExerciseDialog(data?: any): MatDialogRef<AddWorkoutExerciseDialogComponent, WorkoutExercise[]> {
    return this.dialog.open(AddWorkoutExerciseDialogComponent, {
      height: 'auto',
      maxHeight: '95dvh',
      disableClose: true,
      hasBackdrop: true,
      maxWidth: '100vw',
      data: data
    });
  }

  public openCreateTrainingPlan(): MatDialogRef<CreateTrainingComponent> {
    return this.dialog.open(CreateTrainingComponent, {
      height: 'auto',
      width: '400px',
      hasBackdrop: true
    });
  }

  public openCreateExerciseDialog(): MatDialogRef<CreateExerciseDialogComponent> {
    return this.dialog.open(CreateExerciseDialogComponent, {
      height: 'auto',
      width: '400px',
      hasBackdrop: true,
      disableClose: true,
    });
  }

  public openExerciseCatalogDialog(): MatDialogRef<ExerciseCatalogDialogComponent, Exercise> {
    return this.dialog.open(ExerciseCatalogDialogComponent, {
      width: '640px',
      maxWidth: '95vw',
      height: '90dvh',
      hasBackdrop: true,
      disableClose: true,
    });
  }

  public openEditExerciseDialog(exercise: Exercise): MatDialogRef<EditExerciseDialogComponent> {
    return this.dialog.open(EditExerciseDialogComponent, {
      height: 'auto',
      width: '400px',
      hasBackdrop: true,
      disableClose: true,
      data: {
        exercise: exercise,
      }
    });
  }

  public openSelectExerciseDialog(): MatDialogRef<SelectExerciseDialogComponent> {
    return this.dialog.open(SelectExerciseDialogComponent, {
      height: 'auto',
      width: '400px',
      hasBackdrop: true
    });
  }

  openDateDialog() {
    return this.dialog.open(DateDialogComponent, {
      height: 'auto',
      width: '300px',
      hasBackdrop: true
    });
  }

  public openExerciseHistoryDialog(exercise: Exercise): MatDialogRef<ExerciseHistoryDialogComponent> {
    return this.dialog.open(ExerciseHistoryDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      hasBackdrop: true,
      data: {exercise},
    });
  }

  public openFitImportReviewDialog(draft: FitWorkout): MatDialogRef<FitImportReviewDialogComponent> {
    return this.dialog.open(FitImportReviewDialogComponent, {
      width: '520px',
      maxWidth: '95vw',
      hasBackdrop: true,
      disableClose: true,
      data: draft,
    });
  }

  openDeleteConfirmationDialog(message: string) {
    return this.dialog.open(ConfirmationDialogComponent, {
      width: '350px',
      data: message
    });
  }
}
