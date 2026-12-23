import {Picture} from "../picture/picture";
import {Muscle} from "./muscle";

export class Exercise {
  id?: number;
  name : string;
  type : string;
  category: string;
  targetMuscle?: Muscle;
  secondaryMuscles?: Muscle[];
  catalogId?: string;
  pictures?: Picture[];
  lastUsed?: string;
}
