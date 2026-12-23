import {Component, EventEmitter, Input, Output, signal} from '@angular/core';
import {Exercise} from "../../model/exercise/exercise";
import {MatButton} from "@angular/material/button";
import {TranslateModule} from "@ngx-translate/core";
import {Urls} from "../../model/urls";
import {DialogsHandlerService} from "../../services/dialogs-handler/dialogs-handler.service";
import {SnackBarService} from "../../services/snack-bar/snack-bar.service";
import {ExerciseHelperService} from "../../services/exercise-helper/exercise-helper.service";
import {filter, mergeMap, switchMap, take} from "rxjs";
import {isNil} from "lodash";
import {MatDivider} from "@angular/material/divider";
import {MatIcon} from "@angular/material/icon";
import {ExpansionPanelComponent} from "../expansion-panel/expansion-panel.component";
import {ExerciseService} from "../../services/rest/exercise/exercise.service";
import {NgOptimizedImage} from "@angular/common";
import {CatalogMediaComponent} from '../catalog-media/catalog-media.component';
import {ExerciseDetailsComponent} from "../exercise-details/exercise-details.component";

@Component({
    selector: 'app-exercise-item',
  imports: [
    MatButton,
    TranslateModule,
    MatDivider,
    MatIcon,
    ExpansionPanelComponent,
    NgOptimizedImage,
    CatalogMediaComponent,
    ExerciseDetailsComponent
  ],
    templateUrl: './exercise-item.component.html'
})
export class ExerciseItemComponent {

  @Input()
  public exercise: Exercise;

  protected readonly IMAGE_BASE_URL = Urls.IMAGE_BASE_URL;

  protected readonly contentNeeded = signal(false);

  @Output()
  public exerciseEdited = new EventEmitter<Exercise>();

  constructor(private readonly dialogsHandler: DialogsHandlerService,
              private readonly exerciseService: ExerciseService,
              private readonly snackBarService: SnackBarService,
              protected readonly exerciseHelper: ExerciseHelperService) {
  }

  public editExercise() {
    this.dialogsHandler.openEditExerciseDialog(this.exercise).afterClosed()
      .pipe(
        filter(result => !isNil(result)),
        mergeMap(result => this.exerciseService.updateExercise(result.exercise, result.exercise.id, result.imageFile)),
        take(1)
      )
      .subscribe({
        next: exercise => {
            this.exerciseEdited.emit(exercise);
            this.snackBarService.showSuccessSnackBar('ALERT.successfully-saved');
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
    });
  }

  protected deleteExercise() {
    this.dialogsHandler.openDeleteConfirmationDialog('MESSAGES.delete-exercise-question').afterClosed()
      .pipe(
        filter(confirm => confirm),
        switchMap(()  => this.exerciseService.deleteExercise(this.exercise.id)),
        take(1),
      )
      .subscribe({
        next: () => {
          this.exerciseEdited.emit(this.exercise);
          this.snackBarService.showSuccessSnackBar('ALERT.deleted-successfully');
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }
}
