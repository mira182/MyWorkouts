import {Component, Input} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {LineChartComponent} from '@swimlane/ngx-charts';
import {ActivatedRoute, Router} from '@angular/router';
import {TranslateModule} from '@ngx-translate/core';
import {NgxSpinnerModule, NgxSpinnerService} from 'ngx-spinner';
import {of} from 'rxjs';

import {WithingsWeightComponent} from './withings-weight.component';
import {NgxLineChartComponent} from '../charts/ngx-line-chart/ngx-line-chart.component';
import {MeasurementsTableComponent} from '../measurements-table/measurements-table.component';
import {DayDetailsComponent} from '../day-details/day-details.component';
import {WithingsService} from '../../../services/weight/withings/withings.service';
import {NgxWeightChartService} from '../../../services/rest/chart/weight/ngx/ngx-weight-chart.service';
import {SnackBarService} from '../../../services/snack-bar/snack-bar.service';
import {NgxWeightChartData} from '../model/ngx-chart-data-model';

@Component({selector: 'app-measurements-table', template: ''})
class StubMeasurementsTableComponent {
  @Input() data: unknown;
  @Input() numericColumns: unknown;
  @Input() units: unknown;
}

@Component({selector: 'app-day-details', template: ''})
class StubDayDetailsComponent {
  @Input() date: unknown;
  @Input() data: unknown;
  @Input() numericColumns: unknown;
  @Input() units: unknown;
}

@Component({selector: 'ngx-spinner', template: ''})
class StubSpinnerComponent {
  @Input() bdColor: unknown;
  @Input() size: unknown;
  @Input() color: unknown;
  @Input() type: unknown;
  @Input() fullScreen: unknown;
}

function seriesOverDays(name: string, days: number): NgxWeightChartData {
  const points = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - i);
    points.push({name: date.toISOString().slice(0, 10), value: 80 + i * 0.01});
  }
  return {name, series: points} as unknown as NgxWeightChartData;
}

const TOTAL_DAYS = 400;

describe('WithingsWeightComponent range switching', () => {
  let fixture: ComponentFixture<WithingsWeightComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WithingsWeightComponent, TranslateModule.forRoot()],
      providers: [
        provideNoopAnimations(),
        {provide: ActivatedRoute, useValue: {queryParams: of({})}},
        {provide: Router, useValue: {navigateByUrl: () => Promise.resolve(true)}},
        {provide: SnackBarService, useValue: {showSuccessSnackBar: () => {}, showErrorSnackBar: () => {}}},
        {provide: NgxSpinnerService, useValue: {show: () => Promise.resolve(), hide: () => Promise.resolve()}},
        {
          provide: NgxWeightChartService,
          useValue: {
            getMeasurementsByProviderAndType: (_provider: string, type: string) =>
              of(seriesOverDays(type, TOTAL_DAYS)),
            clearCache: () => {},
          },
        },
      ],
    })
      .overrideComponent(WithingsWeightComponent, {
        remove: {
          imports: [MeasurementsTableComponent, DayDetailsComponent, NgxSpinnerModule],
          providers: [WithingsService],
        },
        add: {
          imports: [StubMeasurementsTableComponent, StubDayDetailsComponent, StubSpinnerComponent],
          providers: [{provide: WithingsService, useValue: {getMeasurements: () => of([])}}],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(WithingsWeightComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  function toggleButtons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('mat-button-toggle button'));
  }

  function wrapper(index = 0): NgxLineChartComponent {
    return fixture.debugElement.queryAll(By.directive(NgxLineChartComponent))[index].componentInstance;
  }

  function plot(index = 0): any {
    return fixture.debugElement.queryAll(By.directive(LineChartComponent))[index].componentInstance;
  }

  function wrapperPointCount(index = 0): number {
    return wrapper(index).chartData.reduce((total, series) => total + (series?.series?.length ?? 0), 0);
  }

  function plottedDaySpan(index = 0): number {
    const [min, max] = plot(index).xDomain;
    return Math.round((new Date(max).getTime() - new Date(min).getTime()) / 86_400_000) + 1;
  }

  function selectRange(label: '1W' | '1M' | '3M' | '6M' | '1Y' | 'All'): void {
    const index = ['1W', '1M', '3M', '6M', '1Y', 'All'].indexOf(label);
    toggleButtons()[index].click();
    fixture.detectChanges();
  }

  it('renders one chart per definition', () => {
    expect(fixture.debugElement.queryAll(By.directive(NgxLineChartComponent)).length).toBe(6);
    expect(toggleButtons().length).toBe(6);
  });

  it('hands the wrapper a 1W window by default', () => {
    expect(wrapperPointCount()).toBe(7);
  });

  it('hands the wrapper the full history when "All" is clicked', () => {
    selectRange('All');
    expect(wrapperPointCount()).toBe(TOTAL_DAYS);
  });

  it('hands the wrapper a 1M window when "1M" is clicked', () => {
    selectRange('All');
    selectRange('1M');
    expect(wrapperPointCount()).toBe(30);
  });

  it('PLOTS the widened range after switching 1W -> All', () => {
    expect(plottedDaySpan()).toBe(7);

    selectRange('All');

    expect(plottedDaySpan()).toBe(TOTAL_DAYS);
  });

  it('PLOTS the narrowed range after switching All -> 1W', () => {
    selectRange('All');
    expect(plottedDaySpan()).toBe(TOTAL_DAYS);

    selectRange('1W');

    expect(plottedDaySpan()).toBe(7);
  });

  it('renders no timeline brush to compete with the range toggle', () => {
    expect(plot().timeline).toBeFalsy();
    expect(fixture.nativeElement.querySelectorAll('ngx-charts-timeline').length).toBe(0);
  });

  it('still PLOTS the selected range even if a brushed domain gets latched', () => {
    selectRange('All');
    expect(plottedDaySpan()).toBe(TOTAL_DAYS);

    const brushedTo = new Date();
    const brushedFrom = new Date();
    brushedFrom.setDate(brushedFrom.getDate() - 200);
    plot().updateDomain([brushedFrom, brushedTo]);
    fixture.detectChanges();

    selectRange('1W');

    expect(plottedDaySpan()).toBe(7);
  });

  it('PLOTS every intermediate range', () => {
    selectRange('All');

    selectRange('3M');
    expect(plottedDaySpan()).toBe(90);

    selectRange('6M');
    expect(plottedDaySpan()).toBe(180);

    selectRange('1Y')
    expect(plottedDaySpan()).toBe(365);
  });
});
