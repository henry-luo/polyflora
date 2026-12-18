import catalog: ~~.catalog
let IDS=split(sys.proc.self.env.IDS,",")
let STAGE=int(sys.proc.self.env.STAGE)
let OUT=[for (id in IDS) catalog.generate({id:id,bloomStage:STAGE})^]
pn main() {
 print(format(OUT,'json')^)
}
