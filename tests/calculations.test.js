const assert = require('assert');
const IF = require('../app.js');

function near(actual, expected, tolerance = 0.05) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} not within ${tolerance} of ${expected}`);
}

const base = {
  unit: 'imperial',
  height: 5,
  heightIn: 10,
  weight: 195,
  age: 30,
  gender: 'male',
  activityName: 'Sedentary',
  bodyfat: 15,
  waist: 34,
  bmrMode: 'msj',
  tdeeMode: 'calculated',
  restTdeePct: -20,
  workoutTdeePct: 20,
  proteinPreset: '1g / lb. Bodyweight',
  restCarbSplit: 50,
  workoutCarbSplit: 50,
  daysPerCycle: 7,
  workoutsPerCycle: 3,
  goalAmount: 1,
  goalStartDate: '2026-01-01',
  recalcEvery: 0,
  recalcFatLossPct: 90
};

// Unit conversion constants match the SWF: 2.2 lb/kg and 2.54 cm/in.
near(IF.pounds({ unit: 'metric', weight: 100 }), 220);
near(IF.kg({ unit: 'imperial', weight: 220 }), 100);
near(IF.cm({ unit: 'imperial', height: 5, heightIn: 10 }), 177.8);
near(IF.inches({ unit: 'metric', height: 177.8 }), 70);

// BMR formulas recovered from bytecode and added reference equations.
near(IF.bmrMSJ(base), 1854.13, 0.1);
near(IF.bmrHB(base), 1965.85, 0.1);
near(IF.bmrHBRevised(base), 1958.78, 0.1);
near(IF.bmrHenry(base), 1889.94, 0.1);
const basics = IF.calculateBasics(base);
near(IF.bmrCunninghamFromLbm(base, basics.lbm), 2157.5, 0.1);
near(basics.bmr, 1854.13, 0.1);
near(basics.tdee, 2224.95, 0.1);
const adjustedBasics = IF.calculateBasics(Object.assign({}, base, { bmrAdjustmentKcal: -144 }));
near(adjustedBasics.bmr, 1710.13, 0.1);
near(adjustedBasics.tdee, 2052.15, 0.1);
near(basics.bmi, 27.98, 0.05);
near(basics.lbm, 165.75, 0.01);
near(basics.fat, 29.25, 0.01);
assert.strictEqual(basics.maxFatMetabolism, 878);
assert.strictEqual(basics.bmiCategory, 'Overweight');

// Optional bodyfat fallback formula.
const auto = IF.calculateBasics(Object.assign({}, base, { bodyfat: 0, autoBodyfat: true }));
near(auto.bodyfat, 13.7, 0.05);

// Macro/cycle math.
const macros = IF.calculateMacros(base, basics);
near(macros.restCalories, 1779.96, 0.1);
near(macros.workoutCalories, 2669.95, 0.1);
near(macros.rest[0].grams, 195, 0.01);
near(macros.rest[0].cals, 780, 0.01);
near(macros.rest[1].grams, 124.99, 0.1);
near(macros.rest[2].grams, 55.55, 0.1);
near(macros.cycleTEE, 15574.69, 0.1);
near(macros.cycleCalories, 15129.65, 0.1);
near(macros.cycleCalorieDelta, -445.0, 0.2);
near(macros.cycleChange, -0.13, 0.01);

// Custom calorie targets and full custom macro grams.
const customMacros = IF.calculateMacros(Object.assign({}, base, {
  calorieMode: 'custom',
  customRestCalories: 1800,
  customWorkoutCalories: 2400,
  macroEntryMode: 'grams',
  customProteinRest: 180,
  customRestCarbs: 100,
  customRestFat: 60,
  customProteinWorkout: 190,
  customWorkoutCarbs: 250,
  customWorkoutFat: 70
}), basics);
near(customMacros.restCalories, 1800, 0.01);
near(customMacros.workoutCalories, 2400, 0.01);
near(customMacros.rest[0].grams, 180, 0.01);
near(customMacros.rest[1].cals, 400, 0.01);
near(customMacros.rest[2].cals, 540, 0.01);
near(customMacros.workout[1].grams, 250, 0.01);
near(customMacros.cycleCalories, 14400, 0.01);
near(customMacros.cycleCalorieDelta, -1174.67, 0.1);

// Presets.
let split = IF.setDaySplit(base, 'Weight Loss #2 (-40/+20)');
assert.strictEqual(split.restTdeePct, -40);
assert.strictEqual(split.workoutTdeePct, 20);
split = IF.setMacroSplit(base, '20/80 - 80/20');
assert.strictEqual(split.restCarbSplit, 20);
assert.strictEqual(split.workoutCarbSplit, 80);

// Goal export should be populated and include core fields.
const goals = IF.calculateGoals(base, basics, macros);
assert.ok(goals.rows.length > 1);
assert.ok(IF.goalsToXML(goals.rows).includes('<cycle>'));
assert.ok(IF.goalsToCSV(goals.rows).startsWith('"date","cycleno"'));

console.log('All IFCalc calculation tests passed.');
