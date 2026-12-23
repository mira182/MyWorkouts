import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {TranslateModule, TranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';

import {AddWorkoutExerciseDialogComponent} from './add-workout-exercise-dialog.component';
import {ExerciseService} from '../../../services/rest/exercise/exercise.service';
import {SnackBarService} from '../../../services/snack-bar/snack-bar.service';
import {WorkoutExercise} from '../../../model/workout-exercise/workoutExercise';

const CATEGORIES = ['BACK', 'LEGS'];
const EXERCISES = [
  {id: 1, name: 'Deadlift', type: 'WEIGHTED_REPS', category: 'BACK'},
  {id: 2, name: 'Pull up', type: 'REPS', category: 'BACK'},
];

@Component({template: '', standalone: true})
class HostComponent {
}

describe('AddWorkoutExerciseDialogComponent save and add another', () => {
  let fixture: ComponentFixture<HostComponent>;
  let dialog: MatDialog;
  let dialogRef: MatDialogRef<AddWorkoutExerciseDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent, MatDialogModule, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        {
          provide: ExerciseService,
          useValue: {getAllCategories: () => of(CATEGORIES), getAllExercises: () => of(EXERCISES), getAllExercisesByCategory: () => of(EXERCISES)},
        },
        {provide: SnackBarService, useValue: {showSuccessSnackBar: () => {}, showErrorSnackBar: () => {}}},
      ],
    }).compileComponents();

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      WORKOUTS: {'select-category': 'Select category', 'select-exercise': 'Select exercise', added: 'Added'},
      BUTTON: {
        'add-workout': 'Add workout', save: 'Save', back: 'Back', close: 'Close',
        'save-add-another': 'Save & add another', 'undo-last': 'Undo last',
      },
      TEXTS: {'no-exercises-category': 'No exercises in this category yet.'},
    });
    translate.use('en');

    fixture = TestBed.createComponent(HostComponent);
    dialog = TestBed.inject(MatDialog);
    fixture.detectChanges();

    dialogRef = dialog.open(AddWorkoutExerciseDialogComponent, {height: 'auto', disableClose: true});
    fixture.detectChanges();
  });

  afterEach(() => {
    dialog.closeAll();
    fixture.detectChanges();
  });

  function footerButton(label: string): HTMLButtonElement | undefined {
    return Array.from(document.querySelectorAll<HTMLButtonElement>('mat-dialog-actions button'))
      .find(button => button.textContent?.trim() === label);
  }

  function currentStepButtons(): HTMLButtonElement[] {
    return Array.from(document.querySelectorAll('.mat-horizontal-stepper-content-current [mat-list-item]'));
  }

  function actionsText(): string {
    return document.querySelector('mat-dialog-actions')?.textContent ?? '';
  }

  function pickAnExercise(): void {
    currentStepButtons()[0].click();
    fixture.detectChanges();
    currentStepButtons()[0].click();
    fixture.detectChanges();
  }

  function closedResult(): Promise<WorkoutExercise[] | undefined> {
    return new Promise(resolve => dialogRef.afterClosed().subscribe(resolve));
  }

  it('right-aligns the buttons, with or without a collected count', () => {
    const actions = document.querySelector<HTMLElement>('mat-dialog-actions')!;
    expect(getComputedStyle(actions).justifyContent).toBe('flex-end');

    const rightEdge = () => actions.getBoundingClientRect().right - footerButton('Save')!.getBoundingClientRect().right;
    expect(rightEdge()).toBeLessThanOrEqual(25);

    pickAnExercise();
    footerButton('Save & add another')!.click();
    fixture.detectChanges();

    expect(rightEdge()).toBeLessThanOrEqual(25);
    const count = Array.from(actions.querySelectorAll('span')).find(s => s.textContent?.includes('Added'))!;
    expect(count.getBoundingClientRect().left).toBeLessThan(footerButton('Save')!.getBoundingClientRect().left);
  });

  it('cannot save with nothing collected', () => {
    expect(footerButton('Save')!.disabled).toBe(true);
  });

  it('offers save and add another once an exercise is picked', () => {
    pickAnExercise();

    expect(footerButton('Save & add another')).toBeDefined();
    expect(footerButton('Save')!.disabled).toBe(false);
  });

  it('keeps Save reachable and enabled after the reset back to step 1', () => {
    pickAnExercise();
    footerButton('Save & add another')!.click();
    fixture.detectChanges();

    expect(currentStepButtons()[0].textContent)
      .withContext('should be back on the category list')
      .toContain(CATEGORIES[0]);
    expect(footerButton('Save')).toBeDefined();
    expect(footerButton('Save')!.disabled).toBe(false);
  });

  it('closes with the banked exercises when saved from step 1', async () => {
    pickAnExercise();
    footerButton('Save & add another')!.click();
    fixture.detectChanges();

    const closed = closedResult();
    footerButton('Save')!.click();
    fixture.detectChanges();

    const result = await closed;
    expect(result?.length).toBe(1);
    expect(result?.[0].exercise.name).toBe(EXERCISES[0].name);
  });

  it('shows the running count and can undo the last banked exercise', () => {
    pickAnExercise();
    footerButton('Save & add another')!.click();
    fixture.detectChanges();

    expect(actionsText()).toContain('Added: 1');

    footerButton('Undo last')!.click();
    fixture.detectChanges();

    expect(actionsText()).not.toContain('Added: 1');
    expect(footerButton('Save')!.disabled).toBe(true);
  });

  it('offers Back from step 2 onwards but not from step 1', () => {
    expect(footerButton('Back')).toBeUndefined();

    currentStepButtons()[0].click();
    fixture.detectChanges();
    expect(footerButton('Back')).toBeDefined();

    footerButton('Back')!.click();
    fixture.detectChanges();
    expect(footerButton('Back')).toBeUndefined();
  });

  it('includes the in-progress exercise when saving from the last step', async () => {
    pickAnExercise();
    footerButton('Save & add another')!.click();
    fixture.detectChanges();
    pickAnExercise();

    const closed = closedResult();
    footerButton('Save')!.click();
    fixture.detectChanges();

    expect((await closed)?.length).toBe(2);
  });

  it('goes straight to the sets when an exercise is picked from the search', () => {
    document.querySelector<HTMLButtonElement>('[aria-label="EXERCISE.search"]')!.click();
    fixture.detectChanges();

    const search = document.querySelector<HTMLInputElement>('app-exercise-list input')!;
    search.value = 'up pull';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(currentStepButtons().map(button => button.textContent?.trim())).toEqual([jasmine.stringContaining('Pull up')]);

    currentStepButtons()[0].click();
    fixture.detectChanges();
    expect(footerButton('Save & add another')).toBeDefined();
    expect(footerButton('Save')!.disabled).toBe(false);
  });
});
