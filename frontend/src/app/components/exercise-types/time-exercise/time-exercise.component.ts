import {Component, EventEmitter, OnInit, Output} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, ReactiveFormsModule} from "@angular/forms";
import {MatCard, MatCardContent} from "@angular/material/card";

import {TranslateModule} from "@ngx-translate/core";
import {InputNumberComponent} from "../input-number/input-number.component";
import {MatIcon} from "@angular/material/icon";
import {MatTooltip} from "@angular/material/tooltip";
import {MatButton} from "@angular/material/button";
import {WorkoutSet} from "../../../model/exercise/workoutSet";

@Component({
    selector: 'app-time-exercise',
    templateUrl: './time-exercise.component.html',
    imports: [
    MatCard,
    TranslateModule,
    ReactiveFormsModule,
    InputNumberComponent,
    MatIcon,
    MatTooltip,
    MatButton,
    MatCardContent
]
})
export class TimeExerciseComponent implements OnInit {

  @Output()
  public workoutSetUpdated: EventEmitter<WorkoutSet[]> = new EventEmitter<WorkoutSet[]>();

  protected timeForm: FormGroup;

  protected currentMinutes: number = 0;

  protected currentSeconds: number = 0;

  constructor(private formBuilder: FormBuilder) { }

  public ngOnInit(): void {
    this.timeForm = this.formBuilder.group({
      sets: this.formBuilder.array([]),
    });
    this.addSet();
    this.emitSets();
  }

  protected get sets(): FormArray {
    return this.timeForm.get('sets') as FormArray;
  }

  private emitSets(): void {
    this.workoutSetUpdated.emit(this.sets.value.map(({minutes, seconds}) => ({
      duration: (minutes || 0) * 60 + (seconds || 0),
      weight: 0,
      reps: 0,
      distance: 0,
    })));
  }

  protected addSet() {
    const minutes = this.currentMinutes ? this.currentMinutes : 0;
    const seconds = this.currentSeconds ? this.currentSeconds : 0;

    this.sets.push(this.formBuilder.group({
      minutes: [minutes],
      seconds: [seconds],
    }));

    this.emitSets();
  }

  protected removeSet(i : number) {
    this.sets.removeAt(i);
    this.emitSets();
  }

  protected minutesUpdated(minutesValue: number, index: number) {
    this.sets.at(index).patchValue({ minutes: minutesValue });
    this.currentMinutes = minutesValue;
    this.emitSets();
  }

  protected secondsUpdated(secondsValue: number, index: number) {
    this.sets.at(index).patchValue({ seconds: secondsValue });
    this.currentSeconds = secondsValue;
    this.emitSets();
  }

}
