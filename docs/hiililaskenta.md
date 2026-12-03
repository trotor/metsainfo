# Puuston hiilivarasto ja hiilen sidonta

Metsäinfo näyttää kiinteistön ja kuviovalinnan yhteenvedossa sekä jokaisen
kuvion tiedoissa puuston **hiilivaraston** ja **vuotuisen hiilen sidonnan**
tonneina hiilidioksidia (t CO₂). Toiminto on testiversiossa ja kuuluu
hinta-arvion kertaostoon. Koodi: `js/hiili/logiikka.js` (lähdeluvut ja
kertoimet), testit `tests/hiili.test.js`.

## Laskenta

Kuvion runkotilavuus muunnetaan koko puun kuivaksi biomassaksi puulajeittain.
Biomassasta puolet on hiiltä, ja hiili muunnetaan hiilidioksidiksi:

```
hiilivarasto (t CO₂)   = tilavuus (m³/ha) × pinta-ala (ha) × BCEF_S × 0,5 × 44/12
sidonta (t CO₂/v)      = kasvu (m³/ha/v)  × pinta-ala (ha) × BCEF_G × 0,5 × 44/12
```

- Kerroin painotetaan kuvion puulajiosuuksilla (`PROPORTIONPINE`,
  `PROPORTIONSPRUCE`, `PROPORTIONOTHER` = lehtipuut). Jos osuudet puuttuvat,
  käytetään pääpuulajia (`MAINTREESPECIES`) samoin kuin yhteenvedon
  puulajijakaumassa. Jos lajitietoa ei ole lainkaan, käytetään koko puuston
  kerrointa.
- Hiilipitoisuus 0,5 on Suomen kasvihuonekaasuinventaarion oletus.
- Biomassaan kuuluvat runko, oksat, neulaset ja lehdet sekä kannot ja juuret.

## Kertoimet ja lähteet

### Varasto (BCEF_S)

Valtakunnan metsien 13. inventointi (VMI13, 2019–2023), koko maa, metsä- ja
kitumaa. Kerroin on puuston kokonaisbiomassa jaettuna runkotilavuudella.

| Puulaji | Biomassa (milj. t) | Tilavuus (milj. m³) | Kerroin (t/m³) |
|---|---:|---:|---:|
| Mänty | 806 | 1 283 | 0,628 |
| Kuusi | 565 | 763 | 0,740 |
| Lehtipuut (koivu + muut) | 345 + 70 | 422 + 85 | 0,819 |
| Koko puusto (ei lajitietoa) | 1 786 | 2 552 | 0,700 |

Lähde: Luonnonvarakeskus, tilastotietokanta, Metsävarat (päättynyt tilasto,
päivitetty 13.11.2025), taulukot *1.29 Puuston biomassa metsä- ja kitumaalla*
ja *1.16 Puuston tilavuus metsä- ja kitumaalla*, haettu 3.12.2026
(statdb.luke.fi, kansio Metsätilastot → Päättyneet → 06 Metsävarat).

### Sidonta (BCEF_G)

Suomen kasvihuonekaasuinventaarion kasvun biomassan muunto- ja
laajennuskertoimet (VMI12), maanpäällinen ja maanalainen biomassa.
Inventaario antaa ne alueittain (Etelä- ja Pohjois-Suomi) ja maaperittäin
(kivennäismaa, turvemaa). Metsäinfo käyttää koko maan kertoimia, jotka on
painotettu tilavuuskasvulla:

| Puulaji | Tilavuuskasvu (milj. m³/v) | Biomassan kasvu (Tg/v) | Kerroin (t/m³) |
|---|---:|---:|---:|
| Mänty | 44,834 | 26,271 | 0,586 |
| Kuusi | 35,512 | 26,125 | 0,736 |
| Lehtipuut | 23,063 | 17,960 | 0,779 |
| Koko puusto | 103,409 | 70,356 | 0,680 |

Lähde: *Greenhouse gas emissions in Finland 1990 to 2022, National Inventory
Document* (submission to the European Union, 15.3.2024), taulukko 6.4-6.

## Rajaukset

- **Maaperän hiili ei ole mukana.** Turvemailla maaperän hiilivarasto voi olla
  moninkertainen puustoon verrattuna.
- **Sidonta ei ole hiilitase.** Se on puuston kasvuun sitoutuva määrä, eikä
  siitä ole vähennetty hakkuita, luonnonpoistumaa eikä maaperän päästöjä.
- Kertoimet ovat koko maan keskiarvoja. Nuoren metsän biomassasta suurempi osa
  on oksissa ja neulasissa kuin varttuneen, joten yksittäisen kuvion todellinen
  arvo voi poiketa keskiarvosta.
- Alue- ja maaperäkohtaiset kertoimet ovat mahdollinen jatkokehitys.
  Pohjois-Suomessa (Pohjois-Pohjanmaa, Kainuu ja Lappi) kertoimet ovat
  suurempia kuin Etelä-Suomessa. VMI13:n varastokertoimissa ero on männyllä
  +7 %, kuusella +17 % ja lehtipuilla (koivu ja muut) +10 %.
- Luvut ovat suuntaa-antavia, eivätkä ne kelpaa hiilikaupan tai -sertifioinnin
  perusteeksi.
