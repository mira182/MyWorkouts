import {Exercise} from './exercise';
import {Muscle} from './muscle';

export interface ExerciseFilters {
  muscle: Muscle | null;
  includeSecondary: boolean;
  equipment: string | null;
}

const EQUIPMENT_RECOGNISED_IN_NAMES = [
  'ez barbell',
  'olympic barbell',
  'barbell',
  'dumbbell',
  'kettlebell',
  'smith machine',
  'cable',
  'resistance band',
  'band',
  'medicine ball',
  'stability ball',
];

export function equipmentOf(exercise: Exercise, equipmentByCatalogId: ReadonlyMap<string, string>): string | undefined {
  return equipmentByCatalogId.get(exercise.catalogId ?? '')
    ?? EQUIPMENT_RECOGNISED_IN_NAMES.find(equipment => new RegExp(`\\b${equipment}s?\\b`, 'i').test(exercise.name));
}

export function filterExercises(exercises: Exercise[],
                                {muscle, includeSecondary, equipment}: ExerciseFilters,
                                equipmentByCatalogId: ReadonlyMap<string, string>): Exercise[] {
  const withEquipment = equipment
    ? exercises.filter(exercise => equipmentOf(exercise, equipmentByCatalogId) === equipment)
    : exercises;
  if (!muscle) {
    return withEquipment;
  }
  const targeting = withEquipment.filter(exercise => exercise.targetMuscle === muscle);
  const assisting = includeSecondary
    ? withEquipment.filter(exercise => exercise.targetMuscle !== muscle && exercise.secondaryMuscles?.includes(muscle))
    : [];
  return [...targeting, ...assisting];
}
