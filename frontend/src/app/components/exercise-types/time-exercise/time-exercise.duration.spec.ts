import {TestBed} from '@angular/core/testing';
import {FormBuilder, FormGroup} from '@angular/forms';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {TranslateModule} from '@ngx-translate/core';
import {ExerciseType} from '../../../model/exercise/exerciseType';
import {WorkoutSet} from '../../../model/exercise/workoutSet';
import {WorkoutSetsComponent} from '../../workout-sets/workout-sets.component';
import {TimeExerciseComponent} from './time-exercise.component';

describe('Timed sets', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [TimeExerciseComponent, WorkoutSetsComponent, TranslateModule.forRoot()],
    providers: [provideNoopAnimations()],
  }));

  function typeInto(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('emits the duration typed as minutes and seconds, also after a correction', () => {
    const fixture = TestBed.createComponent(TimeExerciseComponent);
    let sets: WorkoutSet[] = [];
    fixture.componentInstance.workoutSetUpdated.subscribe(updated => sets = updated);
    fixture.detectChanges();
    const [minutes, seconds] = fixture.nativeElement.querySelectorAll('input');

    typeInto(minutes, '2');
    typeInto(seconds, '45');
    typeInto(minutes, '1');

    expect(sets).toEqual([{duration: 105, weight: 0, reps: 0, distance: 0}]);
  });

  it('shows a saved duration and updates it when edited', () => {
    const form: FormGroup = new FormBuilder().group({exercise: [{type: ExerciseType.TIME}]});
    const fixture = TestBed.createComponent(WorkoutSetsComponent);
    fixture.componentInstance.form = form;
    fixture.componentInstance.workoutSets = [{duration: 105, weight: 0, reps: 0, distance: 0}];
    fixture.detectChanges();
    const [minutes, seconds] = fixture.nativeElement.querySelectorAll('input');
    expect([minutes.value, seconds.value]).toEqual(['1', '45']);

    form.enable();
    typeInto(seconds, '30');

    expect(form.getRawValue().workoutSets[0].duration).toBe(90);
  });
});
