import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {MatChipOption, MatChipsModule} from "@angular/material/chips";
import {Interval} from "../../../model/time/interval";
import moment, {Moment} from "moment";
import {ALL_TIME_START} from "../../../config/date-formats";


export enum TimeRange {
  ONE_MONTH = 1,
  THREE_MONTHS = 2,
  SIX_MONTHS = 3,
  ONE_YEAR = 4,
  TWO_YEARS = 5,
  ALL = 6,
}

export interface MonthChip {
  id: TimeRange;
  name: string;
  selected: boolean;
}

@Component({
    selector: 'app-chips-time-select',
    templateUrl: './chips-time-select.component.html',
    imports: [
    MatChipsModule,
    MatChipOption
]
})
export class ChipsTimeSelectComponent implements OnInit {

  protected chips: MonthChip[] = [
    {
      id: TimeRange.ONE_MONTH,
      name: "1 month",
      selected: true
    },
    {
      id: TimeRange.THREE_MONTHS,
      name: "3 months",
      selected: false
    },
    {
      id: TimeRange.SIX_MONTHS,
      name: "6 months",
      selected: false
    },
    {
      id: TimeRange.ONE_YEAR,
      name: "1 year",
      selected: false
    },
    {
      id: TimeRange.TWO_YEARS,
      name: "2 years",
      selected: false
    },
    {
      id: TimeRange.ALL,
      name: "All",
      selected: false
    }
  ];

  private static allTimeStart(): Moment {
    return moment(ALL_TIME_START);
  }

  @Input()
  public interval: Interval;

  @Output()
  public chipSelected: EventEmitter<Interval> = new EventEmitter<Interval>();

  constructor() { }

  ngOnInit(): void {
    if (this.interval) {
      const selectedChip = this.intervalToChip(this.interval)
      this.selectChip(selectedChip)
    }
  }

  private chipOf(range: TimeRange): MonthChip {
    return this.chips.find(chip => chip.id === range);
  }

  private intervalToChip(interval: Interval): MonthChip {
    // Each chip spans ~1 month more than its label (the "3 months" chip runs from 3 months
    // back to the END of this month), and the diff is fractional — so match on rounded
    // upper bounds rather than exact equality.
    const numberOfMonths = Math.round(moment(interval.endDate).diff(interval.startDate, 'months', true));
    if (numberOfMonths <= 1) return this.chipOf(TimeRange.ONE_MONTH);
    if (numberOfMonths <= 4) return this.chipOf(TimeRange.THREE_MONTHS);
    if (numberOfMonths <= 7) return this.chipOf(TimeRange.SIX_MONTHS);
    if (numberOfMonths <= 13) return this.chipOf(TimeRange.ONE_YEAR);
    if (numberOfMonths <= 25) return this.chipOf(TimeRange.TWO_YEARS);
    return this.chipOf(TimeRange.ALL);
  }

  protected selectChip(chip: MonthChip) {
    this.chips.forEach(chip => chip.selected = false);
    chip.selected = true;
    let selectedInterval;
    const firstDayOfMonth: Moment = moment().startOf('month');
    const lastDayOfMonth: Moment = moment().endOf('month');
    switch (chip.id) {
      case TimeRange.ONE_MONTH:
        selectedInterval = { startDate: firstDayOfMonth, endDate:  lastDayOfMonth };
        break;
      case TimeRange.THREE_MONTHS:
        selectedInterval = { startDate: firstDayOfMonth.subtract(3, 'months'), endDate: lastDayOfMonth };
        break;
      case TimeRange.SIX_MONTHS:
        selectedInterval = { startDate: firstDayOfMonth.subtract(6, 'months'), endDate: lastDayOfMonth };
        break;
      case TimeRange.ONE_YEAR:
        selectedInterval = { startDate: firstDayOfMonth.subtract(12, 'months'), endDate: lastDayOfMonth };
        break;
      case TimeRange.TWO_YEARS:
        selectedInterval = { startDate: firstDayOfMonth.subtract(24, 'months'), endDate: lastDayOfMonth };
        break;
      case TimeRange.ALL:
        selectedInterval = { startDate: ChipsTimeSelectComponent.allTimeStart(), endDate: lastDayOfMonth };
        break;
    }
    this.chipSelected.emit(selectedInterval);
  }

}
