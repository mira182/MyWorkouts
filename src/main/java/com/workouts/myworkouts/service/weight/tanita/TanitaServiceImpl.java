package com.workouts.myworkouts.service.weight.tanita;

import com.workouts.myworkouts.exceptions.NotFoundException;
import com.workouts.myworkouts.model.dto.weight.tanita.TanitaMeasurementsDto;
import com.workouts.myworkouts.model.entity.weight.TanitaMeasurement;
import com.workouts.myworkouts.model.mapper.TanitaMapper;
import com.workouts.myworkouts.repository.weight.tanita.TanitaQueryDslRepository;
import com.workouts.myworkouts.repository.weight.tanita.TanitaRepository;
import com.workouts.myworkouts.model.dto.weight.projections.SingleMeasurement;
import com.workouts.myworkouts.model.enums.MeasurementType;
import lombok.NonNull;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;


@RequiredArgsConstructor
@Service
public class TanitaServiceImpl implements TanitaService {

    private final TanitaRepository tanitaRepository;

    private final TanitaMapper tanitaMapper;

    private final TanitaQueryDslRepository tanitaQueryDslRepository;

    @Override
    public List<TanitaMeasurementsDto> getAllMeasurements() {
        final List<TanitaMeasurement> report = tanitaRepository.findAll();
        return report.stream().map(tanitaMapper::entityToDto).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public TanitaMeasurementsDto getMeasurementByDate(LocalDate date) {
        return tanitaRepository.findByDateBetween(date.atStartOfDay(), date.plusDays(1).atStartOfDay()).stream()
                .map(tanitaMapper::entityToDto)
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Couldn't find measurement by date: %s".formatted(date)));
    }

    @Transactional(readOnly = true)
    public List<SingleMeasurement> getMeasurementByType(@NonNull MeasurementType measurementType) {
        return tanitaQueryDslRepository.findByColumnNameAndDate(measurementType);
    }
}
