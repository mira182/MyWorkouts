#!/usr/bin/env node

import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const MUSCLES = {
  CHEST: ['pectorals', 'chest', 'upper chest'],
  SERRATUS: ['serratus anterior'],
  SHOULDERS: ['delts', 'deltoids', 'shoulders', 'rear deltoids', 'rotator cuff'],
  TRAPS: ['traps', 'trapezius'],
  UPPER_BACK: ['upper back', 'rhomboids', 'back'],
  LATS: ['lats', 'latissimus dorsi'],
  LOWER_BACK: ['spine', 'lower back'],
  BICEPS: ['biceps', 'brachialis'],
  TRICEPS: ['triceps'],
  FOREARMS: ['forearms', 'wrists', 'wrist flexors', 'wrist extensors', 'hands', 'grip muscles'],
  ABS: ['abs', 'abdominals', 'lower abs', 'core'],
  OBLIQUES: ['obliques'],
  HIP_FLEXORS: ['hip flexors'],
  GLUTES: ['glutes'],
  QUADS: ['quads', 'quadriceps'],
  HAMSTRINGS: ['hamstrings'],
  ADDUCTORS: ['adductors', 'groin', 'inner thighs'],
  ABDUCTORS: ['abductors'],
  CALVES: ['calves', 'soleus', 'ankles', 'ankle stabilizers', 'feet', 'shins'],
  NECK: ['levator scapulae', 'sternocleidomastoid'],
  CARDIO: ['cardiovascular system'],
};

const MUSCLE_BY_UPSTREAM_NAME = new Map(
  Object.entries(MUSCLES).flatMap(([muscle, names]) => names.map(name => [name, muscle])));

const CATEGORY_BY_BODY_PART = {
  'back': 'BACK',
  'chest': 'CHEST',
  'shoulders': 'SHOULDERS',
  'neck': 'SHOULDERS',
  'waist': 'ABS',
  'upper legs': 'LEGS',
  'lower legs': 'LEGS',
  'cardio': 'LEGS',
  'lower arms': 'BICEPS',
};

const EQUIPMENT_WITHOUT_WEIGHT = new Set([
  'body weight', 'assisted', 'band', 'resistance band', 'stability ball', 'bosu ball', 'roller',
  'wheel roller', 'rope',
]);

const TIMED_NAME = /\b(stretch|isometric)\b|front plank|side plank$|power point plank/;

function toMuscle(name) {
  const muscle = MUSCLE_BY_UPSTREAM_NAME.get(name);
  if (!muscle) {
    throw new Error(`Unknown muscle in the dataset: "${name}"`);
  }
  return muscle;
}

function toCategory(exercise) {
  const category = exercise.body_part === 'upper arms'
    ? toMuscle(exercise.target)
    : CATEGORY_BY_BODY_PART[exercise.body_part];
  if (!category) {
    throw new Error(`Unknown body part in the dataset: "${exercise.body_part}"`);
  }
  return category;
}

function toType(exercise) {
  if (exercise.body_part === 'cardio' || TIMED_NAME.test(exercise.name)) {
    return 'TIME';
  }
  return EQUIPMENT_WITHOUT_WEIGHT.has(exercise.equipment) ? 'REPS' : 'WEIGHTED_REPS';
}

function toTitleCase(name) {
  return name.replace(/(^|[\s(/-])([a-z])/g, (_, before, letter) => before + letter.toUpperCase());
}

const [source] = process.argv.slice(2);
if (!source) {
  console.error('Usage: node scripts/build-exercise-catalog.mjs <upstream data/exercises.json>');
  process.exit(1);
}

const usedNames = new Map();

const catalog = JSON.parse(readFileSync(source, 'utf8'))
  .map(exercise => {
    const targetMuscle = toMuscle(exercise.target);
    const title = toTitleCase(exercise.name);
    const count = (usedNames.get(title) ?? 0) + 1;
    usedNames.set(title, count);

    return {
      id: exercise.id,
      mediaId: exercise.media_id,
      name: count > 1 ? `${title} (${count})` : title,
      category: toCategory(exercise),
      type: toType(exercise),
      equipment: exercise.equipment,
      targetMuscle,
      secondaryMuscles: [...new Set(exercise.secondary_muscles.map(toMuscle))]
        .filter(muscle => muscle !== targetMuscle),
      steps: exercise.instruction_steps.en,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, 'en'));

const target = fileURLToPath(
  new URL('../frontend/src/assets/exercise-catalog/exercises.json', import.meta.url));
writeFileSync(target, `[\n${catalog.map(exercise => JSON.stringify(exercise)).join(',\n')}\n]\n`);
console.log(`Wrote ${catalog.length} exercises to ${target}`);
