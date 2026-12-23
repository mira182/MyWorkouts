import {Injectable, signal} from '@angular/core';

export type ExerciseLayout = 'grid' | 'list';

@Injectable({
  providedIn: 'root'
})
export class ExerciseLayoutService {

  private static readonly STORAGE_KEY = 'exerciseLayout';

  private readonly selected = signal<ExerciseLayout>(
    localStorage.getItem(ExerciseLayoutService.STORAGE_KEY) === 'list' ? 'list' : 'grid');

  public readonly layout = this.selected.asReadonly();

  public select(layout: ExerciseLayout): void {
    localStorage.setItem(ExerciseLayoutService.STORAGE_KEY, layout);
    this.selected.set(layout);
  }
}
