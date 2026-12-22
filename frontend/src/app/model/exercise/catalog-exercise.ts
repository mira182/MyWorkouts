import {Muscle} from "./muscle";

export interface CatalogExercise {
  id: string;
  name: string;
  category: string;
  type: string;
  equipment: string;
  targetMuscle: Muscle;
  secondaryMuscles: Muscle[];
  steps: string[];
}
