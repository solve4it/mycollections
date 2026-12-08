# Changelog

## [0.0.11](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.10...mycollections-v0.0.11) (2026-12-08)


### Bug Fixes

* **deps:** update all non-major dependencies ([#487](https://github.com/solve4it/mycollections/issues/487)) ([b5fb8e5](https://github.com/solve4it/mycollections/commit/b5fb8e59848f58e01c831cd41bc78521dc70df1a))

## [0.0.10](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.9...mycollections-v0.0.10) (2026-12-02)


### Features

* **api:** delay repeated authentication failures behind one shared throttle [#247](https://github.com/solve4it/mycollections/issues/247) ([#486](https://github.com/solve4it/mycollections/issues/486)) ([3ca26ab](https://github.com/solve4it/mycollections/commit/3ca26abf77cb2af67d1d2d76a824466b72697402))
* **core,db,api:** check item values on create and edit ([#465](https://github.com/solve4it/mycollections/issues/465), 1/2) ([#474](https://github.com/solve4it/mycollections/issues/474)) ([54497ec](https://github.com/solve4it/mycollections/commit/54497ece085a1bc8b4e6d5573e97ce418c0086e2))
* **web:** add the app footer with attribution, license and version [#198](https://github.com/solve4it/mycollections/issues/198) ([#485](https://github.com/solve4it/mycollections/issues/485)) ([69360ae](https://github.com/solve4it/mycollections/commit/69360aeee0acecef177051e56128f9e7e145c33e))
* **web:** keep the item form to what the server takes ([#465](https://github.com/solve4it/mycollections/issues/465), 2/2) ([#475](https://github.com/solve4it/mycollections/issues/475)) ([383adcb](https://github.com/solve4it/mycollections/commit/383adcb6800b5f68317e7bb07f62d113006a5766))


### Bug Fixes

* **db:** compare tags with one Unicode trim and fold in SQL and JavaScript [#403](https://github.com/solve4it/mycollections/issues/403) ([#481](https://github.com/solve4it/mycollections/issues/481)) ([9f66bbf](https://github.com/solve4it/mycollections/commit/9f66bbf925c33abfa71bc665030d7c45e8507a8a))
* **web:** drop the crash screen's way out where it leads back to the crash [#356](https://github.com/solve4it/mycollections/issues/356) ([#482](https://github.com/solve4it/mycollections/issues/482)) ([9bbdf8a](https://github.com/solve4it/mycollections/commit/9bbdf8a74fa81dd9900823ba17d3ddc1015789db))

## [0.0.9](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.8...mycollections-v0.0.9) (2026-11-20)


### Features

* **api,web:** background archive imports with progress, and attach photos to existing items ([#452](https://github.com/solve4it/mycollections/issues/452), [#453](https://github.com/solve4it/mycollections/issues/453)) ([#462](https://github.com/solve4it/mycollections/issues/462)) ([ce1c452](https://github.com/solve4it/mycollections/commit/ce1c452d1f102ebe3709790e2eb9d27568df7c27))
* **core:** shared cell coercion and row checks for item import ([#44](https://github.com/solve4it/mycollections/issues/44), 1/4) ([#466](https://github.com/solve4it/mycollections/issues/466)) ([b9d0054](https://github.com/solve4it/mycollections/commit/b9d0054e5b2f95e44e46c6d37f3f3ab083ac737d))
* **db,api:** add the item import route, all rows or none ([#44](https://github.com/solve4it/mycollections/issues/44), 2/4) ([#467](https://github.com/solve4it/mycollections/issues/467)) ([022b257](https://github.com/solve4it/mycollections/commit/022b25778187e794e51121e484127cb34b99562f))
* **web:** add the CSV import page to a collection ([#44](https://github.com/solve4it/mycollections/issues/44), 4/4) ([#470](https://github.com/solve4it/mycollections/issues/470)) ([cb9fdf6](https://github.com/solve4it/mycollections/commit/cb9fdf68ea92345c915567489e010521ab5504fd))
* **web:** give the web app a favicon ([#472](https://github.com/solve4it/mycollections/issues/472)) ([#473](https://github.com/solve4it/mycollections/issues/473)) ([b5c4b21](https://github.com/solve4it/mycollections/commit/b5c4b2118e20d509c44dd3fb9675815136b17668))
* **web:** read, map and type CSV rows for item import ([#44](https://github.com/solve4it/mycollections/issues/44), 3/4) ([#469](https://github.com/solve4it/mycollections/issues/469)) ([61c4886](https://github.com/solve4it/mycollections/commit/61c48868b4cf0bf03370b6f45ea7c631c8e67b54))


### Bug Fixes

* **deps:** update all non-major dependencies ([#458](https://github.com/solve4it/mycollections/issues/458)) ([3aaf7a3](https://github.com/solve4it/mycollections/commit/3aaf7a3365a3ebbc7c2f3909e5a3442475be5be5))
* **docs-site:** add the favicon and check built asset URLs ([#332](https://github.com/solve4it/mycollections/issues/332)) ([#471](https://github.com/solve4it/mycollections/issues/471)) ([cb646d1](https://github.com/solve4it/mycollections/commit/cb646d1c9f1dbf41b6d57f2492ec49a74b83adc6))
* **web:** hold the job poll in Settings import tests instead of racing it ([#463](https://github.com/solve4it/mycollections/issues/463)) ([#464](https://github.com/solve4it/mycollections/issues/464)) ([4a95728](https://github.com/solve4it/mycollections/commit/4a95728695ab246f5c0d60064b8f5038839d4b68))

## [0.0.8](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.7...mycollections-v0.0.8) (2026-11-14)


### Features

* **api,web:** exports are archives with images, and Settings imports them ([#45](https://github.com/solve4it/mycollections/issues/45), 6/7) ([#450](https://github.com/solve4it/mycollections/issues/450)) ([8afd86e](https://github.com/solve4it/mycollections/commit/8afd86ed30e949cc61c307a4115d0e5ed15e7ac6))
* **api:** a bounded reader for export archives ([#45](https://github.com/solve4it/mycollections/issues/45), 4/7) ([#448](https://github.com/solve4it/mycollections/issues/448)) ([b332b42](https://github.com/solve4it/mycollections/commit/b332b42a56c7e293ceaca2879f234efdcbb3f6be))
* **api:** accept and return a collection's item view [#38](https://github.com/solve4it/mycollections/issues/38) ([4e5e6cb](https://github.com/solve4it/mycollections/commit/4e5e6cb0487b58ae0263a261c979d1bb5e794bad))
* **api:** import export archives through POST /api/import ([#45](https://github.com/solve4it/mycollections/issues/45), 5/7) ([#449](https://github.com/solve4it/mycollections/issues/449)) ([7782034](https://github.com/solve4it/mycollections/commit/77820347a0d3e3c63bbe2b510a08411b3c46b0e3))
* **api:** one-time pairing link and POST /api/pair ([#241](https://github.com/solve4it/mycollections/issues/241), 2/4) ([#438](https://github.com/solve4it/mycollections/issues/438)) ([d0e18f7](https://github.com/solve4it/mycollections/commit/d0e18f7e6fbf9c1093806789e5f8da64fed57870))
* **api:** open the pairing link on a first run ([#241](https://github.com/solve4it/mycollections/issues/241), 3/4) ([#440](https://github.com/solve4it/mycollections/issues/440)) ([c57977a](https://github.com/solve4it/mycollections/commit/c57977ac8af2522625e71ae6f026cb353d4fcb48))
* **api:** persist the API token across restarts ([#241](https://github.com/solve4it/mycollections/issues/241), 1/4) ([#437](https://github.com/solve4it/mycollections/issues/437)) ([3927406](https://github.com/solve4it/mycollections/commit/3927406401c1453fdf78cf314abfbded92e664b8))
* **core,db,api:** a collection's item view, list or grid ([#38](https://github.com/solve4it/mycollections/issues/38), 1/2) ([#432](https://github.com/solve4it/mycollections/issues/432)) ([7f23f3f](https://github.com/solve4it/mycollections/commit/7f23f3f432534c01eb655bde92e63e0217b801a5))
* **core:** a collection's item view, list or grid [#38](https://github.com/solve4it/mycollections/issues/38) ([0c4c058](https://github.com/solve4it/mycollections/commit/0c4c058ed430115d7c482338c09645cefdfb68a8))
* **core:** export document version 2 with image rows ([#45](https://github.com/solve4it/mycollections/issues/45), 2/7) ([#445](https://github.com/solve4it/mycollections/issues/445)) ([0bc2e46](https://github.com/solve4it/mycollections/commit/0bc2e46786074df854c40fc253b9b470d94fa719))
* **db:** image rows in backups, exportCollection and an import plan ([#45](https://github.com/solve4it/mycollections/issues/45), 3/7) ([#447](https://github.com/solve4it/mycollections/issues/447)) ([bb4b2d3](https://github.com/solve4it/mycollections/commit/bb4b2d3235d850f5654632d13981f5805e6c1057))
* **db:** store a collection's item view, list by default [#38](https://github.com/solve4it/mycollections/issues/38) ([88f7fa6](https://github.com/solve4it/mycollections/commit/88f7fa66a9f4d32b0ed33d4bd44e951387da2ec6))
* **web:** a view select and grid cards on a collection's page [#38](https://github.com/solve4it/mycollections/issues/38) ([1247549](https://github.com/solve4it/mycollections/commit/1247549aab13248f4f7e2796e90e8ac1df00ef2c))
* **web:** export a collection from its page ([#45](https://github.com/solve4it/mycollections/issues/45), 7/7) ([#451](https://github.com/solve4it/mycollections/issues/451)) ([d37d9f8](https://github.com/solve4it/mycollections/commit/d37d9f830d97acf299a37f651f68700fd2c40e75))
* **web:** list or grid, chosen per collection ([#38](https://github.com/solve4it/mycollections/issues/38), 2/2) ([05b4282](https://github.com/solve4it/mycollections/commit/05b4282cf242fbe8a71918bb2068fd13d90ad9ab))
* **web:** pair a browser from the link, Unpair in Settings ([#241](https://github.com/solve4it/mycollections/issues/241), 4/4) ([#441](https://github.com/solve4it/mycollections/issues/441)) ([78e5ae2](https://github.com/solve4it/mycollections/commit/78e5ae25ee8f57e311177f5960434a1b81473b54))
* **web:** placeholder cards while a grid collection's items load [#38](https://github.com/solve4it/mycollections/issues/38) ([bbc405e](https://github.com/solve4it/mycollections/commit/bbc405e2bc4c5c55fe9a05fab3fce2f49cf691ee))
* **web:** switch a collection's view, shown at once and serialised [#38](https://github.com/solve4it/mycollections/issues/38) ([a9e10dc](https://github.com/solve4it/mycollections/commit/a9e10dcace41c400f8e2d9dcb891beaf8fc7d43b))


### Bug Fixes

* **api:** answer every refused import with one fixed message ([#45](https://github.com/solve4it/mycollections/issues/45), 1/7) ([#444](https://github.com/solve4it/mycollections/issues/444)) ([83066ab](https://github.com/solve4it/mycollections/commit/83066abb4f6861a7922a22a5d9b4eb353e42a8c6))
* **ci:** keep CHANGELOG.md out of the spell check ([#456](https://github.com/solve4it/mycollections/issues/456)) ([#457](https://github.com/solve4it/mycollections/issues/457)) ([5f2d176](https://github.com/solve4it/mycollections/commit/5f2d176ed7381efdfbefda88f06fc7a27c9ea225))
* **web:** a refused view switch goes back to the view the server holds [#38](https://github.com/solve4it/mycollections/issues/38) ([7d1966f](https://github.com/solve4it/mycollections/commit/7d1966f1047f39e0950dc6fb36e050136e76b134))
* **web:** keep a grid card's failure alert inside its cell [#38](https://github.com/solve4it/mycollections/issues/38) ([33026df](https://github.com/solve4it/mycollections/commit/33026df9d646409c795b38e7ae47c9f91f6605b1))

## [0.0.7](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.6...mycollections-v0.0.7) (2026-11-13)


### Features

* **api:** image pipeline and media store ([#37](https://github.com/solve4it/mycollections/issues/37), 2a/5) ([#426](https://github.com/solve4it/mycollections/issues/426)) ([f7b7270](https://github.com/solve4it/mycollections/commit/f7b7270732b0708a9632ec49d12f82070df09198))
* **api:** image routes, primaryMedia on items, purge file cleanup ([#37](https://github.com/solve4it/mycollections/issues/37), 2b/5) ([#427](https://github.com/solve4it/mycollections/issues/427)) ([3cd5c84](https://github.com/solve4it/mycollections/commit/3cd5c84b91ffff2befd7661336b3a3e03a2a69e1))
* **db:** media schema, migration and item-scoped repository ([#37](https://github.com/solve4it/mycollections/issues/37), 1/4) ([#424](https://github.com/solve4it/mycollections/issues/424)) ([44401c7](https://github.com/solve4it/mycollections/commit/44401c7c4fbdffb5527b3e01a21c4f866c7b0de9))
* **web:** drag photos to reorder, by mouse or touch ([#37](https://github.com/solve4it/mycollections/issues/37), 3c/6) ([#430](https://github.com/solve4it/mycollections/issues/430)) ([c5f41d6](https://github.com/solve4it/mycollections/commit/c5f41d6e0b9ee0ebc11c868dbb31ebac5bd141b0))
* **web:** gallery actions — cover, move, delete with undo ([#37](https://github.com/solve4it/mycollections/issues/37), 3b/6) ([#429](https://github.com/solve4it/mycollections/issues/429)) ([0fb4f21](https://github.com/solve4it/mycollections/commit/0fb4f21d71e9a13838c8a73ccbe15b3f6cb8fd9c))
* **web:** item page with photos and upload ([#37](https://github.com/solve4it/mycollections/issues/37), 3a/5) ([#428](https://github.com/solve4it/mycollections/issues/428)) ([1be7d8b](https://github.com/solve4it/mycollections/commit/1be7d8b681940857a2f54a8d5f971f38d8d65789))
* **web:** photo viewer and covers on rows ([#37](https://github.com/solve4it/mycollections/issues/37), 4/6) ([#431](https://github.com/solve4it/mycollections/issues/431)) ([59c5943](https://github.com/solve4it/mycollections/commit/59c594386fdbd8c45f434a2fbbc847a4a81608c2))

## [0.0.6](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.5...mycollections-v0.0.6) (2026-11-13)


### Features

* **core,db,api:** a finite set's target count ([#42](https://github.com/solve4it/mycollections/issues/42), 1/8) ([#405](https://github.com/solve4it/mycollections/issues/405)) ([cfa9d64](https://github.com/solve4it/mycollections/commit/cfa9d644eb406c19ccb73e7fb7d7caa41b5a4fdf))
* **core,db,api:** owned counts and a finite set's progress ([#42](https://github.com/solve4it/mycollections/issues/42), 2/8) ([#406](https://github.com/solve4it/mycollections/issues/406)) ([66f5dd8](https://github.com/solve4it/mycollections/commit/66f5dd89ad83f0c0202727292b07e0967c3309fb))
* **core,db,api:** structured item filters and tag suggestions ([#41](https://github.com/solve4it/mycollections/issues/41), 5/7) ([#401](https://github.com/solve4it/mycollections/issues/401)) ([3639041](https://github.com/solve4it/mycollections/commit/36390414e3beb58c658295752ad08f5e13c02b09))
* **db,api:** full-text search and sort for a collection's items ([#41](https://github.com/solve4it/mycollections/issues/41), 1/5) ([#395](https://github.com/solve4it/mycollections/issues/395)) ([863e33e](https://github.com/solve4it/mycollections/commit/863e33e53e2d3dd434694b0c8898d9dacdcbbf7c))
* manage a collection's tags — rename, merge, remove ([#41](https://github.com/solve4it/mycollections/issues/41), 7/7) ([#404](https://github.com/solve4it/mycollections/issues/404)) ([47bdc6a](https://github.com/solve4it/mycollections/commit/47bdc6a300e1a74f3e4a3d951c505b1b5859b785))
* sort a collection's items by status ([#42](https://github.com/solve4it/mycollections/issues/42), 3/8) ([#407](https://github.com/solve4it/mycollections/issues/407)) ([a4e308d](https://github.com/solve4it/mycollections/commit/a4e308d0f5fe62d3b5307021d051bf1680ac7dfe))
* **web:** a finite set's progress on its card and header ([#42](https://github.com/solve4it/mycollections/issues/42), 5/8) ([#409](https://github.com/solve4it/mycollections/issues/409)) ([05716ce](https://github.com/solve4it/mycollections/commit/05716ce457a000f3a7795cf472f6d164d4703373))
* **web:** a finite set's target count on the create and edit forms ([#42](https://github.com/solve4it/mycollections/issues/42), 4/8) ([#408](https://github.com/solve4it/mycollections/issues/408)) ([8977fdf](https://github.com/solve4it/mycollections/commit/8977fdf3577f23a5372a93bb3a9dc949543b2fa9))
* **web:** a Sort by select on the collection screen ([#41](https://github.com/solve4it/mycollections/issues/41), 4/6) ([#400](https://github.com/solve4it/mycollections/issues/400)) ([b827cb6](https://github.com/solve4it/mycollections/commit/b827cb679269dd7659a31ac3b560c5e8470b13a8))
* **web:** all, collected and remaining tabs over a collection's items ([#42](https://github.com/solve4it/mycollections/issues/42), 6/8) ([#410](https://github.com/solve4it/mycollections/issues/410)) ([674c6d4](https://github.com/solve4it/mycollections/commit/674c6d45b5fe00cb971bc2a53fa007bd6eed8f5d))
* **web:** celebrate completing a finite set ([#42](https://github.com/solve4it/mycollections/issues/42), 8/8) ([#416](https://github.com/solve4it/mycollections/issues/416)) ([f146918](https://github.com/solve4it/mycollections/commit/f1469181140fec818c645ff3e040e2334c9f49e5))
* **web:** filter a collection — facets, applied-filter chips, Clear filters ([#41](https://github.com/solve4it/mycollections/issues/41), 6/7) ([#402](https://github.com/solve4it/mycollections/issues/402)) ([a0a9a29](https://github.com/solve4it/mycollections/commit/a0a9a2931793012210ef78249a6d74599224e8da))
* **web:** mark collected, and wanted and ordered rows that look unfinished ([#42](https://github.com/solve4it/mycollections/issues/42), 7/8) ([#411](https://github.com/solve4it/mycollections/issues/411)) ([71d68fe](https://github.com/solve4it/mycollections/commit/71d68feaf6dcad48294485eb8617f14eb19b63d8))
* **web:** search a collection from its screen ([#41](https://github.com/solve4it/mycollections/issues/41), 3/6) ([#399](https://github.com/solve4it/mycollections/issues/399)) ([dbf9b86](https://github.com/solve4it/mycollections/commit/dbf9b8695d0d59aa79a86cd1cebe75d5d2f19932))
* **web:** useAnnounce — one node per message in the shell's live region ([#41](https://github.com/solve4it/mycollections/issues/41), 2/6) ([#398](https://github.com/solve4it/mycollections/issues/398)) ([b32749d](https://github.com/solve4it/mycollections/commit/b32749d562f2c6c66bca1a0f38e44a228c323c4f))


### Bug Fixes

* **ci:** install pnpm through Corepack so CI verifies the packageManager sha512 ([#393](https://github.com/solve4it/mycollections/issues/393)) ([fc92a91](https://github.com/solve4it/mycollections/commit/fc92a91fc55374d1414f29e79f273dfc6a87a246))
* **deps:** update all non-major dependencies ([#412](https://github.com/solve4it/mycollections/issues/412)) ([c0ec8b7](https://github.com/solve4it/mycollections/commit/c0ec8b7673b14a1d9d35a9728a4b00da9e1f14a2))
* **deps:** update dependency react-i18next to v18 ([#415](https://github.com/solve4it/mycollections/issues/415)) ([f8a99d9](https://github.com/solve4it/mycollections/commit/f8a99d9cc28c4eec6d08a110ad510763bbbb2be2))
* **docs-site:** suppress the unused-import warning on the import that has it ([#394](https://github.com/solve4it/mycollections/issues/394)) ([d480994](https://github.com/solve4it/mycollections/commit/d48099443a7f383542e20954d73da0cb19b8c78d))
* **infra:** collect tests from src only and stop compiling them into dist ([#397](https://github.com/solve4it/mycollections/issues/397)) ([fc38641](https://github.com/solve4it/mycollections/commit/fc38641abec5c8e919ab1a9b926b4e32d17a5f86))
* **infra:** get pnpm through Corepack on Node 26, on laptops and in the devcontainer ([#392](https://github.com/solve4it/mycollections/issues/392)) ([b57ce35](https://github.com/solve4it/mycollections/commit/b57ce35b1bf12ac6b56385b4f1ad009f49e92194))
* **web:** a confirmation speaks its question on focus, not as an alert ([#335](https://github.com/solve4it/mycollections/issues/335)) ([#423](https://github.com/solve4it/mycollections/issues/423)) ([811bc00](https://github.com/solve4it/mycollections/commit/811bc00b7a2da905df1e7153144d497ac4fba81b))
* **web:** a11y batch: card names, bare setup screen, toast never covers focus, Escape dismisses ([#419](https://github.com/solve4it/mycollections/issues/419)) ([081a960](https://github.com/solve4it/mycollections/commit/081a9602ee32a67d079fe1cdb62d7078f52e8c5a))
* **web:** announce adding and removing a schema field ([#422](https://github.com/solve4it/mycollections/issues/422)) ([1835c4c](https://github.com/solve4it/mycollections/commit/1835c4c535740cf7772195ea9a8c7c8444e95986))
* **web:** give each item form its own DOM ids, so a row editor and the add form stop sharing labels ([#389](https://github.com/solve4it/mycollections/issues/389)) ([e87882d](https://github.com/solve4it/mycollections/commit/e87882d62ae487223ce60458aeab6fa454a06161))

## [0.0.5](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.4...mycollections-v0.0.5) (2026-11-01)


### Features

* **web:** a branded, announced not-found route ([#351](https://github.com/solve4it/mycollections/issues/351)) ([1f970f8](https://github.com/solve4it/mycollections/commit/1f970f8cc8263961aeb6c395f579864bf970cdda))
* **web:** a collection's page title carries its own name ([#329](https://github.com/solve4it/mycollections/issues/329)) ([b079e9d](https://github.com/solve4it/mycollections/commit/b079e9d7e92e0a6d18d26aa6139928501423c06d))


### Bug Fixes

* **api:** make the dev CORS allowlist configurable for parallel instances ([#333](https://github.com/solve4it/mycollections/issues/333)) ([bb143d8](https://github.com/solve4it/mycollections/commit/bb143d8fc40123b73f828561b32f05bb8fb11198))
* **deps:** update all non-major dependencies ([#352](https://github.com/solve4it/mycollections/issues/352)) ([b7f6016](https://github.com/solve4it/mycollections/commit/b7f601642c49d207e9b3f65fbf0e8a2480211748))
* **deps:** update all non-major dependencies ([#359](https://github.com/solve4it/mycollections/issues/359)) ([4bb8f3f](https://github.com/solve4it/mycollections/commit/4bb8f3fbae047756d3248cbb387d5c6fdba5dc4a))
* **deps:** update all non-major dependencies ([#363](https://github.com/solve4it/mycollections/issues/363)) ([0f170c7](https://github.com/solve4it/mycollections/commit/0f170c78c76b365ec2988a600ce7838513cd9904))
* **deps:** update all non-major dependencies ([#365](https://github.com/solve4it/mycollections/issues/365)) ([4149161](https://github.com/solve4it/mycollections/commit/41491616458631d950b18ef3882a277ddca53e01))
* **docs-site:** copy docs/assets/ and prove a documented image renders ([#330](https://github.com/solve4it/mycollections/issues/330)) ([eb8fa91](https://github.com/solve4it/mycollections/commit/eb8fa917b60a870e28062b1b871dc5007c0af295))
* **docs-site:** fail the build on Markdown docs/ will never publish ([#340](https://github.com/solve4it/mycollections/issues/340)) ([5ec6e89](https://github.com/solve4it/mycollections/commit/5ec6e89aac44ad95e8dca3d649c7ecc1040f849f))
* **infra:** take CHANGELOG.md out of Biome's formatter ([#384](https://github.com/solve4it/mycollections/issues/384)) ([73bb2db](https://github.com/solve4it/mycollections/commit/73bb2db184cdcb7855d033b9ffcfbf576d1a2f78))
* **web:** a row's controls name the row they act on ([#379](https://github.com/solve4it/mycollections/issues/379)) ([ae8a51c](https://github.com/solve4it/mycollections/commit/ae8a51c492999533395bb2353d3684278c04197c))
* **web:** announce route changes, name every page, and land focus deliberately ([#307](https://github.com/solve4it/mycollections/issues/307)) ([08a7e07](https://github.com/solve4it/mycollections/commit/08a7e077118e2deddabff6116fa5ef28779a924b))
* **web:** capture componentStack for route render errors ([#318](https://github.com/solve4it/mycollections/issues/318)) ([7c7de41](https://github.com/solve4it/mycollections/commit/7c7de41bb10c97046557bce64190d309081a7f9d))
* **web:** fill live regions that were already on the page ([#334](https://github.com/solve4it/mycollections/issues/334)) ([4ecfc24](https://github.com/solve4it/mycollections/commit/4ecfc244186df11794de5774d2f79ac2b3c1fb46))
* **web:** focus survives an action that takes the control holding it ([#378](https://github.com/solve4it/mycollections/issues/378)) ([7d114e2](https://github.com/solve4it/mycollections/commit/7d114e288dbb72f3f08d453ec6baafb9bea2a680))
* **web:** follow the resolved language in &lt;html dir&gt; too ([#323](https://github.com/solve4it/mycollections/issues/323)) ([205e5c0](https://github.com/solve4it/mycollections/commit/205e5c0e9e78526162f3a345481eca51f6641030))
* **web:** give route render errors a screen, so they are caught at all ([#345](https://github.com/solve4it/mycollections/issues/345)) ([3a83f6a](https://github.com/solve4it/mycollections/commit/3a83f6a1b5479699114ec5a58efd1c48740c9c0d))
* **web:** give the emptied-trash confirmation a life span ([#338](https://github.com/solve4it/mycollections/issues/338)) ([2af0d80](https://github.com/solve4it/mycollections/commit/2af0d80ab1a69fe478b41b43b24fa44c53cb9351))
* **web:** group the language and theme controls under an Interface heading ([#321](https://github.com/solve4it/mycollections/issues/321)) ([f1928df](https://github.com/solve4it/mycollections/commit/f1928df7e924493f4902266b02da48736f54b420))
* **web:** the editor printed a raw translation key and the dashboard's copy ([#348](https://github.com/solve4it/mycollections/issues/348)) ([2fee460](https://github.com/solve4it/mycollections/commit/2fee4606f18d882084dbadfb64349e1c95221ea9))
* **web:** the nav says aria-current="page" for a section it is not ([#358](https://github.com/solve4it/mycollections/issues/358)) ([ae45e09](https://github.com/solve4it/mycollections/commit/ae45e092ab3a31db1269f5f9807ea488ee561e65))
* **web:** three links claimed to be the current page on a 404 ([#357](https://github.com/solve4it/mycollections/issues/357)) ([b2a0559](https://github.com/solve4it/mycollections/commit/b2a0559097d870058d00b085acc17722fe2b3974))


### Reverts

* undo direct push to main ([#366](https://github.com/solve4it/mycollections/issues/366)) ([493d660](https://github.com/solve4it/mycollections/commit/493d660fd6be09be34aabb79cafb378b59ae543a))

## [0.0.4](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.3...mycollections-v0.0.4) (2026-08-29)


### Bug Fixes

* **deps:** update all non-major dependencies ([#300](https://github.com/solve4it/mycollections/issues/300)) ([c4b129f](https://github.com/solve4it/mycollections/commit/c4b129f1e9fad88476b80c9ab2856b023f26ba37))

## [0.0.3](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.2...mycollections-v0.0.3) (2026-08-22)


### Bug Fixes

* **docs-site:** fail the build when a doc is published empty or never reaches the site ([#298](https://github.com/solve4it/mycollections/issues/298)) ([6f845bb](https://github.com/solve4it/mycollections/commit/6f845bbc10b76355d0e6bca34ff3b83df62aa708))
* **docs-site:** rewrite relative Markdown links so they stop 404ing on the published site ([#293](https://github.com/solve4it/mycollections/issues/293)) ([87da1cd](https://github.com/solve4it/mycollections/commit/87da1cd10399203d5c14d5e1e6257fd7401ae4b2))
* **web:** keep the API token usable where the browser refuses to store it ([#297](https://github.com/solve4it/mycollections/issues/297)) ([ff33f14](https://github.com/solve4it/mycollections/commit/ff33f14c808d755b77cde64a750ed33de84493d8))

## [0.0.2](https://github.com/solve4it/mycollections/compare/mycollections-v0.0.1...mycollections-v0.0.2) (2026-08-22)


### Features

* **api,db:** edit a collection's field schema after creation ([#197](https://github.com/solve4it/mycollections/issues/197) part 1) ([#287](https://github.com/solve4it/mycollections/issues/287)) ([5cecf76](https://github.com/solve4it/mycollections/commit/5cecf769893c3897d6db1c15cb5344585f20a54f))
* **web:** collection editor — change a collection's fields after creation ([#197](https://github.com/solve4it/mycollections/issues/197) part 2) ([#288](https://github.com/solve4it/mycollections/issues/288)) ([dfc60a8](https://github.com/solve4it/mycollections/commit/dfc60a8fb40dd6c9982b5c1d83fb5c6db1682a4f))


### Bug Fixes

* **deps:** update all non-major dependencies ([#289](https://github.com/solve4it/mycollections/issues/289)) ([da523a7](https://github.com/solve4it/mycollections/commit/da523a724eb8e3a4c80327a0c2405839c84508c9))

## 0.0.1 (2026-08-16)


### Features

* **api,web:** data export / import (JSON backup & restore) [#189](https://github.com/solve4it/mycollections/issues/189) ([#190](https://github.com/solve4it/mycollections/issues/190)) ([949d2ea](https://github.com/solve4it/mycollections/commit/949d2eaef6d4d840dc3a03a637ab3701938d0737))
* **api:** empty the trash on demand ([#33](https://github.com/solve4it/mycollections/issues/33) part 3) ([#283](https://github.com/solve4it/mycollections/issues/283)) ([48b0311](https://github.com/solve4it/mycollections/commit/48b031107c2d744338fad9561781928d9cb953cd))
* **api:** trash listing, item restore, and permanent delete ([#33](https://github.com/solve4it/mycollections/issues/33) part 1) ([#281](https://github.com/solve4it/mycollections/issues/281)) ([4439e98](https://github.com/solve4it/mycollections/commit/4439e98c71ce70627a2a8cde10ed3d015f394de9))
* **auth:** OIDC AuthProvider with PKCE, secure store & seams ([#176](https://github.com/solve4it/mycollections/issues/176)) ([3cb519a](https://github.com/solve4it/mycollections/commit/3cb519a3bce2fe1ecc02a0f01a122e66c573fbea))
* **core:** add domain types, Zod schemas, and provider interfaces ([#160](https://github.com/solve4it/mycollections/issues/160)) ([ecc1c3c](https://github.com/solve4it/mycollections/commit/ecc1c3cf3d1d17108f9967569dd8e2f473829d3c))
* **db:** Drizzle schema, auto-migrations with pre-backup, and repository layer ([#179](https://github.com/solve4it/mycollections/issues/179)) ([6e72fbd](https://github.com/solve4it/mycollections/commit/6e72fbd63686b0bb4d86d6f207e2a8711be1fe52))
* Fastify API server ([#27](https://github.com/solve4it/mycollections/issues/27)), React web app shell ([#28](https://github.com/solve4it/mycollections/issues/28)), and i18n foundation ([#23](https://github.com/solve4it/mycollections/issues/23)) ([#180](https://github.com/solve4it/mycollections/issues/180)) ([ece03cd](https://github.com/solve4it/mycollections/commit/ece03cdc78812a88379891b2708b92ce66a6c441))
* observability foundation — pino logging + ErrorReporter ([#21](https://github.com/solve4it/mycollections/issues/21)) ([#215](https://github.com/solve4it/mycollections/issues/215)) ([1609408](https://github.com/solve4it/mycollections/commit/160940853514150a8f1e8b134d3f636dadb4763d))
* scaffold Starlight docs site and deploy to GitHub Pages [#12](https://github.com/solve4it/mycollections/issues/12) ([#119](https://github.com/solve4it/mycollections/issues/119)) ([2fd564d](https://github.com/solve4it/mycollections/commit/2fd564d1c4b08bc29bdf5bb79ee54aa84c6f5aaa))
* **web:** Cabinet & Paper design tokens + typography foundation ([#220](https://github.com/solve4it/mycollections/issues/220)) ([#229](https://github.com/solve4it/mycollections/issues/229)) ([f82d330](https://github.com/solve4it/mycollections/commit/f82d3306beae8f51919e28ee224129513b3c44d8))
* **web:** item CRUD with dynamic form generation ([#32](https://github.com/solve4it/mycollections/issues/32)) ([#184](https://github.com/solve4it/mycollections/issues/184)) ([54b38b0](https://github.com/solve4it/mycollections/commit/54b38b00a43ebbaba4443e1b16ea2ef1a2a7e1bf))
* **web:** onboarding ([#29](https://github.com/solve4it/mycollections/issues/29)), collections dashboard ([#30](https://github.com/solve4it/mycollections/issues/30)), collection creation UI ([#31](https://github.com/solve4it/mycollections/issues/31)) ([#181](https://github.com/solve4it/mycollections/issues/181)) ([8493a70](https://github.com/solve4it/mycollections/commit/8493a703d3d93d17bb4d3cb3657a531a7854620c))
* **web:** theming — light/dark/system with no flash of the wrong theme ([#278](https://github.com/solve4it/mycollections/issues/278)) ([fd40178](https://github.com/solve4it/mycollections/commit/fd40178f71d726ebcc8d4f9cf5fc4156304e5e8f))
* **web:** trash management in Settings ([#35](https://github.com/solve4it/mycollections/issues/35)) ([#284](https://github.com/solve4it/mycollections/issues/284)) ([21acdb7](https://github.com/solve4it/mycollections/commit/21acdb70c2b8c83a6bcdce3c2304f463e694746c))
* **web:** undo toast on item delete ([#33](https://github.com/solve4it/mycollections/issues/33) part 2) ([#282](https://github.com/solve4it/mycollections/issues/282)) ([9effe0d](https://github.com/solve4it/mycollections/commit/9effe0d360e4512430e3e05faa48c1a4cbe38887))


### Bug Fixes

* **api:** allow PATCH and DELETE through CORS so browser writes work [#200](https://github.com/solve4it/mycollections/issues/200) ([#201](https://github.com/solve4it/mycollections/issues/201)) ([5c34b5a](https://github.com/solve4it/mycollections/commit/5c34b5a95ba22527f3afb724522949bdc657e76f))
* **api:** anchor the default database path and log it on startup ([#186](https://github.com/solve4it/mycollections/issues/186)) ([#187](https://github.com/solve4it/mycollections/issues/187)) ([539703c](https://github.com/solve4it/mycollections/commit/539703ca0260bdc607d6e5b9a47b52d3ef4bf4e0))
* **api:** guard the bind address and pin browser origins to loopback ([#246](https://github.com/solve4it/mycollections/issues/246)) ([1a4575e](https://github.com/solve4it/mycollections/commit/1a4575e30b024b8d49cd081cd92756a9bdbf44d1))
* **api:** item PATCH ownership check before mutation + partial PATCH bodies ([#216](https://github.com/solve4it/mycollections/issues/216)) ([#217](https://github.com/solve4it/mycollections/issues/217)) ([a44e70c](https://github.com/solve4it/mycollections/commit/a44e70c2b0bd6e518c5e22d085996cb64c455ce1))
* **api:** make API server start on a fresh local checkout ([#182](https://github.com/solve4it/mycollections/issues/182)) ([#183](https://github.com/solve4it/mycollections/issues/183)) ([f3e8995](https://github.com/solve4it/mycollections/commit/f3e8995af13d785c911a27c78a203e8abd4c9a6d))
* **api:** protect routes by scope with @fastify/bearer-auth, not by path matching ([#245](https://github.com/solve4it/mycollections/issues/245)) ([bb46880](https://github.com/solve4it/mycollections/commit/bb46880fe7f5b32393ea4b7e3a6d5ef1357d04a6))
* **api:** warn when production falls back to a generated API_TOKEN ([#248](https://github.com/solve4it/mycollections/issues/248)) ([225a8f8](https://github.com/solve4it/mycollections/commit/225a8f866a147cb3b1ce873f0ba1ed2bb5bfdc17))
* biome migration ([#147](https://github.com/solve4it/mycollections/issues/147)) ([21149e3](https://github.com/solve4it/mycollections/commit/21149e34aa2b517a16dd6420b60c308ba6246b87))
* **db:** create the database, its sidecars, and backups owner-readable only ([#244](https://github.com/solve4it/mycollections/issues/244)) ([ad2a62a](https://github.com/solve4it/mycollections/commit/ad2a62aefcd228f6325ebcff90778da1f0c5f0f3))
* **deps:** update all non-major dependencies ([#144](https://github.com/solve4it/mycollections/issues/144)) ([fb375c5](https://github.com/solve4it/mycollections/commit/fb375c56c619e20e852d4efd72818e88d14683d2))
* **deps:** update all non-major dependencies ([#149](https://github.com/solve4it/mycollections/issues/149)) ([67164fa](https://github.com/solve4it/mycollections/commit/67164fa8c65f922e2348b1863940da7ac47dcf62))
* **deps:** update all non-major dependencies ([#152](https://github.com/solve4it/mycollections/issues/152)) ([7799f94](https://github.com/solve4it/mycollections/commit/7799f943b59796f42d200d2c25fbd558fd422708))
* **deps:** update all non-major dependencies ([#167](https://github.com/solve4it/mycollections/issues/167)) ([42d8bbd](https://github.com/solve4it/mycollections/commit/42d8bbde15b46c448ee1da78f0a2114ab75784d5))
* **deps:** update all non-major dependencies ([#206](https://github.com/solve4it/mycollections/issues/206)) ([1566470](https://github.com/solve4it/mycollections/commit/1566470ed2ab520ec0181c16b155cc8348828cc7))
* **deps:** update all non-major dependencies ([#209](https://github.com/solve4it/mycollections/issues/209)) ([25da965](https://github.com/solve4it/mycollections/commit/25da96570372c786238a4a85ea5b19df3bc0ee55))
* **deps:** update all non-major dependencies ([#213](https://github.com/solve4it/mycollections/issues/213)) ([a2b0904](https://github.com/solve4it/mycollections/commit/a2b09046dd39f2d448664187e05dcc244d56c188))
* **deps:** update all non-major dependencies ([#230](https://github.com/solve4it/mycollections/issues/230)) ([612dca6](https://github.com/solve4it/mycollections/commit/612dca698ac60b626b4420411f42564ec17e2b14))
* **deps:** update all non-major dependencies ([#267](https://github.com/solve4it/mycollections/issues/267)) ([0ea7088](https://github.com/solve4it/mycollections/commit/0ea70883588e50795cf6737dd8797b59649bb3bd))
* **deps:** update dependency @fastify/swagger-ui to v6 ([#207](https://github.com/solve4it/mycollections/issues/207)) ([3f658f1](https://github.com/solve4it/mycollections/commit/3f658f1c43ab5c66a5ba4d9faa2f4583aa8efe20))
* **deps:** update dependency @tanstack/react-query to ^5.101.2 ([#212](https://github.com/solve4it/mycollections/issues/212)) ([b130b33](https://github.com/solve4it/mycollections/commit/b130b335c6386c913111834c0073fa050d33104b))
* **deps:** update dependency better-sqlite3 to v13 ([#251](https://github.com/solve4it/mycollections/issues/251)) ([5d6e49a](https://github.com/solve4it/mycollections/commit/5d6e49a75106e9877656c86bb86eccd50768104d))
* **dev:** build and watch workspace packages so pnpm dev can't serve stale dist [#195](https://github.com/solve4it/mycollections/issues/195) ([#196](https://github.com/solve4it/mycollections/issues/196)) ([7a85acd](https://github.com/solve4it/mycollections/commit/7a85acd1ef6357c25929d5420be8938d61282af2))
* **docs:** serialize astro check before astro build to remove Vite race ([#166](https://github.com/solve4it/mycollections/issues/166)) ([d762ad8](https://github.com/solve4it/mycollections/commit/d762ad8745206cffed22cd01ed9ba496925beb32)), closes [#161](https://github.com/solve4it/mycollections/issues/161)
* drop matchPackageNames wildcard in Renovate grouping rule [#102](https://github.com/solve4it/mycollections/issues/102) ([#103](https://github.com/solve4it/mycollections/issues/103)) ([74b3788](https://github.com/solve4it/mycollections/commit/74b3788fbb63697a6322204bff22eb56752582f2))
* drop Renovate vuln-alert rule clobbering groupName [#108](https://github.com/solve4it/mycollections/issues/108) ([#109](https://github.com/solve4it/mycollections/issues/109)) ([bf8abce](https://github.com/solve4it/mycollections/commit/bf8abcee48438cec7902547f3d938e50add447a5))
* pin release-please-action to SHA ([#99](https://github.com/solve4it/mycollections/issues/99)) ([42f8e6d](https://github.com/solve4it/mycollections/commit/42f8e6d683034b095b1a60dcfecbefd508d919f8))
* use explicit groupName for Renovate non-major deps [#100](https://github.com/solve4it/mycollections/issues/100) ([#101](https://github.com/solve4it/mycollections/issues/101)) ([eb22bda](https://github.com/solve4it/mycollections/commit/eb22bdab3a9a64dddf5ed412e86c01a992e110c1))
* use group:allNonMajor preset for Renovate grouping ([#97](https://github.com/solve4it/mycollections/issues/97)) ([0cdf600](https://github.com/solve4it/mycollections/commit/0cdf600f35dcbc7251a28974abbd39704c4b61e0))
* **web:** announce and lock the settings import while it runs ([#261](https://github.com/solve4it/mycollections/issues/261)) ([a8d94c2](https://github.com/solve4it/mycollections/commit/a8d94c22fe50430547982594b05463b9f1be34bc))
* **web:** denied storage no longer takes out Settings or the error reporter ([#280](https://github.com/solve4it/mycollections/issues/280)) ([2f2ad96](https://github.com/solve4it/mycollections/commit/2f2ad96cb04b383c88aded94edbd38e5207b4779))
* **web:** don't send JSON Content-Type on requests with no body [#202](https://github.com/solve4it/mycollections/issues/202) ([#203](https://github.com/solve4it/mycollections/issues/203)) ([2d08ab6](https://github.com/solve4it/mycollections/commit/2d08ab67d1129743d65770e8c700ca4107fd5e14))
* **web:** recover from a stale API token instead of getting stuck ([#185](https://github.com/solve4it/mycollections/issues/185)) ([#188](https://github.com/solve4it/mycollections/issues/188)) ([bae0a6c](https://github.com/solve4it/mycollections/commit/bae0a6c755f31f771f9efd96c9445a93b702cd3a))
* **web:** show real item count on collection cards [#191](https://github.com/solve4it/mycollections/issues/191) ([#192](https://github.com/solve4it/mycollections/issues/192)) ([475114e](https://github.com/solve4it/mycollections/commit/475114ef10d4ebfbaca1bb1c69c7c1e45bd7869a))
* **web:** show the error state, not the empty state, when a collections query never loads ([#236](https://github.com/solve4it/mycollections/issues/236)) ([b6baa46](https://github.com/solve4it/mycollections/commit/b6baa463dfdcf99363ddfe9022fdccbe5f7c4fc6))
* **web:** stop the primary-button skin leaking into the nav ([#260](https://github.com/solve4it/mycollections/issues/260)) ([11633a4](https://github.com/solve4it/mycollections/commit/11633a4b598a8729b219bccc865eefd7c83aaed2))
* **web:** surface item create/update/delete failures ([#263](https://github.com/solve4it/mycollections/issues/263)) ([92bc185](https://github.com/solve4it/mycollections/commit/92bc185b6ad56f8b294af3c1f0933288757977f7))
