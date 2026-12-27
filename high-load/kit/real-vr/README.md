# High-load VR environment assets

These optional editions improve materials and scenery rather than change any game rules, scores, target locations, collision volumes, music, or humanoid mesh files. The normal editions are independent.

## Physical visual assets
- 42 WebP image maps, sourced from CC0 Poly Haven photography and material scans; individual source links, original MD5 records, conversion-file SHA256 and channel provenance are in CC0_SOURCES.json.
- The library includes terrain, baseball dirt, aged flooring, wood, metal, concrete, stone, snowy surface, fabric, plaster, bark, two alpha-cutout vegetation atlases, and three full environment panoramas.
- Five Blender-authored tree meshes derived from the racing realism vegetation prototype (two conifers, three broadleaf trees), resized to the existing VR environment scale. They retain separate bark and foliage sections, actual UVs, normals, and the triangle organization. Geometry is instanced using the game's unchanged positioning callbacks. Alpha-cutout leaves do not alter collision. Source code and editable .blend reside in the local realism prototype review project.
- Ground and wall materials use sampled diffuse and actual normal/roughness maps when provided. Static merged environment objects use the source photo luminance plus normal relief, retaining their established vertex palette and target cue geometry.
- Photographic panoramas are blended with the original sky only in scene-appropriate outdoor games; star/aurora gameplay cues remain. Space scenes keep their original fantasy sky.

## Game coverage
| Game | Changes |
| --- | --- |
| PRISM RALLY | Metal panel surfaces, front wall, steel frame / rooftop prop texture relief |
| GATE RUSH | Metal corridor, cargo ship exterior, rock photographic planetary and asteroid surfaces |
| TOSS | Grass/wood surfaces, photographic trees, dusk clouds/sky |
| ECHO HUNT | Forest floor, pine/broadleaf silhouettes, photo rocks, night horizon |
| PUNCH POP | Metal flooring, concrete spectator stands, real woven surface relief on ring mat |
| HOME RUN | Photo turf, infield dirt and wood bat surfaces, concrete stands, night horizon |
| SKY ARCHER | Stone stage, lawn, photo wood and tree/rock materials, daytime photographic clouds |
| PARRY 360 | Stone stage and pillars, photo-patterned asteroids; original fantasy stars remain |
| STAR LINK | Forest floor and photo forest, rock/wood scenery, night horizon; astronomical target cues retain their original position |
| POSE MIRROR | Real floorboard photo and separate curtain cloth texture/normal |
| EGG CATCH | Grass/clay, barn wood relief, real foliage geometry, photographic daylight sky |
| LIGHT TRACE | Deck planks, night photo horizon, tree/rock scenery, weathered prop materials |
| BASEBALL | Photo turf and field dirt, tree silhouettes, stands and sky |
| PING PONG | Wood floor and wood/plaster architecture layers, photo snow in garden, trees |
| ICE HOCKEY | Frost relief and roughness below the untouched rasterized rink lines; concrete and steel arena surfaces |

The implementation explicitly loads only each game profile's required textures, avoiding downloads of unrelated game materials. The high-load quality is intended for capable GPUs. Exact Quest performance and physical VR headset visual quality are not warranted by this package. The space, magic, and stylized art direction remains visible; these games are not claimed to be indistinguishable from photographs.

## Validation
- All 15 entry scripts plus 3 shared graphics scripts passed JS syntax checking.
- All 42 texture files were checked against the provenance hashes, decoded, and checked for alpha range on the two vegetation cutout images.
- All five binary meshes were checked for finite vertices/normals/UVs, valid material ranges, expected scale, normalized normals, and exact file length.
- All 15 profiles loaded their named materials and mock image-backed Three.js textures; checked tree groups, rocks, sky and rink maps.
- 73 existing character, figure, animation, and audio files were byte-for-byte unchanged.
- Actual browser/VR rendering and performance results are covered separately by integration verification.
