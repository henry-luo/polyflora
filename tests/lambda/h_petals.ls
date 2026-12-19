import p: ~~.petals
import st: ~~.leaf_stages
import organic: ~~.variation
let s={id:"x",seed:3,shapeVariation:60,asymmetry:65,deformation:55,irregularity:55,imperfections:25,weathering:35,variationSeed:1,leafVariation:75,leafColor:80,leafAge:80}
let r1=p.ring("flower",{base:[0.9,0.2,0.3],tip:[1.0,0.8,0.9]},[[5,2.0,1.0,30.0,14.0,0.6],[5,1.5,2.0,24.0,12.0,0.9]],7)
let r2=p.ring("flower",{base:[0.9,0.2,0.3],tip:[1.0,0.8,0.9],mark:"lily",old:true},[[6,2.0,1.0,30.0,14.0,0.6]],3)
let t=p.tier("flower",{base:[0.9,0.2,0.3],tip:[1.0,0.8,0.9],frill:0.05},[[8,2.0,1.0,30.0,14.0,0.6],[6,1.5,2.0,24.0,12.0,0.9],[5,1.0,3.0,20.0,10.0,1.1]],1,5,s)
let d=p.disc(40,8.0,3.0,[0.5,0.3,0.1],[0.9,0.7,0.1])
let sm=p.stamens(9,3.0,6.0,1.0,[0.9,0.8,0.2],4)
let e=organic.expand({settings:s,groups:[r1,*t]})
let pt=[for (stage in 0 to 3) st.point(s,stage,0.4,0.3,10.0,40.0,[2.0,1.0,5.0],[0.2,0.5,0.1])];
pn main() {
 print(format([r1,r2,t,d,sm,e,pt],'json')^)
}
