# Flower forms in PolyFlora

[PolyFlora](../README.md) · [Atlas index](#atlas-index) · [Tulips](#tulip-rims) · [Chrysanthemums](#chrysanthemum-rays) · [Orchids](#orchid-lips) · [Filaments](#rings-and-hooks) · [Profiles](#flowers-in-profile)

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

Count from the top left of either sheet and read across each row. The coordinates mark the first cell of each group.

| Group | Forms | Row | Column | First example |
|:--|--:|--:|--:|:--|
| Open flowers | 20 | 1 | 1 | Purple heart |
| Stars and lilies | 17 | 2 | 9 | Tuberose |
| Cups and rosettes | 24 | 4 | 2 | California poppy |
| Bells and trumpets | 23 | 6 | 2 | Foxglove |
| Hoods and pouches | 16 | 8 | 1 | Turkish sage |
| Spurs and wings | 14 | 9 | 5 | Bearded iris |
| Fringes and filaments | 15 | 10 | 7 | Ragged-Robin |
| Rays and discs | 20 | 11 | 10 | Sunflower |
| Doubles and quills | 24 | 13 | 6 | Chrysanthemum |
| Bracts and brushes | 26 | 15 | 6 | Bird of paradise |
| Clusters and spikes | 24 | 17 | 8 | Annabelle hydrangea |
| Orchid lips and slippers | 41 | 19 | 8 | Moth orchid |

The two sheets come from the Flora2 flower form review. The ten studies use open flower meshes from [PolyFlora’s catalogue](../src/flora/catalog.js), with one stem, the preset’s seed and `bloomStage: 100`. Blender Cycles renders the isolated shapes with their vertex colours. The [live viewer](https://henry-luo.github.io/polyflora/) adds the rest of the plant, its surface textures and its own lighting.

[Back to the atlas](#the-atlas) · [Explore the species wiki](https://henry-luo.github.io/polyflora/doc/wiki/) · [Use a recipe](usage.md#recipes)
