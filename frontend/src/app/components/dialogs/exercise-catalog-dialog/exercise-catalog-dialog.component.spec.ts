import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialogRef} from '@angular/material/dialog';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {TranslateModule} from '@ngx-translate/core';
import {of} from 'rxjs';

import {ExerciseCatalogDialogComponent} from './exercise-catalog-dialog.component';
import {CatalogExercise} from '../../../model/exercise/catalog-exercise';
import {Exercise} from '../../../model/exercise/exercise';
import {Muscle} from '../../../model/exercise/muscle';
import {ExerciseCatalogService} from '../../../services/exercise-catalog/exercise-catalog.service';
import {ExerciseService} from '../../../services/rest/exercise/exercise.service';
import {SnackBarService} from '../../../services/snack-bar/snack-bar.service';

const entry = (id: string, name: string, equipment: string, targetMuscle: Muscle, secondaryMuscles: Muscle[]): CatalogExercise =>
  ({id, name, equipment, targetMuscle, secondaryMuscles, category: 'CHEST', type: 'WEIGHTED_REPS', steps: ['Lift.']});

const CATALOG = [
  entry('1', 'Barbell Bench Press', 'barbell', Muscle.CHEST, [Muscle.TRICEPS]),
  entry('2', 'Cable Pushdown', 'cable', Muscle.TRICEPS, []),
  entry('3', 'Dumbbell Fly', 'dumbbell', Muscle.CHEST, [Muscle.SHOULDERS]),
];

describe('ExerciseCatalogDialogComponent', () => {
  let fixture: ComponentFixture<ExerciseCatalogDialogComponent>;
  let component: any;
  let created: Exercise[];
  let closedWith: Exercise | undefined;

  const names = () => component.visible().map((exercise: CatalogExercise) => exercise.name);

  beforeEach(async () => {
    created = [];
    closedWith = undefined;

    await TestBed.configureTestingModule({
      imports: [ExerciseCatalogDialogComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        {provide: MatDialogRef, useValue: {close: (result?: Exercise) => closedWith = result}},
        {provide: ExerciseCatalogService, useValue: {getAll: () => of(CATALOG), getById: () => of(undefined)}},
        {
          provide: ExerciseService,
          useValue: {
            // Named differently from the catalogue entry it is linked to.
            getAllExercises: () => of([{id: 7, name: 'My fly', type: 'WEIGHTED_REPS', category: 'CHEST', catalogId: '3'}]),
            createExercise: (exercise: Exercise) => {
              created.push(exercise);
              return of({...exercise, id: 8});
            },
          },
        },
        {provide: SnackBarService, useValue: {showSuccessSnackBar: () => {}, showErrorSnackBar: () => {}}},
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExerciseCatalogDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('matches every search word in any order', () => {
    component.searchControl.setValue('press barbell');
    expect(names()).toEqual(['Barbell Bench Press']);
  });

  it('filters by target muscle, and lists secondary matches after the target ones', () => {
    component.muscleControl.setValue(Muscle.TRICEPS);
    expect(names()).toEqual(['Cable Pushdown']);

    component.includeSecondaryControl.setValue(true);
    expect(names()).toEqual(['Cable Pushdown', 'Barbell Bench Press']);
  });

  it('knows an exercise is already owned by its catalogue id', () => {
    expect(component.isOwned(CATALOG[2])).toBeTrue();
    expect(component.isOwned(CATALOG[0])).toBeFalse();
  });

  it('adds an exercise with its muscles and returns it on close', () => {
    component.add(CATALOG[0]);

    expect(created[0]).toEqual(jasmine.objectContaining({
      name: 'Barbell Bench Press',
      targetMuscle: Muscle.CHEST,
      secondaryMuscles: [Muscle.TRICEPS],
      catalogId: '1',
    }));
    expect(component.isOwned(CATALOG[0])).toBeTrue();

    component.close();
    expect(closedWith?.id).toBe(8);
  });
});
