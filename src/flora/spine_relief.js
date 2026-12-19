// Port of home_flora/spine_relief.ls, the shoot marker only. The arid
// builders tag skins with the sites of their spines. PolyWorld bakes those sites
// into relief panels for its reduced distance meshes, which PolyFlora does
// not build, so the panel functions are left out.
export const shoot = (skin, panel, style, phase, step, first, spacing, count) =>
  ({ ...skin, spineMap: { panel, style, phase, step, first, spacing, count } });
