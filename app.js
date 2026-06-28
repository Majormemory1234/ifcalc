(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.IFCalcCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ACTIVITY = [
    ['Sedentary', 1.2],
    ['Lightly Active', 1.375],
    ['Moderately Active', 1.55],
    ['Very Active', 1.725],
    ['Extra Active', 1.9]
  ];

  const DAY_SPLITS = {
    'Standard Recomp (-20/+20)': [-20, 20],
    'Weight Loss (-20/0)': [-20, 0],
    'Weight Loss #2 (-40/+20)': [-40, 20],
    'Faster Weight Loss (-30/-10)': [-30, -10],
    'Lean Massing (-10/+20)': [-10, 20],
    'Weight Gain (+10/+20)': [10, 20],
    'Weight Gain #2 (-10/+30)': [-10, 30],
    'Maintain (0/0)': [0, 0]
  };

  const MACRO_SPLITS = {
    '50/50 - 50/50': [50, 50],
    '50/50 - 75/25': [50, 75],
    '25/75 - 75/25': [25, 75],
    '20/80 - 80/20': [20, 80],
    '15/85 - 85/15': [15, 85],
    '10/90 - 90/10': [10, 90]
  };

  const DEFAULT_STATE = Object.freeze({
    unit: 'imperial',
    height: 0,
    heightIn: 0,
    weight: 0,
    age: 0,
    activityName: 'Sedentary',
    gender: 'male',
    bodyfat: 0,
    waist: 0,
    autoBodyfat: false,
    bmrMode: 'msj',
    simpleBmrMultiplier: 10,
    customBmr: 0,
    bmrAdjustmentKcal: 0,
    tdeeMode: 'calculated',
    simpleTdeeMultiplier: 15,
    customTdee: 0,
    calorieMode: 'percent',
    customRestCalories: 0,
    customWorkoutCalories: 0,
    restTdeePct: -20,
    workoutTdeePct: 20,
    daySplitPreset: 'Standard Recomp (-20/+20)',
    macroEntryMode: 'split',
    proteinPreset: '1g / lb. Bodyweight',
    customProteinRest: 0,
    customProteinWorkout: 0,
    customRestCarbs: 0,
    customRestFat: 0,
    customWorkoutCarbs: 0,
    customWorkoutFat: 0,
    macroSplitPreset: '50/50 - 50/50',
    restCarbSplit: 50,
    workoutCarbSplit: 50,
    daysPerCycle: 7,
    workoutsPerCycle: 3,
    goalAmount: 10,
    goalStartDate: '',
    recalcEvery: 1,
    recalcFatLossPct: 90,
    maintainChangeRate: false,
    theme: 'classic-cream',
    layout: 'comfortable'
  });

  function num(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function round(value, places = 0) {
    if (!Number.isFinite(value)) return 0;
    const factor = Math.pow(10, places | 0);
    return Math.round(value * factor) / factor;
  }

  function fmt(value, places = 0) {
    if (!Number.isFinite(value)) return '---';
    return Number(value).toFixed(places);
  }

  function mergeState(state) {
    return Object.assign({}, DEFAULT_STATE, state || {});
  }

  function activityFactor(state) {
    const pair = ACTIVITY.find(([label]) => label === state.activityName);
    return pair ? pair[1] : 1.2;
  }

  function pounds(state) {
    state = mergeState(state);
    return state.unit === 'metric' ? num(state.weight) * 2.2 : num(state.weight);
  }

  function kg(state) {
    state = mergeState(state);
    return state.unit === 'metric' ? num(state.weight) : num(state.weight) / 2.2;
  }

  function inches(state) {
    state = mergeState(state);
    return state.unit === 'metric'
      ? num(state.height) / 2.54
      : num(state.height) * 12 + num(state.heightIn);
  }

  function cm(state) {
    state = mergeState(state);
    return state.unit === 'metric'
      ? num(state.height)
      : (num(state.height) * 12 + num(state.heightIn)) * 2.54;
  }

  function waistInches(state) {
    state = mergeState(state);
    return state.unit === 'metric' ? num(state.waist) / 2.54 : num(state.waist);
  }

  function weightUnit(state) {
    return mergeState(state).unit === 'metric' ? 'kg' : 'lbs';
  }

  function heightUnit(state) {
    return mergeState(state).unit === 'metric' ? 'cm' : 'ft/in';
  }

  function bmrMSJ(state) {
    state = mergeState(state);
    const base = 9.99 * kg(state) + 6.25 * cm(state) - 4.92 * num(state.age);
    return state.gender === 'male' ? base + 5 : base - 161;
  }

  function bmrHB(state) {
    state = mergeState(state);
    if (state.gender === 'male') {
      return 66 + 6.23 * pounds(state) + 12.7 * inches(state) - 6.8 * num(state.age);
    }
    return 655 + 4.35 * pounds(state) + 4.7 * inches(state) - 4.7 * num(state.age);
  }

  function bmrHBRevised(state) {
    state = mergeState(state);
    if (state.gender === 'male') {
      return 88.362 + 13.397 * kg(state) + 4.799 * cm(state) - 5.677 * num(state.age);
    }
    return 447.593 + 9.247 * kg(state) + 3.098 * cm(state) - 4.330 * num(state.age);
  }

  function bmrHenry(state) {
    state = mergeState(state);
    const w = kg(state);
    const age = num(state.age);
    if (state.gender === 'male') {
      if (age < 30) return 15.057 * w + 692.2;
      if (age < 60) return 11.472 * w + 873.1;
      return 11.711 * w + 587.7;
    }
    if (age < 30) return 14.818 * w + 486.6;
    if (age < 60) return 8.126 * w + 845.6;
    return 9.082 * w + 658.5;
  }

  function bmrKMFromLbm(state, lbm) {
    state = mergeState(state);
    const lbmKg = state.unit === 'metric' ? lbm : lbm / 2.2;
    return 370 + 21.6 * lbmKg;
  }

  function bmrCunninghamFromLbm(state, lbm) {
    state = mergeState(state);
    const lbmKg = state.unit === 'metric' ? lbm : lbm / 2.2;
    return 500 + 22 * lbmKg;
  }

  function calculateBasics(input) {
    const state = mergeState(input);
    const hasCore = num(state.height) > 0 && pounds(state) > 0 && num(state.age) > 0 && inches(state) > 0;

    let bodyfat = num(state.bodyfat);
    if (state.autoBodyfat && hasCore && num(state.waist) > 0) {
      const pw = pounds(state);
      const wi = waistInches(state);
      const constant = state.gender === 'male' ? -98.42 : -76.76;
      bodyfat = round(100 * (constant + 4.15 * wi - 0.082 * pw) / pw, 1);
      if (!Number.isFinite(bodyfat) || bodyfat < 0) bodyfat = 0;
    }

    const bodyfatKnown = bodyfat > 0;
    const weightShown = num(state.weight);
    const fat = bodyfatKnown ? weightShown * bodyfat / 100 : 0;
    const lbm = bodyfatKnown ? weightShown - fat : 0;
    const lbmPounds = state.unit === 'metric' ? lbm * 2.2 : lbm;
    const fatPounds = state.unit === 'metric' ? fat * 2.2 : fat;

    let bmrMode = state.bmrMode;
    if (!bodyfatKnown && (bmrMode === 'km' || bmrMode === 'average' || bmrMode === 'cunningham')) bmrMode = 'msj';

    let bmr = 0;
    const msj = hasCore ? bmrMSJ(state) : 0;
    const hb = hasCore ? bmrHB(state) : 0;
    const hbRevised = hasCore ? bmrHBRevised(state) : 0;
    const henry = hasCore ? bmrHenry(state) : 0;
    const kmBmr = hasCore && bodyfatKnown ? bmrKMFromLbm(state, lbm) : 0;
    const cunningham = hasCore && bodyfatKnown ? bmrCunninghamFromLbm(state, lbm) : 0;
    if (hasCore) {
      if (bmrMode === 'hb') bmr = hb;
      else if (bmrMode === 'hb_revised') bmr = hbRevised;
      else if (bmrMode === 'henry') bmr = henry;
      else if (bmrMode === 'km') bmr = kmBmr;
      else if (bmrMode === 'cunningham') bmr = cunningham;
      else if (bmrMode === 'average') bmr = (msj + hb + kmBmr) / 3;
      else if (bmrMode === 'mul') bmr = num(state.simpleBmrMultiplier) * pounds(state);
      else if (bmrMode === 'custom') bmr = num(state.customBmr);
      else bmr = msj;
      bmr = Math.max(0, bmr + num(state.bmrAdjustmentKcal));
    }

    let tdee = 0;
    if (hasCore) {
      if (state.tdeeMode === 'mul') tdee = num(state.simpleTdeeMultiplier) * weightShown;
      else if (state.tdeeMode === 'custom') tdee = num(state.customTdee);
      else tdee = bmr * activityFactor(state);
    }

    const bmi = hasCore ? pounds(state) / Math.pow(inches(state), 2) * 703 : 0;
    const perfectTwinLb = hasCore ? Math.pow(inches(state), 2) * 22 / 703 : 0;
    const perfectTwin = state.unit === 'metric' ? perfectTwinLb / 2.2 : perfectTwinLb;
    const waistRatio = hasCore && num(state.waist) > 0 ? round(waistInches(state) / inches(state) * 100, 1) : 0;
    const maxFatMetabolism = bodyfatKnown ? Math.round(fatPounds * 30) : 0;
    const minCalories = bodyfatKnown ? Math.round(tdee - fatPounds * 30) : 0;

    return {
      valid: hasCore,
      bodyfat,
      bodyfatKnown,
      fat,
      lbm,
      fatPounds,
      lbmPounds,
      bmr,
      bmrMode,
      msj,
      hb,
      hbRevised,
      henry,
      km: kmBmr,
      cunningham,
      bmrAdjustmentKcal: num(state.bmrAdjustmentKcal),
      tdee,
      bmi,
      bmiCategory: bmiCategory(bmi),
      perfectTwin,
      waistRatio,
      maxFatMetabolism,
      minCalories,
      units: { weight: weightUnit(state), height: heightUnit(state) }
    };
  }

  function bmiCategory(bmi) {
    if (!bmi) return '---';
    if (bmi < 16) return 'Severely Underweight';
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25.1) return 'Normal';
    if (bmi < 30.1) return 'Overweight';
    if (bmi < 35.1) return 'Obese I';
    if (bmi < 40) return 'Obese II';
    return 'Obese III';
  }

  function setDaySplit(state, label) {
    const next = Object.assign({}, mergeState(state));
    const pair = DAY_SPLITS[label] || DAY_SPLITS[next.daySplitPreset] || DAY_SPLITS['Standard Recomp (-20/+20)'];
    next.daySplitPreset = label || next.daySplitPreset;
    next.restTdeePct = pair[0];
    next.workoutTdeePct = pair[1];
    return next;
  }

  function setMacroSplit(state, label) {
    const next = Object.assign({}, mergeState(state));
    const pair = MACRO_SPLITS[label] || MACRO_SPLITS[next.macroSplitPreset] || MACRO_SPLITS['50/50 - 50/50'];
    next.macroSplitPreset = label || next.macroSplitPreset;
    next.restCarbSplit = pair[0];
    next.workoutCarbSplit = pair[1];
    return next;
  }

  function proteinPresetGrams(state, basics, day) {
    state = mergeState(state);
    if (state.proteinPreset === 'Custom') {
      return num(day === 'rest' ? state.customProteinRest : state.customProteinWorkout);
    }
    if (state.proteinPreset === '1.5g / lb. LBM') {
      return basics.bodyfatKnown ? basics.lbmPounds * 1.5 : pounds(state);
    }
    if (state.proteinPreset === '3g / kg. Bodyweight') return kg(state) * 3;
    return pounds(state);
  }

  function calculateDayMacros(calories, proteinGrams, carbSplitPct) {
    const total = Math.max(0, num(calories));
    const protein = { name: 'Protein', grams: Math.max(0, num(proteinGrams)) };
    protein.cals = protein.grams * 4;
    protein.pct = total ? protein.cals / total * 100 : 0;
    const remainingPct = Math.max(0, 100 - protein.pct);
    const carbs = { name: 'Carbs' };
    carbs.pct = remainingPct * clamp(num(carbSplitPct), 0, 100) / 100;
    carbs.cals = total * carbs.pct / 100;
    carbs.grams = carbs.cals / 4;
    const fat = { name: 'Fat' };
    fat.pct = Math.max(0, 100 - protein.pct - carbs.pct);
    fat.cals = total * fat.pct / 100;
    fat.grams = fat.cals / 9;
    return [protein, carbs, fat];
  }

  function calculateDayMacrosFromGrams(calories, proteinGrams, carbGrams, fatGrams) {
    const total = Math.max(0, num(calories));
    const rows = [
      { name: 'Protein', grams: Math.max(0, num(proteinGrams)) },
      { name: 'Carbs', grams: Math.max(0, num(carbGrams)) },
      { name: 'Fat', grams: Math.max(0, num(fatGrams)) }
    ];
    rows.forEach(row => {
      row.cals = row.grams * (row.name === 'Fat' ? 9 : 4);
      row.pct = total ? row.cals / total * 100 : 0;
    });
    return rows;
  }

  function calculateMacros(input, basicsOverride) {
    const state = mergeState(input);
    const basics = basicsOverride || calculateBasics(state);
    const percentRestCalories = basics.valid ? basics.tdee * (100 + num(state.restTdeePct)) / 100 : 0;
    const percentWorkoutCalories = basics.valid ? basics.tdee * (100 + num(state.workoutTdeePct)) / 100 : 0;
    const restCalories = state.calorieMode === 'custom' && num(state.customRestCalories) > 0 ? num(state.customRestCalories) : percentRestCalories;
    const workoutCalories = state.calorieMode === 'custom' && num(state.customWorkoutCalories) > 0 ? num(state.customWorkoutCalories) : percentWorkoutCalories;
    const rest = state.macroEntryMode === 'grams'
      ? calculateDayMacrosFromGrams(restCalories, state.customProteinRest, state.customRestCarbs, state.customRestFat)
      : calculateDayMacros(restCalories, proteinPresetGrams(state, basics, 'rest'), state.restCarbSplit);
    const workout = state.macroEntryMode === 'grams'
      ? calculateDayMacrosFromGrams(workoutCalories, state.customProteinWorkout, state.customWorkoutCarbs, state.customWorkoutFat)
      : calculateDayMacros(workoutCalories, proteinPresetGrams(state, basics, 'workout'), state.workoutCarbSplit);
    const days = Math.max(1, Math.round(num(state.daysPerCycle, 7)));
    const workouts = clamp(Math.round(num(state.workoutsPerCycle, 3)), 0, days);
    const cycleTEE = round(basics.tdee * days, 2);
    const cycleCalories = round((days - workouts) * restCalories + workouts * workoutCalories, 2);
    const cycleCalorieDelta = round(cycleCalories - cycleTEE, 2);
    const cycleChange = round(cycleCalorieDelta / 3500 / (state.unit === 'metric' ? 2.2 : 1), 2);
    return {
      restCalories,
      workoutCalories,
      rest,
      workout,
      days,
      workouts,
      cycleTEE,
      cycleCalories,
      cycleCalorieDelta,
      cycleChange,
      units: { weight: weightUnit(state) }
    };
  }

  function cloneUserFromBasics(state, basics) {
    return {
      unit: state.unit,
      height: num(state.height),
      heightIn: num(state.heightIn),
      weight: num(state.weight),
      age: num(state.age),
      activityName: state.activityName,
      gender: state.gender,
      bodyfat: basics.bodyfat,
      waist: num(state.waist),
      autoBodyfat: false,
      bmrMode: basics.bmrMode,
      simpleBmrMultiplier: num(state.simpleBmrMultiplier),
      customBmr: num(state.customBmr),
      bmrAdjustmentKcal: num(state.bmrAdjustmentKcal),
      tdeeMode: state.tdeeMode,
      simpleTdeeMultiplier: num(state.simpleTdeeMultiplier),
      customTdee: num(state.customTdee)
    };
  }

  function calculateGoals(input, basicsOverride, macrosOverride) {
    const state = mergeState(input);
    const basics = basicsOverride || calculateBasics(state);
    const macros = macrosOverride || calculateMacros(state, basics);
    const rows = [];
    const days = macros.days;
    const workouts = macros.workouts;
    const direction = macros.cycleCalorieDelta > 0 ? 'Gain' : macros.cycleCalorieDelta < 0 ? 'Lose' : 'Maintain';
    const goal = Math.max(0, num(state.goalAmount));
    const maxCycles = 10000;
    let user = cloneUserFromBasics(state, basics);
    let currentBasics = basics;
    let restCalories = macros.restCalories;
    let workoutCalories = macros.workoutCalories;
    let cycleCalories = macros.cycleCalories;
    let cycleTEE = macros.cycleTEE;
    let cycleDelta = macros.cycleCalorieDelta;
    let totalChange = 0;
    let sinceRecalc = 0;
    let date = state.goalStartDate ? new Date(state.goalStartDate + 'T00:00:00') : new Date();

    function pushRow(cycle, change) {
      rows.push({
        cycle,
        date: date.toISOString().slice(0, 10),
        days: cycle * days,
        weight: user.weight,
        lbm: currentBasics.bodyfatKnown ? currentBasics.lbm : null,
        fat: currentBasics.bodyfatKnown ? currentBasics.fat : null,
        bfp: currentBasics.bodyfatKnown ? currentBasics.bodyfat : null,
        change,
        total: totalChange,
        tdee: currentBasics.tdee,
        restCalories,
        workoutCalories,
        cycleCalories
      });
    }

    if (!basics.valid || !macros.cycleCalorieDelta || !goal) {
      return { direction, rows, cycles: 0, finishDate: null, totalChange: 0, available: false };
    }

    pushRow(0, 0);
    for (let cycle = 1; cycle <= maxCycles; cycle += 1) {
      date = new Date(date.getTime() + days * 86400000);
      const deltaWeight = cycleDelta / 3500 / (state.unit === 'metric' ? 2.2 : 1);
      user.weight += deltaWeight;
      totalChange += deltaWeight;
      sinceRecalc += deltaWeight;

      if (currentBasics.bodyfatKnown) {
        const lbmChange = deltaWeight * (100 - clamp(num(state.recalcFatLossPct), 0, 100)) / 100;
        const nextLbm = Math.max(0, currentBasics.lbm + lbmChange);
        const nextFat = Math.max(0, user.weight - nextLbm);
        user.bodyfat = user.weight > 0 ? nextFat / user.weight * 100 : 0;
      }

      currentBasics = calculateBasics(user);
      if (num(state.recalcEvery) > 0 && Math.abs(sinceRecalc) >= num(state.recalcEvery)) {
        const nextMacros = calculateMacros(Object.assign({}, state, user), currentBasics);
        if (state.maintainChangeRate) {
          // Keep the original cycle deficit/surplus while preserving the current rest/workout calorie ratio.
          cycleTEE = round(currentBasics.tdee * days, 2);
          const desiredCycleCalories = cycleTEE + macros.cycleCalorieDelta;
          const restWorkoutRatio = restCalories / Math.max(1, workoutCalories);
          const denominator = (days - workouts) * restWorkoutRatio + workouts;
          workoutCalories = denominator ? desiredCycleCalories / denominator : currentBasics.tdee;
          restCalories = workoutCalories * restWorkoutRatio;
        } else {
          restCalories = nextMacros.restCalories;
          workoutCalories = nextMacros.workoutCalories;
          cycleTEE = nextMacros.cycleTEE;
        }
        cycleCalories = round((days - workouts) * restCalories + workouts * workoutCalories, 2);
        cycleDelta = round(cycleCalories - cycleTEE, 2);
        sinceRecalc = 0;
      }

      pushRow(cycle, deltaWeight);
      if (Math.abs(totalChange) >= goal) {
        return { direction, rows, cycles: cycle, finishDate: rows[rows.length - 1].date, totalChange, available: true };
      }
      if ((direction === 'Lose' && cycleDelta >= 0) || (direction === 'Gain' && cycleDelta <= 0)) break;
    }
    return { direction, rows, cycles: rows.length - 1, finishDate: rows[rows.length - 1]?.date || null, totalChange, available: true };
  }

  function goalsToXML(rows) {
    const esc = (x) => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
    return '<cycles>\n' + rows.map(r => [
      '  <cycle>',
      `    <date>${esc(r.date)}</date>`,
      `    <cycleno>${r.cycle}</cycleno>`,
      `    <days>${r.days}</days>`,
      `    <weight>${fmt(r.weight, 1)}</weight>`,
      `    <lbm>${r.lbm == null ? '' : fmt(r.lbm, 2)}</lbm>`,
      `    <fat>${r.fat == null ? '' : fmt(r.fat, 2)}</fat>`,
      `    <bfp>${r.bfp == null ? '' : fmt(r.bfp, 1)}</bfp>`,
      `    <change>${fmt(r.change, 2)}</change>`,
      `    <total>${fmt(r.total, 2)}</total>`,
      `    <tdee>${fmt(r.tdee, 0)}</tdee>`,
      `    <restcals>${fmt(r.restCalories, 0)}</restcals>`,
      `    <workoutcals>${fmt(r.workoutCalories, 0)}</workoutcals>`,
      `    <cyclecals>${fmt(r.cycleCalories, 0)}</cyclecals>`,
      '  </cycle>'
    ].join('\n')).join('\n') + '\n</cycles>';
  }

  function goalsToCSV(rows) {
    const header = ['date', 'cycleno', 'days', 'weight', 'lbm', 'fat', 'bfp', 'change', 'total', 'tdee', 'restcals', 'workoutcals', 'cyclecals'];
    const line = (arr) => arr.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',');
    return [line(header)].concat(rows.map(r => line([
      r.date, r.cycle, r.days, fmt(r.weight, 1), r.lbm == null ? '' : fmt(r.lbm, 2), r.fat == null ? '' : fmt(r.fat, 2), r.bfp == null ? '' : fmt(r.bfp, 1), fmt(r.change, 2), fmt(r.total, 2), fmt(r.tdee, 0), fmt(r.restCalories, 0), fmt(r.workoutCalories, 0), fmt(r.cycleCalories, 0)
    ]))).join('\n');
  }

  return {
    ACTIVITY,
    DAY_SPLITS,
    MACRO_SPLITS,
    DEFAULT_STATE,
    num,
    round,
    fmt,
    clamp,
    pounds,
    kg,
    inches,
    cm,
    waistInches,
    bmrMSJ,
    bmrHB,
    bmrHBRevised,
    bmrHenry,
    bmrCunninghamFromLbm,
    calculateBasics,
    calculateDayMacrosFromGrams,
    calculateMacros,
    calculateGoals,
    setDaySplit,
    setMacroSplit,
    goalsToXML,
    goalsToCSV,
    bmiCategory,
    weightUnit
  };
});

(function attachApp() {
  if (typeof document === 'undefined' || !window.IFCalcCore) return;
  const core = window.IFCalcCore;
  const clamp = core.clamp;
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, parent = document) => Array.from(parent.querySelectorAll(sel));
  let state = Object.assign({}, core.DEFAULT_STATE);
  state.goalStartDate = new Date().toISOString().slice(0, 10);

  const tips = {
    activity: '<b>Activity Level</b><br>Sedentary x1.2, Lightly Active x1.375, Moderately Active x1.55, Very Active x1.725, Extra Active x1.9.',
    bodyfat: '<b>Bodyfat</b><br>Optional. Enables Katch-McArdle, Cunningham, average BMR, fat/LBM and goal composition tracking.',
    calcBodyfat: '<b>Calculate Bodyfat</b><br>Old SWF fallback formula from waist + bodyweight. It is very rough; measured bodyfat is better.',
    bmr: '<b>BMR formulas</b><br>Legacy formulas are preserved. Newer/reference options include revised Harris-Benedict, Henry/Oxford 2005, and Cunningham when bodyfat/LBM is known.',
    researchAdjustment: '<b>Research / measured adjustment</b><br>Leave 0 by default. A 2019 study found common equations overestimated measured RMR in one African-American cohort by roughly 144 kcal/day, but that is not a universal race/ethnicity correction. Use this field only for a measured or clinician-advised kcal adjustment.',
    tdee: '<b>TDEE</b><br>Total Daily Energy Expenditure. Calculated mode is BMR × activity factor. Custom TDEE/calorie targets can override estimates.',
    mincals: '<b>Minimum Recommended Calories</b><br>Original app estimate: TDEE minus 30 calories per pound of fat mass.',
    split: '<b>Calorie targets</b><br>Use percent over/under TDEE or enter custom rest/workout calorie goals directly.',
    macros: '<b>Macro Split</b><br>Use protein + carb/fat split, or switch to custom grams for protein/carbs/fat on rest and workout days.',
    themes: '<b>Theme and layout</b><br>Choose classic light layouts or dark classic modes. Layout affects spacing/width; the calculator math is unchanged.',
    goals: '<b>Goals</b><br>Projects weight change using 3500 calories per pound, using your current rest/workout calorie targets.'
  };

  function init() {
    loadUiPrefs();
    populateSelects();
    bindInputs();
    setActiveTab('disclaimer');
    writeStateToDom();
    update();
  }

  function loadUiPrefs() {
    try {
      state.theme = localStorage.getItem('ifcalcTheme') || state.theme;
      state.layout = localStorage.getItem('ifcalcLayout') || state.layout;
    } catch (err) {
      // localStorage can be unavailable in private/file contexts; ignore.
    }
  }

  function applyUiPrefs() {
    document.body.dataset.theme = state.theme || 'classic-cream';
    document.body.dataset.layout = state.layout || 'comfortable';
    try {
      localStorage.setItem('ifcalcTheme', document.body.dataset.theme);
      localStorage.setItem('ifcalcLayout', document.body.dataset.layout);
    } catch (err) {
      // Non-critical preference persistence.
    }
  }

  function populateSelects() {
    const activity = $('activityName');
    activity.innerHTML = core.ACTIVITY.map(([label, factor]) => `<option value="${label}">${label} (x${factor})</option>`).join('');
    $('daySplitPreset').innerHTML = Object.keys(core.DAY_SPLITS).map(x => `<option>${x}</option>`).join('');
    $('macroSplitPreset').innerHTML = Object.keys(core.MACRO_SPLITS).map(x => `<option>${x}</option>`).join('');
  }

  function bindInputs() {
    $$('[data-tab]').forEach(btn => btn.addEventListener('click', () => setActiveTab(btn.dataset.tab)));
    $('agreeDisclaimer').addEventListener('change', () => {
      $('startButton').disabled = !$('agreeDisclaimer').checked;
      $$('.requires-agree').forEach(b => { b.disabled = !$('agreeDisclaimer').checked; });
    });
    $('startButton').addEventListener('click', () => setActiveTab('basic'));
    $('prevStep').addEventListener('click', () => moveStep(-1));
    $('nextStep').addEventListener('click', () => moveStep(1));
    $$('input, select').forEach(el => el.addEventListener('input', onInput));
    $$('input, select').forEach(el => el.addEventListener('change', onInput));
    $('applyDaySplit').addEventListener('click', () => {
      state = core.setDaySplit(state, $('daySplitPreset').value);
      writeStateToDom();
      update();
    });
    $('applyMacroSplit').addEventListener('click', () => {
      state = core.setMacroSplit(state, $('macroSplitPreset').value);
      writeStateToDom();
      update();
    });
    $('exportXml').addEventListener('click', () => showExport('xml'));
    $('exportCsv').addEventListener('click', () => showExport('csv'));
    $('clearExport').addEventListener('click', () => { $('exportBox').value = ''; $('exportBox').hidden = true; });
    $$('[data-tip]').forEach(el => {
      el.addEventListener('mouseenter', () => showTip(el.dataset.tip));
      el.addEventListener('focus', () => showTip(el.dataset.tip));
    });
  }

  function readStateFromDom() {
    const unitRadio = document.querySelector('input[name="unit"]:checked');
    const genderRadio = document.querySelector('input[name="gender"]:checked');
    const bmrRadio = document.querySelector('input[name="bmrMode"]:checked');
    const tdeeRadio = document.querySelector('input[name="tdeeMode"]:checked');
    Object.assign(state, {
      unit: unitRadio ? unitRadio.value : 'imperial',
      height: core.num($('height').value),
      heightIn: core.num($('heightIn').value),
      weight: core.num($('weight').value),
      age: core.num($('age').value),
      activityName: $('activityName').value,
      gender: genderRadio ? genderRadio.value : 'male',
      bodyfat: core.num($('bodyfat').value),
      waist: core.num($('waist').value),
      autoBodyfat: $('autoBodyfat').checked,
      bmrMode: bmrRadio ? bmrRadio.value : 'msj',
      simpleBmrMultiplier: core.num($('simpleBmrMultiplier').value, 10),
      customBmr: core.num($('customBmr').value),
      bmrAdjustmentKcal: core.num($('bmrAdjustmentKcal').value),
      tdeeMode: tdeeRadio ? tdeeRadio.value : 'calculated',
      simpleTdeeMultiplier: core.num($('simpleTdeeMultiplier').value, 15),
      customTdee: core.num($('customTdee').value),
      calorieMode: $('calorieMode').value,
      customRestCalories: core.num($('customRestCalories').value),
      customWorkoutCalories: core.num($('customWorkoutCalories').value),
      macroEntryMode: $('macroEntryMode').value,
      proteinPreset: $('proteinPreset').value,
      customProteinRest: core.num($('customProteinRest').value),
      customProteinWorkout: core.num($('customProteinWorkout').value),
      customRestCarbs: core.num($('customRestCarbs').value),
      customRestFat: core.num($('customRestFat').value),
      customWorkoutCarbs: core.num($('customWorkoutCarbs').value),
      customWorkoutFat: core.num($('customWorkoutFat').value),
      restTdeePct: core.num($('restTdeePct').value),
      workoutTdeePct: core.num($('workoutTdeePct').value),
      restCarbSplit: core.num($('restCarbSplit').value),
      workoutCarbSplit: core.num($('workoutCarbSplit').value),
      daysPerCycle: core.num($('daysPerCycle').value, 7),
      workoutsPerCycle: core.num($('workoutsPerCycle').value, 3),
      goalAmount: core.num($('goalAmount').value),
      goalStartDate: $('goalStartDate').value,
      recalcEvery: core.num($('recalcEvery').value),
      recalcFatLossPct: core.num($('recalcFatLossPct').value),
      maintainChangeRate: $('maintainChangeRate').checked,
      theme: $('themeSelect').value,
      layout: $('layoutSelect').value
    });
  }

  function writeStateToDom() {
    const s = state;
    const check = (name, value) => {
      const el = document.querySelector(`input[name="${name}"][value="${value}"]`);
      if (el) el.checked = true;
    };
    check('unit', s.unit);
    check('gender', s.gender);
    check('bmrMode', s.bmrMode);
    check('tdeeMode', s.tdeeMode);
    const fields = ['height', 'heightIn', 'weight', 'age', 'bodyfat', 'waist', 'simpleBmrMultiplier', 'customBmr', 'bmrAdjustmentKcal', 'simpleTdeeMultiplier', 'customTdee', 'customRestCalories', 'customWorkoutCalories', 'customProteinRest', 'customProteinWorkout', 'customRestCarbs', 'customRestFat', 'customWorkoutCarbs', 'customWorkoutFat', 'restTdeePct', 'workoutTdeePct', 'restCarbSplit', 'workoutCarbSplit', 'daysPerCycle', 'workoutsPerCycle', 'goalAmount', 'recalcEvery', 'recalcFatLossPct'];
    fields.forEach(id => { if ($(id)) $(id).value = s[id] ?? ''; });
    $('activityName').value = s.activityName;
    $('calorieMode').value = s.calorieMode;
    $('macroEntryMode').value = s.macroEntryMode;
    $('proteinPreset').value = s.proteinPreset;
    $('daySplitPreset').value = s.daySplitPreset;
    $('macroSplitPreset').value = s.macroSplitPreset;
    $('themeSelect').value = s.theme;
    $('layoutSelect').value = s.layout;
    $('goalStartDate').value = s.goalStartDate;
    $('autoBodyfat').checked = !!s.autoBodyfat;
    $('maintainChangeRate').checked = !!s.maintainChangeRate;
    applyUiPrefs();
    updateUnitLabels();
  }

  function onInput(event) {
    readStateFromDom();
    if (event && event.target && event.target.id === 'daySplitPreset') {
      state = core.setDaySplit(state, event.target.value);
      writeStateToDom();
    }
    if (event && event.target && event.target.id === 'macroSplitPreset') {
      state = core.setMacroSplit(state, event.target.value);
      writeStateToDom();
    }
    update();
  }

  function update() {
    applyUiPrefs();
    updateUnitLabels();
    toggleConditionalControls();
    const basics = core.calculateBasics(state);
    if (state.autoBodyfat && basics.bodyfat) $('bodyfat').value = core.fmt(basics.bodyfat, 1);
    const macros = core.calculateMacros(state, basics);
    const goals = core.calculateGoals(state, basics, macros);
    renderBasics(basics);
    renderMacros(macros);
    renderGoals(goals);
    renderHeader(basics, macros);
    showTip(currentTip || 'activity');
  }

  let currentTip = 'activity';
  function showTip(key) {
    currentTip = key;
    $('tipBox').innerHTML = tips[key] || tips.activity;
  }

  function updateUnitLabels() {
    const metric = state.unit === 'metric';
    $('heightLabel').textContent = metric ? 'Height (cm)' : 'Height (ft)';
    $('heightInGroup').hidden = metric;
    $('weightUnit').textContent = metric ? 'kg' : 'lbs';
    $('waistUnit').textContent = metric ? 'cm' : 'in';
    $('heightUnitHint').textContent = metric ? 'cm' : 'feet + inches';
  }

  function toggleConditionalControls() {
    const bodyfatKnown = core.num(state.bodyfat) > 0 || state.autoBodyfat;
    $$('[data-needs-bf]').forEach(el => { el.disabled = !bodyfatKnown; });
    if (!bodyfatKnown && (state.bmrMode === 'km' || state.bmrMode === 'average' || state.bmrMode === 'cunningham')) {
      state.bmrMode = 'msj';
      writeStateToDom();
    }
    $('simpleBmrGroup').hidden = state.bmrMode !== 'mul';
    $('customBmrGroup').hidden = state.bmrMode !== 'custom';
    $('simpleTdeeGroup').hidden = state.tdeeMode !== 'mul';
    $('customTdeeGroup').hidden = state.tdeeMode !== 'custom';
    $('customCalorieControls').hidden = state.calorieMode !== 'custom';
    $('percentCalorieControls').classList.toggle('muted-control', state.calorieMode === 'custom');
    const customGrams = state.macroEntryMode === 'grams';
    const customProtein = state.proteinPreset === 'Custom' || customGrams;
    $('customProteinControls').hidden = !customProtein;
    $('customMacroControls').hidden = !customGrams;
    $('macroSplitControls').classList.toggle('muted-control', customGrams);
  }

  function renderHeader(basics, macros) {
    $('topBmr').textContent = core.fmt(basics.bmr, 0);
    $('topTdee').textContent = core.fmt(basics.tdee, 0);
    $('topCycle').textContent = `${macros.cycleCalorieDelta >= 0 ? '+' : ''}${core.fmt(macros.cycleCalorieDelta, 0)} cal/cycle`;
    $('topChange').textContent = `${macros.cycleChange >= 0 ? '+' : ''}${core.fmt(macros.cycleChange, 2)} ${core.weightUnit(state)}/cycle`;
  }

  function resultCard(id, value, unit, sub, mood) {
    const el = $(id);
    el.querySelector('.value').textContent = value;
    el.querySelector('.unit').textContent = unit || '';
    el.querySelector('.sub').textContent = sub || '';
    el.classList.remove('good', 'warn', 'bad', 'neutral');
    el.classList.add(mood || 'neutral');
  }

  function renderBasics(b) {
    resultCard('bmrCard', core.fmt(b.bmr, 0), 'cal', modeName(b.bmrMode), 'neutral');
    resultCard('tdeeCard', core.fmt(b.tdee, 0), 'cal', state.tdeeMode, 'neutral');
    resultCard('bmiCard', core.fmt(b.bmi, 1), '', b.bmiCategory, b.bmiCategory === 'Normal' ? 'good' : b.bmiCategory === '---' ? 'neutral' : 'warn');
    resultCard('twinCard', core.fmt(b.perfectTwin, 1), core.weightUnit(state), 'BMI 22 control twin', 'neutral');
    resultCard('lbmCard', b.bodyfatKnown ? core.fmt(b.lbm, 1) : '---', core.weightUnit(state), 'Lean Body Mass', 'good');
    resultCard('fatCard', b.bodyfatKnown ? core.fmt(b.fat, 1) : '---', core.weightUnit(state), `BF ${b.bodyfatKnown ? core.fmt(b.bodyfat, 1) + '%' : 'not entered'}`, 'neutral');
    resultCard('waistCard', b.waistRatio ? core.fmt(b.waistRatio, 1) : '---', '%', 'waist / height', b.waistRatio && b.waistRatio < 50 ? 'good' : b.waistRatio ? 'warn' : 'neutral');
    resultCard('maxFatCard', b.bodyfatKnown ? core.fmt(b.maxFatMetabolism, 0) : '---', 'cal/day', 'maximum fat metabolism', 'neutral');
    resultCard('minCalsCard', b.bodyfatKnown ? core.fmt(b.minCalories, 0) : '---', 'cal/day', 'minimum recommended calories', b.minCalories > 0 ? 'warn' : 'neutral');
  }

  function modeName(mode) {
    return ({
      msj: 'Mifflin-St Jeor',
      hb: 'Harris-Benedict (original)',
      hb_revised: 'Revised Harris-Benedict',
      henry: 'Henry/Oxford 2005',
      km: 'Katch-McArdle',
      cunningham: 'Cunningham',
      average: 'Average (legacy)',
      mul: 'Simple multiplier',
      custom: 'Custom'
    })[mode] || mode;
  }

  function renderMacros(m) {
    $('calorieModeNote').textContent = state.calorieMode === 'custom' ? 'Using custom rest/workout calorie goals.' : 'Using percent of TDEE for rest/workout days.';
    $('macroModeNote').textContent = state.macroEntryMode === 'grams' ? 'Using custom protein/carbs/fat grams.' : 'Using protein preset plus carb/fat split.';
    $('restTdeePctOut').textContent = `${m.restCalories >= 0 ? core.fmt(state.restTdeePct, 0) : '0'}%`;
    $('workoutTdeePctOut').textContent = `${core.fmt(state.workoutTdeePct, 0)}%`;
    $('restCarbSplitOut').textContent = `${core.fmt(state.restCarbSplit, 0)}/${core.fmt(100 - state.restCarbSplit, 0)}`;
    $('workoutCarbSplitOut').textContent = `${core.fmt(state.workoutCarbSplit, 0)}/${core.fmt(100 - state.workoutCarbSplit, 0)}`;
    $('restCalories').textContent = core.fmt(m.restCalories, 0);
    $('workoutCalories').textContent = core.fmt(m.workoutCalories, 0);
    renderMacroTable('restMacroBody', m.rest);
    renderMacroTable('workoutMacroBody', m.workout);
    renderMacroBars('restBars', m.rest);
    renderMacroBars('workoutBars', m.workout);
    $('cycleTdee').textContent = core.fmt(m.cycleTEE, 0);
    $('cycleCalories').textContent = core.fmt(m.cycleCalories, 0);
    $('cycleDelta').textContent = `${m.cycleCalorieDelta >= 0 ? '+' : ''}${core.fmt(m.cycleCalorieDelta, 0)}`;
    $('cycleChange').textContent = `${m.cycleChange >= 0 ? '+' : ''}${core.fmt(m.cycleChange, 2)} ${core.weightUnit(state)}`;
    $('workoutsPerCycle').max = Math.max(0, core.num(state.daysPerCycle));
  }

  function renderMacroTable(id, rows) {
    $(id).innerHTML = rows.map(r => `<tr><th>${r.name}</th><td>${core.fmt(r.grams, 1)} g</td><td>${core.fmt(r.cals, 0)}</td><td>${core.fmt(r.pct, 1)}%</td></tr>`).join('');
  }

  function renderMacroBars(id, rows) {
    const colors = { Protein: '#4a6fa5', Carbs: '#3f8f7a', Fat: '#b9782f' };
    $(id).innerHTML = rows.map(r => `<div class="bar-row"><span>${r.name}</span><div class="bar"><i style="width:${clamp(r.pct, 0, 100)}%;background:${colors[r.name]}"></i></div><b>${core.fmt(r.pct, 1)}%</b></div>`).join('');
  }

  function renderGoals(g) {
    $('goalDirection').textContent = g.direction;
    $('goalCycles').textContent = g.available ? g.cycles : '---';
    $('goalDays').textContent = g.available ? g.cycles * core.num(state.daysPerCycle, 7) : '---';
    $('goalFinish').textContent = g.finishDate || '---';
    $('goalTotal').textContent = `${g.totalChange >= 0 ? '+' : ''}${core.fmt(g.totalChange, 2)} ${core.weightUnit(state)}`;
    const rows = g.rows.slice(0, 400);
    $('goalRows').innerHTML = rows.map(r => `<tr><td>${r.cycle}</td><td>${r.date}</td><td>${r.days}</td><td>${core.fmt(r.weight, 1)}</td><td>${r.lbm == null ? '---' : core.fmt(r.lbm, 2)}</td><td>${r.fat == null ? '---' : core.fmt(r.fat, 2)}</td><td>${r.bfp == null ? '---' : core.fmt(r.bfp, 1)}</td><td>${r.change >= 0 ? '+' : ''}${core.fmt(r.change, 2)}</td><td>${r.total >= 0 ? '+' : ''}${core.fmt(r.total, 2)}</td><td>${core.fmt(r.tdee, 0)}</td></tr>`).join('');
    drawGoalChart(rows);
  }

  function drawGoalChart(rows) {
    const svg = $('goalChart');
    if (!rows.length) { svg.innerHTML = ''; return; }
    const w = 720, h = 220, p = 32;
    const values = rows.map(r => r.weight);
    let min = Math.min(...values), max = Math.max(...values);
    if (min === max) { min -= 1; max += 1; }
    const pts = rows.map((r, i) => {
      const x = p + (w - 2 * p) * (rows.length === 1 ? 0 : i / (rows.length - 1));
      const y = h - p - (h - 2 * p) * ((r.weight - min) / (max - min));
      return [x, y];
    });
    const path = pts.map((pt, i) => `${i ? 'L' : 'M'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ');
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = `<rect x="0" y="0" width="${w}" height="${h}" rx="18" class="chart-bg"/><line x1="${p}" y1="${h - p}" x2="${w - p}" y2="${h - p}" class="axis"/><line x1="${p}" y1="${p}" x2="${p}" y2="${h - p}" class="axis"/><text x="${p}" y="22" class="axis-label">${core.fmt(max, 1)}</text><text x="${p}" y="${h - 8}" class="axis-label">${core.fmt(min, 1)}</text><path d="${path}" class="goal-line"/>`;
  }

  function showExport(kind) {
    const basics = core.calculateBasics(state);
    const macros = core.calculateMacros(state, basics);
    const goals = core.calculateGoals(state, basics, macros);
    $('exportBox').hidden = false;
    $('exportBox').value = kind === 'xml' ? core.goalsToXML(goals.rows) : core.goalsToCSV(goals.rows);
    $('exportBox').focus();
    $('exportBox').select();
  }

  function setActiveTab(tab) {
    $$('.tab-panel').forEach(panel => panel.hidden = panel.id !== `tab-${tab}`);
    $$('[data-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.tab === tab));
    const order = ['disclaimer', 'basic', 'macros', 'goals'];
    const idx = order.indexOf(tab);
    $('prevStep').disabled = idx <= 0;
    $('nextStep').disabled = idx < 0 || idx >= order.length - 1;
    if (idx >= 0) $('stepName').textContent = `${idx + 1}. ${document.querySelector(`[data-tab="${tab}"]`).textContent.trim()}`;
  }

  function moveStep(delta) {
    const order = ['disclaimer', 'basic', 'macros', 'goals'];
    const active = order.find(t => !$(`tab-${t}`).hidden) || 'disclaimer';
    const next = order[clamp(order.indexOf(active) + delta, 0, order.length - 1)];
    setActiveTab(next);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
