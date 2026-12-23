package com.workouts.myworkouts.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class WeightUtilsTest {

    @Test
    void percentageIsRoundedToTwoDecimals() {
        assertThat(WeightUtils.calculatePercentage(90, 30)).isEqualTo(33.33);
        assertThat(WeightUtils.calculatePercentage(90, 60)).isEqualTo(66.67);
    }

    @Test
    void massIsTheGivenPercentageOfTheWeight() {
        assertThat(WeightUtils.calculateMass(80, 15.5)).isEqualTo(12.4);
        assertThat(WeightUtils.calculateMass(77.7, 33.3)).isEqualTo(25.87);
    }

    @Test
    void bmiIsRoundedToTwoDecimals() {
        assertThat(WeightUtils.bmiCalculator(80)).isEqualTo(23.12);
    }
}
