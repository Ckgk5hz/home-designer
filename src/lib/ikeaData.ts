/**
 * IKEA US catalogue, read from ikea.com category pages in December 2026.
 *
 * Prices are as each category page listed them; for a product sold in several sizes that can be the
 * family's starting price, so open the product page for the exact one.
 *
 * One line per product and size: department | name | kind | price (USD) | size as IKEA lists it (inches,
 * or feet'inches for rugs; blank when the listing doesn't say) | colour=product-page slug, ...
 * The slug is the part of https://www.ikea.com/us/en/p/<slug>/ that names that colour's page.
 */
export const IKEA_DATA = `
Sofas|KIVIK Sofa|sofa|799|89 3/4x37 3/8x32 5/8|Tibbleby beige/gray=kivik-sofa-tibbleby-beige-gray-s39440593;Kelinge gray-turquoise=kivik-sofa-kelinge-gray-turquoise-s59443053;Tresund light beige=kivik-sofa-tresund-light-beige-s19482838;Gunnared medium gray=kivik-sofa-gunnared-medium-gray-s99499707;Gunnared beige=kivik-sofa-gunnared-beige-s89499703;Tallmyra dark green=kivik-sofa-tallmyra-dark-green-s39499710;Gunnared light green=kivik-sofa-gunnared-light-green-s19499706
Sofas|KIVIK Sofa, leather|sofa|1299|89 3/4x37 3/8x32 5/8|Grann/Bomstad black=kivik-sofa-grann-bomstad-black-80519531
Sofas|UPPLAND Sofa|sofa|899||Kilanda light beige=uppland-sofa-kilanda-light-beige-s39442484;Blekinge white=uppland-sofa-blekinge-white-s19384116;Hakebo gray/green=uppland-sofa-hakebo-gray-green-s19442480;Hakebo dark gray=uppland-sofa-hakebo-dark-gray-s59442478;Karlshov gray-beige=uppland-sofa-karlshov-gray-beige-s59488621;Kelinge beige=uppland-sofa-kelinge-beige-s79499968
Sofas|HYLTARP Sofa|sofa|1249||Gransel natural=hyltarp-sofa-gransel-natural-s69489639;Tallmyra blue=hyltarp-sofa-tallmyra-blue-s49514946;Hemmesta light beige=hyltarp-sofa-hemmesta-light-beige-s59514941;Hemmesta gray-green=hyltarp-sofa-hemmesta-gray-green-s79514935;Hallarp white=hyltarp-sofa-hallarp-white-s39489645;Tallmyra dark green=hyltarp-sofa-tallmyra-dark-green-s29514952
Sofas|STOCKHOLM 2025 Sofa|sofa|1999||Sundhamn beige=stockholm-2025-sofa-sundhamn-beige-00586096
Sofas|STOCKHOLM 2025 3-seat sofa|sofa|1899||Alhamn beige=stockholm-2025-3-seat-sofa-alhamn-beige-s69574294;Alhamn dark-brown=stockholm-2025-3-seat-sofa-alhamn-dark-brown-s79574298;Alhamn dark turquoise=stockholm-2025-3-seat-sofa-alhamn-dark-turquoise-s79574302;Djurmo gray/white=stockholm-2025-3-seat-sofa-djurmo-gray-white-s89574306
Sofas|GULLVALLA Sofa|sofa|449||Silkeryd gray-green=gullvalla-sofa-silkeryd-gray-green-80618512;Silkeryd dark gray-beige=gullvalla-sofa-silkeryd-dark-gray-beige-70618503
Sofas|SALTSJÖBADEN 3-seat sofa|sofa|549||Tonerud red-brown=saltsjoebaden-3-seat-sofa-tonerud-red-brown-s49627533;Tonerud gray=saltsjoebaden-3-seat-sofa-tonerud-gray-s29627529;Fridtuna light beige=saltsjoebaden-3-seat-sofa-fridtuna-light-beige-s49627509;Vittangi light beige/white=saltsjoebaden-3-seat-sofa-vittangi-light-beige-white-s99656599;Blekinge white=saltsjoebaden-3-seat-sofa-blekinge-white-s19627501
Sofas|MORABO Sofa|sofa|799||Gunnared light green/wood=morabo-sofa-gunnared-light-green-wood-s09318339;Gunnared dark gray/wood=morabo-sofa-gunnared-dark-gray-wood-s89318321;Gunnared dark gray/metal=morabo-sofa-gunnared-dark-gray-metal-s09318320;Gunnared light green/metal=morabo-sofa-gunnared-light-green-metal-s29318338
Sofas|GLOSTAD Sofa|sofa|199||Knisa dark gray=glostad-sofa-knisa-dark-gray-40595942
Sofas|SALTMYRAN Sofa|sofa|399||Öreryd blue=saltmyran-sofa-oereryd-blue-70618522;Öreryd gray-beige=saltmyran-sofa-oereryd-gray-beige-50618518
Sofas|SLATORP Sofa|sofa|649||Vissle yellow-green=slatorp-sofa-vissle-yellow-green-90594370;Hakebo dark gray=slatorp-sofa-hakebo-dark-gray-30594387;Hakebo yellow-brown=slatorp-sofa-hakebo-yellow-brown-50594391
Sofas|VIMLE Sofa|sofa|1049||Knäbäck light beige=vimle-sofa-knaebaeck-light-beige-s89635116;Gunnared medium gray=vimle-sofa-gunnared-medium-gray-s09656438;Kelinge dark blue=vimle-sofa-kelinge-dark-blue-s79635126;Johanneshov brown-beige=vimle-sofa-johanneshov-brown-beige-s59635113;Knäbäck gray-green=vimle-sofa-knaebaeck-gray-green-s49635118;Mosshed gray-green=vimle-sofa-mosshed-gray-green-s09635139
Sofas|LILLESÄTER Sofa|sofa|999||Gunnared bright green-yellow=lillesaeter-sofa-gunnared-bright-green-yellow-20618497;Axvall off-white=lillesaeter-sofa-axvall-off-white-40619085
Sofas|FRIHETEN Sleeper sofa|sleeper|799||Faringe brown-orange=friheten-sleeper-sofa-faringe-brown-orange-80551234;Faringe light gray=friheten-sleeper-sofa-faringe-light-gray-40551231;Skiftebo dark gray=friheten-sleeper-sofa-skiftebo-dark-gray-90341151;Bomstad black=friheten-sleeper-sofa-bomstad-black-60341138
Sofas|LINDÅKRA Sleeper sofa|sleeper|539||Vissle dark gray=lindakra-sleeper-sofa-vissle-dark-gray-60582613;Vissle light gray-green=lindakra-sleeper-sofa-vissle-light-gray-green-60629272
Sofas|KLIPPAN Loveseat|loveseat|349||Vissle gray=klippan-loveseat-vissle-gray-s09010617;Grimsmåla black/beige=klippan-loveseat-grimsmala-black-beige-s19654127;Tingetorp yellow/white floral=klippan-loveseat-tingetorp-yellow-white-floral-pattern-s69589993;Vissle green=klippan-loveseat-vissle-green-s09561666
Sofas|UPPLAND Loveseat|loveseat|799||Hakebo gray/green=uppland-loveseat-hakebo-gray-green-s89442472;Hakebo dark gray=uppland-loveseat-hakebo-dark-gray-s29442470;Blekinge white=uppland-loveseat-blekinge-white-s69384114;Kilanda light beige=uppland-loveseat-kilanda-light-beige-s99442476;Hillared dark blue=uppland-loveseat-hillared-dark-blue-s69499959
Sofas|SALTMYRAN Loveseat|loveseat|299||Öreryd blue=saltmyran-loveseat-oereryd-blue-50618537;Öreryd gray-beige=saltmyran-loveseat-oereryd-gray-beige-80618531
Sofas|KIVIK Sofa with chaise|chaise|1199||Tibbleby beige/gray=kivik-sofa-with-chaise-tibbleby-beige-gray-s79440586;Kelinge gray-turquoise=kivik-sofa-with-chaise-kelinge-gray-turquoise-s49443058;Tresund light beige=kivik-sofa-with-chaise-tresund-light-beige-s29482847;Gunnared light brown-pink=kivik-sofa-with-chaise-gunnared-light-brown-pink-s89499699;Gunnared medium gray=kivik-sofa-with-chaise-gunnared-medium-gray-s09499698;Tresund anthracite=kivik-sofa-with-chaise-tresund-anthracite-s09482848
Sofas|SALTSJÖBADEN Sofa with chaise|chaise|749||Tonerud red-brown=saltsjoebaden-sofa-with-chaise-tonerud-red-brown-s89627569;Fridtuna light beige=saltsjoebaden-sofa-with-chaise-fridtuna-light-beige-s29627553;Blekinge white=saltsjoebaden-sofa-with-chaise-blekinge-white-s09627549;Tonerud gray=saltsjoebaden-sofa-with-chaise-tonerud-gray-s69627565
Sofas|KIVIK Sectional, 4-seat with chaise|sectional|1299||Kelinge gray-turquoise=kivik-sectional-4-seat-with-chaise-kelinge-gray-turquoise-s49443063;Tibbleby beige/gray=kivik-sectional-4-seat-with-chaise-tibbleby-beige-gray-s89440581;Tresund light beige=kivik-sectional-4-seat-with-chaise-tresund-light-beige-s79494391;Gunnared medium gray=kivik-sectional-4-seat-with-chaise-gunnared-medium-gray-s69499718;Tallmyra dark green=kivik-sectional-4-seat-with-chaise-tallmyra-dark-green-s09499721
Sofas|UPPLAND Sectional, 4-seat corner|sectional|1699||Kilanda light beige=uppland-sectional-4-seat-corner-kilanda-light-beige-s39442460;Hakebo dark gray=uppland-sectional-4-seat-corner-hakebo-dark-gray-s69442454;Hakebo gray/green=uppland-sectional-4-seat-corner-hakebo-gray-green-s19442456;Blekinge white=uppland-sectional-4-seat-corner-blekinge-white-s49384110
Sofas|FRIHETEN / KLAGSHAMN Sleeper sectional, 3-seat with storage|sectional|979|90 1/2x59 1/2x33 7/8|Faringe light gray=friheten-klagshamn-sleeper-sectional-3-seat-w-storage-faringe-light-gray-s49520240;Skiftebo dark gray=friheten-klagshamn-sleeper-sectional-3-seat-w-storage-skiftebo-dark-gray-s29580739;Faringe brown-orange=friheten-klagshamn-sleeper-sectional-3-seat-w-storage-faringe-brown-orange-s19520246
Sofas|JÄTTEBO Modular corner sofa, 6-seat|sectional|3965||Samsala dark yellow-green=jaettebo-mod-corner-sofa-6-seat-samsala-dark-yellow-green-s29485252;Samsala dark blue=jaettebo-mod-corner-sofa-6-seat-samsala-dark-blue-s99617621;Tonerud gray=jaettebo-mod-corner-sofa-6-seat-tonerud-gray-s79485264;Axvall off-white=jaettebo-mod-corner-sofa-6-seat-axvall-off-white-s59617557;Johanneshov brown-beige=jaettebo-mod-corner-sofa-6-seat-johanneshov-brown-beige-s69618373
Armchairs|STRANDMON Wing chair|wing|299|32 1/4x37 3/4x39 3/4|Nordvalla dark gray=strandmon-wing-chair-nordvalla-dark-gray-90359829;Sulviken blue/beige=strandmon-wing-chair-sulviken-blue-beige-80613166;Talliden beige/brown=strandmon-wing-chair-talliden-beige-brown-30628943;Tommaboda brown-red=strandmon-wing-chair-tommaboda-brown-red-40613173;Tibbleby yellow=strandmon-wing-chair-tibbleby-yellow-20613174;Tommaboda deep beige=strandmon-wing-chair-tommaboda-deep-beige-60613172
Armchairs|OSKARSHAMN Wing chair|wing|449||Tibbleby beige/gray=oskarshamn-wing-chair-tibbleby-beige-gray-30523615;Gunnared black-gray=oskarshamn-wing-chair-gunnared-black-gray-70521662;Tonerud red=oskarshamn-wing-chair-tonerud-red-70521681
Armchairs|POÄNG Armchair|poang|149|26 3/4x32 1/4x39 3/8|birch/Knisa light beige=poaeng-armchair-birch-veneer-knisa-light-beige-s59305928;birch/Gunnared beige=poaeng-armchair-birch-veneer-gunnared-beige-s69501981;birch/Knisa black=poaeng-armchair-birch-veneer-knisa-black-s79305927;birch/Gunnared light green=poaeng-armchair-birch-veneer-gunnared-light-green-s39501906;birch/Kelinge gray-blue=poaeng-armchair-birch-veneer-kelinge-gray-blue-s59625270;birch/Kelinge dark yellow=poaeng-armchair-birch-veneer-kelinge-dark-yellow-s59617717
Armchairs|POÄNG Low-back armchair|poang|139||Katorp natural/beige=poaeng-low-back-armchair-natural-beige-katorp-natural-beige-s09551610;Vissle black=poaeng-low-back-armchair-natural-beige-vissle-black-s59551599;Vissle red=poaeng-low-back-armchair-natural-beige-vissle-red-s89551593
Armchairs|EKENÄSET Armchair|armchair|199|25 1/4x30 3/4x29 7/8|Kilanda light beige=ekenaeset-armchair-kilanda-light-beige-30533493;Kelinge gray-turquoise=ekenaeset-armchair-kelinge-gray-turquoise-90533485;Jonsbyn black=ekenaeset-armchair-jonsbyn-black-80539015
Armchairs|UPPLAND Armchair|armchair|419||Blekinge white=uppland-armchair-blekinge-white-s89384108;Kilanda light beige=uppland-armchair-kilanda-light-beige-s79553842;Hakebo gray-green=uppland-armchair-hakebo-gray-green-s19553840;Hakebo dark gray=uppland-armchair-hakebo-dark-gray-s09553845;Kilanda dark blue=uppland-armchair-kilanda-dark-blue-s39553839
Armchairs|DYVLINGE Swivel chair|swivel|199||Kelinge orange=dyvlinge-swivel-chair-kelinge-orange-40581921;Kelinge beige=dyvlinge-swivel-chair-kelinge-beige-60623859;Kelinge black=dyvlinge-swivel-chair-kelinge-black-80570831;Kelinge green=dyvlinge-swivel-chair-kelinge-green-30570838
Armchairs|ROCKSJÖN Armchair|armchair|199||Kilanda light beige=rocksjoen-armchair-kilanda-light-beige-s49508851;Klovsta gray/white=rocksjoen-armchair-klovsta-gray-white-s09514694;Blekinge white=rocksjoen-armchair-blekinge-white-s69508850
Armchairs|SOTENÄS Armchair|armchair|199||Hakebo red=sotenaes-armchair-hakebo-red-40581916
Armchairs|MORABO Armchair|armchair|279||Gunnared light green/wood=morabo-armchair-gunnared-light-green-wood-s59318327;Gunnared dark gray/wood=morabo-armchair-gunnared-dark-gray-wood-s59318308
Armchairs|ARNÄSVALL Recliner rocker and swivel armchair|armchair|499||Hakebo gray-green=arnaesvall-recliner-rocker-and-swivel-armchair-hakebo-gray-green-90614071;Hakebo beige=arnaesvall-recliner-rocker-and-swivel-armchair-hakebo-beige-50613912
Armchairs|GRYTERYD Recliner rocker armchair|armchair|399||Hakebo dark gray=gryteryd-recliner-rocker-armchair-hakebo-dark-gray-40613903;Hakebo beige=gryteryd-recliner-rocker-armchair-hakebo-beige-20613904
Armchairs|HAVBERG Swivel chair|swivel|549||Grann/Bomstad golden brown=havberg-swivel-chair-grann-bomstad-golden-brown-50531657
Armchairs|STOCKHOLM 2025 Armchair|armchair|399||Djurmo gray/white=stockholm-2025-armchair-djurmo-gray-white-40594754
Armchairs|LILLESÄTER Swivel chair|swivel|299||Axvall off-white=lillesaeter-swivel-chair-axvall-off-white-40618689;Gunnared dark blue=lillesaeter-swivel-chair-gunnared-dark-blue-50618491
Armchairs|VENNGARN 1.5-seat armchair|armchair|799||Johanneshov dark green=venngarn-1-5-seat-armchair-johanneshov-dark-green-70632684;Johanneshov off-white=venngarn-1-5-seat-armchair-johanneshov-off-white-30641911;Johanneshov brown-beige=venngarn-1-5-seat-armchair-johanneshov-brown-beige-50632637
Armchairs|SALTSJÖBADEN Armchair|armchair|319||Tonerud red-brown=saltsjoebaden-armchair-tonerud-red-brown-s09627648;Fridtuna dark gray-blue=saltsjoebaden-armchair-fridtuna-dark-gray-blue-s79627616;Tonerud gray=saltsjoebaden-armchair-tonerud-gray-s99627644
Armchairs|PERSBOL Armchair|armchair|249||brown-red/Tibbleby=persbol-armchair-brown-red-tibbleby-beige-gray-40525925;birch/Tibbleby=persbol-armchair-birch-tibbleby-beige-gray-20525926;black/Tibbleby=persbol-armchair-black-tibbleby-beige-gray-80525914
Armchairs|HERRÅKRA Armchair|armchair|199.99||Vissle gray=herrakra-armchair-vissle-gray-70544734;Skulsta black=herrakra-armchair-skulsta-black-60535551;Diseröd dark yellow=herrakra-armchair-diseroed-dark-yellow-40535547
Armchairs|SKÅLBODA Armchair|armchair|99.99||orange=skalboda-armchair-orange-40555309;black=skalboda-armchair-black-90554388;white=skalboda-armchair-white-20582035
Coffee & side tables|LACK Coffee table|coffee|29.99|35 3/8x21 5/8|black-brown=lack-coffee-table-black-brown-40104294;white stained oak effect=lack-coffee-table-white-stained-oak-effect-50319029;white=lack-coffee-table-white-90449905
Coffee & side tables|LACK Coffee table, large|coffee|49.99|46 1/2x30 3/4x17 3/4|black-brown=lack-coffee-table-black-brown-00104291;white=lack-coffee-table-white-80449901;white stained oak effect=lack-coffee-table-white-stained-oak-effect-40431535
Coffee & side tables|STOCKHOLM Coffee table|coffee|449.99|70 7/8x23 1/4|walnut veneer=stockholm-coffee-table-walnut-veneer-70239710
Coffee & side tables|UGGLERUM Coffee table|coffee|199.99|51 1/8x25 5/8|walnut veneer=ugglerum-coffee-table-walnut-veneer-60627980
Coffee & side tables|VITTSJÖ Coffee table|coffeeround|89.99|29 1/2|light beige/glass=vittsjoe-coffee-table-light-beige-glass-30604348;black-brown/glass=vittsjoe-coffee-table-black-brown-glass-80213309
Coffee & side tables|ÖRTRÄSK Coffee table|coffee|199.99|43 1/4x26 3/4|brown ash veneer=oertraesk-coffee-table-brown-ash-veneer-10635845;black ash veneer=oertraesk-coffee-table-black-ash-veneer-30635849
Coffee & side tables|TRANERED Coffee table|coffee|199.99|35 3/8x35 3/8|dark-brown=tranered-coffee-table-dark-brown-10608998
Coffee & side tables|BORGEBY Coffee table|coffeeround|199.99|27 1/2|birch veneer=borgeby-coffee-table-birch-veneer-70389356;black=borgeby-coffee-table-black-30500355
Coffee & side tables|HOLMERUD Coffee table|coffee|89.99|35 3/8x21 5/8|oak effect=holmerud-coffee-table-oak-effect-90540706;dark-brown=holmerud-coffee-table-dark-brown-00541418
Coffee & side tables|ÖSTAVALL Adjustable coffee table|coffeeround|199.99|35 3/8|black=oestavall-adjustable-coffee-table-black-40534152;white=oestavall-adjustable-coffee-table-white-00530066
Coffee & side tables|TONSTAD Coffee table|coffee|349.99|33 1/8x32 1/4|oak veneer=tonstad-coffee-table-oak-veneer-10489311;off-white=tonstad-coffee-table-off-white-90491560
Coffee & side tables|TORSJÖ Coffee table|coffeeround|169.99|34 5/8|gold effect/glass=torsjoe-coffee-table-gold-effect-glass-50590406
Coffee & side tables|ÄMMARYD Coffee table|coffee|59.99|38 5/8x23 1/4|white=aemmaryd-coffee-table-white-00609125;gray=aemmaryd-coffee-table-gray-40609128
Coffee & side tables|JAKOBSFORS Coffee table|coffeeround|99.99|31 1/2|dark-brown stained oak veneer=jakobsfors-coffee-table-dark-brown-stained-oak-veneer-50515167
Coffee & side tables|VALNÄS Coffee table|coffee|299.99|46 1/2x28 3/8|oak veneer=valnaes-coffee-table-oak-veneer-20628038
Coffee & side tables|JÄTTESTA Coffee table|coffee|149.99|31 1/2x31 1/2|white/light bamboo=jaettesta-coffee-table-white-light-bamboo-30538792;black=jaettesta-coffee-table-black-80521911
Coffee & side tables|VITTSJÖ Nesting tables, set of 2|coffee|129.99|35 3/8x19 5/8|light beige/glass=vittsjoe-nesting-tables-set-of-2-light-beige-glass-90604350;black-brown/glass=vittsjoe-nesting-tables-set-of-2-black-brown-glass-80215332
Coffee & side tables|LACK Side table|side|16.99|21 5/8x21 5/8|white stained oak effect=lack-side-table-white-stained-oak-effect-70319028;black-brown=lack-side-table-black-brown-80104268;white=lack-side-table-white-30449908
Coffee & side tables|HOLMERUD Side table|side|59.99|31 1/2x12 1/4|oak effect=holmerud-side-table-oak-effect-40541421;dark-brown=holmerud-side-table-dark-brown-20538721
Coffee & side tables|GLADOM Tray table|side|19.99|17 1/2x20 5/8|black=gladom-tray-table-black-50411990;dark gray-green=gladom-tray-table-dark-gray-green-70578451;white=gladom-tray-table-white-70337819;light blue=gladom-tray-table-light-blue-10534002
TV & media|HEMNES TV unit|tv|379.99|58 1/4x18 1/2x22 1/2|white stain/light brown=hemnes-tv-unit-white-stain-light-brown-10413528;black-brown=hemnes-tv-unit-black-brown-30334506;white stain=hemnes-tv-unit-white-stain-40349569
TV & media|HEMNES TV unit, wide|tv|449.99|72x18 1/2x22 1/2|white stain=hemnes-tv-unit-white-stain-30566049;black-brown=hemnes-tv-unit-black-brown-50566048
TV & media|KALLAX TV unit|tv|79.99|57 3/4x23 1/2|black-brown=kallax-tv-unit-black-brown-90574881;white stained oak effect=kallax-tv-unit-white-stained-oak-effect-50574883;white=kallax-tv-unit-white-00574885
TV & media|KALLAX TV bench with underframe|tv|109.99|57 7/8x15 3/8x30 3/4|black-brown=kallax-tv-bench-with-underframe-black-brown-s59569434;white=kallax-tv-bench-with-underframe-white-s69569438
TV & media|BRIMNES TV unit|tv|99.99|47 1/4x16 1/8x20 7/8|black=brimnes-tv-unit-black-90569484;white=brimnes-tv-unit-white-60569485
TV & media|BRIMNES TV unit, large|tv|199.99|70 7/8x16 1/8x20 7/8|black=brimnes-tv-unit-black-40569486;white=brimnes-tv-unit-white-20569487
TV & media|BRIMNES TV unit, extra large|tv|249.99|85 1/8x16 1/4x21 1/8|white=brimnes-tv-unit-white-60593094;black=brimnes-tv-unit-black-20593091
TV & media|BESTÅ TV unit|tv|90|70 7/8x15 3/4x15|black-brown=besta-tv-unit-black-brown-40565775;white=besta-tv-unit-white-00565777;white stained oak effect=besta-tv-unit-white-stained-oak-effect-20576001;dark gray=besta-tv-unit-dark-gray-40575227
TV & media|BESTÅ TV bench with doors|tv|225|70 7/8x16 1/2x15|white/Lappviken white=besta-tv-unit-with-doors-white-lappviken-white-s49568048;black-brown/Lappviken=besta-tv-unit-with-doors-black-brown-lappviken-black-brown-s99568036;black-brown/oak veneer=besta-tv-bench-with-doors-black-brown-bjoerkoeviken-oak-veneer-s59622907
TV & media|BESTÅ TV bench with doors, wide|tv|365|94 1/2x16 1/2x15|white/Lappviken white=besta-tv-bench-with-doors-white-lappviken-white-s09603609;black-brown/Lappviken=besta-tv-bench-with-doors-black-brown-lappviken-black-brown-s59603602;dark gray=besta-tv-bench-with-doors-dark-gray-lappviken-dark-gray-s39603603
TV & media|LACK TV unit|tv|64.99|63x13 3/4x14 1/8|black-brown=lack-tv-unit-black-brown-60566062;white=lack-tv-unit-white-40566063
TV & media|FJÄLLBO TV unit|tv|299.99|78x17 3/4x21 1/4|black=fjaellbo-tv-unit-black-00579034
TV & media|SKRUVBY TV unit|tv|99.99|61 3/8x14 3/4x23 5/8|black-blue=skruvby-tv-unit-black-blue-10542747;white=skruvby-tv-unit-white-90542748
TV & media|BYÅS TV unit|tv|149.99|63x16 1/2x17 3/4|high gloss white=byas-tv-unit-high-gloss-white-00565782
TV & media|STOCKHOLM 2025 TV unit with sliding doors|tv|499.99|70 3/8x16 1/2x22 1/8|oak veneer=stockholm-2025-tv-unit-with-sliding-doors-oak-veneer-90586638
TV & media|TONSTAD TV unit|tv|449.99|70 1/4x14 5/8x21 5/8|brown stained oak veneer=tonstad-tv-unit-brown-stained-oak-veneer-50562026;oak veneer=tonstad-tv-unit-oak-veneer-60542962
TV & media|HAVSTA TV unit with base|tv|279.99|63x18 1/2x24 3/8|black=havsta-tv-unit-with-base-black-30542690;white=havsta-tv-unit-with-base-white-10542686;gray-beige=havsta-tv-unit-with-base-gray-beige-10542691
TV & media|FRYKSÅS TV unit|tv|449.99|61 3/4x16 1/8x19 1/8|rattan=fryksas-tv-unit-rattan-80579327
TV & media|EKET Media storage combination|tv|336|82 5/8x13 3/4x13 3/4|brown walnut effect=eket-media-storage-combination-brown-walnut-effect-s69580983;white=eket-media-storage-combination-white-s29580980
Bookcases & shelves|BILLY Bookcase|bookcase|65|31 1/2x11x79 1/2|white=billy-bookcase-white-20522046;brown walnut effect=billy-bookcase-brown-walnut-effect-50508652;black oak effect=billy-bookcase-black-oak-effect-40477340;dark-brown oak effect=billy-bookcase-dark-brown-oak-effect-80492782;oak effect=billy-bookcase-oak-effect-10508932
Bookcases & shelves|BILLY Bookcase, narrow|bookcase|59|15 3/4x11x79 1/2|white=billy-bookcase-white-50522040;blue=billy-bookcase-blue-40594928;brown walnut effect=billy-bookcase-brown-walnut-effect-80508641;black oak effect=billy-bookcase-black-oak-effect-70477334;oak effect=billy-bookcase-oak-effect-60477382
Bookcases & shelves|BILLY Bookcase, low|bookcase|49|31 1/2x11x41 3/4|white=billy-bookcase-white-90522043;brown walnut effect=billy-bookcase-brown-walnut-effect-30508648;black oak effect=billy-bookcase-black-oak-effect-00477337;oak effect=billy-bookcase-oak-effect-90477385
Bookcases & shelves|BILLY Bookcase combination|bookcase|130|63x11x79 1/2|white=billy-bookcase-white-s89581514;brown walnut effect=billy-bookcase-combination-brown-walnut-effect-s99581815;oak effect=billy-bookcase-combination-oak-effect-s59581817
Bookcases & shelves|BILLY Bookcase with height extension|bookcase|95|31 1/2x11x93 1/4|white=billy-bookcase-with-height-extension-unit-white-s59638673;brown walnut effect=billy-bookcase-with-height-extension-unit-brown-walnut-effect-s39581880;oak effect=billy-bookcase-with-height-extension-unit-oak-effect-s89581887
Bookcases & shelves|BILLY / OXBERG Bookcase with doors|bookcase|125|31 1/2x11 3/4x79 1/2|white=billy-oxberg-bookcase-with-doors-white-s39581494;brown walnut effect=billy-oxberg-bookcase-with-doors-brown-walnut-effect-s49483365;oak effect=billy-oxberg-bookcase-with-doors-oak-effect-s09483367;black oak effect=billy-oxberg-bookcase-with-doors-black-oak-effect-s79483364
Bookcases & shelves|BILLY Bookcase with glass doors|bookcase|199|31 1/2x11 3/4x79 1/2|dark blue=billy-bookcase-with-glass-doors-dark-blue-20323805
Bookcases & shelves|HEMNES Bookcase|bookcase|349|35 3/8x77 1/2|gray-green/light brown=hemnes-bookcase-gray-green-light-brown-stained-40596159;white stain/light brown=hemnes-bookcase-white-stain-light-brown-60413502;white stain=hemnes-bookcase-white-stain-90371765;black-brown=hemnes-bookcase-black-brown-20371764
Bookcases & shelves|BRIMNES Bookcase|bookcase|149|23 5/8x74 3/4|white=brimnes-bookcase-white-90301225;black=brimnes-bookcase-black-40301223
Bookcases & shelves|GERSBY Bookcase|bookcase|39.99|23 5/8x70 7/8|white=gersby-bookcase-white-70261131
Bookcases & shelves|SKRUVBY Bookcase|bookcase|99|23 5/8x55 1/8|black-blue=skruvby-bookcase-black-blue-20520354;white=skruvby-bookcase-white-40503546
Bookcases & shelves|LAIVA Bookcase|bookcase|39.99|24 3/8x65|black-brown=laiva-bookcase-black-brown-40178591
Bookcases & shelves|BAGGEBO Bookcase|bookcase|32.99|19 5/8x9 7/8x63|white=baggebo-bookcase-white-20436713
Bookcases & shelves|KALLAX Shelf unit, 2x2|kallax|49.99|30 1/8x15 3/8x30 1/8|white=kallax-shelf-unit-white-20631639;white stained oak effect=kallax-shelf-unit-white-stained-oak-effect-20637293;black-brown=kallax-shelf-unit-black-brown-70637304
Bookcases & shelves|KALLAX Shelf unit, 4x4|kallax|179.99|57 7/8x15 3/8x57 5/8|white=kallax-shelf-unit-white-10637302;black-brown=kallax-shelf-unit-black-brown-50637300
Bookcases & shelves|EKENABBEN Open shelf unit|bookcase|49|27 1/2x13 3/8x33 7/8|aspen/white=ekenabben-open-shelf-unit-aspen-white-10487816;aspen/blue=ekenabben-open-shelf-unit-aspen-blue-40596395
Bookcases & shelves|IVAR Cabinet|cabinet|110|31x12x33|pine=ivar-cabinet-pine-40033763
Bookcases & shelves|HAUGA High cabinet with 2 doors|cabinet|199|27 1/2x78 3/8|white=hauga-high-cabinet-with-2-doors-white-20415046;gray=hauga-high-cabinet-with-2-doors-gray-60415054
Bookcases & shelves|STOCKHOLM 2025 Cabinet with sliding doors|cabinet|449|49 1/4x18 1/2x43 1/4|rattan/pine=stockholm-2025-cabinet-with-sliding-doors-rattan-pine-70586639
Beds|MALM Bed frame, Queen|bed|299|66 1/8x83 1/8x39 3/8|dark-brown veneer/Luröy=malm-bed-frame-dark-brown-veneer-luroey-s49574365
Beds|MALM High bed frame with 2 storage boxes, Queen|bed|399||white/Luröy=malm-high-bed-frame-2-storage-boxes-white-luroey-s79175978
Beds|MALM Storage bed, Queen|bed|599||white=malm-storage-bed-white-70404818
Beds|TARVA Bed frame, Queen|bed|199||pine/Luröy=tarva-bed-frame-pine-luroey-s29007794
Beds|BRIMNES Bed frame with storage and headboard, Queen|bed|549||black/Luröy=brimnes-bed-frame-with-storage-headboard-black-luroey-s79129608
Beds|BRIMNES Bed frame with storage, Queen|bed|399||white/Luröy=brimnes-bed-frame-with-storage-white-luroey-s09007554
Beds|RAMNEFJÄLL Upholstered bed frame, Queen|bed|279||Idekulla beige=ramnefjaell-upholstered-bed-frame-idekulla-beige-luroey-s29627256
Beds|SLATTUM Upholstered bed frame, Queen|bed|149||Vissle dark gray=slattum-upholstered-bed-frame-vissle-dark-gray-70571256
Beds|VIHALS Bed frame with 2 storage boxes, Queen|bed|239||white/Luröy=vihals-bed-frame-with-2-storage-boxes-white-luroey-s89581986
Beds|RÅDMANSÖ Bed frame, Queen|bed|249||brown walnut effect=radmansoe-bed-frame-brown-walnut-effect-40599172
Beds|STJÄRNÖ Bed frame, Queen|bed|229||anthracite=stjaernoe-bed-frame-anthracite-40570183
Beds|TONSTAD Bed frame, Queen|bed|399||oak veneer=tonstad-bed-frame-oak-veneer-20603622
Beds|MELLGRUND Bed frame, Queen|bed|199||off-white=mellgrund-bed-frame-off-white-50603767
Beds|IDANÄS Upholstered storage bed, Queen|bed|849||Naggen beige=idanaes-upholstered-storage-bed-naggen-beige-20588103
Beds|GLADSTAD Upholstered bed frame, Queen|bed|219||Kabusa light gray=gladstad-upholstered-bed-frame-kabusa-light-gray-10490461
Beds|SONGESAND Bed frame, Queen|bed|249||brown/Luröy=songesand-bed-frame-brown-luroey-s59241069
Beds|NEIDEN Bed frame, Twin|bedtwin|69||pine=neiden-bed-frame-pine-80395248
Beds|VEVELSTAD Bed frame, Queen|bed|149||white=vevelstad-bed-frame-white-50506436
Beds|GULLABERG Bed frame, Queen|bed|349||white/Luröy=gullaberg-bed-frame-white-luroey-s69614515
Beds|MANDAL Bed frame with headboard, Queen|bed|799|63x78 3/4|birch/white=mandal-bed-frame-with-headboard-birch-white-s89094948
Beds|TÄRNKULLEN Upholstered bed frame, Queen|bed|419||Vissle beige=taernkullen-upholstered-bed-frame-vissle-beige-luroey-s29564372
Beds|HEMNES Daybed frame with 3 drawers|daybed|379||white=hemnes-daybed-frame-with-3-drawers-white-30349329
Beds|VIHALS Day-bed frame with storage, Twin|daybed|259||white=vihals-day-bed-frame-with-storage-white-s09571590
Beds|KNARREVIK Nightstand|nightstand|14.99|16 1/2x13 1/4x20 1/2|black=knarrevik-nightstand-black-20569977
Beds|HEMNES Nightstand|nightstand|129.99|18 1/8x13 3/4x27 1/2|white stain=hemnes-nightstand-white-stain-20200456
Beds|TARVA Nightstand|nightstand|79.99|18 7/8x15 3/8x24 3/8|pine=tarva-nightstand-pine-50219609
Dressers|HEMNES 8-drawer dresser|dresser|449.99|63x19 5/8x37 3/4|black-brown=hemnes-8-drawer-dresser-black-brown-30576190;white stain=hemnes-8-drawer-dresser-white-stain-10576191
Dressers|HEMNES 6-drawer dresser|dresser|399.99|42 1/2x51 5/8|white stain=hemnes-6-drawer-dresser-white-stain-00576196;black-brown=hemnes-6-drawer-dresser-black-brown-60576198
Dressers|STORKLINTA 6-drawer dresser, wide|dresser|249.99|55 1/8x18 7/8x29 1/2|white=storklinta-6-drawer-dresser-white-anchor-unlock-function-60561248;dark-brown/oak effect=storklinta-6-drawer-dresser-dark-brown-oak-effect-anchor-unlock-function-50561244;oak effect=storklinta-6-drawer-dresser-oak-effect-anchor-unlock-function-00561246
Dressers|STORKLINTA 6-drawer dresser, tall|dresser|229.99|27 1/2x18 7/8x47 1/4|white=storklinta-6-drawer-dresser-white-anchor-unlock-function-10559281;dark-brown/oak effect=storklinta-6-drawer-dresser-dark-brown-oak-effect-anchor-unlock-function-70559278;gray/green=storklinta-6-drawer-dresser-gray-green-anchor-unlock-function-50621064;oak effect=storklinta-6-drawer-dresser-oak-effect-anchor-unlock-function-50559279
Dressers|STORKLINTA 4-drawer dresser|dresser|179.99|27 1/2x18 7/8x38 5/8|white=storklinta-4-drawer-dresser-white-anchor-unlock-function-40559289;dark-brown/oak effect=storklinta-4-drawer-dresser-dark-brown-oak-effect-anchor-unlock-function-60559288;oak effect=storklinta-4-drawer-dresser-oak-effect-anchor-unlock-function-20559290
Dressers|STORKLINTA 3-drawer dresser|dresser|129.99|27 1/2x18 7/8x29 1/2|white=storklinta-3-drawer-dresser-white-anchor-unlock-function-00559291;dark-brown oak effect=storklinta-3-drawer-dresser-dark-brown-oak-effect-anchor-unlock-function-60559293;gray/green=storklinta-3-drawer-dresser-gray-green-anchor-unlock-function-80574645
Dressers|LILLBERGET 6-drawer dresser|dresser|149.99|55 1/8x16 7/8x26 3/4|white=lillberget-6-drawer-dresser-white-30639852
Dressers|LILLBERGET 3-drawer dresser|dresser|79.99|27 1/2x16 7/8x26 3/4|white=lillberget-3-drawer-dresser-white-50639851
Dressers|STOREMOLLA 8-drawer dresser|dresser|479.99|67 3/8x19 5/8x35 7/8|light gray-beige stained=storemolla-8-drawer-dresser-light-grey-beige-stained-80522393;gray-brown stained=storemolla-8-drawer-dresser-gray-brown-stained-60522394
Dressers|RÅDMANSÖ 6-drawer dresser|dresser|349.99|62 5/8x18 7/8x31 7/8|brown walnut effect=radmansoe-6-drawer-dresser-brown-walnut-effect-40593839
Dressers|FÅGELFJÄLLET 8-drawer dresser|dresser|379.99|63x20 1/8x39 3/4|off-white=fagelfjaellet-8-drawer-dresser-off-white-40627995;dark gray-blue=fagelfjaellet-8-drawer-dresser-dark-gray-blue-70628248;black oak effect=fagelfjaellet-8-drawer-dresser-black-oak-effect-00611637
Dressers|FÅGELFJÄLLET 6-drawer dresser|dresser|279.99|32 1/4x20 1/8x48 3/8|off-white=fagelfjaellet-6-drawer-dresser-off-white-70627994;dark gray-blue=fagelfjaellet-6-drawer-dresser-dark-gray-blue-10628246;black oak effect=fagelfjaellet-6-drawer-dresser-black-oak-effect-30611645
Dressers|FÅGELFJÄLLET 3-drawer dresser|dresser|179.99|32 1/4x20 1/8x30 3/4|off-white=fagelfjaellet-3-drawer-dresser-off-white-30627991;dark gray-blue=fagelfjaellet-3-drawer-dresser-dark-gray-blue-60628244;black oak effect=fagelfjaellet-3-drawer-dresser-black-oak-effect-90598603
Dressers|BRIMNES 4-drawer dresser|dresser|229.99|30 3/4x18 1/8x48 7/8|black=brimnes-4-drawer-dresser-black-70574245;white=brimnes-4-drawer-dresser-white-20572833;gray/frosted glass=brimnes-4-drawer-dresser-gray-frosted-glass-10598391
Dressers|BRIMNES 3-drawer dresser|dresser|179.99|30 3/4x18 1/8x37 3/8|white=brimnes-3-drawer-dresser-white-40572832;black=brimnes-3-drawer-dresser-black-20574243;gray/frosted glass=brimnes-3-drawer-dresser-gray-frosted-glass-30598390
Dressers|GULLABERG 8-drawer dresser|dresser|379.99|66 1/8x18 7/8x39 3/8|white=gullaberg-8-drawer-dresser-white-anchor-unlock-function-00590395;gray=gullaberg-8-drawer-dresser-gray-anchor-unlock-function-80590396
Dressers|GULLABERG 3-drawer dresser|dresser|199.99|39x18 7/8x39 3/8|white=gullaberg-3-drawer-dresser-white-anchor-unlock-function-10561769;yellow=gullaberg-3-drawer-dresser-yellow-60593447;gray=gullaberg-3-drawer-dresser-gray-anchor-unlock-function-30561768
Dressers|RAST 6-drawer dresser|dresser|129.99|48 7/8x26 3/4|pine=rast-6-drawer-dresser-pine-00582164
Dressers|RAST 3-drawer dresser|dresser|69.99|24 3/8x26 3/4|pine=rast-3-drawer-dresser-pine-70582165
Dressers|HAUGA 6-drawer dresser|dresser|279.99|54 3/8x18 1/8x33 1/8|white=hauga-6-drawer-dresser-white-60581538;gray=hauga-6-drawer-dresser-gray-20581535
Dressers|VIHALS 6-drawer dresser|dresser|249.99|27 1/2x18 1/2x47 1/4|white=vihals-6-drawer-dresser-white-anchor-unlock-function-90483249
Dressers|ANKARUDDEN 4-drawer dresser|dresser|229.99|31 5/8x18 7/8x42 1/4|oak effect=ankarudden-4-drawer-dresser-oak-effect-40627146
Dressers|ANKARUDDEN 6-drawer dresser|dresser|299.99|54 1/2x18 7/8x34 3/8|oak effect=ankarudden-6-drawer-dresser-with-2-inner-drawers-oak-effect-80598057
Wardrobes|PAX / GRIMO Wardrobe|wardrobe|445|39 3/8x23 5/8x79 1/4|white/white=pax-grimo-wardrobe-combination-white-white-s69560819
Wardrobes|PAX / GRIMO Wardrobe, tall|wardrobe|445|39 3/8x23 5/8x93 1/8|white/white=pax-grimo-wardrobe-combination-white-white-s69560800
Wardrobes|PAX / BERGSBO Wardrobe|wardrobe|830|59x23 5/8x79 1/4|white/white=pax-bergsbo-wardrobe-combination-white-white-s39559054
Wardrobes|PAX Wardrobe combination|wardrobe|740|68 7/8x22 7/8x79 1/4|white=pax-wardrobe-combination-white-s19560727
Wardrobes|PAX / FORSAND Wardrobe|wardrobe|940|72 7/8x23 5/8x79 1/8|white/oak effect=pax-forsand-wardrobe-combination-white-white-oak-effect-s39635067;gray-beige/oak effect=pax-forsand-wardrobe-combination-gray-beige-gray-beige-oak-effect-s59607271;dark gray/oak effect=pax-forsand-wardrobe-combination-dark-gray-dark-gray-oak-effect-s29607263
Wardrobes|PAX / MEHAMN Wardrobe with sliding doors|wardrobe|1220|78 3/4x26x79 1/4|white/oak effect=pax-mehamn-wardrobe-with-sliding-doors-white-white-double-sided-oak-effect-s59608869;gray-beige/walnut=pax-mehamn-wardrobe-with-sliding-doors-gray-beige-black-double-sided-walnut-s39608653;dark gray/walnut=pax-mehamn-wardrobe-with-sliding-doors-dark-gray-black-double-sided-walnut-s19608649
Wardrobes|BRIMNES Wardrobe with 3 doors|wardrobe|249.99|46x19 3/4x74 3/4|white=brimnes-wardrobe-with-3-doors-white-90574800;black=brimnes-wardrobe-with-3-doors-black-00576139;gray=brimnes-wardrobe-with-3-doors-gray-70598393
Wardrobes|BRIMNES Wardrobe with 2 doors|wardrobe|199.99|30 3/4x19 5/8x74 3/4|white=brimnes-wardrobe-with-2-doors-white-30574799;black=brimnes-wardrobe-with-2-doors-black-40576137;gray=brimnes-wardrobe-with-2-doors-gray-90598392
Wardrobes|KLEPPSTAD Wardrobe with 3 doors|wardrobe|199.99|46 1/8x21 5/8x69 1/4|white=kleppstad-wardrobe-with-3-doors-white-20441757
Wardrobes|KLEPPSTAD Wardrobe with 2 doors|wardrobe|149.99|31 1/4x21 5/8x69 1/4|white=kleppstad-wardrobe-with-2-doors-white-90586803
Wardrobes|KLEPPSTAD Wardrobe with sliding doors|wardrobe|229.99|46 1/8x21 5/8x69 1/4|white=kleppstad-wardrobe-with-sliding-doors-white-90437238
Wardrobes|RÅDMANSÖ Wardrobe|wardrobe|349.99|46 5/8x25 3/8x74 5/8|brown walnut effect=radmansoe-wardrobe-brown-walnut-effect-00593841
Wardrobes|ANKARUDDEN Wardrobe with sliding doors|wardrobe|279.99|38 3/4x23 5/8x74 3/4|oak effect=ankarudden-wardrobe-with-sliding-doors-oak-effect-00627153
Wardrobes|FÅGELFJÄLLET Wardrobe with 2 doors|wardrobe|279.99|32 1/4x23 5/8x76 3/8|off-white=fagelfjaellet-wardrobe-with-2-doors-off-white-20627996;dark gray-blue=fagelfjaellet-wardrobe-with-2-doors-dark-gray-blue-00628242;black oak effect=fagelfjaellet-wardrobe-with-2-doors-black-oak-effect-50611630
Wardrobes|HAUGA Wardrobe with sliding doors|wardrobe|299.99|46 1/2x21 5/8x78 3/8|gray=hauga-wardrobe-with-sliding-doors-gray-60407271;white=hauga-wardrobe-with-sliding-doors-white-60456916
Wardrobes|GURSKEN Wardrobe with 2 doors|wardrobe|129.99|23 3/8x21 5/8x73 1/8|light beige=gursken-wardrobe-with-2-doors-light-beige-60586809
Wardrobes|GULLABERG Wardrobe|wardrobe|499.99|50 3/8x25 1/4x79 1/8|white=gullaberg-wardrobe-white-70573953;gray=gullaberg-wardrobe-gray-50573954
Wardrobes|RAKKESTAD Wardrobe with 3 doors|wardrobe|249.99|46 1/8x69 1/4|black-brown=rakkestad-wardrobe-with-3-doors-black-brown-00453765
Desks|LAGKAPTEN / ALEX Desk|desk|239.99|55 1/8x23 5/8|white=lagkapten-alex-desk-white-s99431982;gray/wood effect=lagkapten-alex-desk-gray-wood-effect-s19585450;black-brown/white=lagkapten-alex-desk-black-brown-white-s09432189;black-brown=lagkapten-alex-desk-black-brown-s79432195
Desks|LAGKAPTEN / ALEX Desk, small|desk|139.99|47 1/4x23 5/8|white=lagkapten-alex-desk-white-s69416817;black-brown/black=lagkapten-alex-desk-black-brown-black-s89417057;gray/wood effect=lagkapten-alex-desk-gray-wood-effect-black-s19584926
Desks|LAGKAPTEN / ALEX Desk, long|desk|277.49|78 3/4x23 5/8|white=lagkapten-alex-desk-white-s59417619;black-brown/black=lagkapten-alex-desk-black-brown-black-s69417690
Desks|LAGKAPTEN / ADILS Desk|desk|79.99|55 1/8x23 5/8|white=lagkapten-adils-desk-white-s59417153;black-brown/black=lagkapten-adils-desk-black-brown-black-s79417473;gray/wood effect=lagkapten-adils-desk-gray-wood-effect-black-s79585372
Desks|LINNMON / ADILS Desk|desk|49.99|39 3/8x23 5/8|white=linnmon-adils-table-white-s29932181;black-brown=linnmon-adils-desk-black-brown-s09416368
Desks|LAGKAPTEN / LINNMON L-shaped desk|desk|107.98|47 1/4x63|white=lagkapten-linnmon-l-shaped-desk-white-s39627977;black-brown/black=lagkapten-linnmon-l-shaped-desk-black-brown-black-s59627981
Desks|MITTZON Desk|desk|379.99|55 1/8x31 1/2|walnut veneer/black=mittzon-desk-walnut-veneer-black-s89528140;birch veneer/white=mittzon-desk-birch-veneer-white-s49528118;white=mittzon-desk-white-s59528113
Desks|ANFALLARE / ALEX Desk|desk|229.99|55 1/8x25 5/8|bamboo/white=anfallare-alex-desk-bamboo-white-s59417742;bamboo/black-brown=anfallare-alex-desk-bamboo-black-brown-s89417745
Desks|TROTTEN Desk|desk|209.99|63x31 1/2|white=trotten-desk-white-s79621921;ash effect/white=trotten-desk-ash-effect-white-s39621923
Desks|MICKE Desk|desk|109.99|41 3/8x19 5/8x29 1/2|white=micke-desk-white-80213074
Desks|KALLAX / LAGKAPTEN Workstation|desk|149.98||white=kallax-lagkapten-workstation-white-s49614385;black/black-brown=kallax-lagkapten-workstation-black-black-brown-s79614384
Desks|ALEX Drawer unit|drawers|95|14 1/8x27 1/2|white=alex-drawer-unit-white-00473546;black-brown=alex-drawer-unit-black-brown-60473548;dark gray=alex-drawer-unit-dark-gray-60588894
Desk chairs|MARKUS Office chair|deskchair|299.99|24 3/8x23 5/8x50 3/4|Vissle dark gray=markus-office-chair-vissle-dark-gray-90289172;Vissle light gray=markus-office-chair-vissle-light-gray-30521862
Desk chairs|FLINTAN Office chair|deskchair|99.99||beige=flintan-office-chair-beige-00492205;black=flintan-office-chair-black-90489029
Desk chairs|FLINTAN Office chair with armrests|deskchair|119.99||beige=flintan-office-chair-with-armrests-beige-s49424465;black=flintan-office-chair-with-armrests-black-s29424471
Desk chairs|CENTERHALV Office chair|deskchair|199.99||black=centerhalv-office-chair-black-10601124
Desk chairs|MILLBERGET Swivel chair|deskchair|129.99||Murum black=millberget-swivel-chair-murum-black-00489397;Murum beige=millberget-swivel-chair-murum-beige-90489393
Desk chairs|HATTEFJÄLL Office chair with armrests|deskchair|399.99||Gunnared beige/white=hattefjaell-office-chair-with-armrests-gunnared-beige-white-00538958;Gunnared medium gray/white=hattefjaell-office-chair-with-armrests-gunnared-medium-gray-white-00538963;Gunnared dark gray/black=hattefjaell-office-chair-with-armrests-gunnared-dark-gray-black-20538976
Desk chairs|ALEFJÄLL Office chair|deskchair|399.99||Glose black=alefjaell-office-chair-glose-black-10367461
Desk chairs|TOSSBERG / MALSKÄR Swivel chair|deskchair|294.99||Gunnared beige/white=tossberg-malskaer-swivel-chair-gunnared-beige-white-s19508230;Gunnared dark gray/black=tossberg-malskaer-swivel-chair-gunnared-dark-gray-black-s89508236;Grann black/black=tossberg-malskaer-swivel-chair-grann-black-black-s19508174
Desk chairs|KRYLBO Swivel chair|deskchair|129.99||Tonerud dark beige=krylbo-swivel-chair-tonerud-dark-beige-70573590;Tonerud blue=krylbo-swivel-chair-tonerud-blue-30573592
Desk chairs|LOBERGET / MALSKÄR Swivel chair|deskchair|59.99||white=loberget-malskaer-swivel-chair-white-s19445469;white/black=loberget-malskaer-swivel-chair-white-black-s29488571
Desk chairs|ÖRFJÄLL Swivel chair|deskchair|99.99||white/Vissle light gray=oerfjaell-swivel-chair-white-vissle-light-gray-s99590985;white/Vissle dark blue=oerfjaell-swivel-chair-white-vissle-dark-blue-s49590983;black/Vissle red=oerfjaell-swivel-chair-black-vissle-red-s29590984
Desk chairs|ROSENTORP Swivel chair|deskchair|159.99||white/Kilanda light beige=rosentorp-swivel-chair-white-kilanda-light-beige-00576549
Desk chairs|MATCHSPEL Gaming chair|deskchair|229.99||Bomstad light gray=matchspel-gaming-chair-bomstad-light-gray-30571531;Bomstad black=matchspel-gaming-chair-bomstad-black-40507605
Desk chairs|STYRSPEL Gaming chair|deskchair|299.99||dark gray/gray=styrspel-gaming-chair-dark-gray-gray-50522035;red=styrspel-gaming-chair-red-70613058
Desk chairs|BÄSTBOLL Gaming chair|deskchair|399.99||black=baestboll-gaming-chair-black-mjuk-black-20586255;blue/light gray=baestboll-gaming-chair-blue-mjuk-light-gray-20585963
Desk chairs|LÖPARBANA Gaming chair|deskchair|139.99||Vissle dark gray=loeparbana-gaming-chair-vissle-dark-gray-30586330;Vissle green=loeparbana-gaming-chair-vissle-green-10586331
Desk chairs|HUVUDSPELARE Gaming chair|deskchair|89.99||black=huvudspelare-gaming-chair-black-70507604
Desk chairs|SMÄLLEN Swivel chair|deskchair|29.99||black=smaellen-swivel-chair-black-00503435
Dining|LISABO Table, round|roundtable|299.99|41 3/8|ash veneer=lisabo-table-ash-veneer-40416498;black/ash veneer=lisabo-table-black-ash-veneer-50416501
Dining|LISABO Table|table|299.99|55 1/8x30 3/4|ash veneer=lisabo-table-ash-veneer-70294339;black/ash veneer=lisabo-table-black-ash-veneer-80382439
Dining|LISABO Table, long|table|349.99|78 3/4x30 3/4|ash veneer=lisabo-table-ash-veneer-10563773;black/ash veneer=lisabo-table-black-ash-veneer-20563782
Dining|MÖRBYLÅNGA Table|table|599.99|55x33|oak veneer brown stained=moerbylanga-table-oak-veneer-brown-stained-50386245
Dining|MÖRBYLÅNGA Table, long|table|899.99|86 5/8x39 3/8|oak veneer brown stained=moerbylanga-table-oak-veneer-brown-stained-20293766
Dining|MÖRBYLÅNGA Table, round|roundtable|799.99|57 1/8|oak veneer brown stained=moerbylanga-table-oak-veneer-brown-stained-60412885
Dining|SKOGSTA Dining table|table|649.99|92 1/2x39 3/8|acacia/black=skogsta-dining-table-acacia-black-70419264
Dining|SKOGSTA Table|table|499.99|63x31 7/8x29 1/8|acacia/black=skogsta-table-acacia-black-00452643
Dining|ÅLHULT Table|table|169.99|47 1/4x31 1/2|beige/brown=alhult-table-beige-brown-00597919;black/brown=alhult-table-black-brown-40600793
Dining|ÅLHULT Extendable table|table|199.99|47 1/4x31 1/2|black/brown=alhult-extendable-table-black-brown-20600789;beige/brown=alhult-extendable-table-beige-brown-60597921
Dining|SANDSBERG Table|table|69.99|43 1/4x26 3/8|black=sandsberg-table-black-s29420393
Dining|DOCKSTA Table|roundtable|279.99|40 1/2|white/white=docksta-table-white-white-s19324995;black/black=docksta-table-black-black-s99418848
Dining|BERGSHYTTAN Table|table|499.99|94 1/2x36 5/8|tinted birch veneer=bergshyttan-table-tinted-effect-birch-veneer-50601650;dark-brown ash veneer=bergshyttan-table-dark-brown-ash-veneer-40608242
Dining|TONSTAD Extendable table|table|379.99|55 1/8x33 1/2|oak veneer=tonstad-extendable-table-oak-veneer-40593882;off-white=tonstad-extendable-table-off-white-40600731;brown stained oak veneer=tonstad-extendable-table-brown-stained-oak-veneer-20600732
Dining|ROSENTORP Extendable table|roundtable|399.99|43 1/4|white=rosentorp-extendable-table-white-80568239;black=rosentorp-extendable-table-black-60568264
Dining|NORDVIKEN Extendable table|table|479.99|82 5/8x41 3/8|black=nordviken-extendable-table-black-70359991
Dining|PINNTORP Table|table|199.99|49 1/4x29 1/2|light brown/white stained=pinntorp-table-light-brown-stained-white-stained-pine-30529467;light brown/blue stained=pinntorp-table-light-brown-stained-blue-stained-pine-20635171
Dining|VIHALS Table|table|129.99|49 1/4x29 1/8|white/white=vihals-table-white-white-s39578509;green/green=vihals-table-green-green-s19578510
Dining|STOCKHOLM 2025 Table|table|1099.99|90 1/2x35 3/8|oak veneer=stockholm-2025-table-oak-veneer-oak-veneer-s79579984
Dining|TJÄRKIL Extendable table|table|799.99|70 7/8x39 3/8|black/walnut veneer=tjaerkil-extendable-table-black-walnut-veneer-70630454
Dining|SKANSNÄS Extendable table|table|799.99|59x35 3/8|brown beech veneer=skansnaes-extendable-table-brown-beech-veneer-00565758
Dining|LISABO Chair|chair|52|18 1/8x20 1/8x31 1/2|ash=lisabo-chair-ash-00457235;black=lisabo-chair-black-60446786
Dining|SANDSBERG Chair|chair|12||black=sandsberg-chair-black-30605423;white=sandsberg-chair-white-10605424;blue=sandsberg-chair-blue-80605425
Dining|NÄSINGE Chair|chair|52||dark-brown/Kilanda light beige=naesinge-chair-dark-brown-stained-kilanda-light-beige-00587581;white/Tibbleby beige-gray=naesinge-chair-white-tibbleby-beige-grey-80587582
Dining|SKOGSTA Chair|chair|55||black=skogsta-chair-black-50544867;acacia=skogsta-chair-acacia-70544866
Dining|PINNTORP Chair|chair|32||light brown stained=pinntorp-chair-light-brown-stained-pine-00590480;white stained=pinntorp-chair-white-stained-pine-90635177;blue stained=pinntorp-chair-blue-stained-pine-30635175
Dining|ROSENTORP Chair|chair|55||black=rosentorp-chair-black-00570000;white=rosentorp-chair-white-80569998
Dining|TONSTAD Chair|chair|60||oak effect/Fridtuna=tonstad-chair-oak-effect-fridtuna-light-beige-10594034;brown oak effect/Fridtuna=tonstad-chair-brown-oak-effect-fridtuna-light-beige-30594028;off-white/Fridtuna=tonstad-chair-off-white-fridtuna-light-beige-00594039
Dining|BERGMUND Chair|chair|100||oak effect/Orrsta light gray=bergmund-chair-oak-effect-orrsta-light-gray-s79471709;oak effect/Gunnared medium gray=bergmund-chair-oak-effect-gunnared-medium-gray-s49471701
Dining|KRYLBO Chair|chair|84||Tonerud dark beige=krylbo-chair-tonerud-dark-beige-20566752;Tonerud blue=krylbo-chair-tonerud-blue-20566747;Tibbleby dark red=krylbo-chair-tibbleby-dark-red-70620582
Dining|TOBIAS Chair|chair|92||clear/chrome plated=tobias-chair-clear-chrome-plated-80349671;black/gray=tobias-chair-black-gray-black-30635123;brown-red/chrome=tobias-chair-brown-red-chrome-plated-90532589
Dining|ODGER Chair|chair|100||anthracite=odger-chair-anthracite-50457313;white/beige=odger-chair-white-beige-60359996;red=odger-chair-red-70516552
Dining|STOCKHOLM 2025 Chair|chair|160||oak/rattan=stockholm-2025-chair-oak-rattan-70593786
Dining|SKANSNÄS Chair|chair|104||black beech=skansnaes-chair-black-beech-90565768;brown beech=skansnaes-chair-brown-beech-70563242
Dining|VOXLÖV Chair|chair|104||light bamboo=voxloev-chair-light-bamboo-50450236
Dining|RÖNNINGE Chair|chair|110||birch=roenninge-chair-birch-10422504
Dining|HÄGERNÄS Chair|chair|36||black stained pine=haegernaes-chair-black-stained-pine-00606626;antique stain pine=haegernaes-chair-antique-stain-pine-50606624
Rugs|STOENSE Rug, low pile|rug|149.99|5'7x7'10|green=stoense-rug-low-pile-green-90607688;pale green=stoense-rug-low-pile-pale-green-20629151;off-white=stoense-rug-low-pile-off-white-50425529;medium gray=stoense-rug-low-pile-medium-gray-00426828
Rugs|STOENSE Rug, low pile, large|rug|149.99|7'10x10'|off-white=stoense-rug-low-pile-off-white-20635449
Rugs|LOHALS Rug, flatwoven|rug|129.99|5'3x7'7|natural=lohals-rug-flatwoven-natural-50277393
Rugs|LOHALS Rug, flatwoven, large|rug|129.99|6'7x9'10|natural=lohals-rug-flatwoven-natural-00277395
Rugs|LOHALS Runner|rug|49.99|2'7x9'10|natural=lohals-rug-flatwoven-natural-20515102
Rugs|TIPHEDE Rug, flatwoven|rug|39.99|5'1x7'3|black/natural=tiphede-rug-flatwoven-black-natural-20470047
Rugs|TIPHEDE Rug, flatwoven, large|rug|39.99|7'3x9'2|natural/black=tiphede-rug-flatwoven-natural-black-40559166
Rugs|ÄRENDE Rug, high pile|rug|149.99|5'3x7'7|off-white=aerende-rug-high-pile-off-white-20576435;gray=aerende-rug-high-pile-gray-00576436
Rugs|ÄRENDE Rug, high pile, small|rug|149.99|3'11x5'11|off-white=aerende-rug-high-pile-off-white-10605075;gray=aerende-rug-high-pile-gray-60605073;orange=aerende-rug-high-pile-orange-90628841;yellow=aerende-rug-high-pile-yellow-50628843
Rugs|JÄRNVÄG Rug, low pile|rug|129.99|5'3x7'7|ornament pink/beige=jaernvaeg-rug-low-pile-ornament-pattern-pink-beige-20595698;ornament beige/dark beige=jaernvaeg-rug-low-pile-ornament-pattern-beige-dark-beige-20624243
Rugs|LOKALTÅG Rug, low pile|rug|79.99|5'3x7'7|beige/gray=lokaltag-rug-low-pile-beige-gray-10623220
Rugs|ONSEVIG Rug, low pile|rug|249.99|6'7x9'10|multicolor=onsevig-rug-low-pile-multicolor-10525026
Rugs|TIOKRONA Rug, flatwoven|rug|129.99|7'10x9'10|natural=tiokrona-rug-flatwoven-natural-90628228
Rugs|VOLLERSLEV Rug, high pile|rug|399.99|6'7x9'10|white=vollerslev-rug-high-pile-white-60492542;gray=vollerslev-rug-high-pile-gray-80519159;beige=vollerslev-rug-high-pile-beige-60614256
Rugs|MORUM Rug, flatwoven, in/outdoor|rug|99.99|5'3x7'7|dark green=morum-rug-flatwoven-in-outdoor-dark-green-80624179;orange=morum-rug-flatwoven-in-outdoor-orange-20623125;beige=morum-rug-flatwoven-in-outdoor-beige-20203563;dark gray=morum-rug-flatwoven-in-outdoor-dark-gray-40203557
Rugs|STOCKHOLM 2025 Rug, flatwoven|rug|599.99|7'10x11'6|white/brown/light blue=stockholm-2025-rug-flatwoven-white-brown-light-blue-handwoven-70593814
Rugs|TELEGRAFLINJE Rug, flatwoven|rug|149.99|5'7x7'10|yellow-beige=telegraflinje-rug-flatwoven-yellow-beige-50555281
Rugs|MARKBLÅMME Rug, low pile|rug|149.99|5'3x7'7|multicolor check=markblamme-rug-low-pile-multicolor-check-pattern-90625705
Rugs|RIDSTIG Rug, flatwoven|rug|99.99|6'7x9'10|off-white/green=ridstig-rug-flatwoven-off-white-green-10603335
Rugs|LYDERSHOLM Rug, flatwoven, in/outdoor|rug|199.99|7'10x10'|medium brown=lydersholm-rug-flatwoven-in-outdoor-medium-brown-70638803;gray/black=lydersholm-rug-flatwoven-in-outdoor-gray-black-50637710
Rugs|HALVED Rug, flatwoven|rug|249.99|5'7x7'10|handmade multicolor=halved-rug-flatwoven-handmade-multicolor-20328228
Rugs|GREJSIMOJS Rug, high pile|rug|159.99|5'x7'1|green=grejsimojs-rug-high-pile-green-00602001
Lighting|STOCKHOLM 2025 Floor lamp|floorlamp|134.99|63|white textile/brass=stockholm-2025-floor-lamp-white-textile-brass-plated-00585921
Lighting|AKTERSPRING Floor lamp|floorlamp|79.99|64|opal glass/brass=akterspring-floor-lamp-opal-glass-brass-plated-00618808
Lighting|ISJAKT LED floor uplighter|floorlamp|119.99|71|nickel plated=isjakt-led-floor-uplighter-reading-lamp-dimmable-nickel-plated-70459716
Lighting|IKEA PS 2026 Floor uplighter|floorlamp|39.99|72|blue=ikea-ps-2026-floor-uplighter-blue-20608530;dark red=ikea-ps-2026-floor-uplighter-dark-red-60608509;yellow=ikea-ps-2026-floor-uplighter-yellow-70608542
Lighting|VIDJA Floor lamp|floorlamp|54.99|54|white=vidja-floor-lamp-white-10309206
Lighting|VARPTROSS Floor lamp|floorlamp|87.99|46|bamboo=varptross-floor-lamp-bamboo-60601225
Lighting|BARLAST Floor lamp|floorlamp|7.99|59|black/white=barlast-floor-lamp-black-white-70437814
Lighting|ÅRSTID Floor lamp|floorlamp|71.99||brass/white=arstid-floor-lamp-brass-white-60321324;nickel plated/white=arstid-floor-lamp-nickel-plated-white-50163867
Lighting|LAUTERS Floor lamp|floorlamp|62.99||ash/white=lauters-floor-lamp-ash-white-00405048;brown ash/white=lauters-floor-lamp-brown-ash-white-60405941
Lighting|FLYGHÖJD Floor lamp|floorlamp|54.99||brass/green-gray=flyghoejd-floor-lamp-brass-green-gray-00543846;brass/beige=flyghoejd-floor-lamp-brass-beige-70524444
Lighting|ÖKENSAND Floor lamp|floorlamp|71.99||beech/white=oekensand-floor-lamp-beech-white-90541536
Lighting|SIMRISHAMN Floor lamp|floorlamp|159.99||chrome/opal glass=simrishamn-floor-lamp-chrome-plated-opal-glass-50437773
Lighting|EVEDAL Floor lamp|floorlamp|319.99||marble/gray=evedal-floor-lamp-marble-gray-60357916
Lighting|SKOTTORP / SKAFTET Floor lamp, arched|arclamp|144.98||light gray=skottorp-skaftet-floor-lamp-arched-light-gray-s59387542
Lighting|RÖDFLIK Floor/reading lamp|floorlamp|47.99||gray-green=roedflik-floor-reading-lamp-gray-green-80563581;light beige=roedflik-floor-reading-lamp-light-beige-10563570
Lighting|RANARP Floor/reading lamp|floorlamp|54.99||black=ranarp-floor-reading-lamp-black-00331383
Lighting|HEKTAR Floor lamp|floorlamp|89.99|13x13x71|dark gray=hektar-floor-lamp-dark-gray-70216544
Lighting|TÅGARP Floor uplighter|floorlamp|11.99||black/white=tagarp-floor-uplighter-black-white-60464049
Mirrors|HOVET Mirror|floormirror|169.99|30 3/4x77 1/8|black=hovet-mirror-black-30515917
Mirrors|TOFTBYN Mirror|floormirror|149.99|29 1/2x65|white=toftbyn-mirror-white-00507216
Mirrors|NYPONBUSKE Mirror, tall|floormirror|99.99|25 5/8x53 1/8|black=nyponbuske-mirror-black-10609889
Mirrors|STOCKHOLM Mirror|wallmirror|179.99|31 1/2|walnut veneer=stockholm-mirror-walnut-veneer-20503793
Mirrors|LINDBYN Mirror|wallmirror|79.99|31 1/2|black=lindbyn-mirror-black-60507204
Mirrors|NYPONBUSKE Mirror|wallmirror|59.99|25 5/8x25 5/8|gray-beige=nyponbuske-mirror-gray-beige-30609888
Mirrors|DVÄRGSYREN Mirror|wallmirror|49.99|15 3/4x19 3/4|oak veneer=dvaergsyren-mirror-oak-veneer-90591593
`;
