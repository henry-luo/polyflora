import scene: ~~.~~.garden.scene
import bed: ~~.~~.garden.bed
let IDS=split(sys.proc.self.env.IDS,",")
let OUT=[for (id in IDS,let doc=bed.create(int(id)^,20)^) scene.display(scene.build(doc)^,scene.orbit(doc,1)^,1200,800)^]
pn main() {
 print(format(OUT,'json')^)
}
