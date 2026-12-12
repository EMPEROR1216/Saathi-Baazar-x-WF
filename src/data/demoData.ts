import { Commitment, DemoScenario, Supplier } from '../types';

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export const DEMO_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-sharma',
    name: 'Sharma Distributor',
    contactName: 'Ramesh',
    phone: '919876543210',
    category: 'FMCG & Biscuits',
    createdAt: daysAgoIso(30),
  },
  {
    id: 'sup-gupta',
    name: 'Gupta Wholesale',
    contactName: 'Sales representative',
    phone: '',
    category: 'Beverages & Bulk Packs',
    createdAt: daysAgoIso(25),
  },
  {
    id: 'sup-balaji',
    name: 'Balaji Distributors',
    contactName: 'Suresh',
    phone: '919811122334',
    category: 'Edible Oil & Staples',
    createdAt: daysAgoIso(20),
  },
];

export const DEMO_COMMITMENTS: Commitment[] = [
  {
    id: 'com-demo-1',
    supplierId: 'sup-sharma',
    supplierName: 'Sharma Distributor',
    salespersonName: 'Ramesh',
    productOrIssue: 'Britannia Marie cartons crushed in transit',
    quantity: '1 carton',
    amountPromised: 420,
    commitmentText: 'Adjust ₹420 in the next order',
    expectedSettlement: 'Next order',
    type: 'damage_adjustment',
    dateRecorded: daysAgoIso(2),
    status: 'pending',
    sourceTranscript:
      'Sharma distributor ke Ramesh bhai ne bola 1 crushed Britannia Marie carton ke 420 rupaye next order mein adjust kar denge.',
  },
  {
    id: 'com-demo-2',
    supplierId: 'sup-balaji',
    supplierName: 'Balaji Distributors',
    salespersonName: 'Suresh',
    productOrIssue: 'Mustard Oil 1L seal leaked',
    quantity: '2 pouches',
    amountPromised: 350,
    commitmentText: '₹350 credited in bill',
    expectedSettlement: 'Next bill',
    type: 'damage_adjustment',
    dateRecorded: daysAgoIso(5),
    status: 'settled',
    settledAt: daysAgoIso(1),
    amountRecovered: 350,
    whatsappSentAt: daysAgoIso(5),
  },
];

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'scenario-damage',
    title: 'Damaged Delivery',
    hindiTag: '2 Parle-G cartons · ₹850',
    type: 'damage_adjustment',
    transcript:
      'Ramesh bhai se Sharma distributor ka maal aaya tha. Do Parle-G ke carton damaged hain. Unhone bola next order mein 850 rupaye adjust kar denge.',
  },
  {
    id: 'scenario-scheme',
    title: 'Verbal Scheme',
    hindiTag: '20 cartons + 2 free',
    type: 'free_scheme',
    transcript:
      'Gupta wholesale se 20 carton liye hain. Salesman ne bola 2 carton free milenge, next delivery mein bhej dega.',
  },
  {
    id: 'scenario-shortage',
    title: 'Shortage in Bill',
    hindiTag: '5 oil packets · ₹300',
    type: 'shortage_credit',
    transcript:
      'Balaji distributor ke order mein 5 oil packets kam aaye hain. Suresh bhai ne bola agle bill mein 300 rupaye adjust kar denge.',
  },
  {
    id: 'scenario-batch',
    title: '2 Suppliers in 1 Breath',
    hindiTag: 'Sharma ₹500 + Gupta 2 free',
    type: 'free_scheme',
    transcript:
      'Sharma ji will adjust ₹500 in next order and Gupta Wholesale will give 2 free Maggi cartons tomorrow.',
  },
  {
    id: 'scenario-marathi',
    title: 'Marathi Counter Note',
    hindiTag: 'मराठी · शर्माजी ₹800',
    type: 'damage_adjustment',
    transcript:
      'शर्माजीचा आता माल आला होता त्यांनी आठशे रुपये नेक्स्ट ऑर्डर मध्ये देणार आहे',
  },
];
