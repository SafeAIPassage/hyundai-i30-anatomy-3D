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
const ENGINELABS = {
  title: 'EngineLabs, Cross-plane crankshafts, po angielsku',
  where: 'https://www.enginelabs.com/?p=6142',
} as const;
const INLINE_FOUR = {
  title: 'Wikipedia, Inline-four engine, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Inline-four_engine',
} as const;
const NASA = {
  title: 'NASA Glenn, Engine timing, po angielsku',
  where: 'https://www.grc.nasa.gov/www/K-12/airplane/timing.html',
} as const;
const CON_ROD = {
  title: 'Wikipedia, Connecting rod, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Connecting_rod',
} as const;
const COOLING = {
  title: 'How a Car Works, Cooling system, po angielsku',
  where: 'https://www.howacarworks.com/basics/how-an-engine-cooling-system-works',
} as const;
const MY_MOTOR_LIST = {
  title: 'MyMotorList, Hyundai G4FA, po angielsku',
  where: 'https://mymotorlist.com/engines/hyundai/g4fa/',
} as const;
const HOW_VALVES = {
  title: 'How a Car Works, Valves, po angielsku',
  where: 'https://www.howacarworks.com/basics/the-engine-how-the-valves-open-and-close',
} as const;
const SPARK_PLUG = {
  title: 'Wikipedia, Spark plug, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Spark_plug',
} as const;
const KIA = {
  title: 'Kia, What is a head gasket?, po angielsku',
  where: 'https://www.kia.com/om/en/discover-kia/ask/what-is-a-head-gasket-in-a-car.html',
} as const;
const VICTOR_REINZ = {
  title: 'Victor Reinz, Cylinder head bolts, po angielsku',
  where:
    'https://www.victorreinz.com/EN/Service-Downloads/Practical-Information/Cylinder-head-Bolts-and-Cylinder-Head-Installation.aspx',
} as const;
const OIL_PUMP = {
  title: 'Wikipedia, Oil pump, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Oil_pump_(internal_combustion_engine)',
} as const;
const PISTON_RING = {
  title: 'Wikipedia, Piston ring, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Piston_ring',
} as const;
const GUDGEON_PIN = {
  title: 'Wikipedia, Gudgeon pin, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Gudgeon_pin',
} as const;
const PIN_BOSSES = {
  title: 'Motorservice, Piston pin bosses, po angielsku',
  where: 'https://www.ms-motorservice.com/en/technipedia/post/seizure-in-the-piston-pin-bosses/',
} as const;
const ENGINE_BEARINGS = {
  title: 'Motorservice, Installing engine bearings, po angielsku',
  where:
    'https://www.ms-motorservice.com/en/technipedia/post/how-to-correctly-install-engine-bearings/',
} as const;
const STARTER_RING = {
  title: 'Wikipedia, Starter ring gear, po angielsku',
  where: 'https://en.wikipedia.org/wiki/Starter_ring_gear',
} as const;

export const textsPl: Translation<typeof textsEn> = {
  sceneLabel: 'Uproszczony czterocylindrowy silnik benzynowy w ciemnym studiu',
  steps: {
    'whole-engine': {
      title: 'Silnik od środka',
      sentence:
        'Przewijaj, by rozebrać czterocylindrowy silnik benzynowy. To uproszczony model, nie wierna kopia silnika i30.',
    },
    timing: {
      title: 'Łańcuch rozrządu',
      sentence:
        'Łańcuch łączy wał korbowy z wałkami rozrządu, by zawory otwierały się we właściwej chwili.',
    },
    camshafts: {
      title: 'Wałki rozrządu',
      sentence: 'Dwa wałki decydują, kiedy silnik oddycha. Między nimi tkwią świece zapłonowe.',
    },
    'cylinder-head': {
      title: 'Głowica',
      sentence: 'Głowica unosi się i odsłania cztery cylindry.',
    },
    valves: {
      title: 'Zawory i sprężyny',
      sentence: 'Zawory wysuwają się z głowicy w dół. Sprężyny i popychacze schodzą górą.',
    },
    sump: {
      title: 'Miska olejowa',
      sentence: 'Silnik się unosi, a miska olejowa zostaje na dole.',
    },
    pistons: {
      title: 'Tłoki i korbowody',
      sentence: 'Każdy tłok wychodzi górą ze swojego cylindra, razem z korbowodem.',
    },
    'piston-parts': {
      title: 'Tłok od środka',
      sentence: 'Pierścienie i sworzeń: jeden tłok rozłożony na części.',
    },
    crankshaft: {
      title: 'Wał korbowy i blok',
      sentence: 'Koło zamachowe się odsuwa, a wał korbowy wysuwa się dołem.',
    },
    finale: {
      title: 'Od benzyny do ruchu',
      sentence:
        'Silnik w uproszczeniu: bez kolektorów, przewodów, instalacji elektrycznej i wielu drobnych części.',
    },
  },
  parts: {
    cover: {
      name: 'Pokrywa zaworów',
      sentence: 'Na szczycie silnika zatrzymuje olej w środku, a brud na zewnątrz.',
      fact: 'Olej dolewa się po odkręceniu okrągłego korka.',
    },
    'front-cover': {
      name: 'Pokrywa rozrządu',
      sentence: 'Zamyka silnik od strony, po której biegnie łańcuch.',
      fact: 'Duże koło pasowe przed nią napędza osprzęt za pomocą paska.',
    },
    'water-pump': {
      name: 'Pompa wody',
      sentence: 'Utrzymuje obieg płynu chłodzącego przez silnik i chłodnicę.',
      fact: 'Obraca ją pasek napędzany przez wał korbowy.',
      factSource: COOLING,
    },
    'timing-chain': {
      name: 'Łańcuch rozrządu',
      sentence: 'Zgrywa obroty wałków rozrządu z obrotami wału korbowego.',
      fact: 'Napinacz dba o jego naciąg, a prowadnica o równy bieg.',
      technical: [
        { text: 'Silniki o kodzie G4FA mają łańcuch rozrządu.', source: MY_MOTOR_LIST },
        {
          text: 'Koła łańcuchowe wałków rozrządu mają dwa razy więcej zębów niż koło na wale korbowym.',
          source: HOW_VALVES,
        },
        { text: 'Zmienne fazy rozrządu na wałku dolotowym (CVVT).', source: BROCHURE },
      ],
    },
    'spark-plugs': {
      name: 'Świece zapłonowe',
      sentence: 'Każda zapala mieszankę powietrza i paliwa w swoim cylindrze.',
      fact: 'Biała część jest ceramiczna i nie wypuszcza prądu na zewnątrz.',
      factSource: SPARK_PLUG,
    },
    camshafts: {
      name: 'Wałki rozrządu',
      sentence: 'Ich jajowate krzywki otwierają zawory we właściwej chwili.',
      fact: 'Jeden steruje zaworami dolotowymi, drugi wydechowymi.',
      technical: [
        {
          text: 'W silniku czterosuwowym wałek rozrządu obraca się dwa razy wolniej niż wał korbowy.',
          source: NASA,
        },
      ],
    },
    'cylinder-head': {
      name: 'Głowica',
      sentence: 'Zamyka cylindry od góry i mieści zawory oraz wałki rozrządu.',
      fact: 'Z jednej strony wpadają powietrze i paliwo, z drugiej uchodzą spaliny.',
      technical: [
        { text: 'Stopień sprężania 10,5:1.', source: BROCHURE },
        { text: 'Wielopunktowy wtrysk do kanałów dolotowych.', source: AUTO_DATA },
      ],
    },
    'head-gasket': {
      name: 'Uszczelka pod głowicą',
      sentence: 'Cienka warstwa, która uszczelnia połączenie bloku z głowicą.',
      fact: 'Oddziela od siebie gazy, płyn chłodzący i olej.',
      factSource: KIA,
      technical: [
        {
          text: 'Śrub dokręconych powyżej granicy plastyczności nie należy używać ponownie.',
          source: VICTOR_REINZ,
        },
      ],
    },
    valves: {
      name: 'Zawory',
      sentence: 'Wpuszczają powietrze i paliwo, a wypuszczają spaliny.',
      fact: '16 zaworów, po cztery na cylinder.',
      factSource: BROCHURE,
    },
    'valve-springs': {
      name: 'Sprężyny i popychacze',
      sentence: 'Sprężyny zamykają zawory, a popychacze przenoszą na nie nacisk wałka rozrządu.',
      fact: 'Każdy zawór ma własną sprężynę i własny popychacz.',
      technical: [
        {
          text: 'Przy wałkach w głowicy popychacz ma często kształt małej szklanki między krzywką a zaworem.',
          source: HOW_VALVES,
        },
      ],
    },
    'oil-pump': {
      name: 'Pompa oleju',
      sentence: 'Tłoczy olej do ruchomych części silnika.',
      fact: 'Zasysa olej z miski olejowej przez sitko.',
      factSource: OIL_PUMP,
    },
    sump: {
      name: 'Miska olejowa',
      sentence: 'Zbiera olej silnikowy na samym dole.',
      fact: 'Tędy spuszcza się zużyty olej, po odkręceniu korka spustowego.',
    },
    pistons: {
      name: 'Tłoki',
      sentence: 'Spalane paliwo pcha je w dół, a ten ruch napędza auto.',
      fact: 'Poruszają się parami: gdy dwa idą w górę, dwa pozostałe idą w dół.',
      factSource: INLINE_FOUR,
      technical: [{ text: 'Średnica cylindra 77,0 mm, skok tłoka 74,99 mm.', source: BROCHURE }],
    },
    'connecting-rods': {
      name: 'Korbowody',
      sentence: 'Łączą tłoki z wałem korbowym.',
      fact: 'Pomagają zamienić ruch w górę i w dół na obrotowy.',
      technical: [
        {
          text: 'W główce korbowodu siedzi sworzeń tłokowy. Stopa pracuje na czopie korbowym, zwykle w łożysku ślizgowym.',
          source: CON_ROD,
        },
      ],
    },
    'piston-rings': {
      name: 'Pierścienie tłokowe',
      sentence: 'Uszczelniają szczelinę między tłokiem a cylindrem.',
      fact: 'Każdy ma małe przecięcie i sprężyście dociska się do cylindra.',
      factSource: PISTON_RING,
      technical: [
        {
          text: 'Zwykle dwa górne zatrzymują gazy, a najniższy reguluje ilość oleju.',
          source: PISTON_RING,
        },
      ],
    },
    'piston-pin': {
      name: 'Sworzeń tłokowy',
      sentence: 'Łączy tłok z korbowodem i pozwala korbowodowi się wychylać.',
      fact: 'To krótka, pusta w środku rurka, dlatego jest lekki.',
      factSource: GUDGEON_PIN,
      technical: [
        {
          text: 'Zależnie od silnika sworzeń jest wciśnięty w korbowód albo obraca się swobodnie w tulejce.',
          source: PIN_BOSSES,
        },
      ],
    },
    bearings: {
      name: 'Panewki',
      sentence: 'Cienkie, gładkie wkładki, w których obraca się wał korbowy.',
      fact: 'Warstewka oleju nie pozwala metalowym powierzchniom się stykać.',
      technical: [{ text: 'Otwory w panewkach przepuszczają olej.', source: ENGINE_BEARINGS }],
    },
    flywheel: {
      name: 'Koło zamachowe',
      sentence: 'Jego masa wyrównuje obroty wału korbowego.',
      fact: 'Rozrusznik obraca silnik za pośrednictwem wieńca zębatego na obwodzie koła.',
      factSource: STARTER_RING,
    },
    crankshaft: {
      name: 'Wał korbowy',
      sentence: 'Zamienia nacisk wszystkich czterech tłoków na ruch obrotowy.',
      fact: 'Ciężkie przeciwwagi naprzeciw czopów korbowych pomagają mu pracować płynnie.',
      technical: [
        {
          text: 'W niemal wszystkich rzędowych silnikach czterocylindrowych wykorbienia wału są przesunięte względem siebie o 180°.',
          source: ENGINELABS,
        },
        { text: 'Maksymalny moment obrotowy 137 Nm przy 4200 obr./min.', source: BROCHURE },
      ],
    },
    block: {
      name: 'Blok silnika',
      sentence: 'Masywne serce silnika z czterema cylindrami w rzędzie.',
      fact: '1,4 litra pojemności, podzielone na cztery cylindry.',
      factSource: BROCHURE,
      technical: [
        { text: 'Pojemność skokowa 1396 cm³.', source: BROCHURE },
        { text: 'Silnik o kodzie G4FA, umieszczony poprzecznie z przodu.', source: AUTO_DATA },
      ],
    },
  },
};
