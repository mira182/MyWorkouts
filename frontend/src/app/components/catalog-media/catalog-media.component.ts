import {Component, computed, inject, input} from '@angular/core';
import {toObservable, toSignal} from '@angular/core/rxjs-interop';
import {MatIcon} from '@angular/material/icon';
import {catchError, Observable, of, startWith, switchMap} from 'rxjs';
import {CatalogMediaKind, ExerciseCatalogService} from '../../services/exercise-catalog/exercise-catalog.service';

@Component({
  selector: 'app-catalog-media',
  imports: [MatIcon],
  templateUrl: './catalog-media.component.html',
  host: {class: 'block'},
})
export class CatalogMediaComponent {

  public readonly catalogId = input.required<string>();

  public readonly kind = input<CatalogMediaKind>('image');

  public readonly alt = input('');

  private readonly catalogService = inject(ExerciseCatalogService);

  private readonly request = computed(() => ({id: this.catalogId(), kind: this.kind()}));

  protected readonly url = toSignal(
    toObservable(this.request).pipe(
      switchMap(({id, kind}) => this.catalogService.getMedia(id, kind).pipe(
        switchMap(blob => this.toObjectUrl(blob)),
        catchError(() => of(undefined)),
        startWith(undefined)))));

  private toObjectUrl(blob: Blob): Observable<string> {
    return new Observable(subscriber => {
      const url = URL.createObjectURL(blob);
      subscriber.next(url);
      return () => URL.revokeObjectURL(url);
    });
  }
}
