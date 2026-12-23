import {Directive, effect, ElementRef, inject, input} from '@angular/core';

@Directive({
  selector: 'canvas[appFirstFrame]',
})
export class FirstFrameDirective {

  public readonly source = input.required<string>({alias: 'appFirstFrame'});

  private readonly canvas = inject<ElementRef<HTMLCanvasElement>>(ElementRef).nativeElement;

  constructor() {
    effect(onCleanup => {
      const image = new Image();
      image.onload = () => {
        this.canvas.width = image.naturalWidth;
        this.canvas.height = image.naturalHeight;
        this.canvas.getContext('2d')?.drawImage(image, 0, 0);
      };
      image.src = this.source();
      onCleanup(() => image.onload = null);
    });
  }
}
