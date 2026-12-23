import {ComponentFixture, TestBed} from '@angular/core/testing';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {TranslateModule} from '@ngx-translate/core';
import {NgxSpinnerService} from 'ngx-spinner';
import {of} from 'rxjs';
import {DialogsHandlerService} from '../../services/dialogs-handler/dialogs-handler.service';
import {SnackBarService} from '../../services/snack-bar/snack-bar.service';
import {TrainingService} from '../../services/rest/training/training.service';
import {TrainingsComponent} from './trainings.component';

describe('TrainingsComponent adding exercises', () => {
  let fixture: ComponentFixture<TrainingsComponent>;
  let trainingService: jasmine.SpyObj<TrainingService>;
  let snackBar: jasmine.SpyObj<SnackBarService>;
  let picked: any;

  const press = {exercise: {id: 1, name: 'Press'}, workoutSets: [{reps: 8, weight: 60}]};
  const row = {exercise: {id: 2, name: 'Row'}, workoutSets: [{reps: 10, weight: 40}]};

  beforeEach(() => {
    trainingService = jasmine.createSpyObj('TrainingService', ['getAllTrainingsWithoutWorkouts', 'addExerciseToTraining']);
    trainingService.getAllTrainingsWithoutWorkouts.and.returnValue(of([{id: 5, name: 'Push'}] as any));
    trainingService.addExerciseToTraining.and.returnValue(of({id: 5, trainingExercises: []} as any));
    snackBar = jasmine.createSpyObj('SnackBarService', ['showSuccessSnackBar', 'showErrorSnackBar']);

    TestBed.configureTestingModule({
      imports: [TrainingsComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        {provide: TrainingService, useValue: trainingService},
        {provide: SnackBarService, useValue: snackBar},
        {provide: NgxSpinnerService, useValue: {}},
        {provide: DialogsHandlerService, useValue: {openAddWorkoutExerciseDialog: () => ({afterClosed: () => of(picked)})}},
      ],
    });
    fixture = TestBed.createComponent(TrainingsComponent);
    fixture.componentInstance.ngOnInit();
  });

  it('adds every picked exercise in order and reports success once', () => {
    picked = [press, row];

    fixture.componentInstance.addExerciseToTraining(0);

    expect(trainingService.addExerciseToTraining.calls.allArgs()).toEqual([
      [5, {exercise: press.exercise, trainingSets: press.workoutSets}],
      [5, {exercise: row.exercise, trainingSets: row.workoutSets}],
    ] as any);
    expect(snackBar.showSuccessSnackBar).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the dialog is cancelled', () => {
    picked = undefined;

    fixture.componentInstance.addExerciseToTraining(0);

    expect(trainingService.addExerciseToTraining).not.toHaveBeenCalled();
    expect(snackBar.showSuccessSnackBar).not.toHaveBeenCalled();
    expect(snackBar.showErrorSnackBar).not.toHaveBeenCalled();
  });
});
