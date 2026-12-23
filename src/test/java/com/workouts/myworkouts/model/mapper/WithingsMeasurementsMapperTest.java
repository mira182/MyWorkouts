package com.workouts.myworkouts.model.mapper;

import com.workouts.myworkouts.model.dto.weight.withings.WithingsMeasureDto;
import com.workouts.myworkouts.model.dto.weight.withings.WithingsMeasureGroupDto;
import com.workouts.myworkouts.model.dto.weight.withings.WithingsMeasureType;
import com.workouts.myworkouts.model.entity.withings.WithingsMeasurement;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.TimeZone;

import static org.assertj.core.api.Assertions.assertThat;

class WithingsMeasurementsMapperTest {

    private final WithingsMeasurementsMapper mapper = new WithingsMeasurementsMapperImpl();

    @Test
    void scalesValuesByTheirUnitAndDerivesTheRatios() {
        final WithingsMeasurement measurement = mapper.dtoToEntity(measureGroup(
                measure(WithingsMeasureType.WEIGHT, 80500, -3),
                measure(WithingsMeasureType.MUSCLE_MASS, 6440, -2),
                measure(WithingsMeasureType.HYDRATION, 4830, -2),
                measure(WithingsMeasureType.FAT_RATIO, 15126, -3)), TimeZone.getTimeZone("UTC"));

        assertThat(measurement.getWeight()).isEqualTo(80.5);
        assertThat(measurement.getMuscleMass()).isEqualTo(64.4);
        assertThat(measurement.getMuscleMassRatio()).isEqualTo(80);
        assertThat(measurement.getHydrationRatio()).isEqualTo(60);
        assertThat(measurement.getFatRatio()).isEqualTo(15.13);
    }

    @Test
    void measuresThatWereNotTakenAreZero() {
        final WithingsMeasurement measurement = mapper.dtoToEntity(
                measureGroup(measure(WithingsMeasureType.WEIGHT, 80, 0)), TimeZone.getTimeZone("UTC"));

        assertThat(measurement.getBoneMass()).isZero();
        assertThat(measurement.getMuscleMass()).isZero();
        assertThat(measurement.getMuscleMassRatio()).isZero();
    }

    @Test
    void theDateFollowsTheTimeZoneOfTheUser() {
        final WithingsMeasurement measurement = mapper.dtoToEntity(
                measureGroup(measure(WithingsMeasureType.WEIGHT, 80, 0)), TimeZone.getTimeZone("Europe/Prague"));

        assertThat(measurement.getDate()).isEqualTo(LocalDateTime.of(2026, 1, 11, 0, 30));
    }

    private static WithingsMeasureGroupDto measureGroup(WithingsMeasureDto... measures) {
        final WithingsMeasureGroupDto group = new WithingsMeasureGroupDto();
        group.setDate(Instant.parse("2026-01-10T23:30:00Z").getEpochSecond());
        group.setMeasures(List.of(measures));
        return group;
    }

    private static WithingsMeasureDto measure(WithingsMeasureType type, int value, int unit) {
        final WithingsMeasureDto measure = new WithingsMeasureDto();
        measure.setType(type);
        measure.setValue(value);
        measure.setUnit(unit);
        return measure;
    }
}
