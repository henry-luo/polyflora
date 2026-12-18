import succ: ~~.succulents
let IDS=split(sys.proc.self.env.IDS,",")
let OUT=[for (id in IDS,let sp=[for (x in succ.DATA where x.id==id) x][0]) succ.generate(sp,{})^]
pn main() {
 print(format(OUT,'json')^)
}
