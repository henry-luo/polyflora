import garden: ~~.garden
let IDS=split(sys.proc.self.env.IDS,",")
let OUT=[for (id in IDS,let sp=[for (x in garden.DATA where x.id==id) x][0]) garden.generate(sp,{})^]
pn main() {
 print(format(OUT,'json')^)
}
