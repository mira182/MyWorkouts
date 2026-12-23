import {Injectable} from '@angular/core';
import {HttpClient, HttpParams} from "@angular/common/http";
import {Urls} from "../../../model/urls";
import {Observable} from "rxjs";
import {TanitaMeasurementModel} from "../../../model/weight/tanita-measurement.model";
import {Moment} from "moment/moment";
import {DATE_FORMATS} from "../../../config/date-formats";

@Injectable()
export class TanitaService {

  constructor(private readonly http: HttpClient) {
  }

  public getMeasurements(): Observable<TanitaMeasurementModel[]> {
    return this.http.get<TanitaMeasurementModel[]>(Urls.API_URL + "/weight/tanita/measurements/getMeasurements");
  }

  public getMeasurementByDate(date: Moment) : Observable<TanitaMeasurementModel[]> {
    let params = new HttpParams().set('date', date.format(DATE_FORMATS.apiDate));
    return this.http.get<TanitaMeasurementModel[]>(Urls.API_URL + '/weight/tanita/measurements/getMeasurementByDate', { params })
  }
}
