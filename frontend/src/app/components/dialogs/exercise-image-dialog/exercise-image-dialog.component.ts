import {Component, Inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogModule} from '@angular/material/dialog';
import {MatIcon} from '@angular/material/icon';
import {MatButton, MatIconButton} from '@angular/material/button';
import {TranslateModule} from '@ngx-translate/core';
import {Exercise} from '../../../model/exercise/exercise';
import {Urls} from '../../../model/urls';
import {CatalogMediaComponent} from '../../catalog-media/catalog-media.component';
import {ExerciseDetailsComponent} from '../../exercise-details/exercise-details.component';
import {ExerciseHelperService} from '../../../services/exercise-helper/exercise-helper.service';

export interface ExerciseDialogData {
  exercise: Exercise;
  editable?: boolean;
}

export type ExerciseDialogAction = 'edit' | 'delete';

@Component({
  selector: 'exercise-image-dialog',
  imports: [MatDialogModule, MatIcon, MatButton, MatIconButton, TranslateModule, CatalogMediaComponent, ExerciseDetailsComponent],
  templateUrl: './exercise-image-dialog.component.html',
})
export class ExerciseImageDialogComponent {

  protected readonly IMAGE_BASE_URL = Urls.IMAGE_BASE_URL;

  protected readonly exercise = this.data.exercise;

  constructor(@Inject(MAT_DIALOG_DATA) protected readonly data: ExerciseDialogData,
              protected readonly exerciseHelper: ExerciseHelperService) {
  }
}
