import {Component, computed, linkedSignal, OnInit, signal} from '@angular/core';
import {Exercise} from "../../model/exercise/exercise";
import {SnackBarService} from "../../services/snack-bar/snack-bar.service";
import {TranslateModule} from "@ngx-translate/core";
import {DialogsHandlerService} from "../../services/dialogs-handler/dialogs-handler.service";
import {combineLatest, filter, finalize, mergeMap, take} from "rxjs";
import {toSignal} from "@angular/core/rxjs-interop";
import {FormControl, ReactiveFormsModule} from "@angular/forms";
import {searchExercises} from "../../model/exercise/exercise-search";
import {ExerciseFilters, filterExercises} from "../../model/exercise/exercise-filter";
import {Muscle} from "../../model/exercise/muscle";
import {ExerciseCatalogService} from "../../services/exercise-catalog/exercise-catalog.service";
import {Urls} from "../../model/urls";
import {ExerciseHelperService} from "../../services/exercise-helper/exercise-helper.service";
import {CommonModule} from "@angular/common";
import {MatFormFieldModule} from "@angular/material/form-field";
import {MatAutocompleteModule, MatAutocompleteSelectedEvent} from "@angular/material/autocomplete";
import {MatTabChangeEvent, MatTabsModule} from "@angular/material/tabs";
import {MatExpansionModule} from "@angular/material/expansion";
import {MatButton, MatIconButton, MatMiniFabButton} from "@angular/material/button";
import {MatTooltipModule} from "@angular/material/tooltip";
import {MatIcon} from "@angular/material/icon";
import {MatInput} from "@angular/material/input";
import {MatSelectModule} from "@angular/material/select";
import {MatCheckbox} from "@angular/material/checkbox";
import {PageHeaderLayoutComponent} from "../layouts/page-header-layout/page-header-layout.component";
import {CatalogMediaComponent} from '../catalog-media/catalog-media.component';
import {ExerciseTileComponent} from '../exercise-tile/exercise-tile.component';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {ExerciseLayoutService} from '../../services/exercise-layout/exercise-layout.service';
import {isNil} from "lodash";
import {ExerciseService} from "../../services/rest/exercise/exercise.service";
import {SkeletonComponent} from "../skeleton/skeleton.component";
import {EmptyStateComponent} from "../empty-state/empty-state.component";

@Component({
    selector: 'app-exercises',
    templateUrl: './exercises.component.html',
    styleUrls: ['./exercises.component.scss'],
    imports: [
        TranslateModule,
        CommonModule,
        MatFormFieldModule,
        ReactiveFormsModule,
        MatAutocompleteModule,
        MatTabsModule,
        MatExpansionModule,
        MatButton,
        MatMiniFabButton,
        MatIconButton,
        MatTooltipModule,
        MatIcon,
        MatInput,
        MatSelectModule,
        MatCheckbox,
        PageHeaderLayoutComponent,
        CatalogMediaComponent,
        ExerciseTileComponent,
        MatButtonToggleModule,
        SkeletonComponent,
        EmptyStateComponent,
    ]
})
export class ExercisesComponent implements OnInit {

  private static readonly PAGE_SIZE = 40;

  private readonly exercises = signal<Exercise[]>([]);

  protected exerciseCategories = signal<string[]>([]);

  protected exerciseTypes = [];

  readonly IMAGE_BASE_URL = Urls.IMAGE_BASE_URL;

  protected readonly searchExerciseFormControl = new FormControl('', {nonNullable: true});

  private readonly searchText = toSignal(this.searchExerciseFormControl.valueChanges, {initialValue: ''});

  protected readonly muscles = Object.values(Muscle);

  protected readonly muscle = signal<Muscle | null>(null);

  protected readonly includeSecondary = signal(false);

  protected readonly equipment = signal<string | null>(null);

  private readonly filters = computed<ExerciseFilters>(() => ({
    muscle: this.muscle(),
    includeSecondary: this.includeSecondary(),
    equipment: this.equipment(),
  }));

  protected readonly isFiltering = computed(() => !!this.muscle() || !!this.equipment());

  private readonly equipmentByCatalogId = signal<ReadonlyMap<string, string>>(new Map());

  protected readonly equipmentOptions = computed(() => [...new Set(this.equipmentByCatalogId().values())].sort());

  private readonly matchingExercises = computed(() =>
    filterExercises(this.exercises(), this.filters(), this.equipmentByCatalogId()));

  protected readonly suggestedExercises = computed(() => this.searchText()
    ? searchExercises(this.matchingExercises(), this.searchText()).slice(0, ExercisesComponent.PAGE_SIZE)
    : []);

  protected readonly activeCategory = signal('');

  protected readonly activeTabIndex = computed(() =>
    Math.max(this.exerciseCategories().indexOf(this.activeCategory()), 0));

  private readonly exercisesByCategory = signal<Exercise[]>([]);

  protected readonly listedExercises = computed(() =>
    this.isFiltering() ? this.matchingExercises() : this.exercisesByCategory());

  private readonly shownCount = linkedSignal({
    source: this.filters,
    computation: () => ExercisesComponent.PAGE_SIZE,
  });

  protected readonly visibleExercises = computed(() => this.listedExercises().slice(0, this.shownCount()));

  // Set when an exercise is picked from search, so its panel flashes + scrolls into view.
  protected highlightedExerciseId = signal<number | null>(null);

  protected categoryLoading = signal(false);

  constructor(private readonly exerciseService: ExerciseService,
              private readonly snackBarService: SnackBarService,
              protected readonly exerciseHelper: ExerciseHelperService,
              private readonly dialogsHandler: DialogsHandlerService,
              protected readonly exerciseLayout: ExerciseLayoutService,
              private readonly catalogService: ExerciseCatalogService) {
  }

  public ngOnInit(): void {
    // get CATEGORIES and TYPES
    combineLatest([
      this.exerciseService.getAllCategories(),
      this.exerciseService.getAllTypes()
    ])
      .pipe(
        take(1),
      )
      .subscribe({
        next: ([categories, types]) => {
          this.exerciseCategories.set(categories);
          this.exerciseTypes = types;
          // MatTabGroup's (selectedTabChange) doesn't fire for the initially-selected
          // tab, so load the first category's exercises up front.
          if (categories.length > 0) {
            this.loadExercisesByCategory(categories[0]);
          }
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      });

    this.loadAllExercises();
    this.loadEquipment();
  }

  protected clearSearch(): void {
    this.searchExerciseFormControl.setValue('');
  }

  protected clearFilters(): void {
    this.muscle.set(null);
    this.includeSecondary.set(false);
    this.equipment.set(null);
  }

  // When a search result is picked, jump to that exercise's category tab, or to its place in the filtered list.
  protected onExerciseSelected(event: MatAutocompleteSelectedEvent): void {
    const exercise = this.exercises().find(e => e.name === event.option.value);
    if (exercise) {
      this.highlightedExerciseId.set(exercise.id);
      if (this.isFiltering()) {
        this.showHighlighted();
      } else {
        this.loadExercisesByCategory(exercise.category);
      }
    }
    this.clearSearch();
  }

  // Scroll to the highlighted exercise within the active tab (the same list is
  // rendered in every tab, so scope the lookup to the active tab body) and clear
  // the highlight afterwards so re-selecting the same item re-triggers the flash.
  private scrollToHighlighted(): void {
    const id = this.highlightedExerciseId();
    if (id == null) {
      return;
    }
    setTimeout(() => {
      const selector = `[data-exercise-id="${id}"]`;
      const active = document.querySelector('.mat-mdc-tab-body-active');
      const el = (active?.querySelector(selector)
        ?? Array.from(document.querySelectorAll(selector))
          .find(n => (n as HTMLElement).offsetParent !== null)) as HTMLElement | undefined;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 400);
    setTimeout(() => this.highlightedExerciseId.set(null), 2400);
  }

  protected createExercise() {
    this.dialogsHandler.openCreateExerciseDialog().afterClosed()
      .pipe(
        filter(result => !isNil(result)),
        mergeMap(result => this.exerciseService.createExercise(result.exercise, result.imageFile)),
        take(1)
      )
      .subscribe({
        next: (exercise) => {
          this.clearFilters();
          this.loadAllExercises();
          this.loadExercisesByCategory(exercise.category);
          this.snackBarService.showSuccessSnackBar('ALERT.successfully-saved');
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }

  protected tabChange(matTabChangeEvent: MatTabChangeEvent) {
    this.loadExercisesByCategory(matTabChangeEvent.tab.textLabel);
  }

  protected showMore(): void {
    this.shownCount.update(count => count + ExercisesComponent.PAGE_SIZE);
  }

  private showHighlighted(): void {
    const position = this.listedExercises().findIndex(exercise => exercise.id === this.highlightedExerciseId());
    this.shownCount.set(Math.max(position + 1, ExercisesComponent.PAGE_SIZE));
    this.scrollToHighlighted();
  }

  protected exerciseEdited(): void {
    this.loadAllExercises();
    this.loadExercisesByCategory(this.activeCategory());
  }

  private loadAllExercises(): void {
    this.exerciseService.getAllExercises()
      .pipe(take(1))
      .subscribe({
        next: exercises => this.exercises.set(exercises),
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }

  private loadEquipment(): void {
    this.catalogService.getAll()
      .pipe(take(1))
      .subscribe({
        next: catalog => this.equipmentByCatalogId.set(new Map(catalog.map(({id, equipment}) => [id, equipment]))),
        error: err => this.snackBarService.showErrorSnackBar(err),
      });
  }

  private loadExercisesByCategory(category: string): void {
    this.activeCategory.set(category);
    this.categoryLoading.set(true);
    this.exerciseService.getAllExercisesByCategory(category)
      .pipe(
        finalize(() => this.categoryLoading.set(false)),
        take(1),
      )
      .subscribe({
        next: exercises => {
          this.exercisesByCategory.set(exercises)
          this.showHighlighted()
        },
        error: err => this.snackBarService.showErrorSnackBar(err),
      })
  }
}
