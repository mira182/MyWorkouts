import {ComponentFixture, TestBed} from '@angular/core/testing';
import {MatDialog} from '@angular/material/dialog';
import {TranslateModule} from '@ngx-translate/core';
import {of} from 'rxjs';
import {Exercise} from '../../model/exercise/exercise';
import {PictureType} from '../../model/picture/pictureType';
import {DialogsHandlerService} from '../../services/dialogs-handler/dialogs-handler.service';
import {ImageService} from '../../services/rest/image/image.service';
import {ExerciseService} from '../../services/rest/exercise/exercise.service';
import {SnackBarService} from '../../services/snack-bar/snack-bar.service';
import {ExerciseTileComponent} from './exercise-tile.component';

describe('ExerciseTileComponent', () => {
  let fixture: ComponentFixture<ExerciseTileComponent>;
  let dialog: jasmine.SpyObj<MatDialog>;
  let dialogsHandler: jasmine.SpyObj<DialogsHandlerService>;

  const exercise = {
    id: 7,
    name: 'My press',
    pictures: [
      {id: 1, name: 'press.gif', relativePath: 'images', type: PictureType.EXERCISE_IMAGE},
      {id: 2, name: 'press.png', relativePath: 'icons', type: PictureType.EXERCISE_ICON},
    ],
  } as unknown as Exercise;

  beforeEach(() => {
    dialog = jasmine.createSpyObj('MatDialog', ['open']);
    dialogsHandler = jasmine.createSpyObj('DialogsHandlerService', ['openEditExerciseDialog', 'openDeleteConfirmationDialog']);
    TestBed.configureTestingModule({
      imports: [ExerciseTileComponent, TranslateModule.forRoot()],
      providers: [
        {provide: DialogsHandlerService, useValue: dialogsHandler},
        {provide: ExerciseService, useValue: {}},
        {provide: SnackBarService, useValue: {}},
        {provide: ImageService, useValue: {}},
      ],
    }).overrideProvider(MatDialog, {useValue: dialog});

    fixture = TestBed.createComponent(ExerciseTileComponent);
    fixture.componentRef.setInput('exercise', exercise);
    fixture.detectChanges();
  });

  it('never shows an animated picture as an image', () => {
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('shows a still picture as an image', () => {
    const pictures = [{id: 3, name: 'press.png', relativePath: 'images', type: PictureType.EXERCISE_IMAGE}];
    fixture.componentRef.setInput('exercise', {...exercise, pictures});
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toContain('images/press.png');
  });

  it('opens the edit dialog when edit is chosen in the details', () => {
    dialog.open.and.returnValue({afterClosed: () => of('edit')} as any);
    dialogsHandler.openEditExerciseDialog.and.returnValue({afterClosed: () => of(undefined)} as any);

    fixture.nativeElement.querySelector('button').click();

    expect(dialogsHandler.openEditExerciseDialog).toHaveBeenCalledWith(exercise);
    expect(dialogsHandler.openDeleteConfirmationDialog).not.toHaveBeenCalled();
  });
});
