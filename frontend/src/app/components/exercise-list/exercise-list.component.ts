import {Component, computed, effect, inject, input, output, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {MatButton} from '@angular/material/button';
import {MatDialog} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIcon} from '@angular/material/icon';
import {MatInput} from '@angular/material/input';
import {MatActionList, MatListItem} from '@angular/material/list';
import {TranslateModule} from '@ngx-translate/core';
import {LongPressDirective} from '../../directives/long-press.directive';
import {Exercise} from '../../model/exercise/exercise';
import {searchExercises} from '../../model/exercise/exercise-search';
import {Urls} from '../../model/urls';
import {ImageUtilsService} from '../../services/image/image.utils.service';
import {CatalogMediaComponent} from '../catalog-media/catalog-media.component';
import {ExerciseImageDialogComponent} from '../dialogs/exercise-image-dialog/exercise-image-dialog.component';

@Component({
  selector: 'app-exercise-list',
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    MatActionList,
    MatButton,
    MatFormFieldModule,
    MatIcon,
    MatInput,
    MatListItem,
    CatalogMediaComponent,
    LongPressDirective,
  ],
  templateUrl: './exercise-list.component.html',
})
export class ExerciseListComponent {

  private static readonly PAGE_SIZE = 40;

  public readonly exercises = input.required<Exercise[]>();
  public readonly picked = output<Exercise>();

  private readonly dialog = inject(MatDialog);
  private readonly imageUtils = inject(ImageUtilsService);

  protected readonly searchControl = new FormControl('', {nonNullable: true});
  private readonly search = toSignal(this.searchControl.valueChanges, {initialValue: ''});

  private readonly pages = signal(1);
  protected readonly matches = computed(() => searchExercises(this.exercises(), this.search()));
  protected readonly visible = computed(() =>
    this.matches().slice(0, this.pages() * ExerciseListComponent.PAGE_SIZE));

  private suppressNextClick = false;

  constructor() {
    effect(() => {
      this.matches();
      this.pages.set(1);
    });
  }

  protected iconUrl(exercise: Exercise): string | undefined {
    const path = this.imageUtils.getExerciseIconPath(exercise);
    return path ? Urls.IMAGE_BASE_URL + path : undefined;
  }

  protected showMore(): void {
    this.pages.update(pages => pages + 1);
  }

  protected pick(exercise: Exercise): void {
    if (this.suppressNextClick) {
      this.suppressNextClick = false;
      return;
    }
    this.picked.emit(exercise);
  }

  protected preview(exercise: Exercise): void {
    this.suppressNextClick = true;
    setTimeout(() => this.suppressNextClick = false, 400);

    this.dialog.open(ExerciseImageDialogComponent, {
      width: '420px',
      maxWidth: '92vw',
      hasBackdrop: true,
      data: {exercise},
    });
  }
}
