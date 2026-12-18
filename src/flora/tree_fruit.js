// Port of home_flora/tree_fruit.ls: TreeGen tree-blooms.js fruitProfiles
// and plants/surfaces.js bead. Only the profile table is ported so far.
const PROFILES = {
  'Indian Gooseberry': ['gooseberry', 0.19, 0.178], 'Surinam Cherry': ['ribbed', 0.425, 0.343],
  'American Persimmon': ['persimmon', 0.389, 0.371], 'Pear Tree': ['pear', 0.303, 0.423],
  'Avocado Tree': ['avocado', 0.318, 0.448], 'Lemon Tree': ['lemon', 0.326, 0.446],
  'Peach Tree': ['peach', 0.37, 0.38], 'Almond Tree': ['almond', 0.218, 0.303],
  'Apricot Tree': ['apricot', 0.29, 0.302], 'Sweet Cherry Tree': ['cherry', 0.218, 0.229] };
export const known = (name) => PROFILES[name] != null;
