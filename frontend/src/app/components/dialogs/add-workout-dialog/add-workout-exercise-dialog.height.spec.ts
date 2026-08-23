import {Component} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {TranslateModule, TranslateService} from '@ngx-translate/core';
import {of} from 'rxjs';

import {AddWorkoutExerciseDialogComponent} from './add-workout-exercise-dialog.component';
import {ExerciseService} from '../../../services/rest/exercise/exercise.service';
import {SnackBarService} from '../../../services/snack-bar/snack-bar.service';

const CATEGORIES = ['BACK', 'LEGS', 'SHOULDERS', 'BICEPS', 'TRICEPS', 'CHEST', 'ABS'];

const PHONE_VIEWPORT_HEIGHTS = [
  {name: 'small Android (640px)', viewport: 640},
  {name: 'iPhone 8 (667px)', viewport: 667},
  {name: 'iPhone X (812px)', viewport: 812},
];

const VERY_SHORT_VIEWPORT = 568;
const PANEL_FRACTION = 0.95;

@Component({template: '', standalone: true})
class HostComponent {
}

describe('AddWorkoutExerciseDialogComponent step 1 height', () => {
  let fixture: ComponentFixture<HostComponent>;
  let dialog: MatDialog;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent, MatDialogModule, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        {
          provide: ExerciseService,
          useValue: {getAllCategories: () => of(CATEGORIES), getAllExercisesByCategory: () => of([])},
        },
        {provide: SnackBarService, useValue: {showSuccessSnackBar: () => {}, showErrorSnackBar: () => {}}},
      ],
    }).compileComponents();

    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      WORKOUTS: {'select-category': 'Select category', 'select-exercise': 'Select exercise'},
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

    dialog.open(AddWorkoutExerciseDialogComponent, {
      height: 'auto',
      maxHeight: '95dvh',
      disableClose: true,
      hasBackdrop: true,
      maxWidth: '100vw',
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    dialog.closeAll();
    fixture.detectChanges();
  });

  function query<T extends HTMLElement>(selector: string): T {
    const found = document.querySelector<T>(selector);
    if (!found) {
      throw new Error(`missing element: ${selector}`);
    }
    return found;
  }

  function dialogContent(): HTMLElement {
    return query('mat-dialog-content');
  }

  function stepContent(): HTMLElement {
    return query('.mat-horizontal-content-container');
  }

  function simulatePhone(viewport: number): void {
    const pane = query<HTMLElement>('.cdk-overlay-pane');
    pane.style.width = '375px';
    pane.style.maxWidth = '375px';
    pane.style.maxHeight = `${viewport * PANEL_FRACTION}px`;
    fixture.detectChanges();
  }

  it('lets the Tailwind utilities beat the Material dialog-content defaults', () => {
    const styles = getComputedStyle(dialogContent());

    expect(styles.display).toBe('flex');
    expect(styles.flexDirection).toBe('column');
    expect(styles.overflowY).toBe('hidden');

    expect(styles.maxHeight).toBe('none');
  });

  it('renders every category', () => {
    const rendered = Array.from(document.querySelectorAll('.mat-horizontal-content-container [mat-list-item]'));
    expect(rendered.length).toBe(CATEGORIES.length);
  });

  it('sizes the step content to its content, not to a fixed 40vh', () => {
    simulatePhone(667);

    expect(stepContent().clientHeight).toBeGreaterThan(0.4 * 667);
  });

  it('hugs the category list instead of stretching to fill the screen', () => {
    simulatePhone(812);

    const content = stepContent();
    const list = query('mat-action-list');

    expect(content.clientHeight).toBe(list.offsetHeight);
    expect(content.clientHeight).toBeLessThan(812 * PANEL_FRACTION);
  });

  it('still scrolls rather than overflowing when a step is taller than the cap', () => {
    simulatePhone(812);
    const tall = document.createElement('div');
    tall.style.height = '4000px';
    query('.mat-horizontal-stepper-content-current').appendChild(tall);
    fixture.detectChanges();

    const content = stepContent();
    expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
    expect(query<HTMLElement>('.mat-mdc-dialog-surface').getBoundingClientRect().height)
      .toBeLessThanOrEqual(812);
  });

  PHONE_VIEWPORT_HEIGHTS.forEach(({name, viewport}) => {
    it(`shows all ${CATEGORIES.length} categories without clipping on ${name}`, () => {
      simulatePhone(viewport);

      const content = stepContent();
      expect(content.scrollHeight)
        .withContext(`needs ${content.scrollHeight}px, has ${content.clientHeight}px`)
        .toBeLessThanOrEqual(content.clientHeight);
    });
  });

  PHONE_VIEWPORT_HEIGHTS.forEach(({name, viewport}) => {
    it(`keeps the dialog inside the viewport on ${name}`, () => {
      simulatePhone(viewport);

      const surface = query('.mat-mdc-dialog-surface');
      expect(surface.getBoundingClientRect().height).toBeLessThanOrEqual(viewport);
    });
  });

  it('keeps the action bar visible rather than scrolling it away', () => {
    simulatePhone(VERY_SHORT_VIEWPORT);

    const actions = query('mat-dialog-actions');
    const surface = query('.mat-mdc-dialog-surface').getBoundingClientRect();
    expect(actions.getBoundingClientRect().bottom).toBeLessThanOrEqual(Math.ceil(surface.bottom));
    expect(actions.offsetHeight).toBeGreaterThan(0);
  });

  it(`degrades gracefully on a very short ${VERY_SHORT_VIEWPORT}px screen`, () => {
    simulatePhone(VERY_SHORT_VIEWPORT);

    const content = stepContent();
    const surface = query('.mat-mdc-dialog-surface');
    const actions = query('mat-dialog-actions');

    expect(surface.getBoundingClientRect().height).toBeLessThanOrEqual(VERY_SHORT_VIEWPORT);
    expect(actions.offsetHeight).toBeGreaterThan(0);
    expect(content.scrollHeight - content.clientHeight).toBeLessThan(48);
  });
});
