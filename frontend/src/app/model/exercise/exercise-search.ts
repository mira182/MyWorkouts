import {Exercise} from './exercise';

export function byLastUsedThenName(first: Exercise, second: Exercise): number {
  return (second.lastUsed ?? '').localeCompare(first.lastUsed ?? '') || first.name.localeCompare(second.name);
}

export function searchExercises(exercises: Exercise[], text: string): Exercise[] {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return words.length
    ? exercises.filter(exercise => words.every(word => exercise.name.toLowerCase().includes(word)))
    : exercises;
}
