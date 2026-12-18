// Port of the shared noise of plant2/bark.ls. Every bark frequency is an
// integral index into the 256-wide lattice.
import * as grid from './surface_grid.js';

export const noise = (data, u, v, w, h) => grid.sample(data, u, v, w, h);
export const lattice = (seed) => grid.lattice(seed);
export const cells = (data, u, v, w, h) => grid.distances(data, u, v, w, h);
