import type { Translation } from '../../language/language';
import type { textsEn } from './texts.en';

/** Sources as in the English texts. Their titles are Polish, their addresses must not change. */
const BROCHURE = {
  title: 'Brytyjski katalog Hyundaia, i30 (2012–2013), po angielsku',
  where: 'https://autocatalogarchive.com/wp-content/uploads/2016/10/Hyundai-i30-2013-UK.pdf',
} as const;
const AUTO_DATA = {
  title: 'Auto-Data.net, i30 1.4 (100 KM), po angielsku',
  where: 'https://www.auto-data.net/en/hyundai-i30-ii-1.4-100hp-18534',
} as const;
const HOW_COOLING = {
  title: 'How a Car Works, Cooling system, po angielsku',
  where: 'https://www.howacarworks.com/basics/how-an-engine-cooling-system-works',
} as const;
const CV_JOINT = {
  title: 'Wikipedia, Constant-velocity joint, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Constant-velocity_joint',
} as const;
const STRUT = {
  title: 'Wikipedia, MacPherson strut, po angielsku',
  where: 'https://en.wikipedia.org/wiki/MacPherson_strut',
} as const;
const CATALYST = {
  title: 'Wikipedia, Catalytic converter, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Catalytic_converter',
} as const;
const HELLA = {
  title: 'HELLA, Caliper guide pins, po angielsku',
  where: 'https://www.hella.com/techworld/us/technical/brakes/floating-caliper-guide-pins/',
} as const;
const PRESS = {
  title: 'Informacja prasowa Hyundaia, i30 pięciodrzwiowy (2011), po angielsku',
  where: 'https://www.hyundainews.com/releases/1333',
} as const;

export const textsPl: Translation<typeof textsEn> = {
  sceneLabel: 'Biały pięciodrzwiowy hatchback w ciemnym studiu',
  steps: {
    'whole-car': {
      title: 'Hyundai i30 od środka',
      sentence: 'Przewijaj, by rozebrać go na części.',
    },
    body: { title: 'Poszycie nadwozia', sentence: 'Zewnętrzna powłoka otwiera się i odsuwa.' },
    interior: {
      title: 'Wnętrze',
      sentence: 'Wszystko, na czym siedzisz, co trzymasz i na co patrzysz, wysuwa się przez drzwi.',
    },
    engine: {
      title: 'Silnik',
      sentence: 'Silnik unosi się razem z częściami, które go chłodzą i uruchamiają.',
    },
    gearbox: {
      title: 'Skrzynia biegów',
      sentence: 'Skrzynia biegów odsuwa się i pokazuje, jak napęd trafia do przednich kół.',
    },
    suspension: {
      title: 'Zawieszenie i układ kierowniczy',
      sentence:
        'Auto unosi się, a na dole zostają części, które łagodzą nierówności i skręcają koła.',
    },
    exhaust: {
      title: 'Układ wydechowy',
      sentence: 'W drodze do tyłu spaliny są oczyszczane i wyciszane.',
    },
    wheels: {
      title: 'Koła i hamulce',
      sentence: 'Koła wysuwają się, a z przodu rozkładają się też hamulce.',
    },
    finale: {
      title: 'Wszystkie główne części naraz',
      sentence: 'Unoszą się wokół ogołoconego nadwozia. Kształty są uproszczone.',
    },
  },
  parts: {
    shell: {
      name: 'Nadwozie',
      sentence: 'Szkielet, który łączy wszystkie części i chroni ludzi w środku.',
      fact: 'Ma 4,30 metra długości i 1,78 metra szerokości bez lusterek.',
      factSource: PRESS,
      technical: [
        { text: 'Rozstaw osi 2650 mm, wysokość 1470 mm.', source: BROCHURE },
        { text: 'Zwisy: przedni 880 mm, tylny 770 mm.', source: BROCHURE },
      ],
    },
    doors: {
      name: 'Drzwi',
      sentence: 'Wpuszczają do środka, chronią przed pogodą i mieszczą boczne szyby.',
      fact: 'Lusterka odsuwają się razem z przednimi drzwiami.',
    },
    bonnet: {
      name: 'Maska',
      sentence: 'Pokrywa nad silnikiem, otwierana do przeglądów i napraw.',
      fact: 'Zawiasy ma z tyłu, przy przedniej szybie.',
    },
    tailgate: {
      name: 'Klapa bagażnika',
      sentence: 'Duże tylne drzwi, dzięki którym to auto jest hatchbackiem.',
      fact: 'Kryje się za nią 378 litrów przestrzeni bagażowej.',
      factSource: BROCHURE,
      technical: [
        {
          text: 'Pojemność bagażnika: 378 litrów, a po złożeniu tylnej kanapy 1316 litrów.',
          source: BROCHURE,
        },
      ],
    },
    bumpers: {
      name: 'Zderzaki',
      sentence:
        'Osłony z przodu i z tyłu, które przy małej prędkości przyjmują pierwsze uderzenie.',
      fact: 'Przez otwory z przodu wpada powietrze, które chłodzi silnik.',
    },
    headlights: {
      name: 'Reflektory',
      sentence: 'Oświetlają drogę i sprawiają, że inni łatwiej cię widzą.',
      fact: 'Świecą lekko w dół, żeby mniej oślepiać innych.',
    },
    seats: {
      name: 'Fotele',
      sentence: 'Trzymają cię na miejscu i dbają o wygodę w drodze.',
      fact: 'Bez foteli widać, jak dużo w aucie jest pustej przestrzeni.',
    },
    dashboard: {
      name: 'Deska rozdzielcza',
      sentence: 'Dzięki niej zegary, ekran i nawiewy masz w zasięgu wzroku.',
      fact: 'Skrywa sporą część ogrzewania i instalacji elektrycznej.',
    },
    'steering-wheel': {
      name: 'Kierownica',
      sentence: 'Jej obrót kieruje przednie koła tam, dokąd chcesz jechać.',
      fact: 'Wspomaga ją silnik elektryczny, więc przy parkowaniu obraca się lekko.',
      factSource: BROCHURE,
      technical: [{ text: 'Średnica zawracania 10,6 m.', source: AUTO_DATA }],
    },
    engine: {
      name: 'Silnik',
      sentence: 'Spala benzynę, by wprawić auto w ruch.',
      fact: '1,4 litra, 100 KM.',
      factSource: BROCHURE,
      technical: [
        { text: 'Silnik o kodzie G4FA, umieszczony poprzecznie z przodu.', source: AUTO_DATA },
        { text: '1396 cm³, cztery cylindry, 16 zaworów.', source: BROCHURE },
        { text: '100 KM przy 5500 obr./min, 137 Nm przy 4200 obr./min.', source: BROCHURE },
        { text: 'Zmienne fazy rozrządu na wałku dolotowym (CVVT).', source: BROCHURE },
        {
          text: 'Średnica cylindra 77,0 mm, skok tłoka 74,99 mm, stopień sprężania 10,5:1.',
          source: BROCHURE,
        },
      ],
    },
    radiator: {
      name: 'Chłodnica',
      sentence: 'Przepływające przez nią powietrze odprowadza ciepło z silnika.',
      fact: 'Znajduje się blisko przodu, w strumieniu świeżego powietrza.',
    },
    'cooling-fan': {
      name: 'Wentylator chłodnicy',
      sentence: 'Przeciąga powietrze przez chłodnicę, gdy auto stoi.',
      fact: 'W czasie jazdy zwykle wystarcza pęd powietrza.',
      factSource: HOW_COOLING,
    },
    battery: {
      name: 'Akumulator',
      sentence: 'Zasila rozrusznik, a przy wyłączonym silniku także światła.',
      fact: 'Silnik ładuje go za pośrednictwem alternatora.',
    },
    gearbox: {
      name: 'Skrzynia biegów',
      sentence: 'Dopasowuje obroty silnika do prędkości kół.',
      fact: 'Sześć biegów do przodu, zmienianych ręcznie.',
      factSource: BROCHURE,
      technical: [
        { text: 'Skrzynia manualna, 6-biegowa, oferowana z tym silnikiem.', source: BROCHURE },
      ],
    },
    clutch: {
      name: 'Sprzęgło',
      sentence: 'Na chwilę odłącza silnik, żeby można było zmienić bieg.',
      fact: 'Obsługujesz je lewą nogą, naciskając pedał sprzęgła.',
    },
    driveshafts: {
      name: 'Półosie',
      sentence:
        'Dwa obracające się wały, które przenoszą napęd ze skrzyni biegów na przednie koła.',
      fact: 'Ich przeguby się zginają, więc koła mogą skręcać, a napęd wciąż do nich dociera.',
      technical: [{ text: 'Napęd na przednie koła.', source: AUTO_DATA }],
    },
    'cv-joints': {
      name: 'Przeguby półosi',
      sentence: 'Dzięki nim koła obracają się równo, także na zakrętach i wybojach.',
      fact: 'Gumowe osłony trzymają smar w środku, a brud na zewnątrz.',
      factSource: CV_JOINT,
      technical: [
        { text: 'Popularny typ ma sześć kulek, każdą we własnym rowku.', source: CV_JOINT },
      ],
    },
    struts: {
      name: 'Kolumny zawieszenia',
      sentence: 'Tłumią bujanie po wybojach i utrzymują przednie koła w pionie.',
      fact: 'Bez nich auto jeszcze długo bujałoby się po każdym wyboju.',
      technical: [
        { text: 'Niezależne zawieszenie przednie z kolumnami MacPhersona.', source: BROCHURE },
      ],
    },
    springs: {
      name: 'Przednie sprężyny',
      sentence: 'Dźwigają przód auta i łagodzą wyboje.',
      fact: 'Każda otacza kolumnę, dzięki czemu zajmuje mniej miejsca.',
      technical: [
        { text: 'Element przedniego zawieszenia z kolumnami MacPhersona.', source: BROCHURE },
      ],
    },
    'control-arms': {
      name: 'Dolne wahacze',
      sentence: 'Utrzymują na miejscu dół każdego z przednich kół.',
      fact: 'Sworzeń kulowy na końcu pozwala kołu skręcać.',
      factSource: STRUT,
    },
    'steering-rack': {
      name: 'Przekładnia kierownicza',
      sentence: 'Zamienia obrót kierownicy na ruch w bok, który skręca przednie koła.',
      fact: 'Małe koło zębate przesuwa listwę zębatą w lewo i w prawo.',
      technical: [
        { text: 'Przekładnia zębatkowa z elektrycznym wspomaganiem.', source: AUTO_DATA },
      ],
    },
    'catalytic-converter': {
      name: 'Katalizator',
      sentence: 'Zamienia szkodliwe składniki spalin w mniej szkodliwe.',
      fact: 'Działa skutecznie dopiero po rozgrzaniu.',
      factSource: CATALYST,
    },
    exhaust: {
      name: 'Układ wydechowy',
      sentence: 'Odprowadza spaliny do tyłu i wycisza silnik.',
      fact: 'Okrągłe puszki to tłumiki. Przebieg rury jest uproszczony.',
    },
    wheels: {
      name: 'Koła',
      sentence: 'Ich opony to jedyne części auta, które dotykają drogi.',
      fact: 'Silnik napędza tylko przednie.',
      factSource: AUTO_DATA,
      technical: [
        {
          text: 'Rozmiary opon w gamie i30: 195/65 R15, 205/55 R16 i 225/45 R17.',
          source: PRESS,
        },
      ],
    },
    discs: {
      name: 'Tarcze hamulcowe',
      sentence: 'Metalowe krążki, które wirują razem z kołami. Ich ściśnięcie spowalnia auto.',
      fact: 'Hamowanie zamienia ruch w ciepło, więc tarcze potrafią mocno się nagrzać.',
      technical: [{ text: 'Z przodu tarcze wentylowane, z tyłu pełne.', source: PRESS }],
    },
    'brake-pads': {
      name: 'Klocki hamulcowe',
      sentence: 'Naciskają na tarczę z obu stron i z czasem się ścierają.',
      fact: 'Z założenia się zużywają, dlatego regularnie się je wymienia.',
      technical: [
        {
          text: 'Zapieczone prowadnice zacisku mogą powodować nierównomierne zużycie klocków.',
          source: HELLA,
        },
      ],
    },
    hubs: {
      name: 'Piasty kół',
      sentence: 'Koło jest przykręcone do piasty, która obraca się w łożysku.',
      fact: 'Łożysko dźwiga część ciężaru auta, gdy koło się obraca.',
    },
    calipers: {
      name: 'Zaciski hamulcowe',
      sentence: 'Dociskają klocki hamulcowe do tarcz.',
      fact: 'Siłę docisku daje ciśnienie płynu hamulcowego.',
    },
  },
};
