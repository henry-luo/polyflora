# Third-party notices

## ProcThreeTree (TreeGen Studio)

PolyFlora's botany brushes, patches, strokes and crowns, its seeded random
generator, several arid forms (outcrops, thicket, spurge, cactus organs and
brush blooms) and the tissue atlas byte rounding are JavaScript ports of
PolyWorld's Lambda Script ports of [TreeGen 2.15.0](https://github.com/SamG-Coder/ProcThreeTree/tree/591002a62b6807d3876162e8477370ed8c5f1d5d).
The header comment of each such module names the TreeGen file it follows.
The garden backgrounds in `assets/horizon/` are summer views of Plant's
white oak (235), sweetgum (48) and red maple (2), rendered with PolyWorld's
`plant/tools/landscape-maps.mjs`.

```
MIT License

Copyright (c) 2026 SamG-Coder and contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## SeedThree

The garden page's ground maps in `assets/ground/` (grass, desert ground and
rock) are resized copies of textures from
[SeedThree](https://github.com/SkyeShark/SeedThree/tree/27638ed0e13d2f72ce2e4e807db2710020ae2c14)
by SkyeShark, which generated them for that project.

```
MIT License

Copyright (c) 2026 SkyeShark

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## three.js

The viewer loads [three.js](https://threejs.org) 0.187.0 and its addons from
the jsDelivr CDN at run time. three.js is © 2010–2026 three.js authors and is
distributed under the MIT License. It is not bundled in this repository.

## Floraison

Eleven editable floral diagrams derive from [Floraison](https://github.com/Wally869/Floraison/tree/b709348dc59165a7b7c6f99568b1b8895bf323db).
PolyWorld added white campion. The diagram geometry and nine flower layouts
follow the Lambda routines in PolyWorld's Plant and Flora v2. The seeded stream
in `src/flora/diagram_rng.js` uses [SeedThree](SEEDTHREE-LICENSE.txt),
credited above. The editor builds each mesh from the whorl settings.

Floraison is MIT licensed. [Upstream license declaration](https://github.com/Wally869/Floraison/blob/b709348dc59165a7b7c6f99568b1b8895bf323db/README.md#license)

Copyright (c) Floraison Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the “Software”), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED “AS IS”, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
