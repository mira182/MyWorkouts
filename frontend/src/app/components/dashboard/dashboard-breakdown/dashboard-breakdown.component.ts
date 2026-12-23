import {Component, OnInit, signal, ViewEncapsulation} from '@angular/core';
import {FormControl, ReactiveFormsModule} from "@angular/forms";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {Interval} from "../../../model/time/interval";

import {MatSelectModule} from "@angular/material/select";
import {combineLatest, finalize, take} from "rxjs";
import {LineChartModule, NgxChartsModule, PieChartModule} from "@swimlane/ngx-charts";
import {WeekDatePickerComponent} from "../week-date-picker/week-date-picker.component";
import moment from "moment";
import {
  ChartJsDashboardService
} from "../../../services/rest/chart/dashborad/charts/chartjs/chart-js-dashboard.service";
import {createChartConfig} from "../../../model/charts/configuration/create-chart.config";
import {isNil} from "lodash";
import {ChartsService} from "../../../services/rest/chart/dashborad/charts/charts.service";
import {Chart} from 'chart.js';
import {NgxSpinnerModule, NgxSpinnerService} from "ngx-spinner";

@Component({
    selector: 'app-dashboard-breakdown',
    templateUrl: './dashboard-breakdown.component.html',
    encapsulation: ViewEncapsulation.None,
    imports: [
    TranslateModule,
    MatSelectModule,
    ReactiveFormsModule,
    PieChartModule,
    LineChartModule,
    WeekDatePickerComponent,
    NgxChartsModule,
    NgxSpinnerModule
]
})
export class DashboardBreakdownComponent implements OnInit {

  protected selectedBreakdownValue: FormControl;

  protected breakdownOptions = signal<string[]>([]);

  protected breakdownGroups = signal<string[]>([]);

  protected chart: Chart<"pie", number[], string>;

  protected selectedInterval: Interval = {
    startDate: moment().startOf('isoWeek'),
    endDate: moment().startOf('isoWeek').add('6', 'days')
  }

  constructor(private readonly chartsService: ChartsService,
              private readonly chartJsDashboardService: ChartJsDashboardService,
              private readonly spinnerService: NgxSpinnerService,
              private readonly translateService: TranslateService) {
  }

  ngOnInit(): void {
    combineLatest([
      this.chartsService.getAllBreakdownChartTypes(),
      this.chartsService.getAllBreakdownChartGroups()
    ])
      .pipe(
        take(1),
      )
      .subscribe(([breakdownChartTypes, breakdownChartGroups]) => {
        this.breakdownOptions.set(breakdownChartTypes);
        this.breakdownGroups.set(breakdownChartGroups);
      });

    this.selectedBreakdownValue = new FormControl({ group: 'EXERCISE_CATEGORY', option: "SETS_NUMBER"});

    this.getBreakDownChartData();
  }

  protected dateRangeSelected(interval: Interval) {
    this.selectedInterval = interval;
    this.getBreakDownChartData();
  }

  protected breakdownTypeSelected() {
    this.getBreakDownChartData();
  }

  private getBreakDownChartData(): void {
    this.spinnerService.show();

    this.chartJsDashboardService.getBreakdownChartData(
      this.selectedBreakdownValue.value.group,
      this.selectedBreakdownValue.value.option,
      this.selectedInterval.startDate,
      this.selectedInterval.endDate,
    )
      .pipe(
        finalize(() => this.spinnerService.hide())
      )
      .subscribe(data => {
        if (!isNil(this.chart)) {
          this.chart.destroy();
        }

        this.chart = createChartConfig(
          data.data.map(point => this.labelOf(point.key)),
          data.data.map(point => point.value)
        );
      });
  }

  private labelOf(key: string): string {
    const groupedByMuscle = ['TARGET_MUSCLE', 'SECONDARY_MUSCLE'].includes(this.selectedBreakdownValue.value.group);
    return groupedByMuscle ? this.translateService.instant('MUSCLE.' + key) : key;
  }
}
