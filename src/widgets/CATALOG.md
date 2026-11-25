# Interactive widget catalog

Every concept's `explore` list references widgets by `type` and `params.mode`.
Each widget lives in `src/widgets/w/<type>.ts` and falls back to its first mode
when given an unknown one. 3D widgets use Three.js through `three-kit.ts`.

| type | modes (params) |
|---|---|
| count | count{n,max} · tenframe{n,max,make10} · teens{n} · compare{a,b} · join{a,b} · takeaway{a,b} · bonds{n} |
| numberline | hop{min,max,a} · add/sub{min,max,a,b} · skip{min,max,k} · fraction{min,max,denom} · decimal{min,max} · integer{min,max,a,b} · round · inequality{a} · absolute{a} |
| baseten (3D) | {value,max} build numbers with cubes/rods/flats/blocks, regroup animation |
| array | array{rows,cols} · area{rows,cols} · distributive{a,b,c} · partial{a,b} · share{total,groups} · fracmult{n1,d1,n2,d2} |
| tiles | multiply{a,b} · factor{b,c} · square{b} |
| fraction | bar{n,d} · circle{n,d} · equiv{n,d} · compare{n,d,n2,d2} · add{n,d,n2,d2} · mixed{n,d} · times{n,d,w} · divide{n,d,n2,d2} |
| decimal | grid{value} · percent{value} · place{value} |
| clock | read{h,m} · elapsed{h,m} |
| money | count · make{target} |
| ruler | compare · weigh · measure{unit} · convert{system} · liquid |
| shapes | identify · polygon{n} · quad · symmetry · hierarchy |
| angle | measure{deg} · pairs · parallel · triangle · turn |
| area | rect{w,h} · perimeter{w,h} · triangle · parallelogram · trapezoid · circle · composite |
| coord | plot · quadrants · distance · midpoint · treasure |
| ratio | tape{a,b} · table{a,b} · doubleline{a,b} · mix{a,b} · percent{p} |
| counters | add{a,b} · sub{a,b} · mult{a,b} · thermo |
| balance | onestep{a,b} · solve{a,b,c} · bothsides{a,b,c,d} · inequality{a,b,c} · unknown{a,c} |
| machine | rule{m,b} · square · guess |
| graph | fn: linear · proportional · slope · system · quadratic · vertex · exponential · log · abs · sqrt · cubic · poly · rational · sin · piecewise · inequality · transform · inverse · qualitative · compare |
| pythag | squares{a,b} · proof · converse |
| transform | translate · reflect · rotate · dilate · compose · congruent · similar |
| trig | triangle{deg} · unit{deg} · wave · radian · polar{k} · identity · laws |
| prob | coin · dice · twodice · spinner · bag · lln · tree · twoway · expected · counting |
| stats | picture · bar · dot · histogram · box · mean · spread · compare · stddev · sample |
| scatter | fit · residual · correlation |
| normal | curve{mu,sigma} · galton · zscore · sampling |
| sequence | repeat{core} · growing · arithmetic{a,d} · geometric{a,r} · series · doubling |
| complex | plane · multiply · roots |
| vector | add · components · matrix · projectile |
| calculus | limit · secant · derivative · riemann · ftc · optimize · slopefield |
| solids (3D) | explore{shapes} · net{shape} · cubes{l,w,h} · cross{shape} · revolve · compare |
| conics (3D) | slice |
| circle | parts · pi · inscribed · tangent · sector · equation |
| venn | sort · shapes · logic · prob |
| construct | bisect · perp · equilateral · anglebisector |
| powers10 | zoom · scinot · logscale |
