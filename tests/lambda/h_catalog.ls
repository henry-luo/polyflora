import catalog: ~~.catalog
let IDS=split(sys.proc.self.env.IDS,",")
let OUT=[for (id in IDS) catalog.generate({id:id})^]
pn main() {
 print(format(OUT,'json')^)
}
