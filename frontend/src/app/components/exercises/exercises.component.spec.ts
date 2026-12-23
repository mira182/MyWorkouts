import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {TranslateModule} from '@ngx-translate/core';
import {EMPTY, of} from 'rxjs';
import {Exercise} from '../../model/exercise/exercise';
import {Muscle} from '../../model/exercise/muscle';
import {DialogsHandlerService} from '../../services/dialogs-handler/dialogs-handler.service';
import {ExerciseCatalogService} from '../../services/exercise-catalog/exercise-catalog.service';
import {ExerciseService} from '../../services/rest/exercise/exercise.service';
import {ImageService} from '../../services/rest/image/image.service';
import {SnackBarService} from '../../services/snack-bar/snack-bar.service';
import {ExercisesComponent} from './exercises.component';

const exercise = (id: number, name: string, category: string, targetMuscle: Muscle,
                  secondaryMuscles: Muscle[], catalogId?: string): Exercise =>
  ({id, name, type: 'WEIGHTED_REPS', category, targetMuscle, secondaryMuscles, catalogId});

const EXERCISES = [
  exercise(1, 'Barbell Bench Press', 'CHEST', Muscle.CHEST, [Muscle.TRICEPS], '0025'),
  exercise(2, 'Pushdown', 'TRICEPS', Muscle.TRICEPS, [], '0201'),
  exercise(3, 'My cable hammer curl', 'BICEPS', Muscle.BICEPS, []),
  exercise(4, 'My hammer curl', 'BICEPS', Muscle.BICEPS, []),
];

const CATALOG = [
  {id: '0025', equipment: 'barbell'},
  {id: '0201', equipment: 'cable'},
  {id: '0999', equipment: 'hammer'},
];

describe('ExercisesComponent', () => {
  let fixture: ComponentFixture<ExercisesComponent>;
  let component: any;
  let created: Exercise;

  const shownNames = () => {
    fixture.detectChanges();
    return Array.from(fixture.nativeElement.querySelectorAll('app-exercise-tile .font-medium'))
      .map((name: HTMLElement) => name.textContent.trim());
  };

  beforeEach(async () => {
    created = exercise(5, 'New squat', 'CHEST', Muscle.QUADS, []);
    const exercises = [...EXERCISES];

    await TestBed.configureTestingModule({
      imports: [ExercisesComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        {provide: ExerciseCatalogService, useValue: {getAll: () => of(CATALOG), getById: () => of(undefined), getMedia: () => EMPTY}},
        {
          provide: ExerciseService,
          useValue: {
            getAllCategories: () => of(['CHEST', 'BICEPS', 'TRICEPS']),
            getAllTypes: () => of([]),
            getAllExercises: () => of([...exercises]),
            getAllExercisesByCategory: (category: string) => of(exercises.filter(e => e.category === category)),
            createExercise: () => {
              exercises.push(created);
              return of(created);
            },
          },
        },
        {provide: DialogsHandlerService, useValue: {openCreateExerciseDialog: () => ({afterClosed: () => of({exercise: created})})}},
        {provide: ImageService, useValue: {}},
        {provide: SnackBarService, useValue: {showSuccessSnackBar: () => {}, showErrorSnackBar: () => {}}},
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExercisesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows the first category until a filter is chosen', () => {
    expect(shownNames()).toEqual(['Barbell Bench Press']);
    expect(fixture.nativeElement.querySelector('mat-tab-group')).not.toBeNull();
  });

  it('filters by muscle across categories, with secondary matches last', () => {
    component.muscle.set(Muscle.TRICEPS);
    expect(shownNames()).toEqual(['Pushdown']);
    expect(fixture.nativeElement.querySelector('mat-tab-group')).toBeNull();

    component.includeSecondary.set(true);
    expect(shownNames()).toEqual(['Pushdown', 'Barbell Bench Press']);
  });

  it('filters by equipment, reading it from the name of exercises outside the catalogue', () => {
    component.equipment.set('cable');
    expect(shownNames()).toEqual(['Pushdown', 'My cable hammer curl']);
  });

  it('does not take a hammer curl for an exercise with a hammer', () => {
    component.equipment.set('hammer');
    expect(shownNames()).toEqual([]);
  });

  it('suggests only exercises that match the filters', () => {
    component.searchExerciseFormControl.setValue('curl');
    expect(component.suggestedExercises().length).toBe(2);

    component.equipment.set('cable');
    expect(component.suggestedExercises().map((e: Exercise) => e.name)).toEqual(['My cable hammer curl']);
  });

  it('returns to the open category when the filters are cleared', () => {
    component.loadExercisesByCategory('BICEPS');
    component.muscle.set(Muscle.CHEST);
    expect(shownNames()).toEqual(['Barbell Bench Press']);

    component.clearFilters();
    expect(shownNames()).toEqual(['My cable hammer curl', 'My hammer curl']);
    expect(fixture.nativeElement.querySelector('.mdc-tab--active').textContent).toContain('BICEPS');
  });

  it('shows a new exercise even when the filters would hide it', () => {
    component.muscle.set(Muscle.TRICEPS);
    component.createExercise();
    expect(shownNames()).toEqual(['Barbell Bench Press', 'New squat']);
  });
});
