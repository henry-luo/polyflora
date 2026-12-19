// The woody Plant2 host of each preset, before compose.hosted mounts
// Flora's organs on it. Level 0 only.
import whole: ~~.whole
import trees: ~~.~~.plant2.catalog
let IDS=split(sys.proc.self.env.IDS,",")
fn mesh(b) => {positions:b.positions,normals:b.normals,colors:b.colors,uvs:b.uvs,indices:b.indices}
fn mat(m) => if (m==null) null else {*:m,maps:{albedo:m.maps.albedo,normal:m.maps.normal,orm:m.maps.orm},mipmaps:null}
fn slim(m) => {id:m.id,method:m.method,bounds:m.bounds,leaves:m.leaves,
 structure:{rigLinks:m.structure.rigLinks,lodGrids:m.structure.lodGrids,tipCaps:m.structure.tipCaps,
   leafFrames:m.structure.leafFrames,leafLinks:m.structure.leafLinks,organs:m.structure.organs,rootForks:m.structure.rootForks,rootFocus:m.structure.rootFocus},
 groups:[for (g in m.groups) {kind:g.kind,matrices:g.matrices,material:mat(g.material),mesh:mesh(g.mesh)}]}
pn main() {
 var out=[]
 for (id in IDS) {
  let req=whole.request({version:2,generator:"flora",plant:{id:id}})^
  out=[*out,slim(trees.generate(req.host)^)]
 }
 print(format(out,'json')^)
}
