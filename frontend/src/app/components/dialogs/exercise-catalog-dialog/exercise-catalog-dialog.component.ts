import {Component, computed, inject, OnInit, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {MatButton, MatIconButton} from '@angular/material/button';
import {MatCheckbox} from '@angular/material/checkbox';
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatExpansionModule} from '@angular/material/expansion';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIcon} from '@angular/material/icon';
import {MatInput} from '@angular/material/input';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {MatSelectModule} from '@angular/material/select';
import {TranslateModule} from '@ngx-translate/core';
import {combineLatest, finalize, merge, take} from 'rxjs';
import {CatalogExercise} from '../../../model/exercise/catalog-exercise';
import {Exercise} from '../../../model/exercise/exercise';
import {Muscle} from '../../../model/exercise/muscle';
import {ExerciseCatalogService} from '../../../services/exercise-catalog/exercise-catalog.service';
import {ExerciseService} from '../../../services/rest/exercise/exercise.service';
import {SnackBarService} from '../../../services/snack-bar/snack-bar.service';
import {ExerciseDetailsComponent} from '../../exercise-details/exercise-details.component';

/** Browse the exercise catalogue and add entries to the user's own exercises. */
@Component({
  selector: 'app-exercise-catalog-dialog',
  imports: [
    ReactiveFormsModule,
    TranslateModule,
    MatButton,
    MatCheckbox,
    MatDialogModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatIcon,
    MatIconButton,
    MatInput,
    MatProgressSpinner,
    MatSelectModule,
    ExerciseDetailsComponent,
  ],
  templateUrl: './exercise-catalog-dialog.component.html',
})
export class ExerciseCatalogDialogComponent implements OnInit {

  private static readonly PAGE_SIZE = 50;

  private readonly catalogService = inject(ExerciseCatalogService);
  private readonly exerciseService = inject(ExerciseService);
  private readonly snackBarService = inject(SnackBarService);
  private readonly dialogRef = inject(MatDialogRef<ExerciseCatalogDialogComponent, Exercise>);

  protected readonly muscles = Object.values(Muscle);

  protected readonly searchControl = new FormControl('', {nonNullable: true});
  protected readonly muscleControl = new FormControl<Muscle | null>(null);
  protected readonly includeSecondaryControl = new FormControl(false, {nonNullable: true});
  protected readonly equipmentControl = new FormControl<string | null>(null);

  private readonly search = toSignal(this.searchControl.valueChanges, {initialValue: ''});
  protected readonly muscle = toSignal(this.muscleControl.valueChanges, {initialValue: null});
  private readonly includeSecondary = toSignal(this.includeSecondaryControl.valueChanges, {initialValue: false});
  private readonly equipment = toSignal(this.equipmentControl.valueChanges, {initialValue: null});

  private readonly catalog = signal<CatalogExercise[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);

  // Names and catalogue ids of the exercises the user already has.
  private readonly owned = signal<ReadonlySet<string>>(new Set());
  private lastAdded: Exercise | undefined;

  protected readonly equipmentOptions = computed(() =>
    [...new Set(this.catalog().map(exercise => exercise.equipment))].sort());

  protected readonly matches = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    const muscle = this.muscle();
    const equipment = this.equipment();

    const found = this.catalog().filter(exercise => {
      const name = exercise.name.toLowerCase();
      return words.every(word => name.includes(word))
        && (!equipment || exercise.equipment === equipment)
        && (!muscle || exercise.targetMuscle === muscle
          || (this.includeSecondary() && exercise.secondaryMuscles.includes(muscle)));
    });

    // Exercises that target the muscle come before those that only assist with it.
    return muscle
      ? [...found.filter(e => e.targetMuscle === muscle), ...found.filter(e => e.targetMuscle !== muscle)]
      : found;
  });

  private readonly pages = signal(1);
  protected readonly visible = computed(() =>
    this.matches().slice(0, this.pages() * ExerciseCatalogDialogComponent.PAGE_SIZE));

  constructor() {
    merge(
      this.searchControl.valueChanges,
      this.muscleControl.valueChanges,
      this.includeSecondaryControl.valueChanges,
      this.equipmentControl.valueChanges,
    ).subscribe(() => this.pages.set(1));
  }

  public ngOnInit(): void {
    combineLatest([this.catalogService.getAll(), this.exerciseService.getAllExercises()])
      .pipe(
        take(1),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: ([catalog, exercises]) => {
          this.catalog.set(catalog);
          this.owned.set(new Set(exercises.flatMap(exercise => this.keysOf(exercise.name, exercise.catalogId))));
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }

  protected isOwned(entry: CatalogExercise): boolean {
    return this.keysOf(entry.name, entry.id).some(key => this.owned().has(key));
  }

  protected toExercise(entry: CatalogExercise): Exercise {
    return {
      name: entry.name,
      type: entry.type,
      category: entry.category,
      targetMuscle: entry.targetMuscle,
      secondaryMuscles: entry.secondaryMuscles,
      catalogId: entry.id,
    };
  }

  protected showMore(): void {
    this.pages.update(pages => pages + 1);
  }

  protected add(entry: CatalogExercise): void {
    this.saving.set(true);
    this.exerciseService.createExercise(this.toExercise(entry))
      .pipe(
        take(1),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: exercise => {
          this.lastAdded = exercise;
          this.owned.update(owned => new Set([...owned, ...this.keysOf(entry.name, entry.id)]));
          this.snackBarService.showSuccessSnackBar('ALERT.successfully-saved');
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }

  protected close(): void {
    this.dialogRef.close(this.lastAdded);
  }

  private keysOf(name: string, catalogId?: string): string[] {
    const keys = [`name:${name.toLowerCase()}`];
    return catalogId ? [...keys, `id:${catalogId}`] : keys;
  }
}
