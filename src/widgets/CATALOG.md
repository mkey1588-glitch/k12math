# Interactive widget catalog

Every concept's `explore` list references widgets by `type` and `params.mode`.
Each widget lives in `src/widgets/w/<type>.ts` and falls back to its first mode
when given an unknown one. 3D widgets use Three.js through `three-kit.ts`.

**Accessibility** (DESIGN.md §2.5). Every widget is a named group (`frame(host, ctx)`)
with a readout that screen readers hear once the state settles (`ui.readout`,
`ui.say`). Whatever can be dragged on a canvas gets a keyboard handle from
`keys(surface, [...])`: a `value` handle is a slider (arrows, Shift or Page
Up/Down for bigger steps, Home/End), a `point` handle moves in two directions
and says where it went (`plotKey` for a point on a `Plot`); `press` runs on
Space or Enter (plot, dig, drop). Taps that change state also get a button.
3D models turn with the arrow keys (`keyOrbit`). Use `hitR`, `handleR` and
`snapTo` so fingers get wider hit areas, bigger handles and coarser snapping.
`e2e/widgets-a11y.spec.ts` checks all of this for every widget and mode.

**Answer modes.** Nine widgets can also be the answer to a problem (roadmap §4,
DESIGN.md §2.7). The problem's `WidgetTask` picks the widget and mode; the
widget runs with `ctx.answer` and returns an `AnswerHandle`, and
`src/widgets/answers.ts` grades its state:

| task (`w`) | widget · answer mode | state | how to answer |
|---|---|---|---|
| shade | fraction · shade | which parts are shaded | tap parts (arrows + Space) |
| grid | decimal · shade | shaded hundredths | tap a square to fill up to it, ±0.1 / ±0.01 buttons, arrows and Page Up/Down |
| clock | clock · set | minutes after 12:00 | drag the long hand, ± buttons, arrows (one step) and Page Up/Down (an hour) |
| blocks | baseten (3D) · build | blocks per place | + and − buttons per place; tap a block to take it away |
| angle | angle · make | degrees | drag the arm, ±1° / ±10° buttons, arrows and Page Up/Down |
| frame | count · frame | which boxes hold a dot | tap boxes (arrows + Space); given dots stay |
| coins | money · coins | coins in the tray | tap a coin to add it, tap it in the tray to take it back |
| array | array · build | rows × columns | drag the corner, tap a dot, ± row/column buttons, arrows on the corner |
| rect | area · build | width × height | drag the corner, tap a square, ± buttons, arrows on the corner |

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
