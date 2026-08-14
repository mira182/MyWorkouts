import {Component, OnInit, signal} from '@angular/core';
import {Interval} from "../../../model/time/interval";

import {takeUntilDestroyed} from "@angular/core/rxjs-interop";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {MatCardModule} from "@angular/material/card";
import {MatIcon} from "@angular/material/icon";
import {MatIconButton} from "@angular/material/button";
import {MatTooltip} from "@angular/material/tooltip";
import {WeekDatePickerComponent} from "../week-date-picker/week-date-picker.component";
import {NumberCardModule} from "@swimlane/ngx-charts";
import {NgxDashboardService} from "../../../services/rest/chart/dashborad/charts/ngx/ngx-dashboard.service";
import moment from "moment";
import {ReactiveFormsModule} from "@angular/forms";
import {NgxDataPoint} from "../../weight/model/ngx-chart-data-model";

@Component({
    selector: 'app-dashboard-totals',
    templateUrl: './dashboard-totals.component.html',
    imports: [
    TranslateModule,
    MatCardModule,
    MatIcon,
    MatIconButton,
    MatTooltip,
    WeekDatePickerComponent,
    NumberCardModule,
    ReactiveFormsModule
]
})
export class DashboardTotalsComponent implements OnInit {

  protected data = signal<NgxDataPoint[]>([]);

  protected selectedWeekRange: Interval = {
    startDate: moment().startOf('isoWeek'),
    endDate: moment().startOf('isoWeek').add(6, 'days')
  };

  private rawData: NgxDataPoint[] = [];

  constructor(private readonly ngxDashboardService: NgxDashboardService,
              private readonly translateService: TranslateService) {
    this.translateService.onLangChange
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.applyLabels());
  }

  public ngOnInit(): void {
    this.loadChartData();
  }

  protected dateRangeSelected(interval: Interval) {
    this.selectedWeekRange = interval;
    this.loadChartData();
  }

  private loadChartData(): void {
    this.ngxDashboardService.getTotalsChartData(this.selectedWeekRange.startDate, this.selectedWeekRange.endDate)
      .subscribe((data) => {
        this.rawData = [...data.data];
        this.applyLabels();
      });
  }

  private applyLabels(): void {
    this.data.set(this.rawData.map(point => ({
      ...point,
      name: this.translateService.instant('DASHBOARD.TOTALS.' + point.name),
    })));
  }
}
