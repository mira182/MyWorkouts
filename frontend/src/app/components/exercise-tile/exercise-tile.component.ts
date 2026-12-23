import {Component, computed, inject, input, output} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {MatIcon} from '@angular/material/icon';
import {TranslateModule} from '@ngx-translate/core';
import {filter, mergeMap, switchMap, take} from 'rxjs';
import {isNil} from 'lodash';
import {Exercise} from '../../model/exercise/exercise';
import {Urls} from '../../model/urls';
import {DialogsHandlerService} from '../../services/dialogs-handler/dialogs-handler.service';
import {ExerciseHelperService} from '../../services/exercise-helper/exercise-helper.service';
import {ExerciseLayout} from '../../services/exercise-layout/exercise-layout.service';
import {ExerciseService} from '../../services/rest/exercise/exercise.service';
import {SnackBarService} from '../../services/snack-bar/snack-bar.service';
import {FirstFrameDirective} from '../../directives/first-frame.directive';
import {CatalogMediaComponent} from '../catalog-media/catalog-media.component';
import {
  ExerciseDialogAction,
  ExerciseDialogData,
  ExerciseImageDialogComponent
} from '../dialogs/exercise-image-dialog/exercise-image-dialog.component';

@Component({
  selector: 'app-exercise-tile',
  imports: [MatIcon, TranslateModule, CatalogMediaComponent, FirstFrameDirective],
  templateUrl: './exercise-tile.component.html',
  host: {class: 'block'},
})
export class ExerciseTileComponent {

  public readonly exercise = input.required<Exercise>();

  public readonly layout = input<ExerciseLayout>('grid');

  public readonly exerciseEdited = output<Exercise>();

  private readonly dialog = inject(MatDialog);

  private readonly dialogsHandler = inject(DialogsHandlerService);

  private readonly exerciseService = inject(ExerciseService);

  private readonly snackBarService = inject(SnackBarService);

  private readonly exerciseHelper = inject(ExerciseHelperService);

  protected readonly isGrid = computed(() => this.layout() === 'grid');

  protected readonly ownPictureUrl = computed(() => {
    const path = this.exerciseHelper.getExerciseImagePath(this.exercise())
      || this.exerciseHelper.getExerciseIconPath(this.exercise());
    return path ? Urls.IMAGE_BASE_URL + path : undefined;
  });

  protected readonly isAnimated = computed(() => !!this.ownPictureUrl()?.toLowerCase().endsWith('.gif'));

  protected open(): void {
    this.dialog.open<ExerciseImageDialogComponent, ExerciseDialogData, ExerciseDialogAction>(ExerciseImageDialogComponent, {
      width: '420px',
      maxWidth: '92vw',
      data: {exercise: this.exercise(), editable: true},
    }).afterClosed()
      .pipe(take(1))
      .subscribe(action => {
        if (action === 'edit') {
          this.editExercise();
        } else if (action === 'delete') {
          this.deleteExercise();
        }
      });
  }

  private editExercise(): void {
    this.dialogsHandler.openEditExerciseDialog(this.exercise()).afterClosed()
      .pipe(
        filter(result => !isNil(result)),
        mergeMap(result => this.exerciseService.updateExercise(result.exercise, result.exercise.id, result.imageFile)),
        take(1),
      )
      .subscribe({
        next: exercise => {
          this.exerciseEdited.emit(exercise);
          this.snackBarService.showSuccessSnackBar('ALERT.successfully-saved');
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }

  private deleteExercise(): void {
    this.dialogsHandler.openDeleteConfirmationDialog('MESSAGES.delete-exercise-question').afterClosed()
      .pipe(
        filter(confirm => confirm),
        switchMap(() => this.exerciseService.deleteExercise(this.exercise().id)),
        take(1),
      )
      .subscribe({
        next: () => {
          this.exerciseEdited.emit(this.exercise());
          this.snackBarService.showSuccessSnackBar('ALERT.deleted-successfully');
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }
}
