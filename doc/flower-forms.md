# Flower forms in PolyFlora

[PolyFlora](../README.md) · [Browse all 264 forms](#atlas-index) · [Tulips](#tulip-rims) · [Chrysanthemums](#chrysanthemum-rays) · [Orchids](#orchid-lips) · [Filaments](#rings-and-hooks) · [Profiles](#flowers-in-profile)

Find the two tulips at the right end of row four. Both have pale edges against red petals. ‘Estella Rijnveld’ opens into six broad, twisting blades. ‘Queensland’ packs eighteen finely toothed blades into a bowl. The neutral view makes it easier to count the layers.

## The atlas

**264 forms represent 996 flowering presets in 12 groups.** Both sheets use the same 12 columns and 22 rows. Open either image at full size to read the form and plant names.

| [Colour · 3,456 × 7,238](flower-forms-colour.jpg) | [Neutral · 3,456 × 7,238](flower-forms-neutral.jpg) |
|:--:|:--:|
| [![The complete atlas in the models’ vertex colours](flower-forms-colour.jpg)](flower-forms-colour.jpg) | [![The same flowers in a pale material that reveals folds, openings and shadows](flower-forms-neutral.jpg)](flower-forms-neutral.jpg) |

Each cell shows one open flower or, when the arrangement matters, an entire head. On the sunflower, the disc and surrounding rays form a single unit. On the hydrangea, the smaller flowers gather into a dome. Each subject fills its own frame, so the sheets compare shape across plants of very different sizes.

Presets share a form when changes in colour, markings, size or petal count leave the structure much the same. A different lip, spur, opening or arrangement of the centre can give two similar outlines separate places in the atlas. These are visual groups. Members of one botanical family can appear in several of them.

## How a bloom takes shape

Start with a single blade. In a tulip, PolyFlora samples a grid from base to tip and from one edge to the other. The centre of each row follows the curve of the cup. Moving the outer points changes how tightly the blade wraps around its neighbours. Moving points along the top row cuts teeth into the silhouette. The pale border gets its colour from the same grid, so it follows each tooth as the flower opens.

The next decision is how to arrange the parts. A tulip repeats the blade in rings. A chrysanthemum places its florets in a spiral. An orchid has a separate design for the hood, each side petal and the lip. The [flower builder](../src/flora/cultivars.js) combines the preset with a [stage profile](../src/flora/stages.js) that controls opening, pigment and ageing. Keeping the seed fixed lets you follow the same folds as you change the opening.

## Ten flowers up close

Each column pairs a whole bloom with a closer view from another angle. Select a plant name to open its 3D model, then choose **Focus bloom** and drag to turn it. Select an image to inspect it at full resolution. The counts below describe these particular models.

### Tulip rims

The [tulip generator](../src/flora/tulip_cups.js) builds each layer from three tepals, the petal-like blades of the cup. It rotates the next layer so its blades cover the gaps below. Follow the white margin in the close-ups to see how the rim changes.

| [‘Estella Rijnveld’](https://henry-luo.github.io/polyflora/#tulip-estella-rijnveld&stems=1&bloomStage=100) | [‘Queensland’](https://henry-luo.github.io/polyflora/#tulip-queensland&stems=1&bloomStage=100) |
|:--:|:--:|
| [![Open red and white parrot tulip with six flaring tepals](flower-forms/tulip-estella-rijnveld-bloom.webp)](flower-forms/tulip-estella-rijnveld-bloom.webp) | [![Double tulip with nested pink and white rims](flower-forms/tulip-queensland-bloom.webp)](flower-forms/tulip-queensland-bloom.webp) |
| [![Broad split tips curling outwards beside the anthers](flower-forms/tulip-estella-rijnveld-detail.webp)](flower-forms/tulip-estella-rijnveld-detail.webp) | [![Fine teeth along the overlapping edges of the inner cup](flower-forms/tulip-queensland-detail.webp)](flower-forms/tulip-queensland-detail.webp) |
| Two layers leave the centre visible. Deep cuts and twists break the top of each blade into broad points. | Six layers rise towards the centre. Short projections along each edge repeat the fringe all the way into the bowl. |

Try reducing **Opening (%)** on ‘Estella Rijnveld’ from 100 to 40. Watch the blades draw together while the splits remain visible. Switch on **Wireframe** to trace the points along the rim.

### Chrysanthemum rays

Look closely at the yellow centre. Each little tube is a disc floret. The much longer florets around it are the rays. PolyFlora shapes each ray by controlling [the path it follows and how far its edges roll in](../src/flora/exhibition_mums.js).

| [‘Maryl’](https://henry-luo.github.io/polyflora/#chrysanthemum-maryl&stems=1&bloomStage=100) | [‘Satin Ribbon’](https://henry-luo.github.io/polyflora/#chrysanthemum-satin-ribbon&stems=1&bloomStage=100) |
|:--:|:--:|
| [![Pink spoon-shaped rays spaced around a gold disc](flower-forms/chrysanthemum-maryl-bloom.webp)](flower-forms/chrysanthemum-maryl-bloom.webp) | [![Pale pink rays looping back around a raised disc](flower-forms/chrysanthemum-satin-ribbon-bloom.webp)](flower-forms/chrysanthemum-satin-ribbon-bloom.webp) |
| [![Narrow pink shafts opening into deep rose spoons beside individual disc florets](flower-forms/chrysanthemum-maryl-detail.webp)](flower-forms/chrysanthemum-maryl-detail.webp) | [![Side view of the overlapping ribbons and their curled ends](flower-forms/chrysanthemum-satin-ribbon-detail.webp)](flower-forms/chrysanthemum-satin-ribbon-detail.webp) |
| Each of the 37 rays starts as a narrow tube. About two thirds of the way out, the edges unroll into a spoon. | The 68 rays arch over one another. Each tip bends back and turns sideways, leaving a small loop of daylight. |

### Orchid lips

The lip is the lower, specialised petal. These [two orchid designs](../src/flora/species_orchids.js) give it different kinds of depth. Look into the mouth of the slipper, then follow the fine threads around the edge of the second lip.

| [Fairrie’s slipper orchid](https://henry-luo.github.io/polyflora/#orchid-fairrieanum&stems=1&bloomStage=100) | [Digby’s fringed orchid](https://henry-luo.github.io/polyflora/#orchid-digbyana&stems=1&bloomStage=100) |
|:--:|:--:|
| [![Striped upper sepal and twisted petals above an ochre pouch](flower-forms/orchid-fairrieanum-bloom.webp)](flower-forms/orchid-fairrieanum-bloom.webp) | [![Pale green orchid with a broad cream lip](flower-forms/orchid-digbyana-bloom.webp)](flower-forms/orchid-digbyana-bloom.webp) |
| [![Oblique view into the rolled rim of the slipper](flower-forms/orchid-fairrieanum-detail.webp)](flower-forms/orchid-fairrieanum-detail.webp) | [![Tapered strands growing from the side of the lip](flower-forms/orchid-digbyana-detail.webp)](flower-forms/orchid-digbyana-detail.webp) |
| *Paphiopedilum fairrieanum*. The surface widens from the base, rolls over the rim and continues down the inside of the pouch. | *Rhyncholaelia digbyana*. Each side lobe carries 34 strands. Their lengths and curves vary along the edge. |

### Rings and hooks

PolyFlora builds both of these [radial patterns](../src/flora/exotic_fringe.js) from thin, tapering tubes. In the passion flower, colour bands on separate filaments line up into rings. In the pincushion, the way the tips turn gives the whole head its outline.

| [Giant granadilla](https://henry-luo.github.io/polyflora/#exotic-passiflora&stems=1&bloomStage=100) | [Rocket pincushion](https://henry-luo.github.io/polyflora/#exotic-leucospermum&stems=1&bloomStage=100) |
|:--:|:--:|
| [![Giant granadilla with a purple and white crown over dark petals](flower-forms/exotic-passiflora-bloom.webp)](flower-forms/exotic-passiflora-bloom.webp) | [![Orange styles radiating from a compact red head](flower-forms/exotic-leucospermum-bloom.webp)](flower-forms/exotic-leucospermum-bloom.webp) |
| [![Individual wavy filaments crossing the white and violet rings](flower-forms/exotic-passiflora-detail.webp)](flower-forms/exotic-passiflora-detail.webp) | [![Swept orange curves with small dark tips turned upwards](flower-forms/exotic-leucospermum-detail.webp)](flower-forms/exotic-leucospermum-detail.webp) |
| *Passiflora quadrangularis*. Of the 93 filaments in the crown, every third one stops short. Follow the shorter tips to see a second ring inside the first. | *Leucospermum reflexum*. The 84 styles start at different heights. The lower ones sweep down furthest before hooking back up. |

### Flowers in profile

Turn these blooms until the centre is almost edge-on. In one, the longest parts extend behind the cup. In the other, the petals fold so far back that the stamens set the width of the flower.

| [Golden columbine](https://henry-luo.github.io/polyflora/#exotic-aquilegia&stems=1&bloomStage=100) | [Flame lily](https://henry-luo.github.io/polyflora/#exotic-gloriosa&stems=1&bloomStage=100) |
|:--:|:--:|
| [![Yellow columbine with a forward-facing cup and long spurs](flower-forms/exotic-aquilegia-bloom.webp)](flower-forms/exotic-aquilegia-bloom.webp) | [![Upright red and yellow blades above spreading green stamens](flower-forms/exotic-gloriosa-bloom.webp)](flower-forms/exotic-gloriosa-bloom.webp) |
| [![Side view of five tapered spurs with rounded ends](flower-forms/exotic-aquilegia-detail.webp)](flower-forms/exotic-aquilegia-detail.webp) | [![Undulating sides of the red tepals as they bend back](flower-forms/exotic-gloriosa-detail.webp)](flower-forms/exotic-gloriosa-detail.webp) |
| *Aquilegia chrysantha*. [Five spurs](../src/flora/exotic_spurs.js) taper from broad roots behind the inner cup to small rounded tips. | *Gloriosa superba*. [Six twisted tepals](../src/flora/exotic_heads.js) turn back above the centre. A ripple along the edges breaks up their silhouette. |

## Atlas index

Select a group to see its comparison sheet. The row and column locate its first flower on either [atlas](#the-atlas), counting from the top left.

| Group | Forms | Row | Column | First example |
|:--|--:|--:|--:|:--|
| [Open flowers](#open-flowers) | 20 | 1 | 1 | Purple heart |
| [Stars and lilies](#stars-and-lilies) | 17 | 2 | 9 | Tuberose |
| [Cups and rosettes](#cups-and-rosettes) | 24 | 4 | 2 | California poppy |
| [Bells and trumpets](#bells-and-trumpets) | 23 | 6 | 2 | Foxglove |
| [Hoods and pouches](#hoods-and-pouches) | 16 | 8 | 1 | Turkish sage |
| [Spurs and wings](#spurs-and-wings) | 14 | 9 | 5 | Bearded iris |
| [Fringes and filaments](#fringes-and-filaments) | 15 | 10 | 7 | Ragged-Robin |
| [Rays and discs](#rays-and-discs) | 20 | 11 | 10 | Sunflower |
| [Doubles and quills](#doubles-and-quills) | 24 | 13 | 6 | Chrysanthemum |
| [Bracts and brushes](#bracts-and-brushes) | 26 | 15 | 6 | Bird of paradise |
| [Clusters and spikes](#clusters-and-spikes) | 24 | 17 | 8 | Annabelle hydrangea |
| [Orchid lips and slippers](#orchid-lips-and-slippers) | 41 | 19 | 8 | Moth orchid |

The atlases, comparison sheets and individual views come from the Flora2 flower form review. The ten studies use open flower meshes from [PolyFlora’s catalogue](../src/flora/catalog.js), with one stem, the preset’s seed and `bloomStage: 100`. Blender Cycles renders the isolated shapes with their vertex colours. The [live viewer](https://henry-luo.github.io/polyflora/) adds the rest of the plant, its surface textures and its own lighting.

## Comparison sheets

Select a comparison heading to collapse or reopen its list. Each strip shows the flower in a neutral material, then in profile, then in colour from the first angle. Select a plant name to open its 3D model or an image to see it at full size.

### Open flowers

[![Open flowers comparison sheet with 20 labelled forms](flower-forms/plate-open-flowers.jpg)](flower-forms/plate-open-flowers.jpg)

<details open>
<summary>Compare all 20 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Purple heart](https://henry-luo.github.io/polyflora/#purple-heart)**<br>Three broad blades | [![Purple heart in two neutral views and in colour](flower-forms/purple-heart.webp)](flower-forms/purple-heart.webp) |
| **[Ohio Spiderwort](https://henry-luo.github.io/polyflora/#ptt-1470)**<br>Three folded fans | [![Ohio Spiderwort in two neutral views and in colour](flower-forms/ptt-1470.webp)](flower-forms/ptt-1470.webp) |
| **[Sweet alyssum](https://henry-luo.github.io/polyflora/#alyssum)**<br>Four narrow blades | [![Sweet alyssum in two neutral views and in colour](flower-forms/alyssum.webp)](flower-forms/alyssum.webp) |
| **[Spiked speedwell](https://henry-luo.github.io/polyflora/#veronica)**<br>Four rounded lobes | [![Spiked speedwell in two neutral views and in colour](flower-forms/veronica.webp)](flower-forms/veronica.webp) |
| **[Evergreen candytuft](https://henry-luo.github.io/polyflora/#candytuft)**<br>Four notched fans | [![Evergreen candytuft in two neutral views and in colour](flower-forms/candytuft.webp)](flower-forms/candytuft.webp) |
| **[Cherry blossom](https://henry-luo.github.io/polyflora/#cherry)**<br>Overlapping fans and exposed stamens | [![Cherry blossom in two neutral views and in colour](flower-forms/cherry.webp)](flower-forms/cherry.webp) |
| **[Forget-me-not](https://henry-luo.github.io/polyflora/#forget-me-not)**<br>Five split fans | [![Forget-me-not in two neutral views and in colour](flower-forms/forget-me-not.webp)](flower-forms/forget-me-not.webp) |
| **[Egyptian starcluster](https://henry-luo.github.io/polyflora/#pentas)**<br>Five pointed blades | [![Egyptian starcluster in two neutral views and in colour](flower-forms/pentas.webp)](flower-forms/pentas.webp) |
| **[Stock](https://henry-luo.github.io/polyflora/#stock)**<br>Rounded petals with narrow bases | [![Stock in two neutral views and in colour](flower-forms/stock.webp)](flower-forms/stock.webp) |
| **[Poached Egg Plant](https://henry-luo.github.io/polyflora/#ptt-1548)**<br>Heart-shaped tips | [![Poached Egg Plant in two neutral views and in colour](flower-forms/ptt-1548.webp)](flower-forms/ptt-1548.webp) |
| **[Lesser periwinkle](https://henry-luo.github.io/polyflora/#lesser-periwinkle)**<br>Pinwheel with overlapping lobes | [![Lesser periwinkle in two neutral views and in colour](flower-forms/lesser-periwinkle.webp)](flower-forms/lesser-periwinkle.webp) |
| **[Impatiens](https://henry-luo.github.io/polyflora/#impatiens)**<br>Rounded face with a long rear spur | [![Impatiens in two neutral views and in colour](flower-forms/impatiens.webp)](flower-forms/impatiens.webp) |
| **[Gaura](https://henry-luo.github.io/polyflora/#gaura)**<br>Swept wings with upright filaments | [![Gaura in two neutral views and in colour](flower-forms/gaura.webp)](flower-forms/gaura.webp) |
| **[Crown anemone](https://henry-luo.github.io/polyflora/#anemone)**<br>Open bowl with a crowded centre | [![Crown anemone in two neutral views and in colour](flower-forms/anemone.webp)](flower-forms/anemone.webp) |
| **[Garden cosmos](https://henry-luo.github.io/polyflora/#cosmos)**<br>Wide, pleated saucer | [![Garden cosmos in two neutral views and in colour](flower-forms/cosmos.webp)](flower-forms/cosmos.webp) |
| **[Chinese hibiscus](https://henry-luo.github.io/polyflora/#hibiscus)**<br>Overlapping petals and a tall column | [![Chinese hibiscus in two neutral views and in colour](flower-forms/hibiscus.webp)](flower-forms/hibiscus.webp) |
| **[Love-in-a-mist](https://henry-luo.github.io/polyflora/#love-in-a-mist)**<br>Six pointed blades | [![Love-in-a-mist in two neutral views and in colour](flower-forms/love-in-a-mist.webp)](flower-forms/love-in-a-mist.webp) |
| **[Rice flower](https://henry-luo.github.io/polyflora/#rice-flower)**<br>Small cup on a long stalk | [![Rice flower in two neutral views and in colour](flower-forms/rice-flower.webp)](flower-forms/rice-flower.webp) |
| **[Italian ruscus](https://henry-luo.github.io/polyflora/#italian-ruscus)**<br>Rounded lobes around a knob | [![Italian ruscus in two neutral views and in colour](flower-forms/italian-ruscus.webp)](flower-forms/italian-ruscus.webp) |
| **[Bloodroot](https://henry-luo.github.io/polyflora/#ptt-1482)**<br>Two ranks of broad petals | [![Bloodroot in two neutral views and in colour](flower-forms/ptt-1482.webp)](flower-forms/ptt-1482.webp) |

</details>

[Back to the index](#atlas-index)

### Stars and lilies

[![Stars and lilies comparison sheet with 17 labelled forms](flower-forms/plate-stars-and-lilies.jpg)](flower-forms/plate-stars-and-lilies.jpg)

<details open>
<summary>Compare all 17 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Tuberose](https://henry-luo.github.io/polyflora/#tuberose)**<br>Double tier on a tubular base | [![Tuberose in two neutral views and in colour](flower-forms/tuberose.webp)](flower-forms/tuberose.webp) |
| **[Lily raceme](https://henry-luo.github.io/polyflora/#lily-raceme)**<br>Six-pointed lily | [![Lily raceme in two neutral views and in colour](flower-forms/lily-raceme.webp)](flower-forms/lily-raceme.webp) |
| **[Tiger lily](https://henry-luo.github.io/polyflora/#tiger-lily)**<br>Swept-back lily | [![Tiger lily in two neutral views and in colour](flower-forms/tiger-lily.webp)](flower-forms/tiger-lily.webp) |
| **[Guernsey lily](https://henry-luo.github.io/polyflora/#nerine)**<br>Six narrow ribbons and a stamen fan | [![Guernsey lily in two neutral views and in colour](flower-forms/nerine.webp)](flower-forms/nerine.webp) |
| **[Summer snowflake](https://henry-luo.github.io/polyflora/#summer-snowflake)**<br>Three flared outer blades | [![Summer snowflake in two neutral views and in colour](flower-forms/summer-snowflake.webp)](flower-forms/summer-snowflake.webp) |
| **[Common snowdrop](https://henry-luo.github.io/polyflora/#snowdrop)**<br>Three drooping blades around an inner cup | [![Common snowdrop in two neutral views and in colour](flower-forms/snowdrop.webp)](flower-forms/snowdrop.webp) |
| **[Tiger flower](https://henry-luo.github.io/polyflora/#exotic-tigridia)**<br>Three wings around a spotted bowl | [![Tiger flower in two neutral views and in colour](flower-forms/exotic-tigridia.webp)](flower-forms/exotic-tigridia.webp) |
| **[Aztec lily](https://henry-luo.github.io/polyflora/#exotic-sprekelia)**<br>Upright blade with an arched pair | [![Aztec lily in two neutral views and in colour](flower-forms/exotic-sprekelia.webp)](flower-forms/exotic-sprekelia.webp) |
| **[Pussy ears](https://henry-luo.github.io/polyflora/#exotic-calochortus)**<br>Three hairy cups over pointed tips | [![Pussy ears in two neutral views and in colour](flower-forms/exotic-calochortus.webp)](flower-forms/exotic-calochortus.webp) |
| **[Black flag](https://henry-luo.github.io/polyflora/#exotic-ferraria)**<br>Crimped star with uneven points | [![Black flag in two neutral views and in colour](flower-forms/exotic-ferraria.webp)](flower-forms/exotic-ferraria.webp) |
| **[Hairy toad lily](https://henry-luo.github.io/polyflora/#exotic-tricyrtis)**<br>Speckled star and branched crown | [![Hairy toad lily in two neutral views and in colour](flower-forms/exotic-tricyrtis.webp)](flower-forms/exotic-tricyrtis.webp) |
| **[Giant carrion flower](https://henry-luo.github.io/polyflora/#exotic-stapelia)**<br>Thick five-pointed star | [![Giant carrion flower in two neutral views and in colour](flower-forms/exotic-stapelia.webp)](flower-forms/exotic-stapelia.webp) |
| **[Prairie trillium](https://henry-luo.github.io/polyflora/#exotic-trillium)**<br>Clasped petals over swept sepals | [![Prairie trillium in two neutral views and in colour](flower-forms/exotic-trillium.webp)](flower-forms/exotic-trillium.webp) |
| **[Great White Trillium](https://henry-luo.github.io/polyflora/#ptt-298)**<br>Three broad petals with exposed sepals | [![Great White Trillium in two neutral views and in colour](flower-forms/ptt-298.webp)](flower-forms/ptt-298.webp) |
| **[Cretan Sowbread](https://henry-luo.github.io/polyflora/#ptt-329)**<br>Five upturned sails | [![Cretan Sowbread in two neutral views and in colour](flower-forms/ptt-329.webp)](flower-forms/ptt-329.webp) |
| **[Peacock flower](https://henry-luo.github.io/polyflora/#peacock-flower)**<br>Open fan with long rising stamens | [![Peacock flower in two neutral views and in colour](flower-forms/peacock-flower.webp)](flower-forms/peacock-flower.webp) |
| **[Water canna](https://henry-luo.github.io/polyflora/#exotic-canna)**<br>Asymmetric staminode fan | [![Water canna in two neutral views and in colour](flower-forms/exotic-canna.webp)](flower-forms/exotic-canna.webp) |

</details>

[Back to the index](#atlas-index)

### Cups and rosettes

[![Cups and rosettes comparison sheet with 24 labelled forms](flower-forms/plate-cups-and-rosettes.jpg)](flower-forms/plate-cups-and-rosettes.jpg)

<details open>
<summary>Compare all 24 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[California poppy](https://henry-luo.github.io/polyflora/#california-poppy)**<br>Deep cup with a pollen brush | [![California poppy in two neutral views and in colour](flower-forms/california-poppy.webp)](flower-forms/california-poppy.webp) |
| **[Southern magnolia](https://henry-luo.github.io/polyflora/#southern-magnolia)**<br>Spiral cup with a pollen brush | [![Southern magnolia in two neutral views and in colour](flower-forms/southern-magnolia.webp)](flower-forms/southern-magnolia.webp) |
| **[Spring crocus](https://henry-luo.github.io/polyflora/#crocus)**<br>Upright goblet | [![Spring crocus in two neutral views and in colour](flower-forms/crocus.webp)](flower-forms/crocus.webp) |
| **[Queen of Night tulip](https://henry-luo.github.io/polyflora/#tulip-queen-of-night)**<br>Smooth open cup | [![Queen of Night tulip in two neutral views and in colour](flower-forms/tulip-queen-of-night.webp)](flower-forms/tulip-queen-of-night.webp) |
| **[World Peace tulip](https://henry-luo.github.io/polyflora/#tulip-world-peace)**<br>Alternating high points | [![World Peace tulip in two neutral views and in colour](flower-forms/tulip-world-peace.webp)](flower-forms/tulip-world-peace.webp) |
| **[La Courtine tulip](https://henry-luo.github.io/polyflora/#tulip-la-courtine)**<br>Incurved globe | [![La Courtine tulip in two neutral views and in colour](flower-forms/tulip-la-courtine.webp)](flower-forms/tulip-la-courtine.webp) |
| **[Aladdin tulip](https://henry-luo.github.io/polyflora/#tulip-aladdin)**<br>Tall, outward curling points | [![Aladdin tulip in two neutral views and in colour](flower-forms/tulip-aladdin.webp)](flower-forms/tulip-aladdin.webp) |
| **[Canasta tulip](https://henry-luo.github.io/polyflora/#tulip-canasta)**<br>Fine fringe on a rounded cup | [![Canasta tulip in two neutral views and in colour](flower-forms/tulip-canasta.webp)](flower-forms/tulip-canasta.webp) |
| **[Spring Green tulip](https://henry-luo.github.io/polyflora/#tulip-spring-green)**<br>Folded blades with a split rim | [![Spring Green tulip in two neutral views and in colour](flower-forms/tulip-spring-green.webp)](flower-forms/tulip-spring-green.webp) |
| **[Estella Rijnveld tulip](https://henry-luo.github.io/polyflora/#tulip-estella-rijnveld)**<br>Ruffled parrot petals | [![Estella Rijnveld tulip in two neutral views and in colour](flower-forms/tulip-estella-rijnveld.webp)](flower-forms/tulip-estella-rijnveld.webp) |
| **[Queensland tulip](https://henry-luo.github.io/polyflora/#tulip-queensland)**<br>Double bowl with serrated rims | [![Queensland tulip in two neutral views and in colour](flower-forms/tulip-queensland.webp)](flower-forms/tulip-queensland.webp) |
| **[Angelique tulip](https://henry-luo.github.io/polyflora/#tulip-angelique)**<br>Layers of round petals | [![Angelique tulip in two neutral views and in colour](flower-forms/tulip-angelique.webp)](flower-forms/tulip-angelique.webp) |
| **[Ice Cream tulip](https://henry-luo.github.io/polyflora/#tulip-ice-cream)**<br>Raised dome in an outer cup | [![Ice Cream tulip in two neutral views and in colour](flower-forms/tulip-ice-cream.webp)](flower-forms/tulip-ice-cream.webp) |
| **[Garden rose](https://henry-luo.github.io/polyflora/#rose)**<br>Spiral rose | [![Garden rose in two neutral views and in colour](flower-forms/rose.webp)](flower-forms/rose.webp) |
| **[Persian buttercup](https://henry-luo.github.io/polyflora/#ranunculus)**<br>Packed concentric petals | [![Persian buttercup in two neutral views and in colour](flower-forms/ranunculus.webp)](flower-forms/ranunculus.webp) |
| **[Tree peony](https://henry-luo.github.io/polyflora/#peony)**<br>Ruffled layers around an open centre | [![Tree peony in two neutral views and in colour](flower-forms/peony.webp)](flower-forms/peony.webp) |
| **[Winter aconite](https://henry-luo.github.io/polyflora/#exotic-eranthis)**<br>Cup over a divided green collar | [![Winter aconite in two neutral views and in colour](flower-forms/exotic-eranthis.webp)](flower-forms/exotic-eranthis.webp) |
| **[Sacred lotus](https://henry-luo.github.io/polyflora/#sacred-lotus)**<br>Open lotus with a raised pod | [![Sacred lotus in two neutral views and in colour](flower-forms/sacred-lotus.webp)](flower-forms/sacred-lotus.webp) |
| **[Blue water lily](https://henry-luo.github.io/polyflora/#blue-water-lily)**<br>Pointed water lily | [![Blue water lily in two neutral views and in colour](flower-forms/blue-water-lily.webp)](flower-forms/blue-water-lily.webp) |
| **[Golden barrel](https://henry-luo.github.io/polyflora/#golden-barrel)**<br>Many pointed ranks around a style | [![Golden barrel in two neutral views and in colour](flower-forms/golden-barrel.webp)](flower-forms/golden-barrel.webp) |
| **[Bishop’s cap](https://henry-luo.github.io/polyflora/#bishops-cap)**<br>Two tiers of blunt cactus petals | [![Bishop’s cap in two neutral views and in colour](flower-forms/bishops-cap.webp)](flower-forms/bishops-cap.webp) |
| **[Easter lily cactus](https://henry-luo.github.io/polyflora/#easter-lily-cactus)**<br>Narrow tapering cactus petals | [![Easter lily cactus in two neutral views and in colour](flower-forms/easter-lily-cactus.webp)](flower-forms/easter-lily-cactus.webp) |
| **[Christmas cactus](https://henry-luo.github.io/polyflora/#schlumbergera-truncata)**<br>Stacked tiers on a long tube | [![Christmas cactus in two neutral views and in colour](flower-forms/schlumbergera-truncata.webp)](flower-forms/schlumbergera-truncata.webp) |
| **[Claret cup](https://henry-luo.github.io/polyflora/#claret-cup)**<br>Deep fluted cactus bowl | [![Claret cup in two neutral views and in colour](flower-forms/claret-cup.webp)](flower-forms/claret-cup.webp) |

</details>

[Back to the index](#atlas-index)

### Bells and trumpets

[![Bells and trumpets comparison sheet with 23 labelled forms](flower-forms/plate-bells-and-trumpets.jpg)](flower-forms/plate-bells-and-trumpets.jpg)

<details open>
<summary>Compare all 23 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Foxglove](https://henry-luo.github.io/polyflora/#foxglove)**<br>Sloping mouth on a long bell | [![Foxglove in two neutral views and in colour](flower-forms/foxglove.webp)](flower-forms/foxglove.webp) |
| **[Grape hyacinth](https://henry-luo.github.io/polyflora/#grape-hyacinth)**<br>Narrow mouth on an inflated urn | [![Grape hyacinth in two neutral views and in colour](flower-forms/grape-hyacinth.webp)](flower-forms/grape-hyacinth.webp) |
| **[Lily of the valley](https://henry-luo.github.io/polyflora/#lily-valley)**<br>Round bell with a star opening | [![Lily of the valley in two neutral views and in colour](flower-forms/lily-valley.webp)](flower-forms/lily-valley.webp) |
| **[English bluebell](https://henry-luo.github.io/polyflora/#bluebell)**<br>Short bell and curled lobes | [![English bluebell in two neutral views and in colour](flower-forms/bluebell.webp)](flower-forms/bluebell.webp) |
| **[Coral bells](https://henry-luo.github.io/polyflora/#coral-bells)**<br>Five lobes on a ribbed bell | [![Coral bells in two neutral views and in colour](flower-forms/coral-bells.webp)](flower-forms/coral-bells.webp) |
| **[English lavender](https://henry-luo.github.io/polyflora/#lavender)**<br>Five points above an open tube | [![English lavender in two neutral views and in colour](flower-forms/lavender.webp)](flower-forms/lavender.webp) |
| **[Scarlet sage](https://henry-luo.github.io/polyflora/#red-sage)**<br>Narrow trumpet with an oval mouth | [![Scarlet sage in two neutral views and in colour](flower-forms/red-sage.webp)](flower-forms/red-sage.webp) |
| **[Morning glory](https://henry-luo.github.io/polyflora/#morning-glory)**<br>Narrow tube opening into a funnel | [![Morning glory in two neutral views and in colour](flower-forms/morning-glory.webp)](flower-forms/morning-glory.webp) |
| **[Angel's trumpet](https://henry-luo.github.io/polyflora/#angel-trumpet)**<br>Pleated trumpet with five points | [![Angel's trumpet in two neutral views and in colour](flower-forms/angel-trumpet.webp)](flower-forms/angel-trumpet.webp) |
| **[Statice](https://henry-luo.github.io/polyflora/#statice)**<br>Papery rim around a small flower | [![Statice in two neutral views and in colour](flower-forms/statice.webp)](flower-forms/statice.webp) |
| **[Flowering tobacco](https://henry-luo.github.io/polyflora/#flowering-tobacco)**<br>Star lip on a long throat | [![Flowering tobacco in two neutral views and in colour](flower-forms/flowering-tobacco.webp)](flower-forms/flowering-tobacco.webp) |
| **[Mistletoe Cactus](https://henry-luo.github.io/polyflora/#rhipsalis-baccifera)**<br>Folded funnel with an exposed knob | [![Mistletoe Cactus in two neutral views and in colour](flower-forms/rhipsalis-baccifera.webp)](flower-forms/rhipsalis-baccifera.webp) |
| **[Wild daffodil](https://henry-luo.github.io/polyflora/#daffodil)**<br>Trumpet inside a petal ring | [![Wild daffodil in two neutral views and in colour](flower-forms/daffodil.webp)](flower-forms/daffodil.webp) |
| **[Sea daffodil](https://henry-luo.github.io/polyflora/#exotic-pancratium)**<br>Toothed membrane crown | [![Sea daffodil in two neutral views and in colour](flower-forms/exotic-pancratium.webp)](flower-forms/exotic-pancratium.webp) |
| **[Hoop petticoat daffodil](https://henry-luo.github.io/polyflora/#exotic-narcissus)**<br>Hoop petticoat with short spurs | [![Hoop petticoat daffodil in two neutral views and in colour](flower-forms/exotic-narcissus.webp)](flower-forms/exotic-narcissus.webp) |
| **[Mexican snowball](https://henry-luo.github.io/polyflora/#snowball)**<br>Upright blades around a tall core | [![Mexican snowball in two neutral views and in colour](flower-forms/snowball.webp)](flower-forms/snowball.webp) |
| **[Elephant’s Foot Plant](https://henry-luo.github.io/polyflora/#elephants-foot-plant)**<br>Bulbous tube and flat pinwheel | [![Elephant’s Foot Plant in two neutral views and in colour](flower-forms/elephants-foot-plant.webp)](flower-forms/elephants-foot-plant.webp) |
| **[Pachypodium horombense](https://henry-luo.github.io/polyflora/#pachypodium-horombense)**<br>Short fan on an inflated tube | [![Pachypodium horombense in two neutral views and in colour](flower-forms/pachypodium-horombense.webp)](flower-forms/pachypodium-horombense.webp) |
| **[Malagasy Tree Aloe](https://henry-luo.github.io/polyflora/#malagasy-tree-aloe)**<br>Tapering, hooked tube | [![Malagasy Tree Aloe in two neutral views and in colour](flower-forms/malagasy-tree-aloe.webp)](flower-forms/malagasy-tree-aloe.webp) |
| **[White Flowered Aloe](https://henry-luo.github.io/polyflora/#white-flowered-aloe)**<br>Split tubular tip | [![White Flowered Aloe in two neutral views and in colour](flower-forms/white-flowered-aloe.webp)](flower-forms/white-flowered-aloe.webp) |
| **[Lavender Scallops](https://henry-luo.github.io/polyflora/#lavender-scallops)**<br>Narrow waist and flared mouth | [![Lavender Scallops in two neutral views and in colour](flower-forms/lavender-scallops.webp)](flower-forms/lavender-scallops.webp) |
| **[Chilean bellflower](https://henry-luo.github.io/polyflora/#exotic-lapageria)**<br>Hanging bell with six overlapping seams | [![Chilean bellflower in two neutral views and in colour](flower-forms/exotic-lapageria.webp)](flower-forms/exotic-lapageria.webp) |
| **[Solitary clematis](https://henry-luo.github.io/polyflora/#exotic-clematis)**<br>Twisted, open bell | [![Solitary clematis in two neutral views and in colour](flower-forms/exotic-clematis.webp)](flower-forms/exotic-clematis.webp) |

</details>

[Back to the index](#atlas-index)

### Hoods and pouches

[![Hoods and pouches comparison sheet with 16 labelled forms](flower-forms/plate-hoods-and-pouches.jpg)](flower-forms/plate-hoods-and-pouches.jpg)

<details open>
<summary>Compare all 16 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Turkish sage](https://henry-luo.github.io/polyflora/#turkish-sage)**<br>Hood over a narrow lip | [![Turkish sage in two neutral views and in colour](flower-forms/turkish-sage.webp)](flower-forms/turkish-sage.webp) |
| **[Snapdragon](https://henry-luo.github.io/polyflora/#snapdragon)**<br>Upper hood and curved landing lip | [![Snapdragon in two neutral views and in colour](flower-forms/snapdragon.webp)](flower-forms/snapdragon.webp) |
| **[Lobelia](https://henry-luo.github.io/polyflora/#lobelia)**<br>Split upper and lower fans | [![Lobelia in two neutral views and in colour](flower-forms/lobelia.webp)](flower-forms/lobelia.webp) |
| **[Sweet pea](https://henry-luo.github.io/polyflora/#sweet-pea)**<br>Folded keel under a broad banner | [![Sweet pea in two neutral views and in colour](flower-forms/sweet-pea.webp)](flower-forms/sweet-pea.webp) |
| **[Bleeding heart](https://henry-luo.github.io/polyflora/#bleeding-heart)**<br>Paired lobes and a central drop | [![Bleeding heart in two neutral views and in colour](flower-forms/bleeding-heart.webp)](flower-forms/bleeding-heart.webp) |
| **[Alpine bleeding heart](https://henry-luo.github.io/polyflora/#exotic-dicentra)**<br>Twin arches and curled lips | [![Alpine bleeding heart in two neutral views and in colour](flower-forms/exotic-dicentra.webp)](flower-forms/exotic-dicentra.webp) |
| **[Darwin’s slipper](https://henry-luo.github.io/polyflora/#exotic-calceolaria)**<br>Inflated slipper and projecting shelf | [![Darwin’s slipper in two neutral views and in colour](flower-forms/exotic-calceolaria.webp)](flower-forms/exotic-calceolaria.webp) |
| **[Monstera](https://henry-luo.github.io/polyflora/#monstera)**<br>Short oval spadix | [![Monstera in two neutral views and in colour](flower-forms/monstera.webp)](flower-forms/monstera.webp) |
| **[Japanese cobra lily](https://henry-luo.github.io/polyflora/#exotic-arisaema)**<br>Ball under a curved hood | [![Japanese cobra lily in two neutral views and in colour](flower-forms/exotic-arisaema.webp)](flower-forms/exotic-arisaema.webp) |
| **[Calla lily](https://henry-luo.github.io/polyflora/#calla)**<br>Rolled spathe and short spike | [![Calla lily in two neutral views and in colour](flower-forms/calla.webp)](flower-forms/calla.webp) |
| **[Pink calla](https://henry-luo.github.io/polyflora/#exotic-zantedeschia)**<br>Broad pleated spathe | [![Pink calla in two neutral views and in colour](flower-forms/exotic-zantedeschia.webp)](flower-forms/exotic-zantedeschia.webp) |
| **[Flamingo flower](https://henry-luo.github.io/polyflora/#anthurium)**<br>Heart-shaped spathe and projecting spike | [![Flamingo flower in two neutral views and in colour](flower-forms/anthurium.webp)](flower-forms/anthurium.webp) |
| **[Titan arum](https://henry-luo.github.io/polyflora/#exotic-amorphophallus)**<br>Fluted skirt and towering spike | [![Titan arum in two neutral views and in colour](flower-forms/exotic-amorphophallus.webp)](flower-forms/exotic-amorphophallus.webp) |
| **[Giant Dutchman’s pipe](https://henry-luo.github.io/polyflora/#exotic-aristolochia)**<br>Heart with a sunken throat | [![Giant Dutchman’s pipe in two neutral views and in colour](flower-forms/exotic-aristolochia.webp)](flower-forms/exotic-aristolochia.webp) |
| **[Parachute plant](https://henry-luo.github.io/polyflora/#exotic-ceropegia)**<br>Five windows under a canopy | [![Parachute plant in two neutral views and in colour](flower-forms/exotic-ceropegia.webp)](flower-forms/exotic-ceropegia.webp) |
| **[Purple pitcher plant](https://henry-luo.github.io/polyflora/#exotic-sarracenia)**<br>Pendant lobes around a parasol | [![Purple pitcher plant in two neutral views and in colour](flower-forms/exotic-sarracenia.webp)](flower-forms/exotic-sarracenia.webp) |

</details>

[Back to the index](#atlas-index)

### Spurs and wings

[![Spurs and wings comparison sheet with 14 labelled forms](flower-forms/plate-spurs-and-wings.jpg)](flower-forms/plate-spurs-and-wings.jpg)

<details open>
<summary>Compare all 14 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Bearded iris](https://henry-luo.github.io/polyflora/#iris)**<br>Three spreading falls | [![Bearded iris in two neutral views and in colour](flower-forms/iris.webp)](flower-forms/iris.webp) |
| **[Japanese water iris](https://henry-luo.github.io/polyflora/#exotic-iris)**<br>Ruffled falls with raised crests | [![Japanese water iris in two neutral views and in colour](flower-forms/exotic-iris.webp)](flower-forms/exotic-iris.webp) |
| **[Pansy](https://henry-luo.github.io/polyflora/#pansy)**<br>Pansy with overlapping flags | [![Pansy in two neutral views and in colour](flower-forms/pansy.webp)](flower-forms/pansy.webp) |
| **[White butterfly ginger](https://henry-luo.github.io/polyflora/#butterfly-ginger)**<br>Broad wings around a narrow centre | [![White butterfly ginger in two neutral views and in colour](flower-forms/butterfly-ginger.webp)](flower-forms/butterfly-ginger.webp) |
| **[Alpine delphinium](https://henry-luo.github.io/polyflora/#delphinium)**<br>Spur behind a broad flower | [![Alpine delphinium in two neutral views and in colour](flower-forms/delphinium.webp)](flower-forms/delphinium.webp) |
| **[Golden columbine](https://henry-luo.github.io/polyflora/#exotic-aquilegia)**<br>Five long, straight spurs | [![Golden columbine in two neutral views and in colour](flower-forms/exotic-aquilegia.webp)](flower-forms/exotic-aquilegia.webp) |
| **[Large-flowered barrenwort](https://henry-luo.github.io/polyflora/#exotic-epimedium)**<br>Crossed spurs and hoods | [![Large-flowered barrenwort in two neutral views and in colour](flower-forms/exotic-epimedium.webp)](flower-forms/exotic-epimedium.webp) |
| **[Chilean flame creeper](https://henry-luo.github.io/polyflora/#exotic-tropaeolum)**<br>Spur behind a ringed mouth | [![Chilean flame creeper in two neutral views and in colour](flower-forms/exotic-tropaeolum.webp)](flower-forms/exotic-tropaeolum.webp) |
| **[Congo cockatoo](https://henry-luo.github.io/polyflora/#exotic-impatiens)**<br>Deeply hooked spur | [![Congo cockatoo in two neutral views and in colour](flower-forms/exotic-impatiens.webp)](flower-forms/exotic-impatiens.webp) |
| **[Kākābeak](https://henry-luo.github.io/polyflora/#exotic-clianthus)**<br>Hanging sickle-shaped keel | [![Kākābeak in two neutral views and in colour](flower-forms/exotic-clianthus.webp)](flower-forms/exotic-clianthus.webp) |
| **[Parrot’s beak](https://henry-luo.github.io/polyflora/#exotic-lotus)**<br>Upright beak flanked by two fins | [![Parrot’s beak in two neutral views and in colour](flower-forms/exotic-lotus.webp)](flower-forms/exotic-lotus.webp) |
| **[Rabbit-ear bladderwort](https://henry-luo.github.io/polyflora/#exotic-utricularia)**<br>Two ears and a trailing spur | [![Rabbit-ear bladderwort in two neutral views and in colour](flower-forms/exotic-utricularia.webp)](flower-forms/exotic-utricularia.webp) |
| **[Butterfly flower](https://henry-luo.github.io/polyflora/#exotic-schizanthus)**<br>Split wings and folded lip | [![Butterfly flower in two neutral views and in colour](flower-forms/exotic-schizanthus.webp)](flower-forms/exotic-schizanthus.webp) |
| **[Prairie shooting star](https://henry-luo.github.io/polyflora/#exotic-primula)**<br>Swept-back petals and projecting cone | [![Prairie shooting star in two neutral views and in colour](flower-forms/exotic-primula.webp)](flower-forms/exotic-primula.webp) |

</details>

[Back to the index](#atlas-index)

### Fringes and filaments

[![Fringes and filaments comparison sheet with 15 labelled forms](flower-forms/plate-fringes-and-filaments.jpg)](flower-forms/plate-fringes-and-filaments.jpg)

<details open>
<summary>Compare all 15 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Ragged-Robin](https://henry-luo.github.io/polyflora/#ptt-1547)**<br>Deeply forked ribbons | [![Ragged-Robin in two neutral views and in colour](flower-forms/ptt-1547.webp)](flower-forms/ptt-1547.webp) |
| **[Red Campion](https://henry-luo.github.io/polyflora/#ptt-1553)**<br>Split blades on a narrow neck | [![Red Campion in two neutral views and in colour](flower-forms/ptt-1553.webp)](flower-forms/ptt-1553.webp) |
| **[Fringed pink](https://henry-luo.github.io/polyflora/#exotic-dianthus)**<br>Thread-divided fans | [![Fringed pink in two neutral views and in colour](flower-forms/exotic-dianthus.webp)](flower-forms/exotic-dianthus.webp) |
| **[Starry campion](https://henry-luo.github.io/polyflora/#exotic-silene)**<br>Five toothed combs | [![Starry campion in two neutral views and in colour](flower-forms/exotic-silene.webp)](flower-forms/exotic-silene.webp) |
| **[Marsh grass of Parnassus](https://henry-luo.github.io/polyflora/#exotic-parnassia)**<br>Veined fans with projecting brushes | [![Marsh grass of Parnassus in two neutral views and in colour](flower-forms/exotic-parnassia.webp)](flower-forms/exotic-parnassia.webp) |
| **[Greater fringed gentian](https://henry-luo.github.io/polyflora/#exotic-gentianopsis)**<br>Fringe along four twisted panels | [![Greater fringed gentian in two neutral views and in colour](flower-forms/exotic-gentianopsis.webp)](flower-forms/exotic-gentianopsis.webp) |
| **[Water snowflake](https://henry-luo.github.io/polyflora/#exotic-nymphoides)**<br>Five feathered blades | [![Water snowflake in two neutral views and in colour](flower-forms/exotic-nymphoides.webp)](flower-forms/exotic-nymphoides.webp) |
| **[Flame lily](https://henry-luo.github.io/polyflora/#exotic-gloriosa)**<br>Flame-shaped blades and spreading anthers | [![Flame lily in two neutral views and in colour](flower-forms/exotic-gloriosa.webp)](flower-forms/exotic-gloriosa.webp) |
| **[Giant granadilla](https://henry-luo.github.io/polyflora/#exotic-passiflora)**<br>Banded filament corona | [![Giant granadilla in two neutral views and in colour](flower-forms/exotic-passiflora.webp)](flower-forms/exotic-passiflora.webp) |
| **[Black bat flower](https://henry-luo.github.io/polyflora/#exotic-tacca)**<br>Paired wings and whiskers | [![Black bat flower in two neutral views and in colour](flower-forms/exotic-tacca.webp)](flower-forms/exotic-tacca.webp) |
| **[Fringed hibiscus](https://henry-luo.github.io/polyflora/#exotic-hibiscus)**<br>Divided chandelier and trailing column | [![Fringed hibiscus in two neutral views and in colour](flower-forms/exotic-hibiscus.webp)](flower-forms/exotic-hibiscus.webp) |
| **[Hardy fuchsia](https://henry-luo.github.io/polyflora/#fuchsia)**<br>Extended tassel between swept blades | [![Hardy fuchsia in two neutral views and in colour](flower-forms/fuchsia.webp)](flower-forms/fuchsia.webp) |
| **[Persian silk tree](https://henry-luo.github.io/polyflora/#silk-tree)**<br>Radiating stamen tuft | [![Persian silk tree in two neutral views and in colour](flower-forms/silk-tree.webp)](flower-forms/silk-tree.webp) |
| **[Bee balm](https://henry-luo.github.io/polyflora/#bee-balm)**<br>Trumpet-tipped spokes | [![Bee balm in two neutral views and in colour](flower-forms/bee-balm.webp)](flower-forms/bee-balm.webp) |
| **[Seeded eucalyptus](https://henry-luo.github.io/polyflora/#seeded-eucalyptus)**<br>Upright rays on a swollen base | [![Seeded eucalyptus in two neutral views and in colour](flower-forms/seeded-eucalyptus.webp)](flower-forms/seeded-eucalyptus.webp) |

</details>

[Back to the index](#atlas-index)

### Rays and discs

[![Rays and discs comparison sheet with 20 labelled forms](flower-forms/plate-rays-and-discs.jpg)](flower-forms/plate-rays-and-discs.jpg)

<details open>
<summary>Compare all 20 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Sunflower](https://henry-luo.github.io/polyflora/#sunflower)**<br>Broad disc with pointed rays | [![Sunflower in two neutral views and in colour](flower-forms/sunflower.webp)](flower-forms/sunflower.webp) |
| **[Common daisy](https://henry-luo.github.io/polyflora/#daisy)**<br>Overlapping rounded rays | [![Common daisy in two neutral views and in colour](flower-forms/daisy.webp)](flower-forms/daisy.webp) |
| **[Zinnia](https://henry-luo.github.io/polyflora/#zinnia)**<br>Stacked rays with broad ends | [![Zinnia in two neutral views and in colour](flower-forms/zinnia.webp)](flower-forms/zinnia.webp) |
| **[Purple coneflower](https://henry-luo.github.io/polyflora/#coneflower)**<br>Reflexed narrow rays on a raised disc | [![Purple coneflower in two neutral views and in colour](flower-forms/coneflower.webp)](flower-forms/coneflower.webp) |
| **[Giant coneflower](https://henry-luo.github.io/polyflora/#rudbeckia-maxima)**<br>Drooping rays on a spiny cone | [![Giant coneflower in two neutral views and in colour](flower-forms/rudbeckia-maxima.webp)](flower-forms/rudbeckia-maxima.webp) |
| **[Mexican hat](https://henry-luo.github.io/polyflora/#ratibida-columnifera)**<br>Tall cylinder above a drooping skirt | [![Mexican hat in two neutral views and in colour](flower-forms/ratibida-columnifera.webp)](flower-forms/ratibida-columnifera.webp) |
| **[Lanceleaf tickseed](https://henry-luo.github.io/polyflora/#tickseed)**<br>Wide rays with flat ends | [![Lanceleaf tickseed in two neutral views and in colour](flower-forms/tickseed.webp)](flower-forms/tickseed.webp) |
| **[Western sunflower](https://henry-luo.github.io/polyflora/#helianthus-occidentalis)**<br>Separated pointed rays | [![Western sunflower in two neutral views and in colour](flower-forms/helianthus-occidentalis.webp)](flower-forms/helianthus-occidentalis.webp) |
| **[Mouse-ear tickseed](https://henry-luo.github.io/polyflora/#coreopsis-auriculata)**<br>Deeply split ray tips | [![Mouse-ear tickseed in two neutral views and in colour](flower-forms/coreopsis-auriculata.webp)](flower-forms/coreopsis-auriculata.webp) |
| **[Green and gold](https://henry-luo.github.io/polyflora/#chrysogonum-virginianum)**<br>Five broad fans around a small disc | [![Green and gold in two neutral views and in colour](flower-forms/chrysogonum-virginianum.webp)](flower-forms/chrysogonum-virginianum.webp) |
| **[Signet marigold](https://henry-luo.github.io/polyflora/#tagetes-tenuifolia)**<br>Frilled rays with scalloped ends | [![Signet marigold in two neutral views and in colour](flower-forms/tagetes-tenuifolia.webp)](flower-forms/tagetes-tenuifolia.webp) |
| **[New England aster](https://henry-luo.github.io/polyflora/#symphyotrichum-novae-angliae)**<br>Dense ring of threadlike rays | [![New England aster in two neutral views and in colour](flower-forms/symphyotrichum-novae-angliae.webp)](flower-forms/symphyotrichum-novae-angliae.webp) |
| **[German chamomile](https://henry-luo.github.io/polyflora/#matricaria-chamomilla)**<br>Rounded disc with a short fringe | [![German chamomile in two neutral views and in colour](flower-forms/matricaria-chamomilla.webp)](flower-forms/matricaria-chamomilla.webp) |
| **[Singapore daisy](https://henry-luo.github.io/polyflora/#singapore-daisy)**<br>Two tiers of broad rays | [![Singapore daisy in two neutral views and in colour](flower-forms/singapore-daisy.webp)](flower-forms/singapore-daisy.webp) |
| **[Chicory](https://henry-luo.github.io/polyflora/#ptt-1550)**<br>Flat ring of toothed straps | [![Chicory in two neutral views and in colour](flower-forms/ptt-1550.webp)](flower-forms/ptt-1550.webp) |
| **[Rough Hawkbit](https://henry-luo.github.io/polyflora/#ptt-1592)**<br>Dense brush of split straps | [![Rough Hawkbit in two neutral views and in colour](flower-forms/ptt-1592.webp)](flower-forms/ptt-1592.webp) |
| **[Spotted Joe Pye Weed](https://henry-luo.github.io/polyflora/#ptt-1449)**<br>Crown of tubular florets | [![Spotted Joe Pye Weed in two neutral views and in colour](flower-forms/ptt-1449.webp)](flower-forms/ptt-1449.webp) |
| **[Western coneflower](https://henry-luo.github.io/polyflora/#exotic-rudbeckia)**<br>Bare cone with a green collar | [![Western coneflower in two neutral views and in colour](flower-forms/exotic-rudbeckia.webp)](flower-forms/exotic-rudbeckia.webp) |
| **[Mountain cornflower](https://henry-luo.github.io/polyflora/#exotic-centaurea)**<br>Forked tubular rays | [![Mountain cornflower in two neutral views and in colour](flower-forms/exotic-centaurea.webp)](flower-forms/exotic-centaurea.webp) |
| **[Stemless carline thistle](https://henry-luo.github.io/polyflora/#exotic-carlina)**<br>Fine, papery scales | [![Stemless carline thistle in two neutral views and in colour](flower-forms/exotic-carlina.webp)](flower-forms/exotic-carlina.webp) |

</details>

[Back to the index](#atlas-index)

### Doubles and quills

[![Doubles and quills comparison sheet with 24 labelled forms](flower-forms/plate-doubles-and-quills.jpg)](flower-forms/plate-doubles-and-quills.jpg)

<details open>
<summary>Compare all 24 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum)**<br>Cushion of pointed tips | [![Chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum.webp)](flower-forms/chrysanthemum.webp) |
| **[Dahlia](https://henry-luo.github.io/polyflora/#dahlia)**<br>Tightly layered points | [![Dahlia in two neutral views and in colour](flower-forms/dahlia.webp)](flower-forms/dahlia.webp) |
| **[Pincushion flower](https://henry-luo.github.io/polyflora/#scabiosa)**<br>Raised pincushion over a skirt | [![Pincushion flower in two neutral views and in colour](flower-forms/scabiosa.webp)](flower-forms/scabiosa.webp) |
| **[Derek Bircumshaw chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-derek-bircumshaw)**<br>Closed ball of overlapping petals | [![Derek Bircumshaw chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-derek-bircumshaw.webp)](flower-forms/chrysanthemum-derek-bircumshaw.webp) |
| **[George Couchman chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-george-couchman)**<br>Twisted, loosely curled rosette | [![George Couchman chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-george-couchman.webp)](flower-forms/chrysanthemum-george-couchman.webp) |
| **[Hagoromo chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-hagoromo)**<br>Drooping ball of round tips | [![Hagoromo chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-hagoromo.webp)](flower-forms/chrysanthemum-hagoromo.webp) |
| **[Allyson Peace chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-allyson-peace)**<br>Tightly rolled ribbon tips | [![Allyson Peace chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-allyson-peace.webp)](flower-forms/chrysanthemum-allyson-peace.webp) |
| **[Doreen Statham chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-doreen-statham)**<br>Raised cup with a curled rim | [![Doreen Statham chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-doreen-statham.webp)](flower-forms/chrysanthemum-doreen-statham.webp) |
| **[Annie Girl chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-annie-girl)**<br>Raised centre and two rows of rays | [![Annie Girl chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-annie-girl.webp)](flower-forms/chrysanthemum-annie-girl.webp) |
| **[Lavender Pixie chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-lavender-pixie)**<br>Incurved scales with hooked tips | [![Lavender Pixie chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-lavender-pixie.webp)](flower-forms/chrysanthemum-lavender-pixie.webp) |
| **[Domingo chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-domingo)**<br>Broad, downturned ribbons | [![Domingo chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-domingo.webp)](flower-forms/chrysanthemum-domingo.webp) |
| **[Fantasy chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-fantasy)**<br>Narrow spokes with forked tips | [![Fantasy chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-fantasy.webp)](flower-forms/chrysanthemum-fantasy.webp) |
| **[Maryl chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-maryl)**<br>Long shafts ending in spoons | [![Maryl chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-maryl.webp)](flower-forms/chrysanthemum-maryl.webp) |
| **[King's Delight chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-king-s-delight)**<br>Straight fine quills | [![King's Delight chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-king-s-delight.webp)](flower-forms/chrysanthemum-king-s-delight.webp) |
| **[Lola chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-lola)**<br>Trailing, corkscrew rays | [![Lola chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-lola.webp)](flower-forms/chrysanthemum-lola.webp) |
| **[Aoi chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-aoi)**<br>Tangled and twisting quills | [![Aoi chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-aoi.webp)](flower-forms/chrysanthemum-aoi.webp) |
| **[Chesapeake chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-chesapeake)**<br>Arching filaments with curling tips | [![Chesapeake chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-chesapeake.webp)](flower-forms/chrysanthemum-chesapeake.webp) |
| **[Dusky Queen chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-dusky-queen)**<br>Folded loops over trailing strands | [![Dusky Queen chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-dusky-queen.webp)](flower-forms/chrysanthemum-dusky-queen.webp) |
| **[Saga Nishiki chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-saga-nishiki)**<br>Upright brush of narrow tubes | [![Saga Nishiki chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-saga-nishiki.webp)](flower-forms/chrysanthemum-saga-nishiki.webp) |
| **[Icicles chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-icicles)**<br>Short tubes with split ends | [![Icicles chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-icicles.webp)](flower-forms/chrysanthemum-icicles.webp) |
| **[Vesuvio chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-vesuvio)**<br>Thin hooked rays around a bare disc | [![Vesuvio chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-vesuvio.webp)](flower-forms/chrysanthemum-vesuvio.webp) |
| **[Satin Ribbon chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-satin-ribbon)**<br>Rolled ribbons cascading from a crest | [![Satin Ribbon chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-satin-ribbon.webp)](flower-forms/chrysanthemum-satin-ribbon.webp) |
| **[Saba chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-saba)**<br>Inward-facing scales on a broad dish | [![Saba chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-saba.webp)](flower-forms/chrysanthemum-saba.webp) |
| **[Whirlaway chrysanthemum](https://henry-luo.github.io/polyflora/#chrysanthemum-whirlaway)**<br>Spiral of hooked rays | [![Whirlaway chrysanthemum in two neutral views and in colour](flower-forms/chrysanthemum-whirlaway.webp)](flower-forms/chrysanthemum-whirlaway.webp) |

</details>

[Back to the index](#atlas-index)

### Bracts and brushes

[![Bracts and brushes comparison sheet with 26 labelled forms](flower-forms/plate-bracts-and-brushes.jpg)](flower-forms/plate-bracts-and-brushes.jpg)

<details open>
<summary>Compare all 26 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Bird of paradise](https://henry-luo.github.io/polyflora/#bird-of-paradise)**<br>Boat with upright blades | [![Bird of paradise in two neutral views and in colour](flower-forms/bird-of-paradise.webp)](flower-forms/bird-of-paradise.webp) |
| **[Parrot heliconia](https://henry-luo.github.io/polyflora/#parrot-flower)**<br>Pointed boat with three projecting tips | [![Parrot heliconia in two neutral views and in colour](flower-forms/parrot-flower.webp)](flower-forms/parrot-flower.webp) |
| **[Red ginger](https://henry-luo.github.io/polyflora/#red-ginger)**<br>Folded bract around an upright bud | [![Red ginger in two neutral views and in colour](flower-forms/red-ginger.webp)](flower-forms/red-ginger.webp) |
| **[Red button ginger](https://henry-luo.github.io/polyflora/#wax-ginger)**<br>Open, folded bracts around a spike | [![Red button ginger in two neutral views and in colour](flower-forms/wax-ginger.webp)](flower-forms/wax-ginger.webp) |
| **[Bougainvillea](https://henry-luo.github.io/polyflora/#bougainvillea)**<br>Three paper bracts enclosing tubes | [![Bougainvillea in two neutral views and in colour](flower-forms/bougainvillea.webp)](flower-forms/bougainvillea.webp) |
| **[Crown of Thorns](https://henry-luo.github.io/polyflora/#crown-of-thorns)**<br>Two opposed discs with a central bead | [![Crown of Thorns in two neutral views and in colour](flower-forms/crown-of-thorns.webp)](flower-forms/crown-of-thorns.webp) |
| **[Thornless Crown of Thorns](https://henry-luo.github.io/polyflora/#thornless-crown)**<br>Overlapping discs around a raised eye | [![Thornless Crown of Thorns in two neutral views and in colour](flower-forms/thornless-crown.webp)](flower-forms/thornless-crown.webp) |
| **[Edelweiss](https://henry-luo.github.io/polyflora/#ptt-151)**<br>Woolly star around a cluster | [![Edelweiss in two neutral views and in colour](flower-forms/ptt-151.webp)](flower-forms/ptt-151.webp) |
| **[Boreal Bunchberry](https://henry-luo.github.io/polyflora/#ptt-1019)**<br>Four bracts around a bead cluster | [![Boreal Bunchberry in two neutral views and in colour](flower-forms/ptt-1019.webp)](flower-forms/ptt-1019.webp) |
| **[Sea holly](https://henry-luo.github.io/polyflora/#sea-holly)**<br>Spiny collar and raised core | [![Sea holly in two neutral views and in colour](flower-forms/sea-holly.webp)](flower-forms/sea-holly.webp) |
| **[Great masterwort](https://henry-luo.github.io/polyflora/#astrantia)**<br>Narrow bracts around a button | [![Great masterwort in two neutral views and in colour](flower-forms/astrantia.webp)](flower-forms/astrantia.webp) |
| **[King protea](https://henry-luo.github.io/polyflora/#king-protea)**<br>Broad bracts around a brush | [![King protea in two neutral views and in colour](flower-forms/king-protea.webp)](flower-forms/king-protea.webp) |
| **[Oleander-leaved protea](https://henry-luo.github.io/polyflora/#exotic-protea)**<br>Tall, bearded bracts | [![Oleander-leaved protea in two neutral views and in colour](flower-forms/exotic-protea.webp)](flower-forms/exotic-protea.webp) |
| **[Brazilian candles](https://henry-luo.github.io/polyflora/#exotic-pavonia)**<br>Narrow star below a spindle | [![Brazilian candles in two neutral views and in colour](flower-forms/exotic-pavonia.webp)](flower-forms/exotic-pavonia.webp) |
| **[Pincushion protea](https://henry-luo.github.io/polyflora/#pincushion-protea)**<br>Rounded pincushion of hooked styles | [![Pincushion protea in two neutral views and in colour](flower-forms/pincushion-protea.webp)](flower-forms/pincushion-protea.webp) |
| **[Rocket pincushion](https://henry-luo.github.io/polyflora/#exotic-leucospermum)**<br>Swept-back hooks over a short core | [![Rocket pincushion in two neutral views and in colour](flower-forms/exotic-leucospermum.webp)](flower-forms/exotic-leucospermum.webp) |
| **[White paintbrush](https://henry-luo.github.io/polyflora/#exotic-haemanthus)**<br>Brush of upright anthers | [![White paintbrush in two neutral views and in colour](flower-forms/exotic-haemanthus.webp)](flower-forms/exotic-haemanthus.webp) |
| **[Blood lily](https://henry-luo.github.io/polyflora/#exotic-scadoxus)**<br>Open sphere of filaments | [![Blood lily in two neutral views and in colour](flower-forms/exotic-scadoxus.webp)](flower-forms/exotic-scadoxus.webp) |
| **[Southern globe thistle](https://henry-luo.github.io/polyflora/#exotic-echinops)**<br>Globe of tightly packed spines | [![Southern globe thistle in two neutral views and in colour](flower-forms/exotic-echinops.webp)](flower-forms/exotic-echinops.webp) |
| **[New South Wales waratah](https://henry-luo.github.io/polyflora/#exotic-telopea)**<br>Hooked florets in a pointed collar | [![New South Wales waratah in two neutral views and in colour](flower-forms/exotic-telopea.webp)](flower-forms/exotic-telopea.webp) |
| **[Scarlet banksia](https://henry-luo.github.io/polyflora/#exotic-banksia)**<br>Loops in vertical ranks | [![Scarlet banksia in two neutral views and in colour](flower-forms/exotic-banksia.webp)](flower-forms/exotic-banksia.webp) |
| **[Banksia](https://henry-luo.github.io/polyflora/#banksia)**<br>Cylinder of projecting styles | [![Banksia in two neutral views and in colour](flower-forms/banksia.webp)](flower-forms/banksia.webp) |
| **[Cockscomb](https://henry-luo.github.io/polyflora/#cockscomb)**<br>Pleated comb | [![Cockscomb in two neutral views and in colour](flower-forms/cockscomb.webp)](flower-forms/cockscomb.webp) |
| **[Plumed celosia](https://henry-luo.github.io/polyflora/#plumed-celosia)**<br>Plume of overlapping scales | [![Plumed celosia in two neutral views and in colour](flower-forms/plumed-celosia.webp)](flower-forms/plumed-celosia.webp) |
| **[Pampas grass](https://henry-luo.github.io/polyflora/#pampas-grass)**<br>Narrow, feathery plume | [![Pampas grass in two neutral views and in colour](flower-forms/pampas-grass.webp)](flower-forms/pampas-grass.webp) |
| **[Bunny tail grass](https://henry-luo.github.io/polyflora/#bunny-tail)**<br>Oval tuft | [![Bunny tail grass in two neutral views and in colour](flower-forms/bunny-tail.webp)](flower-forms/bunny-tail.webp) |

</details>

[Back to the index](#atlas-index)

### Clusters and spikes

[![Clusters and spikes comparison sheet with 24 labelled forms](flower-forms/plate-clusters-and-spikes.jpg)](flower-forms/plate-clusters-and-spikes.jpg)

<details open>
<summary>Compare all 24 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Annabelle hydrangea](https://henry-luo.github.io/polyflora/#hydrangea)**<br>Dome of broad florets | [![Annabelle hydrangea in two neutral views and in colour](flower-forms/hydrangea.webp)](flower-forms/hydrangea.webp) |
| **[Lacecap hydrangea](https://henry-luo.github.io/polyflora/#bigleaf-hydrangea)**<br>Outer florets around a dense centre | [![Lacecap hydrangea in two neutral views and in colour](flower-forms/bigleaf-hydrangea.webp)](flower-forms/bigleaf-hydrangea.webp) |
| **[Chinese narcissus](https://henry-luo.github.io/polyflora/#narcissus)**<br>Open spray of small trumpets | [![Chinese narcissus in two neutral views and in colour](flower-forms/narcissus.webp)](flower-forms/narcissus.webp) |
| **[Ornamental allium](https://henry-luo.github.io/polyflora/#allium)**<br>Globe of star flowers | [![Ornamental allium in two neutral views and in colour](flower-forms/allium.webp)](flower-forms/allium.webp) |
| **[Tumbleweed onion](https://henry-luo.github.io/polyflora/#exotic-allium)**<br>Starburst with unequal stalks | [![Tumbleweed onion in two neutral views and in colour](flower-forms/exotic-allium.webp)](flower-forms/exotic-allium.webp) |
| **[Queen Anne's lace](https://henry-luo.github.io/polyflora/#queen-annes-lace)**<br>Flat-topped branching umbel | [![Queen Anne's lace in two neutral views and in colour](flower-forms/queen-annes-lace.webp)](flower-forms/queen-annes-lace.webp) |
| **[Billy buttons](https://henry-luo.github.io/polyflora/#billy-buttons)**<br>Dense spherical button | [![Billy buttons in two neutral views and in colour](flower-forms/billy-buttons.webp)](flower-forms/billy-buttons.webp) |
| **[Globe amaranth](https://henry-luo.github.io/polyflora/#globe-amaranth)**<br>Rounded head of papery scales | [![Globe amaranth in two neutral views and in colour](flower-forms/globe-amaranth.webp)](flower-forms/globe-amaranth.webp) |
| **[Hanging amaranthus](https://henry-luo.github.io/polyflora/#hanging-amaranthus)**<br>Pendant branching tassels | [![Hanging amaranthus in two neutral views and in colour](flower-forms/hanging-amaranthus.webp)](flower-forms/hanging-amaranthus.webp) |
| **[Ornamental pineapple](https://henry-luo.github.io/polyflora/#ornamental-pineapple)**<br>Conical head below a leafy crown | [![Ornamental pineapple in two neutral views and in colour](flower-forms/ornamental-pineapple.webp)](flower-forms/ornamental-pineapple.webp) |
| **[Scarlet Bromeliad](https://henry-luo.github.io/polyflora/#guzmania-lingulata)**<br>Layered star of bracts | [![Scarlet Bromeliad in two neutral views and in colour](flower-forms/guzmania-lingulata.webp)](flower-forms/guzmania-lingulata.webp) |
| **[Silver Air Plant](https://henry-luo.github.io/polyflora/#tillandsia-xerographica)**<br>Tiered, branching spray | [![Silver Air Plant in two neutral views and in colour](flower-forms/tillandsia-xerographica.webp)](flower-forms/tillandsia-xerographica.webp) |
| **[Pink Quill](https://henry-luo.github.io/polyflora/#wallisia-cyanea)**<br>Stacked paddles with side flowers | [![Pink Quill in two neutral views and in colour](flower-forms/wallisia-cyanea.webp)](flower-forms/wallisia-cyanea.webp) |
| **[Blushing Bromeliad](https://henry-luo.github.io/polyflora/#neoregelia-carolinae)**<br>Sunken cluster in a cup | [![Blushing Bromeliad in two neutral views and in colour](flower-forms/neoregelia-carolinae.webp)](flower-forms/neoregelia-carolinae.webp) |
| **[Guzmania monostachia](https://henry-luo.github.io/polyflora/#guzmania-monostachia)**<br>Scaly spike with crowded openings | [![Guzmania monostachia in two neutral views and in colour](flower-forms/guzmania-monostachia.webp)](flower-forms/guzmania-monostachia.webp) |
| **[Tillandsia tectorum](https://henry-luo.github.io/polyflora/#tillandsia-tectorum)**<br>Tiny tubes on separate bracts | [![Tillandsia tectorum in two neutral views and in colour](flower-forms/tillandsia-tectorum.webp)](flower-forms/tillandsia-tectorum.webp) |
| **[Aechmea chantinii](https://henry-luo.github.io/polyflora/#aechmea-chantinii)**<br>Alternating bracts on an arching spike | [![Aechmea chantinii in two neutral views and in colour](flower-forms/aechmea-chantinii.webp)](flower-forms/aechmea-chantinii.webp) |
| **[Guzmania conifera](https://henry-luo.github.io/polyflora/#guzmania-conifera)**<br>Stacked circular bracts | [![Guzmania conifera in two neutral views and in colour](flower-forms/guzmania-conifera.webp)](flower-forms/guzmania-conifera.webp) |
| **[Radde’s fritillary](https://henry-luo.github.io/polyflora/#exotic-fritillaria)**<br>Ring of bells under a leaf crown | [![Radde’s fritillary in two neutral views and in colour](flower-forms/exotic-fritillaria.webp)](flower-forms/exotic-fritillaria.webp) |
| **[Tall kangaroo paw](https://henry-luo.github.io/polyflora/#exotic-anigozanthos)**<br>Branched tubes ending in claws | [![Tall kangaroo paw in two neutral views and in colour](flower-forms/exotic-anigozanthos.webp)](flower-forms/exotic-anigozanthos.webp) |
| **[Kangaroo paw](https://henry-luo.github.io/polyflora/#kangaroo-paw)**<br>Furry tube with a split tip | [![Kangaroo paw in two neutral views and in colour](flower-forms/kangaroo-paw.webp)](flower-forms/kangaroo-paw.webp) |
| **[Cape cowslip](https://henry-luo.github.io/polyflora/#exotic-lachenalia)**<br>Nodding tubes in staggered ranks | [![Cape cowslip in two neutral views and in colour](flower-forms/exotic-lachenalia.webp)](flower-forms/exotic-lachenalia.webp) |
| **[Bowden lily](https://henry-luo.github.io/polyflora/#exotic-nerine)**<br>Umbel of curling ribbons | [![Bowden lily in two neutral views and in colour](flower-forms/exotic-nerine.webp)](flower-forms/exotic-nerine.webp) |
| **[Firecracker flower](https://henry-luo.github.io/polyflora/#exotic-dichelostemma)**<br>Hanging tubes with turned-out cuffs | [![Firecracker flower in two neutral views and in colour](flower-forms/exotic-dichelostemma.webp)](flower-forms/exotic-dichelostemma.webp) |

</details>

[Back to the index](#atlas-index)

### Orchid lips and slippers

[![Orchid lips and slippers comparison sheet with 41 labelled forms](flower-forms/plate-orchid-lips-and-slippers.jpg)](flower-forms/plate-orchid-lips-and-slippers.jpg)

<details open>
<summary>Compare all 41 forms in three views</summary>

| Plant and form | Shape · Profile · Colour |
|:--|:--:|
| **[Moth orchid](https://henry-luo.github.io/polyflora/#orchid)**<br>Short lip between folded wings | [![Moth orchid in two neutral views and in colour](flower-forms/orchid.webp)](flower-forms/orchid.webp) |
| **[Dendrobium orchid](https://henry-luo.github.io/polyflora/#dendrobium)**<br>Rounded wings around a narrow lip | [![Dendrobium orchid in two neutral views and in colour](flower-forms/dendrobium.webp)](flower-forms/dendrobium.webp) |
| **[Dancing lady orchid](https://henry-luo.github.io/polyflora/#oncidium)**<br>Broad lobed apron | [![Dancing lady orchid in two neutral views and in colour](flower-forms/oncidium.webp)](flower-forms/oncidium.webp) |
| **[Mokara orchid](https://henry-luo.github.io/polyflora/#mokara)**<br>Narrow even blades and projecting column | [![Mokara orchid in two neutral views and in colour](flower-forms/mokara.webp)](flower-forms/mokara.webp) |
| **[Cattleya purpurata](https://henry-luo.github.io/polyflora/#cattleya-purpurata)**<br>Deeply crimped lip | [![Cattleya purpurata in two neutral views and in colour](flower-forms/cattleya-purpurata.webp)](flower-forms/cattleya-purpurata.webp) |
| **[Scarlet Cattleya](https://henry-luo.github.io/polyflora/#cattleya-coccinea)**<br>Broad drooping lip against flat wings | [![Scarlet Cattleya in two neutral views and in colour](flower-forms/cattleya-coccinea.webp)](flower-forms/cattleya-coccinea.webp) |
| **[Darwin’s Orchid](https://henry-luo.github.io/polyflora/#angraecum-sesquipedale)**<br>Long, arched spur behind a star | [![Darwin’s Orchid in two neutral views and in colour](flower-forms/angraecum-sesquipedale.webp)](flower-forms/angraecum-sesquipedale.webp) |
| **[Angraecum magdalenae](https://henry-luo.github.io/polyflora/#angraecum-magdalenae)**<br>Short hooked spur behind swept wings | [![Angraecum magdalenae in two neutral views and in colour](flower-forms/angraecum-magdalenae.webp)](flower-forms/angraecum-magdalenae.webp) |
| **[Aerangis citrata](https://henry-luo.github.io/polyflora/#aerangis-citrata)**<br>Looping spur and pleated apron | [![Aerangis citrata in two neutral views and in colour](flower-forms/aerangis-citrata.webp)](flower-forms/aerangis-citrata.webp) |
| **[Dracula vampira](https://henry-luo.github.io/polyflora/#dracula-vampira)**<br>Long tails on a triangular hood | [![Dracula vampira in two neutral views and in colour](flower-forms/dracula-vampira.webp)](flower-forms/dracula-vampira.webp) |
| **[Lycaste macrophylla](https://henry-luo.github.io/polyflora/#lycaste-macrophylla)**<br>Deep pocket under a canopy | [![Lycaste macrophylla in two neutral views and in colour](flower-forms/lycaste-macrophylla.webp)](flower-forms/lycaste-macrophylla.webp) |
| **[Brassia caudata](https://henry-luo.github.io/polyflora/#brassia-caudata)**<br>Long pointed blades and curled lip | [![Brassia caudata in two neutral views and in colour](flower-forms/brassia-caudata.webp)](flower-forms/brassia-caudata.webp) |
| **[Gongora quinquenervis](https://henry-luo.github.io/polyflora/#gongora-quinquenervis)**<br>Bulbous lip and horns | [![Gongora quinquenervis in two neutral views and in colour](flower-forms/gongora-quinquenervis.webp)](flower-forms/gongora-quinquenervis.webp) |
| **[Epidendrum medusae](https://henry-luo.github.io/polyflora/#epidendrum-medusae)**<br>Divided brush below a small star | [![Epidendrum medusae in two neutral views and in colour](flower-forms/epidendrum-medusae.webp)](flower-forms/epidendrum-medusae.webp) |
| **[Storyline moth orchid](https://henry-luo.github.io/polyflora/#orchid-storyline)**<br>Broad scalloped fan | [![Storyline moth orchid in two neutral views and in colour](flower-forms/orchid-storyline.webp)](flower-forms/orchid-storyline.webp) |
| **[Talking Drum moth orchid](https://henry-luo.github.io/polyflora/#orchid-talking-drum)**<br>Three folded lips | [![Talking Drum moth orchid in two neutral views and in colour](flower-forms/orchid-talking-drum.webp)](flower-forms/orchid-talking-drum.webp) |
| **[Speechless Elegance moth orchid](https://henry-luo.github.io/polyflora/#orchid-speechless-elegance)**<br>Open, pointed wings | [![Speechless Elegance moth orchid in two neutral views and in colour](flower-forms/orchid-speechless-elegance.webp)](flower-forms/orchid-speechless-elegance.webp) |
| **[Soundtrack moth orchid](https://henry-luo.github.io/polyflora/#orchid-soundtrack)**<br>Upright crest between two wings | [![Soundtrack moth orchid in two neutral views and in colour](flower-forms/orchid-soundtrack.webp)](flower-forms/orchid-soundtrack.webp) |
| **[Heroes moth orchid](https://henry-luo.github.io/polyflora/#orchid-heroes)**<br>Five long, evenly spaced blades | [![Heroes moth orchid in two neutral views and in colour](flower-forms/orchid-heroes.webp)](flower-forms/orchid-heroes.webp) |
| **[Snazzy moth orchid](https://henry-luo.github.io/polyflora/#orchid-snazzy)**<br>Star with curling ends | [![Snazzy moth orchid in two neutral views and in colour](flower-forms/orchid-snazzy.webp)](flower-forms/orchid-snazzy.webp) |
| **[Afterglow moth orchid](https://henry-luo.github.io/polyflora/#orchid-afterglow)**<br>Folded, overlapping ruffles | [![Afterglow moth orchid in two neutral views and in colour](flower-forms/orchid-afterglow.webp)](flower-forms/orchid-afterglow.webp) |
| **[Black Stripes moth orchid](https://henry-luo.github.io/polyflora/#orchid-black-stripes)**<br>Split upper fan over rounded lobes | [![Black Stripes moth orchid in two neutral views and in colour](flower-forms/orchid-black-stripes.webp)](flower-forms/orchid-black-stripes.webp) |
| **[Rothschild’s slipper orchid](https://henry-luo.github.io/polyflora/#orchid-rothschildianum)**<br>Long, level side petals over a pouch | [![Rothschild’s slipper orchid in two neutral views and in colour](flower-forms/orchid-rothschildianum.webp)](flower-forms/orchid-rothschildianum.webp) |
| **[Sander’s slipper orchid](https://henry-luo.github.io/polyflora/#orchid-sanderianum)**<br>Trailing side ribbons | [![Sander’s slipper orchid in two neutral views and in colour](flower-forms/orchid-sanderianum.webp)](flower-forms/orchid-sanderianum.webp) |
| **[Fairrie’s slipper orchid](https://henry-luo.github.io/polyflora/#orchid-fairrieanum)**<br>Hood with twisted side petals | [![Fairrie’s slipper orchid in two neutral views and in colour](flower-forms/orchid-fairrieanum.webp)](flower-forms/orchid-fairrieanum.webp) |
| **[Showy lady’s slipper](https://henry-luo.github.io/polyflora/#orchid-reginae)**<br>Rounded slipper under a narrow arch | [![Showy lady’s slipper in two neutral views and in colour](flower-forms/orchid-reginae.webp)](flower-forms/orchid-reginae.webp) |
| **[Butterfly orchid](https://henry-luo.github.io/polyflora/#orchid-papilio)**<br>Three tall filaments above a skirt | [![Butterfly orchid in two neutral views and in colour](flower-forms/orchid-papilio.webp)](flower-forms/orchid-papilio.webp) |
| **[Antelope orchid](https://henry-luo.github.io/polyflora/#orchid-antennatum)**<br>Two twisting horns | [![Antelope orchid in two neutral views and in colour](flower-forms/orchid-antennatum.webp)](flower-forms/orchid-antennatum.webp) |
| **[Spectacular dendrobium](https://henry-luo.github.io/polyflora/#orchid-spectabile)**<br>Frilled wings on curled stalks | [![Spectacular dendrobium in two neutral views and in colour](flower-forms/orchid-spectabile.webp)](flower-forms/orchid-spectabile.webp) |
| **[White egret orchid](https://henry-luo.github.io/polyflora/#orchid-radiata)**<br>Feathered, outstretched wings | [![White egret orchid in two neutral views and in colour](flower-forms/orchid-radiata.webp)](flower-forms/orchid-radiata.webp) |
| **[Medusa orchid](https://henry-luo.github.io/polyflora/#orchid-medusa)**<br>Hanging sprays of fine filaments | [![Medusa orchid in two neutral views and in colour](flower-forms/orchid-medusa.webp)](flower-forms/orchid-medusa.webp) |
| **[Susanna’s orchid](https://henry-luo.github.io/polyflora/#orchid-susannae)**<br>Deeply fringed lower fan | [![Susanna’s orchid in two neutral views and in colour](flower-forms/orchid-susannae.webp)](flower-forms/orchid-susannae.webp) |
| **[Flying duck orchid](https://henry-luo.github.io/polyflora/#orchid-major)**<br>Narrow column under a raised hood | [![Flying duck orchid in two neutral views and in colour](flower-forms/orchid-major.webp)](flower-forms/orchid-major.webp) |
| **[Bee orchid](https://henry-luo.github.io/polyflora/#orchid-apifera)**<br>Small wings around a deep lip | [![Bee orchid in two neutral views and in colour](flower-forms/orchid-apifera.webp)](flower-forms/orchid-apifera.webp) |
| **[Mirror orchid](https://henry-luo.github.io/polyflora/#orchid-speculum)**<br>Rounded, fringed lip | [![Mirror orchid in two neutral views and in colour](flower-forms/orchid-speculum.webp)](flower-forms/orchid-speculum.webp) |
| **[Veitch’s masdevallia](https://henry-luo.github.io/polyflora/#orchid-veitchiana)**<br>Triangular hood with a tail | [![Veitch’s masdevallia in two neutral views and in colour](flower-forms/orchid-veitchiana.webp)](flower-forms/orchid-veitchiana.webp) |
| **[Lady of the night orchid](https://henry-luo.github.io/polyflora/#orchid-nodosa)**<br>Broad apron and narrow sepals | [![Lady of the night orchid in two neutral views and in colour](flower-forms/orchid-nodosa.webp)](flower-forms/orchid-nodosa.webp) |
| **[Digby’s fringed orchid](https://henry-luo.github.io/polyflora/#orchid-digbyana)**<br>Fringed, rounded apron | [![Digby’s fringed orchid in two neutral views and in colour](flower-forms/orchid-digbyana.webp)](flower-forms/orchid-digbyana.webp) |
| **[Pride of Table Mountain](https://henry-luo.github.io/polyflora/#orchid-uniflora)**<br>Wide, triangular sail | [![Pride of Table Mountain in two neutral views and in colour](flower-forms/orchid-uniflora.webp)](flower-forms/orchid-uniflora.webp) |
| **[White spider orchid](https://henry-luo.github.io/polyflora/#orchid-longicauda)**<br>Narrow star with an upright crest | [![White spider orchid in two neutral views and in colour](flower-forms/orchid-longicauda.webp)](flower-forms/orchid-longicauda.webp) |
| **[Chinese Ground Orchid](https://henry-luo.github.io/polyflora/#ptt-339)**<br>Pleated, upright lip | [![Chinese Ground Orchid in two neutral views and in colour](flower-forms/ptt-339.webp)](flower-forms/ptt-339.webp) |

</details>

[Back to the index](#atlas-index)

[Back to the atlas](#the-atlas) · [Explore the species wiki](https://henry-luo.github.io/polyflora/doc/wiki/) · [Use a recipe](usage.md#recipes)
