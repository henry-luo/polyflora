import compose: ~~.compose
let IDS=split(sys.proc.self.env.IDS,",")
fn slim(m) => {id:m.id,bounds:m.bounds,triangles:m.triangles,
 groups:[for (g in m.groups) {kind:g.kind,matrices:g.matrices,material:g.material,
   mesh:{positions:g.mesh.positions,normals:g.mesh.normals,colors:g.mesh.colors,uvs:g.mesh.uvs,indices:g.mesh.indices}}]}
pn main() {
 var out=[]
 for (id in IDS) {
  let m=compose.generate({version:2,generator:"flora",standalone:true,plant:{id:id}})^
  out=[*out,slim(m)]
 }
 print(format(out,'json')^)
}
