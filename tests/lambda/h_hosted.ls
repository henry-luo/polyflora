import compose: ~~.compose
let IDS=split(sys.proc.self.env.IDS,",")
let STAGE=sys.proc.self.env.STAGE
fn mesh(b) => {positions:b.positions,normals:b.normals,colors:b.colors,uvs:b.uvs,indices:b.indices}
fn mat(m) => if (m==null) null else {*:m,mipmaps:null}
fn slim(m) => {id:m.id,method:m.method,bounds:m.bounds,triangles:m.triangles,leaves:m.leaves,
 heads:[for (h in m.heads) {slot:h.slot,matrix:h.matrix,diameter:h.diameter}],
 produce:m.structure.produce,
 groups:[for (g in m.groups) {kind:g.kind,matrices:g.matrices,material:mat(g.material),
   slots:g.slots,perSlot:g.perSlot,stage:g.stage,mesh:mesh(g.mesh)}]}
pn main() {
 var out=[]
 for (id in IDS) {
  let plant=if (STAGE==null) {id:id} else {id:id,bloomStage:int(STAGE)}
  let m=compose.generate({version:2,generator:"flora",plant:plant})^
  out=[*out,slim(m)]
 }
 print(format(out,'json')^)
}
