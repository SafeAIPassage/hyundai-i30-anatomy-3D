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
const GEARBOXES = {
  title: 'How a Car Works, Manual gearboxes, po angielsku',
  where: 'https://www.howacarworks.com/basics/how-manual-gearboxes-work',
} as const;
const CLUTCH = {
  title: 'How a Car Works, Clutch, po angielsku',
  where: 'https://www.howacarworks.com/basics/how-a-car-clutch-works',
} as const;
const TREMEC = {
  title: 'TREMEC, Synchronizers, po angielsku',
  where: 'https://tremec-blog.com/manual-transmission-synchronizers-101/',
} as const;
const EVO = {
  title: 'evo, Differentials, po angielsku',
  where:
    'https://www.evo.co.uk/car-technology/207593/differentials-explained-how-does-a-cars-diff-work',
} as const;
const MANUAL_GEARBOX = {
  title: 'Wikipedia, Manual transmission, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Manual_transmission',
} as const;
const GEAR = {
  title: 'Wikipedia, Gear, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Gear',
} as const;
const BEVEL_GEAR = {
  title: 'Wikipedia, Bevel gear, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Bevel_gear',
} as const;

export const textsPl: Translation<typeof textsEn> = {
  sceneLabel: 'Uproszczona manualna skrzynia sześciobiegowa w ciemnym studiu',
  steps: {
    'whole-gearbox': {
      title: 'Skrzynia od środka',
      sentence:
        'Przewijaj, by rozebrać sześciobiegową skrzynię manualną. To uproszczony model, nie wierna kopia skrzyni i30.',
    },
    clutch: {
      title: 'Sprzęgło',
      sentence: 'Jako pierwszy zsuwa się łącznik między silnikiem a skrzynią biegów.',
    },
    casing: {
      title: 'Obudowa',
      sentence: 'Obudowa rozchyla się na dwie połowy. Koła zębate czekają w mroku na swoją kolej.',
    },
    differential: {
      title: 'Mechanizm różnicowy',
      sentence: 'Zza wałków wysuwa się ostatni przystanek w drodze do przednich kół.',
    },
    selectors: {
      title: 'Wybór biegu',
      sentence:
        'Troje widełek podąża za dźwignią zmiany biegów. Małe dodatkowe koło zębate pozwala autu jechać do tyłu.',
    },
    shafts: {
      title: 'Dwa wałki',
      sentence: 'Jeden przejmuje napęd z silnika, drugi przekazuje go dalej, do kół.',
    },
    gears: {
      title: 'Koła zębate',
      sentence:
        'Sześć par, po jednej na każdy bieg do przodu, między nimi synchronizatory, a na końcach łożyska.',
    },
    finale: {
      title: 'Sześć sposobów na jeden silnik',
      sentence:
        'Skrzynia w uproszczeniu: bez połączenia z dźwignią zmiany biegów i bez wielu drobnych części.',
    },
  },
  parts: {
    clutch: {
      name: 'Sprzęgło',
      sentence: 'Łączy silnik ze skrzynią biegów i rozłącza je na czas zmiany biegu.',
      fact: 'Obsługujesz je lewą nogą, naciskając pedał sprzęgła.',
      technical: [
        {
          text: 'Docisk ze sprężyną zaciska tarczę sprzęgła na kole zamachowym silnika. Pedał zwalnia ten nacisk i przerywa przekazywanie napędu.',
          source: CLUTCH,
        },
      ],
    },
    'release-bearing': {
      name: 'Łożysko oporowe',
      sentence: 'Przenosi nacisk pedału na obracające się sprzęgło.',
      fact: 'Pracuje za każdym razem, gdy wciskasz pedał sprzęgła.',
    },
    casing: {
      name: 'Obudowa',
      sentence: 'Ustala położenie wałków i zatrzymuje olej w środku.',
      fact: 'Szeroki, okrągły koniec przykręca się do silnika i osłania sprzęgło.',
    },
    differential: {
      name: 'Mechanizm różnicowy',
      sentence: 'Rozdziela napęd między dwa przednie koła.',
      fact: 'Na zakręcie pozwala zewnętrznemu kołu obracać się szybciej niż wewnętrznemu.',
      technical: [
        { text: 'Napęd na przednie koła.', source: AUTO_DATA },
        {
          text: 'Potrzebny, bo na zakręcie koła zewnętrzne pokonują dłuższą drogę niż wewnętrzne.',
          source: EVO,
        },
        {
          text: 'Koła stożkowe w środku pozwalają obu kołom auta obracać się z różną prędkością.',
          source: BEVEL_GEAR,
        },
      ],
    },
    'selector-forks': {
      name: 'Widełki zmiany biegów',
      sentence: 'Przesuwają synchronizatory na boki, by wybrać bieg.',
      fact: 'Każde widełki obsługują tu dwa sąsiednie biegi.',
      factSource: MANUAL_GEARBOX,
    },
    'reverse-gear': {
      name: 'Bieg wsteczny',
      sentence: 'Dodatkowe koło zębate między wałkami odwraca kierunek obrotu kół auta.',
      fact: 'Takie proste zęby mogą wyć podczas cofania.',
      factSource: MANUAL_GEARBOX,
      technical: [{ text: 'Bieg wsteczny często nie ma synchronizatora.', source: GEARBOXES }],
    },
    shafts: {
      name: 'Wałek wejściowy i wyjściowy',
      sentence: 'Jednym wałkiem napęd wchodzi, drugim wychodzi.',
      fact: 'Małe koło zębate wałka wyjściowego napędza mechanizm różnicowy.',
    },
    gears: {
      name: 'Pary kół zębatych',
      sentence: 'Niskie biegi dają siłę do ruszania, a na wysokich silnik obraca się wolniej.',
      fact: 'Im niższy bieg, tym więcej obrotów silnika na jeden obrót kół.',
      technical: [
        { text: 'Skrzynia manualna, 6-biegowa, oferowana z tym silnikiem.', source: BROCHURE },
        {
          text: 'Koła biegów do przodu są stale zazębione. Zmiana biegu blokuje jedno z nich na jego wałku.',
          source: GEARBOXES,
        },
        { text: 'Skośne zęby zazębiają się stopniowo i pracują ciszej niż proste.', source: GEAR },
      ],
    },
    synchronisers: {
      name: 'Synchroni\u00adzatory',
      sentence: 'Wyrównują prędkość wałka i koła zębatego, by bieg wszedł gładko.',
      fact: 'Bez nich zmianie biegu często towarzyszyłby zgrzyt.',
      technical: [
        {
          text: 'Stożkowe pierścienie dzięki tarciu wyrównują prędkości, zanim bieg zostanie włączony.',
          source: TREMEC,
        },
      ],
    },
    bearings: {
      name: 'Łożyska wałków',
      sentence: 'Pozwalają wałkom lekko się obracać i utrzymują je na miejscu.',
      fact: 'W łożysku kulkowym kulki toczą się między dwoma pierścieniami, więc tarcie jest niewielkie.',
    },
  },
};
