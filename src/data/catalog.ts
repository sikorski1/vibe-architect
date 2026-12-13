// Outer dimensions in centimetres from the linked IKEA Poland listings.
// Plants use the pot diameter. The rug's long edge runs along X.
function product(name: string, type: string, category: string, width: number, depth: number, height: number, slug: string) {
  return { name, type, category, width, depth, height, url: 'https://www.ikea.com/pl/pl/p/' + slug + '/' }
}

export const products = {
  kivik: product('KIVIK', '3-seat sofa', 'Seating', 228, 95, 83,
    'kivik-sofa-3-osobowa-gunnared-bezowy-s69484806'),
  poang: product('POÄNG', 'Armchair', 'Seating', 68, 82, 100,
    'poaeng-fotel-okl-brzoz-knisa-jasnobezowy-s39240787'),
  strandmon: product('STRANDMON', 'Wing chair', 'Seating', 82, 96, 101,
    'strandmon-fotel-uszak-talliden-bez-braz-80628945'),
  stockholm: product('STOCKHOLM', 'Coffee table', 'Tables', 180, 59, 40,
    'stockholm-stolik-kawowy-okleina-orzechowa-70239710'),
  lack: product('LACK', 'Coffee table', 'Tables', 90, 55, 45,
    'lack-stolik-kawowy-bialy-90449905'),
  gladom: product('GLADOM', 'Tray table', 'Tables', 45, 45, 53,
    'gladom-stolik-z-taca-ciemny-szarozielony-70578451'),
  besta: product('BESTÅ', 'TV bench', 'Storage', 180, 42, 39,
    'besta-szafka-pod-tv-imitacja-debu-bejcowanego-na-bialo-lappviken-imitacja-debu-bejcowanego-na-bialo-s49622936'),
  docksta: product('DOCKSTA', 'Dining table', 'Tables', 103, 103, 75,
    'docksta-stol-bialy-bialy-s19324995'),
  lisabo: product('LISABO', 'Dining chair', 'Seating', 46, 51, 80,
    'lisabo-krzeslo-jesion-00457235'),
  lisaboTable: product('LISABO', 'Dining table', 'Tables', 140, 78, 74,
    'lisabo-stol-okleina-jesionowa-70294339'),
  tarnkullen: product('TÄRNKULLEN', 'Upholstered bed', 'Bedroom', 184, 210, 114,
    'taernkullen-tapicerowana-rama-lozka-vissle-bezowy-s09569224'),
  slattum: product('SLATTUM', 'Upholstered bed', 'Bedroom', 164, 206, 85,
    'slattum-tapicerowana-rama-lozka-vissle-ciemnoszary-40571248'),
  tarva: product('TARVA', 'Pine bed', 'Bedroom', 168, 209, 92,
    'tarva-rama-lozka-sosna-00249944'),
  tonstad: product('TONSTAD', 'Bedside table', 'Bedroom', 40, 40, 59,
    'tonstad-stolik-nocny-okl-deb-80489322'),
  kleppstad: product('KLEPPSTAD', '3-door wardrobe', 'Storage', 117, 55, 176,
    'kleppstad-szafa-3-drzwi-bialy-00441758'),
  billy: product('BILLY', 'Bookcase', 'Storage', 80, 28, 202,
    'billy-regal-imit-debu-10508932'),
  kallax: product('KALLAX', 'Shelving unit', 'Storage', 76.5, 39, 76.5,
    'kallax-regal-imitacja-debu-bejcowanego-na-bialo-60324520'),
  micke: product('MICKE', 'Desk', 'Tables', 105, 50, 75,
    'micke-biurko-bialy-80213074'),
  arstid: product('ÅRSTID', 'Floor lamp', 'Decor', 36, 36, 155,
    'arstid-lampa-podlogowa-niklowano-bialy-60163862'),
  lohals: product('LOHALS', 'Jute rug', 'Decor', 230, 160, 1.3,
    'lohals-dywan-tkany-na-plasko-naturalny-50277393'),
  fejka: product('FEJKA', 'Areca palm', 'Decor', 19, 19, 120,
    'fejka-sztuczna-roslina-doniczkowa-do-wewnatrz-na-zewnatrz-palma-areka-00600894'),
  monstera: product('FEJKA', 'Monstera', 'Decor', 19, 19, 90,
    'fejka-sztuczna-roslina-doniczkowa-do-wewnatrz-na-zewnatrz-monstera-10615244'),
  tarno: product('TÄRNÖ', 'Outdoor table', 'Outdoor', 55, 54, 70,
    'taernoe-stol-ogrodowy-czarny-bejca-jasnobrazowa-70095429'),
  tarnoChair: product('TÄRNÖ', 'Folding chair', 'Outdoor', 39, 40, 79,
    'taernoe-krzeslo-ogrodowe-skladany-czarny-bejca-jasnobrazowa-90095428'),
  raskog: product('RÅSKOG', 'Utility cart', 'Storage', 45, 35, 77,
    'raskog-wozek-bialy-30586783'),
  enhet: product('ENHET', 'Open shelving', 'Storage', 30, 30, 180,
    'enhet-obudowa-wysoka-z-polkami-bialy-40448946'),
}

export type Model = keyof typeof products
export const models = Object.keys(products) as Model[]

export function productPhoto(model: Model) {
  return new URL(`../resources/catalog/${model}.jpg`, import.meta.url).href
}

export type Item = {
  id: string
  model: Model
  x: number
  z: number
  angle: number
  color?: string
}

const layout: [Model, number, number, number?][] = [
  ['kivik', 2.06, .55], ['lohals', 2.06, 1.65], ['stockholm', 2.06, 1.77],
  ['arstid', .47, .36], ['fejka', 3.46, .38], ['poang', 1.12, 3.18, 120],
  ['besta', 1.7, 5.39, 180], ['monstera', .44, 5.24],
  ['docksta', 3.83, 3.24],
  ['lisabo', 3.26, 2.67, 45], ['lisabo', 4.4, 2.67, -45],
  ['lisabo', 3.26, 3.81, 135], ['lisabo', 4.4, 3.81, -135],
  ['kallax', 5.09, .54, -90],
  ['tarnkullen', 9.69, 4, 90], ['lohals', 10.1, 4, 90],
  ['tonstad', 8.86, 2.8, 90], ['tonstad', 8.86, 5.2, 90],
  ['kleppstad', 10.47, 1.66], ['fejka', 11.32, 5.26],
  ['enhet', 8.31, 2.87, -90],
  ['tarno', -1.11, 2.85], ['tarnoChair', -1.11, 2.26],
  ['tarnoChair', -1.11, 3.44, 180], ['monstera', -1.14, .74], ['fejka', -1.14, 5.13],
]

export const initialItems = layout.map<Item>(([model, x, z, angle = 0], i) => ({
  id: model + '-' + i, model, x, z, angle,
}))
