import {Component, input} from '@angular/core';
import {FormGroup, ReactiveFormsModule} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatSelectModule} from '@angular/material/select';
import {TranslateModule} from '@ngx-translate/core';
import {Muscle} from '../../model/exercise/muscle';

@Component({
  selector: 'app-muscle-fields',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatSelectModule, TranslateModule],
  templateUrl: './muscle-fields.component.html',
})
export class MuscleFieldsComponent {

  public readonly form = input.required<FormGroup>();

  protected readonly muscles = Object.values(Muscle);

  protected targetSelected(target: Muscle): void {
    const secondary = this.form().controls['secondaryMuscles'];
    secondary.setValue((secondary.value ?? []).filter((muscle: Muscle) => muscle !== target));
  }
}
