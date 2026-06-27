# Reverse-engineering notes

Source inspected locally: `C:\Users\UnknownDevice11\Downloads\IFCalc.swf`

- SHA-256: `65f72ce5a365cd496e44b4113a6d0ee34790f39fbc8c3de83acdee80fec1b4d6`
- Flash: compressed SWF v10 (`CWS`), Flex 4 / ActionScript 3
- Frame rate/count: 24 fps, 2 frames
- ActionScript: two `DoABC` blocks; the application logic is in the second block
- Main class: `IFCalc`
- Data class: `IFComponents::UserObject`

The original SWF binary is not committed here; this is a clean static rebuild derived from the recovered formulas and UI strings.

## Recovered formulas

### Unit conversions

- Imperial total inches: `feet * 12 + inches`
- Metric centimeters: `inches * 2.54`
- Metric kilograms from pounds: `pounds / 2.2`
- Pounds from kilograms: `kg * 2.2`

The SWF uses 2.2 rather than 2.20462 for kg/lb conversions.

### BMR

The bytecode formulas are:

- Mifflin-St Jeor, male: `9.99 * kg + 6.25 * cm - 4.92 * age + 5`
- Mifflin-St Jeor, female: `9.99 * kg + 6.25 * cm - 4.92 * age - 161`
- Harris-Benedict, male: `66 + 6.23 * pounds + 12.7 * inches - 6.8 * age`
- Harris-Benedict, female: `655 + 4.35 * pounds + 4.7 * inches - 4.7 * age`
- Katch-McArdle: `370 + 21.6 * lean_body_mass_kg`
- Average: `(MSJ + HB + KM) / 3`
- Simple multiplier: `multiplier * bodyweight_pounds`
- Custom: user-entered BMR

Note: some original tooltip prose rounds these constants differently; this rebuild follows the bytecode.

### TDEE

- Calculated mode: `BMR * activity_factor`
- Activity factors: Sedentary `1.2`, Lightly Active `1.375`, Moderately Active `1.55`, Very Active `1.725`, Extra Active `1.9`
- Simple multiplier mode: `multiplier * displayed_bodyweight` (the SWF uses `user.weight`, so metric mode multiplies kg)
- Custom mode: user-entered TDEE

### Bodyfat, LBM, BMI, waist ratio

- Optional waist/bodyweight BF estimate:
  - Male: `100 * (-98.42 + 4.15 * waist_inches - 0.082 * pounds) / pounds`
  - Female: `100 * (-76.76 + 4.15 * waist_inches - 0.082 * pounds) / pounds`
- Fat mass: `bodyweight * bodyfat_percent / 100`
- Lean body mass: `bodyweight - fat_mass`
- Maximum fat metabolism: `round(fat_pounds * 30)`
- Minimum recommended daily calories: `round(TDEE - fat_pounds * 30)`
- BMI: `pounds / inches^2 * 703`
- Perfect BMI 22 twin: `inches^2 * 22 / 703` in pounds, divided by `2.2` for metric display
- Waist-to-height ratio: `round(waist_inches / height_inches * 100, 1)`; original labels `< 50%` as good

### Calorie cycling

Rest/workout day calories:

- `restCalories = TDEE * (100 + restTdeePct) / 100`
- `workoutCalories = TDEE * (100 + workoutTdeePct) / 100`

Presets:

- Standard Recomp: `-20 / +20`
- Weight Loss: `-20 / 0`
- Weight Loss #2: `-40 / +20`
- Faster Weight Loss: `-30 / -10`
- Lean Massing: `-10 / +20`
- Weight Gain: `+10 / +20`
- Weight Gain #2: `-10 / +30`
- Maintain: `0 / 0`

Cycle summary:

- `cycleTEE = TDEE * daysPerCycle`
- `cycleCalories = (daysPerCycle - workoutsPerCycle) * restCalories + workoutsPerCycle * workoutCalories`
- `cycleCalorieDelta = cycleCalories - cycleTEE`
- Weight change per cycle: `cycleCalorieDelta / 3500`, divided by `2.2` in metric mode

### Macros

- Protein calories: `proteinGrams * 4`
- Carbohydrate calories: `carbGrams * 4`
- Fat calories: `fatGrams * 9`
- Protein presets:
  - `1g / lb. Bodyweight` => `pounds`
  - `1.5g / lb. LBM` => `lbm_pounds * 1.5`; if bodyfat is unavailable, the SWF falls back to the bodyweight preset
  - `3g / kg. Bodyweight` => `kg * 3`
  - `Custom` => user-entered rest/workout values
- Carbs/fat split presets:
  - `50/50 - 50/50`
  - `50/50 - 75/25`
  - `25/75 - 75/25`
  - `20/80 - 80/20`
  - `15/85 - 85/15`
  - `10/90 - 90/10`

## Implementation choices

- The app is intentionally static and dependency-free so GitHub Pages can serve it directly from the repository root.
- The visual design is modernized, but the original step/tab model is preserved: Disclaimer, Basic Info, Macro Calculator, Goals.
- The original SWF contained hidden/unavailable Lifestyle and Meal Planner tabs; this rebuild records them as future/legacy notes rather than exposing nonfunctional UI.
