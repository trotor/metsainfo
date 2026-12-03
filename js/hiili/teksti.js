/** Hiili-tekstit suomeksi, ruotsiksi ja englanniksi (#43). */
import { pick } from '../i18n.js';

export const TEKSTIT = {
    fi: {
        otsikko: 'Hiili puustossa',
        kokeilu: 'Kokeilu',
        varasto: 'Hiilivarasto',
        sidonta: 'Vuotuinen sidonta',
        perHa: (v) => `${v} t CO₂/ha`,
        tonnia: (v) => `${v} t CO₂`,
        vuodessa: (v) => `${v} t CO₂/v`,
        selitys: 'Puut ja juuret, ei maaperää. Sidonta on puuston kasvuun sitoutuva määrä, josta ei ole vähennetty hakkuita eikä luonnonpoistumaa. Suuntaa-antava.',
        lahde: 'Laskenta: Luken VMI13-biomassatilastot ja Suomen kasvihuonekaasuinventaarion kertoimet (ks. ohje).',
        kuviolla: 'Hiili',
        kuvioRivi: (v, s) => `varasto ${v} t CO₂ · sidonta ${s} t CO₂/v`,
        lukittu: 'Puuston hiilivarasto ja vuotuinen sidonta tonneina hiilidioksidia. Sisältyy hinta-arvion kertaostoon.',
        avaa: 'Lue lisää',
        eiTietoja: 'Kuvioilla ei ole puustotietoja.'
    },
    sv: {
        otsikko: 'Kol i trädbeståndet',
        kokeilu: 'Försök',
        varasto: 'Kollager',
        sidonta: 'Årlig bindning',
        perHa: (v) => `${v} t CO₂/ha`,
        tonnia: (v) => `${v} t CO₂`,
        vuodessa: (v) => `${v} t CO₂/år`,
        selitys: 'Träd och rötter, inte marken. Bindningen är den mängd som binds i trädbeståndets tillväxt, utan avdrag för avverkningar eller naturlig avgång. Riktgivande.',
        lahde: 'Beräkning: Lukes biomassastatistik från riksskogstaxeringen VMI13 och koefficienter från Finlands växthusgasinventering (se anvisningen).',
        kuviolla: 'Kol',
        kuvioRivi: (v, s) => `lager ${v} t CO₂ · bindning ${s} t CO₂/år`,
        lukittu: 'Trädbeståndets kollager och årliga bindning i ton koldioxid. Ingår i engångsköpet för virkesaffärsuppskattningen.',
        avaa: 'Läs mer',
        eiTietoja: 'Figurerna saknar uppgifter om trädbeståndet.'
    },
    en: {
        otsikko: 'Carbon in the trees',
        kokeilu: 'Trial',
        varasto: 'Carbon stock',
        sidonta: 'Annual sequestration',
        perHa: (v) => `${v} t CO₂/ha`,
        tonnia: (v) => `${v} t CO₂`,
        vuodessa: (v) => `${v} t CO₂/yr`,
        selitys: 'Trees and roots, not the soil. Sequestration is the amount bound in tree growth, without deducting fellings or natural mortality. Indicative.',
        lahde: 'Calculation: Luke NFI13 biomass statistics and coefficients from Finland’s greenhouse gas inventory (see the guide).',
        kuviolla: 'Carbon',
        kuvioRivi: (v, s) => `stock ${v} t CO₂ · sequestration ${s} t CO₂/yr`,
        lukittu: 'Carbon stock in the trees and annual sequestration in tonnes of carbon dioxide. Part of the timber sale estimate purchase.',
        avaa: 'Read more',
        eiTietoja: 'The stands have no growing stock data.'
    }
};

const OHJE = {
    fi: {
        otsikko: 'Hiili puustossa',
        html: `<p>Kiinteistön ja kuviovalinnan yhteenvedossa näkyy puuston <strong>hiilivarasto</strong> ja <strong>vuotuinen hiilen sidonta</strong> tonneina hiilidioksidia (t CO₂), ja jokaisen kuvion tiedoissa sen oma osuus.</p>
<p>Laskenta: kuvion runkotilavuus (m³) muunnetaan koko puun kuivaksi biomassaksi (runko, oksat, neulaset ja lehdet, kannot ja juuret) puulajeittain. Biomassasta puolet on hiiltä, ja hiili muunnetaan hiilidioksidiksi kertoimella 44/12.</p>
<ul><li><strong>Varasto</strong>: valtakunnan metsien 13. inventoinnin (VMI13, 2019–2023) puuston biomassa jaettuna runkotilavuudella (Luonnonvarakeskus): mänty 0,63, kuusi 0,74 ja lehtipuut 0,82 t/m³.</li>
<li><strong>Sidonta</strong>: kuvion kasvu (m³/ha/v) kerrottuna Suomen kasvihuonekaasuinventaarion kasvun muuntokertoimilla (VMI12): mänty 0,59, kuusi 0,74 ja lehtipuut 0,78 t/m³.</li></ul>
<p>Maaperän hiili ei ole mukana. Sidonnasta ei ole vähennetty hakkuita eikä luonnonpoistumaa, joten se ei ole metsän hiilitase. Luvut ovat suuntaa-antavia. Hiili kuuluu hinta-arvion kertaostoon.</p>`
    },
    sv: {
        otsikko: 'Kol i trädbeståndet',
        html: `<p>I sammandraget för fastigheten och figurvalet visas trädbeståndets <strong>kollager</strong> och <strong>årliga kolbindning</strong> i ton koldioxid (t CO₂), och i varje figurs uppgifter dess egen andel.</p>
<p>Beräkning: figurens stamvolym (m³) omvandlas till hela trädets torra biomassa (stam, grenar, barr och löv, stubbar och rötter) per trädslag. Hälften av biomassan är kol, och kolet omvandlas till koldioxid med faktorn 44/12.</p>
<ul><li><strong>Lager</strong>: trädbeståndets biomassa enligt den 13:e riksskogstaxeringen (VMI13, 2019–2023) delad med stamvolymen (Naturresursinstitutet): tall 0,63, gran 0,74 och lövträd 0,82 t/m³.</li>
<li><strong>Bindning</strong>: figurens tillväxt (m³/ha/år) gånger tillväxtens omvandlingsfaktorer i Finlands växthusgasinventering (VMI12): tall 0,59, gran 0,74 och lövträd 0,78 t/m³.</li></ul>
<p>Markens kol ingår inte. Från bindningen har avverkningar och naturlig avgång inte dragits av, så den är inte skogens kolbalans. Siffrorna är riktgivande. Kol ingår i engångsköpet för virkesaffärsuppskattningen.</p>`
    },
    en: {
        otsikko: 'Carbon in the trees',
        html: `<p>The summary of the property and the stand selection shows the <strong>carbon stock</strong> in the trees and the <strong>annual carbon sequestration</strong> in tonnes of carbon dioxide (t CO₂), and each stand's details show its own share.</p>
<p>Calculation: the stand's stem volume (m³) is converted to the dry biomass of the whole tree (stem, branches, needles and leaves, stumps and roots) by tree species. Half of the biomass is carbon, and carbon is converted to carbon dioxide with the factor 44/12.</p>
<ul><li><strong>Stock</strong>: tree biomass in the 13th National Forest Inventory (NFI13, 2019–2023) divided by stem volume (Natural Resources Institute Finland): pine 0.63, spruce 0.74 and broadleaves 0.82 t/m³.</li>
<li><strong>Sequestration</strong>: the stand's growth (m³/ha/yr) multiplied by the growth conversion factors of Finland's greenhouse gas inventory (NFI12): pine 0.59, spruce 0.74 and broadleaves 0.78 t/m³.</li></ul>
<p>Soil carbon is not included. Fellings and natural mortality are not deducted from sequestration, so it is not the forest's carbon balance. The figures are indicative. Carbon is part of the timber sale estimate purchase.</p>`
    }
};
for (const lang of Object.keys(OHJE)) TEKSTIT[lang].ohjeOsio = OHJE[lang];

export const T = pick(TEKSTIT);
