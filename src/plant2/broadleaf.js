// Port of plant2/broadleaf.ls: species overrides in TreeGen grow.js outside
// the woodland crown table. rise and fork are also draw counts. Preserve
// the first random pitch even when the form replaces it with a new draw.
const FORMS = {
  'Flat-top Acacia': { stem: 0.78, begin: 0.5, rise: 1, fork: 1, arch: 0.11 },
  'African Baobab': { stem: 0.68, begin: 0.5, rise: 1 },
  'Mediterranean Olive': { stem: 0.68, begin: 0.35, rise: 1, fluted: true },
  'Indian Banyan': { stem: 0.68, begin: 0.35, rise: 1, fork: 1 },
  'Kapok': { stem: 0.83, begin: 0.61, rise: 1, fork: 1, low: true, arch: -0.12, buttress: true },
  'American Sycamore': { begin: 0.35 },
  'Cork Oak': { stem: 0.67, rise: 1, fluted: true },
  'Marula': { stem: 0.67, rise: 1 },
  'Grandidier’s Baobab': { stem: 0.804, begin: 0.61, rise: 1, fork: 1, low: true },
  'Fever Tree': { begin: 0.61 },
  'Brazil Nut Tree': { stem: 0.84, begin: 0.61, rise: 1, fork: 1 },
  'Guanacaste': { stem: 0.66, begin: 0.61, rise: 1, fork: 1, low: true },
  'Kauri': { stem: 0.84, begin: 0.61, rise: 1, fork: 1 },
  'Tualang': { stem: 0.84, begin: 0.61, rise: 1, fork: 1, low: true, buttress: true },
  'Sea Grape': { stem: 0.61, rise: 1 },
  'Argan Tree': { stem: 0.61, rise: 1, fluted: true },
  'Ghaf Tree': { stem: 0.68, rise: 1, arch: 0.145 },
  'Outeniqua Yellowwood': { rise: 1 },
};
export const form = (name) => FORMS[name] ?? null;
