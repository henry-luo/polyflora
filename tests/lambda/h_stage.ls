import catalog: ~~.catalog
let IDS=split(sys.proc.self.env.IDS,",")
let RAW=sys.proc.self.env.STAGE
let STAGE=if (RAW==null) 100 else int(RAW)
let OUT=[for (id in IDS) catalog.generate({id:id,bloomStage:STAGE})^]
pn main() {
 print(format(OUT,'json')^)
}
