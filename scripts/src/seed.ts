import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { db } from "@workspace/db";
import {
  destinationsTable,
  hotelsTable,
  pricingSettingsTable,
  charterFlightsTable,
} from "@workspace/db/schema";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(__dirname, "../../attached_assets");

// ──────────────────────────────────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────────────────────────────────

function S(v: number | null | undefined): string {
  return String(v ?? 0);
}

function parseDurNights(dur: string): number {
  const m = dur.match(/(\d+)/);
  if (!m) return 7;
  const days = parseInt(m[1]);
  return Math.max(1, days - 1);
}

// ──────────────────────────────────────────────────────────────────────────────
// DESTINATIONS
// ──────────────────────────────────────────────────────────────────────────────

const DESTINATIONS = [
  { name: "Istanbul", nameAr: "اسطنبول", slug: "istanbul", flag: "🇹🇷", country: "Turkey", sortOrder: 1 },
  { name: "Trabzon", nameAr: "طرابزون", slug: "trabzon", flag: "🇹🇷", country: "Turkey", sortOrder: 2 },
  { name: "Antalya", nameAr: "أنطاليا", slug: "antalya", flag: "🇹🇷", country: "Turkey", sortOrder: 3 },
  { name: "Sharm El-Sheikh", nameAr: "شرم الشيخ", slug: "sharm", flag: "🇪🇬", country: "Egypt", sortOrder: 4 },
  { name: "Aqaba", nameAr: "العقبة", slug: "aqaba", flag: "🇯🇴", country: "Jordan", sortOrder: 5 },
  { name: "Bali / Indonesia", nameAr: "بالي / اندونيسيا", slug: "bali", flag: "🇮🇩", country: "Indonesia", sortOrder: 6 },
  { name: "Sri Lanka", nameAr: "سريلانكا", slug: "srilanka", flag: "🇱🇰", country: "Sri Lanka", sortOrder: 7 },
  { name: "Singapore", nameAr: "سنغافورة", slug: "singapore", flag: "🇸🇬", country: "Singapore", sortOrder: 8 },
  { name: "Thailand", nameAr: "تايلاند", slug: "thailand", flag: "🇹🇭", country: "Thailand", sortOrder: 9 },
  { name: "Georgia (Batumi/Tbilisi)", nameAr: "جورجيا (باتومي/تبليسي)", slug: "georgia", flag: "🇬🇪", country: "Georgia", sortOrder: 10 },
  { name: "Cairo", nameAr: "القاهرة", slug: "cairo", flag: "🇪🇬", country: "Egypt", sortOrder: 11 },
  { name: "Jeddah", nameAr: "جدة", slug: "jeddah", flag: "🇸🇦", country: "Saudi Arabia", sortOrder: 12 },
  { name: "Dubai", nameAr: "دبي", slug: "dubai", flag: "🇦🇪", country: "UAE", sortOrder: 13 },
] as const;

// ──────────────────────────────────────────────────────────────────────────────
// PRICING SETTINGS per destination
// ──────────────────────────────────────────────────────────────────────────────

const PRICING: Record<string, {
  defaultNights: number; ticketPriceJod: number; transportJod: number;
  profitJod: number; profitPct: number;
  exchangeRateUsdToJod: number; exchangeRateEurToJod: number;
}> = {
  istanbul:  { defaultNights: 7, ticketPriceJod: 249, transportJod: 15, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 0.709, exchangeRateEurToJod: 0.780 },
  trabzon:   { defaultNights: 7, ticketPriceJod: 269, transportJod: 15, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 0.709, exchangeRateEurToJod: 0.780 },
  antalya:   { defaultNights: 7, ticketPriceJod: 189, transportJod: 15, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 0.709, exchangeRateEurToJod: 0.780 },
  sharm:     { defaultNights: 7, ticketPriceJod: 199, transportJod: 20, profitJod: 30, profitPct: 0, exchangeRateUsdToJod: 0.710, exchangeRateEurToJod: 0.780 },
  aqaba:     { defaultNights: 4, ticketPriceJod:   0, transportJod: 15, profitJod: 15, profitPct: 0, exchangeRateUsdToJod: 1.000, exchangeRateEurToJod: 1.000 },
  bali:      { defaultNights: 7, ticketPriceJod: 350, transportJod:  0, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 1.000, exchangeRateEurToJod: 1.000 },
  srilanka:  { defaultNights: 7, ticketPriceJod: 300, transportJod:  0, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 1.000, exchangeRateEurToJod: 1.000 },
  singapore: { defaultNights: 4, ticketPriceJod: 350, transportJod:  0, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 1.000, exchangeRateEurToJod: 1.000 },
  thailand:  { defaultNights: 7, ticketPriceJod: 320, transportJod:  0, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 1.000, exchangeRateEurToJod: 1.000 },
  georgia:   { defaultNights: 7, ticketPriceJod: 259, transportJod: 15, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 1.000, exchangeRateEurToJod: 1.000 },
  cairo:     { defaultNights: 5, ticketPriceJod: 280, transportJod: 15, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 0.709, exchangeRateEurToJod: 0.780 },
  jeddah:    { defaultNights: 5, ticketPriceJod: 265, transportJod: 15, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 0.709, exchangeRateEurToJod: 0.780 },
  dubai:     { defaultNights: 5, ticketPriceJod: 240, transportJod: 15, profitJod: 20, profitPct: 0, exchangeRateUsdToJod: 0.709, exchangeRateEurToJod: 0.780 },
};

// ──────────────────────────────────────────────────────────────────────────────
// ISTANBUL HOTELS — DATA.may[7], USD total for 7 nights → per night = dbl/7
// ──────────────────────────────────────────────────────────────────────────────

type IstHotel = { n: string; s: number; l: string; dbl: number; sgl: number; xtr: number | null };

const ISTANBUL_MAY7: IstHotel[] = [
  {n:"YALTA HOTEL",s:3,l:"FATIH",dbl:126,sgl:171,xtr:103},
  {n:"MONOPOL HOTEL",s:3,l:"TAKSIM",dbl:147,sgl:283,xtr:150},
  {n:"GRAND LIZA HOTEL",s:3,l:"FATIH",dbl:154,sgl:297,xtr:138},
  {n:"OZBEK HOTEL",s:3,l:"FATIH",dbl:161,sgl:241,xtr:162},
  {n:"GRAND ONS",s:3,l:"FATIH",dbl:164,sgl:318,xtr:164},
  {n:"HAMIT HOTEL",s:3,l:"FATIH",dbl:178,sgl:346,xtr:162},
  {n:"SIM HOTEL",s:3,l:"FATIH",dbl:178,sgl:311,xtr:173},
  {n:"GRAND ANT HOTEL",s:3,l:"FATIH",dbl:185,sgl:325,xtr:166},
  {n:"VATAN ASUR / MARMARAY HOTEL",s:4,l:"FATIH",dbl:210,sgl:409,xtr:201},
  {n:"BRISTOL HOTEL (STD)",s:4,l:"TAKSIM",dbl:210,sgl:409,xtr:194},
  {n:"BRISTOL HOTEL (DELUXE)",s:4,l:"TAKSIM",dbl:280,sgl:549,xtr:241},
  {n:"REGARD SISLI HOTEL",s:4,l:"SISLI",dbl:213,sgl:416,xtr:220},
  {n:"GRAND EMIN HOTEL",s:3,l:"FATIH",dbl:217,sgl:402,xtr:199},
  {n:"ICON ISTANBUL HOTEL (DELUXE)",s:4,l:"SISLI",dbl:248,sgl:486,xtr:220},
  {n:"CRESTIUM TAKSIM PRIVE HOTEL",s:4,l:"TAKSIM",dbl:252,sgl:493,xtr:222},
  {n:"TAKSIM EXPRESS HOTEL",s:4,l:"TAKSIM",dbl:259,sgl:507,xtr:229},
  {n:"CARTOON TAKSIM HOTEL",s:4,l:"TAKSIM",dbl:262,sgl:514,xtr:241},
  {n:"DORA PERA HOTEL",s:4,l:"TAKSIM",dbl:266,sgl:521,xtr:243},
  {n:"THE BIANCHO HOTEL PERA",s:4,l:"TAKSIM",dbl:266,sgl:521,xtr:232},
  {n:"NEVI HOTEL",s:4,l:"ISTIKLAL",dbl:266,sgl:521,xtr:255},
  {n:"CHER HOTEL (DELUXE)",s:5,l:"TAKSIM",dbl:268,sgl:527,xtr:269},
  {n:"GRAND DURMAZ HOTEL (ECONOMY)",s:4,l:"FATIH",dbl:272,sgl:492,xtr:null},
  {n:"GRAND DURMAZ HOTEL (STD)",s:4,l:"FATIH",dbl:292,sgl:534,xtr:272},
  {n:"FOUR SIDES TAKSIM HOTEL",s:4,l:"TAKSIM",dbl:292,sgl:575,xtr:258},
  {n:"GRAND YAVUZ SULTAN AHMET",s:4,l:"FATIH",dbl:304,sgl:570,xtr:274},
  {n:"KONAK HOTEL (SUPERIOR)",s:4,l:"TAKSIM",dbl:311,sgl:612,xtr:285},
  {n:"GONEN TAKSIM HOTEL",s:4,l:"TAKSIM",dbl:310,sgl:609,xtr:269},
  {n:"GOLDEN AGE HOTEL",s:4,l:"TAKSIM",dbl:320,sgl:630,xtr:290},
  {n:"PIYA SPORT HOTEL",s:4,l:"FATIH",dbl:330,sgl:609,xtr:297},
  {n:"METROPOLITAN HOTEL TAKSIM",s:4,l:"TAKSIM",dbl:351,sgl:692,xtr:325},
  {n:"AVANTGARD URBAN SISLI",s:4,l:"SISLI",dbl:372,sgl:733,xtr:325},
  {n:"AVANTGARD URBAN TAKSIM",s:4,l:"TAKSIM",dbl:372,sgl:733,xtr:325},
  {n:"THE CRATON HOTEL (SUPERIOR)",s:5,l:"SISLI",dbl:372,sgl:733,xtr:325},
  {n:"ARTS HOTEL TAKSIM (SUPERIOR)",s:4,l:"TAKSIM",dbl:375,sgl:740,xtr:396},
  {n:"TITANIC CITY TAKSIM (SUPERIOR)",s:4,l:"TAKSIM",dbl:423,sgl:753,xtr:401},
  {n:"OTTOMAN'S LIFE DELUXE (STD+TERRACE)",s:5,l:"FATIH",dbl:434,sgl:774,xtr:380},
  {n:"WYNDHAM OLD CITY (ex.CELAL AGA)",s:5,l:"FATIH",dbl:434,sgl:857,xtr:393},
  {n:"RING STONE BOSPHORUS (STD CITY VIEW)",s:4,l:"ISTIKLAL",dbl:434,sgl:857,xtr:402},
  {n:"POINT HOTEL",s:5,l:"TAKSIM",dbl:478,sgl:947,xtr:423},
  {n:"RENAISSANCE POLAT BOSPHORUS (DELUXE)",s:5,l:"BESIKTAS",dbl:523,sgl:1036,xtr:412},
  {n:"CROWNE PLAZA OLD CITY HOTEL",s:5,l:"FATIH",dbl:599,sgl:1064,xtr:504},
  {n:"DIVAN HOTEL (SUPERIOR CITY VIEW)",s:5,l:"TAKSIM",dbl:877,sgl:1662,xtr:726},
  {n:"CVK PARK BOSPHORUS (SUPERIOR EVERGREEN)",s:5,l:"TAKSIM",dbl:981,sgl:1951,xtr:795},
];

// ──────────────────────────────────────────────────────────────────────────────
// TRABZON HOTELS — D.may, USD total for 7 nights
// ──────────────────────────────────────────────────────────────────────────────

type TrbHotel = { n: string; s: string; n7: { dbl: number; sgl: number; extra: number | null } };

const TRABZON_MAY: TrbHotel[] = [
  {n:"Nazar Hotel",s:"3",n7:{dbl:195,sgl:335,extra:195}},
  {n:"City Port Hotel (City View) Early May",s:"3+",n7:{dbl:213,sgl:370,extra:211}},
  {n:"City Port Hotel (City View) Late May",s:"3+",n7:{dbl:248,sgl:440,extra:235}},
  {n:"City Port Hotel (Sea View) Early May",s:"3+",n7:{dbl:248,sgl:440,extra:235}},
  {n:"City Port Hotel (Sea View) Late May",s:"3+",n7:{dbl:300,sgl:545,extra:270}},
  {n:"White House Hotel (Garden View)",s:"3+",n7:{dbl:237,sgl:419,extra:223}},
  {n:"White House Hotel (Partial Sea View)",s:"3+",n7:{dbl:248,sgl:440,extra:242}},
  {n:"White House Hotel (Sea View)",s:"3+",n7:{dbl:276,sgl:496,extra:null}},
  {n:"Peerless Villas (Std King Bed) Early May",s:"4",n7:{dbl:248,sgl:440,extra:null}},
  {n:"Peerless Villas (Std King Bed) Late May",s:"4",n7:{dbl:265,sgl:475,extra:null}},
  {n:"Peerless Villas (Dlx S.V Garden Terrace) Early May",s:"4",n7:{dbl:283,sgl:510,extra:277}},
  {n:"Peerless Villas (Dlx S.V Garden Terrace) Late May",s:"4",n7:{dbl:300,sgl:545,extra:288}},
  {n:"Peerless Villas (Dlx Suite S.V Balcony) Early May",s:"4",n7:{dbl:318,sgl:580,extra:300}},
  {n:"Peerless Villas (Dlx Suite S.V Balcony) Late May",s:"4",n7:{dbl:335,sgl:615,extra:312}},
  {n:"Peerless Villas (Premium Suite) Early May",s:"4",n7:{dbl:335,sgl:615,extra:312}},
  {n:"Peerless Villas (Premium Suite) Late May",s:"4",n7:{dbl:353,sgl:650,extra:323}},
  {n:"Peerless Villas (Elite Suite S.V Balcony) Early May",s:"4",n7:{dbl:370,sgl:685,extra:335}},
  {n:"Peerless Villas (Elite Suite S.V Balcony) Late May",s:"4",n7:{dbl:388,sgl:720,extra:347}},
  {n:"Peerless Villas (Executive Suite) Early May",s:"4",n7:{dbl:423,sgl:790,extra:370}},
  {n:"Peerless Villas (Executive Suite) Late May",s:"4",n7:{dbl:458,sgl:860,extra:393}},
  {n:"Peerless Villas (Peerless/Trapezus/Roof Suite+Jacuzzi)",s:"4",n7:{dbl:535,sgl:1014,extra:445}},
  {n:"Peerless Villas (Akyazi Suite+Jacuzzi) Early May",s:"4",n7:{dbl:500,sgl:944,extra:421}},
  {n:"Peerless Villas (Akyazi/Suvva/Blacksea Suite+Jacuzzi) Late May",s:"4",n7:{dbl:570,sgl:1084,extra:468}},
  {n:"Saylamlar Hotel",s:"4",n7:{dbl:265,sgl:370,extra:223}},
  {n:"Mell Hotel (Superior S.V)",s:"4",n7:{dbl:283,sgl:510,extra:null}},
  {n:"Mell Hotel (Dlx S.V with Balcony)",s:"4",n7:{dbl:300,sgl:545,extra:288}},
  {n:"Funda Hotel (City View)",s:"4",n7:{dbl:309,sgl:510,extra:281}},
  {n:"Funda Hotel (Sea View)",s:"4",n7:{dbl:344,sgl:580,extra:null}},
  {n:"Usta Park Hotel",s:"4",n7:{dbl:335,sgl:510,extra:281}},
  {n:"Zorlu Grand Hotel Trabzon (Superior Rooms)",s:"5",n7:{dbl:527,sgl:999,extra:457}},
  {n:"Ramada Plaza Trabzon (Dlx Land View) Early May",s:"5",n7:{dbl:568,sgl:1081,extra:484}},
  {n:"Ramada Plaza Trabzon (Dlx Land View) Late May",s:"5",n7:{dbl:609,sgl:1164,extra:539}},
  {n:"Ramada Plaza Trabzon (Dlx Sea View) Early May",s:"5",n7:{dbl:692,sgl:1329,extra:567}},
  {n:"Ramada Plaza Trabzon (Dlx Sea View) Late May",s:"5",n7:{dbl:733,sgl:1412,extra:622}},
];

// ──────────────────────────────────────────────────────────────────────────────
// ANTALYA HOTELS — HOTELS[], EUR or USD per person per night
// ──────────────────────────────────────────────────────────────────────────────

type AntHotel = {
  area: string; name: string; stars: number; basis: string; cur: "EUR" | "USD";
  ppd: number | null; sng?: number | null; trp?: number | null;
  dbl?: number | null; // for hotels with separate prices object
};

const ANTALYA: AntHotel[] = [
  // Lara & Kundu
  {area:"Lara & Kundu",name:"Grand Park Lara",stars:5,basis:"UALL",cur:"EUR",ppd:65},
  {area:"Lara & Kundu",name:"Grand Park Lara (YCB)",stars:5,basis:"UALL",cur:"EUR",ppd:67},
  {area:"Lara & Kundu",name:"Limak Lara",stars:5,basis:"UALL",cur:"EUR",ppd:95},
  {area:"Lara & Kundu",name:"Wyndham Garden Lara",stars:5,basis:"UALL",cur:"EUR",ppd:59},
  {area:"Lara & Kundu",name:"Ramada Resort Lara",stars:5,basis:"UALL",cur:"EUR",ppd:65},
  {area:"Lara & Kundu",name:"Titanic Deluxe Lara",stars:5,basis:"UALL",cur:"EUR",ppd:138},
  {area:"Lara & Kundu",name:"Ducale Lara",stars:5,basis:"UALL",cur:"EUR",ppd:84},
  {area:"Lara & Kundu",name:"Dima Biz",stars:5,basis:"ALL",cur:"EUR",ppd:60},
  {area:"Lara & Kundu",name:"Grand Ring",stars:4,basis:"ALL",cur:"EUR",ppd:41},
  {area:"Lara & Kundu",name:"Swandor Topkapi Palace",stars:5,basis:"UALL",cur:"EUR",ppd:89},
  {area:"Lara & Kundu",name:"IC Green Palace",stars:5,basis:"UALL",cur:"EUR",ppd:113,sng:198},
  {area:"Lara & Kundu",name:"Royal Holiday Palace",stars:5,basis:"UALL",cur:"EUR",ppd:136,sng:204},
  {area:"Lara & Kundu",name:"Royal Seginus",stars:5,basis:"UALL",cur:"EUR",ppd:140,sng:210},
  {area:"Lara & Kundu",name:"Royal Wings",stars:5,basis:"UALL",cur:"EUR",ppd:107,sng:161},
  {area:"Lara & Kundu",name:"Cender Hotel",stars:4,basis:"ALL",cur:"EUR",ppd:null,dbl:37,sng:50,trp:34},
  // Belek
  {area:"Belek",name:"Aydinbey Famous Resort",stars:5,basis:"ALL",cur:"EUR",ppd:45,sng:90,trp:124},
  {area:"Belek",name:"Aydinbey Queen Palace",stars:5,basis:"UALL",cur:"EUR",ppd:45,sng:90,trp:124},
  {area:"Belek",name:"Granada Luxury Belek",stars:5,basis:"UAI",cur:"EUR",ppd:134},
  {area:"Belek",name:"Orange County Belek",stars:5,basis:"UALL",cur:"EUR",ppd:64},
  {area:"Belek",name:"Selectum Family Resort Belek",stars:5,basis:"UALL",cur:"USD",ppd:68,sng:102,trp:184},
  {area:"Belek",name:"Eldar Garden Hotel",stars:4,basis:"UAI",cur:"EUR",ppd:50,sng:80,trp:135},
  {area:"Belek",name:"Eldar Resort Hotel",stars:4,basis:"UAI",cur:"EUR",ppd:75,sng:120,trp:203},
  {area:"Belek",name:"Sunland Resort Hotel",stars:5,basis:"UALL",cur:"EUR",ppd:80,sng:120,trp:216},
  // Kemer
  {area:"Kemer",name:"Orange County Kemer",stars:5,basis:"UALL",cur:"EUR",ppd:64},
  {area:"Kemer",name:"Dosinia Luxury",stars:5,basis:"UALL",cur:"EUR",ppd:67},
  {area:"Kemer",name:"Transatlantic Hotel",stars:5,basis:"UALL",cur:"EUR",ppd:65,sng:117,trp:176},
  {area:"Kemer",name:"Miarosa Kemer Beach",stars:5,basis:"ALL",cur:"EUR",ppd:80},
  {area:"Kemer",name:"Queens Park Göynük",stars:5,basis:"UALL",cur:"EUR",ppd:52},
  {area:"Kemer",name:"Ma Biche Kemer",stars:5,basis:"ALL",cur:"EUR",ppd:80},
  {area:"Kemer",name:"Crystal Boutique",stars:5,basis:"ALL",cur:"EUR",ppd:80},
  // Alanya & Side
  {area:"Alanya & Side",name:"Crystal Admiral",stars:5,basis:"ALL",cur:"EUR",ppd:35,sng:70,trp:96},
  {area:"Alanya & Side",name:"Crystal Sunset",stars:5,basis:"ALL",cur:"EUR",ppd:35,sng:70,trp:96},
  {area:"Alanya & Side",name:"Kirman Arycanda De Luxe",stars:5,basis:"UALL",cur:"EUR",ppd:95,sng:143,trp:257},
  {area:"Alanya & Side",name:"Kirman Calyptus Resort",stars:5,basis:"UALL",cur:"EUR",ppd:95,sng:143,trp:257},
  {area:"Alanya & Side",name:"Selectum Family Comfort Side",stars:5,basis:"UALL",cur:"EUR",ppd:null,dbl:108,sng:144,trp:130},
  {area:"Alanya & Side",name:"Selectum Family Resort Side",stars:5,basis:"UALL",cur:"USD",ppd:68,sng:102,trp:184},
];

// ──────────────────────────────────────────────────────────────────────────────
// AQABA 4★ HOTELS — JOD per room per night (weekday)
// ──────────────────────────────────────────────────────────────────────────────

type AqHotel4 = { name: string; meals: string; dblRoom: number; sglRoom: number; tplRoom?: number };

const AQABA_4STAR: AqHotel4[] = [
  {name:"Tala Bay Residence",meals:"Breakfast",dblRoom:99,sglRoom:99,tplRoom:159},
  {name:"Luxotel Aqaba",meals:"Breakfast",dblRoom:90,sglRoom:90},
  {name:"Grand Season",meals:"Breakfast",dblRoom:40,sglRoom:40,tplRoom:55},
  {name:"City Tower",meals:"Breakfast",dblRoom:50,sglRoom:50,tplRoom:65},
  {name:"Lacosta",meals:"Breakfast",dblRoom:55,sglRoom:55},
  {name:"Ishq Hotel Aqaba",meals:"Breakfast",dblRoom:50,sglRoom:50},
  {name:"Hill Top Hotel",meals:"Breakfast",dblRoom:50,sglRoom:50,tplRoom:65},
  {name:"Diamond Palm",meals:"Breakfast",dblRoom:55,sglRoom:55},
  {name:"The Loft Hotel",meals:"Breakfast",dblRoom:45,sglRoom:45},
  {name:"Aqaba Gulf Hotel",meals:"Breakfast",dblRoom:55,sglRoom:55,tplRoom:80},
  {name:"Saraya Abdeen",meals:"Breakfast",dblRoom:45,sglRoom:45,tplRoom:60},
  {name:"Aqua Vista",meals:"Breakfast",dblRoom:40,sglRoom:40},
  {name:"My Hotel",meals:"Breakfast",dblRoom:45,sglRoom:45},
  {name:"Al Raad Hotel",meals:"Breakfast",dblRoom:35,sglRoom:35},
];

// ──────────────────────────────────────────────────────────────────────────────
// AQABA 5★ HOTELS — JOD per room per night (weekday), some on request
// ──────────────────────────────────────────────────────────────────────────────

type AqHotel5 = { name: string; meals: string; dblRoom?: number; sglRoom?: number; isORB?: boolean };

const AQABA_5STAR: AqHotel5[] = [
  {name:"Grand Tala Bay",meals:"Breakfast",dblRoom:85,sglRoom:85},
  {name:"Mövenpick Tala Bay",meals:"Breakfast",isORB:true},
  {name:"Hyatt Regency Ayla",meals:"Breakfast",dblRoom:155,sglRoom:155},
  {name:"Kempinski Aqaba",meals:"Breakfast",dblRoom:180,sglRoom:180},
  {name:"Intercontinental Aqaba",meals:"Breakfast",dblRoom:149,sglRoom:149},
  {name:"Mövenpick City",meals:"Breakfast",isORB:true},
  {name:"Al Manara Saraya",meals:"Breakfast",dblRoom:160,sglRoom:160},
  {name:"The Westin Saraya",meals:"Breakfast",dblRoom:150,sglRoom:150},
  {name:"DoubleTree by Hilton",meals:"Breakfast",dblRoom:95,sglRoom:85},
  {name:"Cloud 7 Ayla Aqaba",meals:"Breakfast",dblRoom:155,sglRoom:155},
];

// ──────────────────────────────────────────────────────────────────────────────
// BALI PACKAGES — JOD per person (base = DMC price)
// ──────────────────────────────────────────────────────────────────────────────

type PkgEntry = { name: string; stars: number; nights: number; base: number; type: string };

const BALI_PKGS: PkgEntry[] = [
  {name:"Bali Family 5★ — Rama Beach Villas & Resort + Aloft Seminyak",stars:5,nights:8,base:313,type:"Family · 4 Adults"},
  {name:"Bali Honeymoon 4★ — Aryaduta Bali + Monoloco Seminyak Bay",stars:4,nights:7,base:311,type:"Honeymoon · 2 Adults"},
  {name:"Bali Family 5★ — Discovery Kartika Plaza + Monteigo Seminyak",stars:5,nights:7,base:277,type:"Family"},
  {name:"Bali Family 4★ — Bintang Bali Resort + Komaneka at Keramas Beach",stars:4,nights:7,base:225,type:"Family"},
  {name:"Bali Honeymoon 5★ — Bali Beach Hotel Sanur + Komaneka at Keramas Beach",stars:5,nights:7,base:540,type:"Honeymoon · 2 Adults"},
  {name:"Multi-City Honeymoon — Bonchak + Bali + Jakarta",stars:4,nights:8,base:535,type:"Honeymoon · 2 Adults"},
  {name:"Multi-City Family 4★ — Bonchak + Bali + Jakarta",stars:4,nights:8,base:483,type:"Family · 4 Adults"},
  {name:"Multi-City Luxury Honeymoon 5★ — Bonchak + Bali + Jakarta",stars:5,nights:8,base:641,type:"Honeymoon · 2 Adults"},
];

// ──────────────────────────────────────────────────────────────────────────────
// SRI LANKA PACKAGES
// ──────────────────────────────────────────────────────────────────────────────

const SRILANKA_PKGS: PkgEntry[] = [
  {name:"Sri Lanka Family 4★ — Negombo + Kandy + Colombo",stars:4,nights:7,base:458,type:"Family · 4 Adults"},
  {name:"Sri Lanka Family 5★ — Negombo + Kandy + Colombo",stars:5,nights:7,base:391,type:"Family · 5-Star"},
  {name:"Sri Lanka Honeymoon Economy — Negombo + Kandy + Bentota + Colombo",stars:4,nights:7,base:370,type:"Honeymoon · Economical"},
  {name:"Sri Lanka Honeymoon 5★ — Negombo + Kandy + Bentota + Colombo",stars:5,nights:7,base:447,type:"Honeymoon · 5-Star Luxury"},
];

// ──────────────────────────────────────────────────────────────────────────────
// SINGAPORE PACKAGES
// ──────────────────────────────────────────────────────────────────────────────

const SINGAPORE_PKGS: PkgEntry[] = [
  {name:"Singapore Family 5★ — One Farrer Hotel (4N)",stars:5,nights:4,base:494,type:"Family · 4 Adults"},
  {name:"Singapore Honeymoon 4★ — Holiday Inn Katong (5N)",stars:4,nights:5,base:675,type:"Honeymoon · Economical"},
  {name:"Singapore Family 4★ — Holiday Inn Katong (4N)",stars:4,nights:4,base:405,type:"Family · 4 Adults"},
  {name:"Singapore Honeymoon 5★ — One Farrer Hotel (4N)",stars:5,nights:4,base:494,type:"Honeymoon · 5-Star"},
];

// ──────────────────────────────────────────────────────────────────────────────
// THAILAND PACKAGES
// ──────────────────────────────────────────────────────────────────────────────

const THAILAND_PKGS: PkgEntry[] = [
  {name:"Thailand 7N Family 4★ — Phuket + Bangkok",stars:4,nights:7,base:280,type:"Family · 4 Adults"},
  {name:"Thailand 7N Honeymoon 5★ — Phuket + Bangkok",stars:5,nights:7,base:338,type:"Honeymoon · 2 Adults"},
  {name:"Thailand 7N Honeymoon Luxury — Phuket + Bangkok",stars:5,nights:7,base:590,type:"Honeymoon · 2 Adults"},
  {name:"Thailand 7N Family 5★ — Phuket + Bangkok",stars:5,nights:7,base:371,type:"Family · 4 Adults"},
  {name:"Thailand 8N Honeymoon 5★ — Bangkok + Phuket",stars:5,nights:8,base:664,type:"Honeymoon · 2 Adults"},
  {name:"Thailand 7N Honeymoon 5★ — Phuket + Bangkok (Avani)",stars:5,nights:7,base:555,type:"Honeymoon · 2 Adults"},
  {name:"Thailand 8N Honeymoon Economy — Bangkok + Phuket",stars:4,nights:8,base:513,type:"Honeymoon · 2 Adults"},
];

// ──────────────────────────────────────────────────────────────────────────────
// GEORGIA PROGRAMS — 7 programs, d = double price JOD for 7N per person
// ──────────────────────────────────────────────────────────────────────────────

type GeoHotel = { name: string; stars: number; meal: string; d: number; s: number };

const GEORGIA_PROGRAMS: Array<{
  programName: string;
  hotels: GeoHotel[];
}> = [
  {
    programName: "Batumi (7N)",
    hotels: [
      {name:"Caerleon ★★★",stars:3,meal:"No Breakfast",d:479,s:699},
      {name:"Marani ★★★",stars:3,meal:"Breakfast",d:499,s:719},
      {name:"Skyline Batumi ★★★★",stars:4,meal:"Breakfast",d:549,s:759},
      {name:"Legacy ★★★★",stars:4,meal:"Breakfast",d:569,s:769},
      {name:"Batumi View Luxury ★★★★",stars:4,meal:"Breakfast",d:599,s:789},
      {name:"Wyn Residences ★★★★",stars:4,meal:"Breakfast",d:629,s:819},
      {name:"Steps Batumi ★★★★★",stars:5,meal:"Breakfast",d:649,s:899},
      {name:"The Grandeur ★★★★★",stars:5,meal:"Breakfast",d:699,s:949},
      {name:"Alliance Palace & Casino ★★★★★",stars:5,meal:"Breakfast",d:699,s:949},
      {name:"JRW Welmond Hotel & Casino ★★★★★",stars:5,meal:"Breakfast",d:749,s:989},
    ],
  },
  {
    programName: "Batumi & Tbilisi (7N)",
    hotels: [
      {name:"Carleone ★★★ (Batumi) + Shine Palace ★★★ (Tbilisi)",stars:3,meal:"No Breakfast",d:499,s:599},
      {name:"Marani ★★★ + Shine Palace ★★★",stars:3,meal:"Breakfast",d:529,s:659},
      {name:"Skyline ★★★★ + Shine Palace ★★★",stars:4,meal:"Breakfast",d:569,s:709},
      {name:"Skyline ★★★★ + Redline ★★★★",stars:4,meal:"Breakfast",d:599,s:749},
      {name:"Legacy ★★★★ + Green Tower ★★★★",stars:4,meal:"Breakfast",d:599,s:749},
      {name:"Legacy ★★★★ + Redline Marjan ★★★★",stars:4,meal:"Breakfast",d:639,s:769},
      {name:"Wyn Residences ★★★★ + Carousel ★★★★",stars:4,meal:"Breakfast",d:639,s:769},
      {name:"Steps Batumi ★★★★★ + Carousel Marjan ★★★★",stars:5,meal:"Breakfast",d:669,s:819},
      {name:"Steps Batumi ★★★★★ + Lisi Panorama ★★★★★",stars:5,meal:"Breakfast",d:709,s:889},
      {name:"Steps Batumi ★★★★★ + Royal Tulip ★★★★★",stars:5,meal:"Breakfast",d:769,s:949},
      {name:"JRW Welmond ★★★★★ + Royal Tulip ★★★★★",stars:5,meal:"Breakfast",d:839,s:1019},
    ],
  },
  {
    programName: "Golden Program — Batumi + Borjomi + Tbilisi (7N)",
    hotels: [
      {name:"Carleone ★★★ + Holiday Borjomi ★★★★ + Shine Palace ★★★",stars:3,meal:"No Breakfast",d:499,s:599},
      {name:"Marani ★★★ + Holiday Borjomi ★★★★ + Shine Palace ★★★",stars:3,meal:"Breakfast",d:529,s:659},
      {name:"Skyline ★★★★ + Holiday Borjomi ★★★★ + Redline ★★★★",stars:4,meal:"Breakfast",d:599,s:749},
      {name:"Steps Batumi ★★★★★ + Holiday Borjomi ★★★★ + Royal Tulip ★★★★★",stars:5,meal:"Breakfast",d:769,s:949},
      {name:"JRW Welmond ★★★★★ + Holiday Borjomi ★★★★ + Royal Tulip ★★★★★",stars:5,meal:"Breakfast",d:839,s:1019},
    ],
  },
  {
    programName: "Batumi & Trabzon (7N)",
    hotels: [
      {name:"Carleone ★★★ (Batumi) + Queen Suite Seaside ★★★★ (Trabzon)",stars:4,meal:"No Breakfast",d:499,s:599},
      {name:"Marani ★★★ + Queen Suite Seaside ★★★★",stars:4,meal:"Breakfast",d:529,s:659},
      {name:"Skyline ★★★★ + Queen Suite Seaside ★★★★",stars:4,meal:"Breakfast",d:579,s:759},
      {name:"Legacy ★★★★ + Aktash Lights ★★★★",stars:4,meal:"Breakfast",d:619,s:749},
      {name:"Steps Batumi ★★★★★ + Best Western ★★★★★",stars:5,meal:"Breakfast",d:679,s:829},
      {name:"Steps Batumi ★★★★★ + Residence Inn by Marriott ★★★★★",stars:5,meal:"Breakfast",d:699,s:879},
      {name:"JRW Welmond ★★★★★ + Mercure ★★★★★",stars:5,meal:"Breakfast",d:829,s:1009},
    ],
  },
  {
    programName: "Trabzon from Batumi (7N)",
    hotels: [
      {name:"Queen Suite Seaside ★★★★ (No Breakfast)",stars:4,meal:"No Breakfast",d:479,s:629},
      {name:"Queen Suite Seaside ★★★★ (Breakfast)",stars:4,meal:"Breakfast",d:499,s:689},
      {name:"Aktash Lights ★★★★",stars:4,meal:"Breakfast",d:549,s:719},
      {name:"Marvell City ★★★★",stars:4,meal:"Breakfast",d:579,s:729},
      {name:"Usta Park ★★★★",stars:4,meal:"Breakfast",d:599,s:749},
      {name:"Best Western ★★★★★",stars:5,meal:"Breakfast",d:599,s:769},
      {name:"MovenPick ★★★★★",stars:5,meal:"Breakfast",d:629,s:829},
      {name:"Residence Inn by Marriott ★★★★★",stars:5,meal:"Breakfast",d:639,s:839},
      {name:"Double Tree by Hilton ★★★★★",stars:5,meal:"Breakfast",d:699,s:899},
      {name:"Mercure ★★★★★",stars:5,meal:"Breakfast",d:729,s:929},
    ],
  },
  {
    programName: "Trabzon Direct (7N)",
    hotels: [
      {name:"Queen Suite Seaside ★★★★ (No Breakfast)",stars:4,meal:"No Breakfast",d:479,s:629},
      {name:"Queen Suite Seaside ★★★★ (Breakfast)",stars:4,meal:"Breakfast",d:499,s:689},
      {name:"Aktash Lights ★★★★",stars:4,meal:"Breakfast",d:549,s:719},
      {name:"Nazar Meidan ★★★",stars:3,meal:"Breakfast",d:549,s:719},
      {name:"Park Square Meidan ★★★★",stars:4,meal:"Breakfast",d:599,s:749},
      {name:"Usta Park ★★★★",stars:4,meal:"Breakfast",d:599,s:749},
      {name:"Best Western ★★★★★",stars:5,meal:"Breakfast",d:599,s:769},
      {name:"MovenPick ★★★★★",stars:5,meal:"Breakfast",d:629,s:829},
      {name:"Residence Inn by Marriott ★★★★★",stars:5,meal:"Breakfast",d:639,s:839},
      {name:"Novotel ★★★★★",stars:5,meal:"Breakfast",d:649,s:849},
      {name:"Double Tree by Hilton ★★★★★",stars:5,meal:"Breakfast",d:699,s:899},
      {name:"Mercure ★★★★★",stars:5,meal:"Breakfast",d:729,s:929},
    ],
  },
  {
    programName: "Batumi & Sochi (7N)",
    hotels: [
      {name:"Steps Batumi ★★★★★ + City Park Hotel ★★★★",stars:5,meal:"Breakfast",d:779,s:1149},
      {name:"Steps Batumi ★★★★★ + Mirror Family Resort ★★★★",stars:5,meal:"Breakfast",d:779,s:1149},
      {name:"The Grandeur ★★★★★ + City Park Hotel ★★★★",stars:5,meal:"Breakfast",d:879,s:1249},
      {name:"JRW Welmond ★★★★★ + City Park Hotel ★★★★",stars:5,meal:"Breakfast",d:979,s:1349},
      {name:"JRW Welmond ★★★★★ + Mirror Family Resort ★★★★",stars:5,meal:"Breakfast",d:979,s:1349},
    ],
  },
];

// ──────────────────────────────────────────────────────────────────────────────
// CHARTER FLIGHTS — from charter_dashboard_new HTML
// ──────────────────────────────────────────────────────────────────────────────

type FlightPkg = {
  destSlug: string;
  airline: string;
  dur: string;
  days: string;
  price: number;
  owOut?: number;
  owRet?: number;
};

const CHARTER_FLIGHTS: FlightPkg[] = [
  // Sharm El-Sheikh
  {destSlug:"sharm",airline:"Fly Jordan",dur:"4 أيام",days:"ثلاثاء وجمعة",price:189,owOut:168,owRet:129},
  {destSlug:"sharm",airline:"Fly Jordan",dur:"5 أيام",days:"ثلاثاء وجمعة",price:199,owOut:178,owRet:139},
  {destSlug:"sharm",airline:"Fly Jordan",dur:"8 أيام",days:"ثلاثاء وجمعة",price:219,owOut:198,owRet:159},
  {destSlug:"sharm",airline:"Royal Jordanian",dur:"3 أيام",days:"ثلاثاء وجمعة",price:210,owOut:189,owRet:150},
  {destSlug:"sharm",airline:"Royal Jordanian",dur:"4 أيام",days:"ثلاثاء وجمعة",price:220,owOut:199,owRet:160},
  {destSlug:"sharm",airline:"Royal Jordanian",dur:"6-8 أيام",days:"ثلاثاء وجمعة",price:260,owOut:239,owRet:200},
  {destSlug:"sharm",airline:"Jordan Aviation",dur:"4 أيام",days:"احد وخميس",price:189,owOut:168,owRet:129},
  {destSlug:"sharm",airline:"Jordan Aviation",dur:"5 أيام",days:"احد وخميس",price:199,owOut:178,owRet:139},
  {destSlug:"sharm",airline:"Jordan Aviation",dur:"8 أيام",days:"احد وخميس",price:219,owOut:198,owRet:159},
  // Istanbul
  {destSlug:"istanbul",airline:"Fly Jordan",dur:"3 أيام",days:"احد وثلاثاء وخميس",price:219,owOut:198,owRet:159},
  {destSlug:"istanbul",airline:"Fly Jordan",dur:"4 أيام",days:"احد وثلاثاء وخميس",price:239,owOut:218,owRet:179},
  {destSlug:"istanbul",airline:"Fly Jordan",dur:"6-8 أيام",days:"احد وثلاثاء وخميس",price:249,owOut:228,owRet:189},
  {destSlug:"istanbul",airline:"Royal Jordanian",dur:"3 أيام",days:"يومياً",price:259,owOut:238,owRet:199},
  {destSlug:"istanbul",airline:"Royal Jordanian",dur:"4 أيام",days:"يومياً",price:269,owOut:248,owRet:209},
  {destSlug:"istanbul",airline:"Royal Jordanian",dur:"6-8 أيام",days:"يومياً",price:279,owOut:258,owRet:219},
  {destSlug:"istanbul",airline:"Jordan Aviation",dur:"3 أيام",days:"سبت واثنين وأربعاء",price:239,owOut:218,owRet:179},
  {destSlug:"istanbul",airline:"Jordan Aviation",dur:"4 أيام",days:"سبت واثنين وأربعاء",price:259,owOut:238,owRet:199},
  {destSlug:"istanbul",airline:"Jordan Aviation",dur:"6-8 أيام",days:"سبت واثنين وأربعاء",price:269,owOut:248,owRet:209},
  // Trabzon
  {destSlug:"trabzon",airline:"Fly Jordan",dur:"8 أيام",days:"كل سبت",price:269},
  {destSlug:"trabzon",airline:"Jordan Aviation",dur:"8 أيام",days:"كل أربعاء",price:309},
  // Georgia Batumi
  {destSlug:"georgia",airline:"Fly Jordan",dur:"8 أيام",days:"كل خميس",price:259,owOut:244,owRet:209},
  {destSlug:"georgia",airline:"Jordan Aviation",dur:"8 أيام",days:"كل جمعة",price:299,owOut:284,owRet:249},
  // Cairo
  {destSlug:"cairo",airline:"Royal Jordanian",dur:"5 أيام",days:"يومياً",price:280,owOut:165,owRet:125},
  {destSlug:"cairo",airline:"Jordan Aviation",dur:"5 أيام",days:"سبت، أحد، ثلاثاء، خميس",price:275,owOut:155,owRet:130},
  // Jeddah
  {destSlug:"jeddah",airline:"flynas",dur:"5 أيام",days:"يومياً",price:265,owOut:155,owRet:120},
  {destSlug:"jeddah",airline:"Royal Jordanian",dur:"5 أيام",days:"يومياً",price:290,owOut:170,owRet:140},
  {destSlug:"jeddah",airline:"Saudia",dur:"5 أيام",days:"أحد، ثلاثاء، خميس",price:290,owOut:170,owRet:140},
  // Dubai
  {destSlug:"dubai",airline:"FlyDubai",dur:"5 أيام",days:"يومياً",price:240,owOut:150,owRet:140},
  {destSlug:"dubai",airline:"Royal Jordanian",dur:"5 أيام",days:"يومياً",price:290,owOut:170,owRet:150},
  {destSlug:"dubai",airline:"Emirates",dur:"5 أيام",days:"يومياً",price:310,owOut:210,owRet:150},
];

// ──────────────────────────────────────────────────────────────────────────────
// MAIN
// ──────────────────────────────────────────────────────────────────────────────

async function main() {
  console.log("=== Al Jude Travel — Database Seed ===\n");

  // ── 1. Clear existing data (child tables first) ──────────────────────────
  console.log("Clearing existing data...");
  await db.delete(charterFlightsTable);
  await db.delete(pricingSettingsTable);
  await db.delete(hotelsTable);
  await db.delete(destinationsTable);
  console.log("  Cleared all tables.\n");

  // ── 2. Insert destinations ───────────────────────────────────────────────
  console.log("Inserting destinations...");
  const insertedDests = await db
    .insert(destinationsTable)
    .values(DESTINATIONS.map(d => ({
      name: d.name, nameAr: d.nameAr, slug: d.slug,
      flag: d.flag, country: d.country, sortOrder: d.sortOrder,
    })))
    .returning();

  const destIdBySlug: Record<string, number> = {};
  for (const d of insertedDests) {
    destIdBySlug[d.slug] = d.id;
  }
  console.log(`  Inserted ${insertedDests.length} destinations.\n`);

  // ── 3. Insert pricing settings ───────────────────────────────────────────
  console.log("Inserting pricing settings...");
  const pricingRows = insertedDests.map(d => {
    const p = PRICING[d.slug];
    if (!p) throw new Error(`No pricing config for slug: ${d.slug}`);
    return {
      destinationId: d.id,
      defaultNights: p.defaultNights,
      ticketPriceJod: S(p.ticketPriceJod),
      transportJod: S(p.transportJod),
      profitJod: S(p.profitJod),
      profitPct: S(p.profitPct),
      exchangeRateUsdToJod: S(p.exchangeRateUsdToJod),
      exchangeRateEurToJod: S(p.exchangeRateEurToJod),
    };
  });
  await db.insert(pricingSettingsTable).values(pricingRows);
  console.log(`  Inserted ${pricingRows.length} pricing settings.\n`);

  // ── 4. Insert hotels ─────────────────────────────────────────────────────
  console.log("Inserting hotels...");
  let hotelCount = 0;

  // ISTANBUL
  const istId = destIdBySlug["istanbul"];
  for (const h of ISTANBUL_MAY7) {
    await db.insert(hotelsTable).values({
      destinationId: istId,
      name: h.n,
      area: h.l,
      stars: h.s,
      mealBasis: "Room Only",
      currency: "USD",
      dblPricePerNight: S(parseFloat((h.dbl / 7).toFixed(2))),
      sglPricePerNight: S(parseFloat((h.sgl / 7).toFixed(2))),
      tplPricePerNight: S(parseFloat(((h.xtr ?? h.dbl) / 7).toFixed(2))),
      periodLabel: "May 2026",
    });
    hotelCount++;
  }
  console.log(`  Istanbul: ${ISTANBUL_MAY7.length} hotels`);

  // TRABZON
  const trbId = destIdBySlug["trabzon"];
  for (const h of TRABZON_MAY) {
    await db.insert(hotelsTable).values({
      destinationId: trbId,
      name: h.n,
      area: "Trabzon City Center",
      stars: parseInt(h.s) || 3,
      mealBasis: "Room Only",
      currency: "USD",
      dblPricePerNight: S(parseFloat((h.n7.dbl / 7).toFixed(2))),
      sglPricePerNight: S(parseFloat((h.n7.sgl / 7).toFixed(2))),
      tplPricePerNight: S(parseFloat(((h.n7.extra ?? h.n7.dbl) / 7).toFixed(2))),
      periodLabel: "May 2026",
    });
    hotelCount++;
  }
  console.log(`  Trabzon: ${TRABZON_MAY.length} hotels`);

  // ANTALYA
  const antId = destIdBySlug["antalya"];
  for (const h of ANTALYA) {
    const dbl = h.dbl ?? h.ppd ?? 0;
    const sgl = h.sng ?? (dbl * 1.6);
    const trp = h.trp ?? (dbl * 0.9);
    await db.insert(hotelsTable).values({
      destinationId: antId,
      name: h.name,
      area: h.area,
      stars: h.stars,
      mealBasis: h.basis,
      currency: h.cur,
      dblPricePerNight: S(parseFloat(dbl.toFixed(2))),
      sglPricePerNight: S(parseFloat(sgl.toFixed(2))),
      tplPricePerNight: S(parseFloat(trp.toFixed(2))),
      periodLabel: "May 2026",
    });
    hotelCount++;
  }
  console.log(`  Antalya: ${ANTALYA.length} hotels`);

  // SHARM — parse 91 hotels from the HTML file
  const sharmId = destIdBySlug["sharm"];
  const sharmHtml = readFileSync(
    join(ASSETS, "sharm_pricing_dashboard1_1778947166478.html"),
    "utf-8"
  );
  const sharmMatch = sharmHtml.match(/const HOTELS = (\[[\s\S]*?\]);[\r\n]/);
  if (!sharmMatch) throw new Error("Could not parse Sharm HOTELS array");
  type SharmPeriod = { date_from: string; date_to: string; room_type: string; meal_plan: string; single: number; double: number; triple: number };
  type SharmHotel = { id: number; name: string; stars: number; periods: SharmPeriod[] };
  const sharmHotels: SharmHotel[] = JSON.parse(sharmMatch[1]);
  for (const h of sharmHotels) {
    // Pick first May period (date_from starts with "01.05" or "25.03" → fallback to first)
    const mayPeriod = h.periods.find(p => p.date_from.includes(".05") || p.date_from.includes(".04")) ?? h.periods[0];
    if (!mayPeriod) continue;
    await db.insert(hotelsTable).values({
      destinationId: sharmId,
      name: h.name,
      area: "Sharm El-Sheikh",
      stars: h.stars,
      mealBasis: mayPeriod.meal_plan,
      currency: "USD",
      dblPricePerNight: S(mayPeriod.double),
      sglPricePerNight: S(mayPeriod.single),
      tplPricePerNight: S(mayPeriod.triple),
      periodLabel: `${mayPeriod.date_from} – ${mayPeriod.date_to}`,
    });
    hotelCount++;
  }
  console.log(`  Sharm El-Sheikh: ${sharmHotels.length} hotels`);

  // AQABA 4★
  const aqId = destIdBySlug["aqaba"];
  for (const h of AQABA_4STAR) {
    await db.insert(hotelsTable).values({
      destinationId: aqId,
      name: h.name,
      area: "Aqaba City",
      stars: 4,
      mealBasis: h.meals,
      currency: "JOD",
      dblPricePerNight: S(h.dblRoom),
      sglPricePerNight: S(h.sglRoom),
      tplPricePerNight: S(h.tplRoom ?? h.dblRoom),
      periodLabel: "2026",
    });
    hotelCount++;
  }
  // AQABA 5★
  for (const h of AQABA_5STAR) {
    if (h.isORB || !h.dblRoom) continue; // skip On Request Only hotels
    await db.insert(hotelsTable).values({
      destinationId: aqId,
      name: h.name,
      area: "Aqaba Beachfront",
      stars: 5,
      mealBasis: h.meals,
      currency: "JOD",
      dblPricePerNight: S(h.dblRoom),
      sglPricePerNight: S(h.sglRoom ?? h.dblRoom),
      tplPricePerNight: S(h.dblRoom),
      periodLabel: "2026",
    });
    hotelCount++;
  }
  console.log(`  Aqaba: ${AQABA_4STAR.length + AQABA_5STAR.filter(h => !h.isORB && h.dblRoom).length} hotels`);

  // BALI packages as hotel entries
  const baliId = destIdBySlug["bali"];
  for (const p of BALI_PKGS) {
    const ppn = parseFloat((p.base / p.nights).toFixed(2));
    await db.insert(hotelsTable).values({
      destinationId: baliId,
      name: p.name,
      area: "Bali",
      stars: p.stars,
      mealBasis: `Breakfast (${p.type})`,
      currency: "JOD",
      dblPricePerNight: S(ppn),
      sglPricePerNight: S(ppn),
      tplPricePerNight: S(ppn),
      periodLabel: `${p.nights} Nights — Base DMC ${p.base} JOD/person`,
    });
    hotelCount++;
  }
  console.log(`  Bali: ${BALI_PKGS.length} packages`);

  // SRI LANKA
  const slId = destIdBySlug["srilanka"];
  for (const p of SRILANKA_PKGS) {
    const ppn = parseFloat((p.base / p.nights).toFixed(2));
    await db.insert(hotelsTable).values({
      destinationId: slId,
      name: p.name,
      area: "Sri Lanka",
      stars: p.stars,
      mealBasis: `Breakfast (${p.type})`,
      currency: "JOD",
      dblPricePerNight: S(ppn),
      sglPricePerNight: S(ppn),
      tplPricePerNight: S(ppn),
      periodLabel: `${p.nights} Nights — Base DMC ${p.base} JOD/person`,
    });
    hotelCount++;
  }
  console.log(`  Sri Lanka: ${SRILANKA_PKGS.length} packages`);

  // SINGAPORE
  const sgId = destIdBySlug["singapore"];
  for (const p of SINGAPORE_PKGS) {
    const ppn = parseFloat((p.base / p.nights).toFixed(2));
    await db.insert(hotelsTable).values({
      destinationId: sgId,
      name: p.name,
      area: "Singapore",
      stars: p.stars,
      mealBasis: `Breakfast (${p.type})`,
      currency: "JOD",
      dblPricePerNight: S(ppn),
      sglPricePerNight: S(ppn),
      tplPricePerNight: S(ppn),
      periodLabel: `${p.nights} Nights — Base DMC ${p.base} JOD/person`,
    });
    hotelCount++;
  }
  console.log(`  Singapore: ${SINGAPORE_PKGS.length} packages`);

  // THAILAND
  const thId = destIdBySlug["thailand"];
  for (const p of THAILAND_PKGS) {
    const ppn = parseFloat((p.base / p.nights).toFixed(2));
    await db.insert(hotelsTable).values({
      destinationId: thId,
      name: p.name,
      area: "Thailand",
      stars: p.stars,
      mealBasis: `Breakfast (${p.type})`,
      currency: "JOD",
      dblPricePerNight: S(ppn),
      sglPricePerNight: S(ppn),
      tplPricePerNight: S(ppn),
      periodLabel: `${p.nights} Nights — Base DMC ${p.base} JOD/person`,
    });
    hotelCount++;
  }
  console.log(`  Thailand: ${THAILAND_PKGS.length} packages`);

  // GEORGIA programs
  const geoId = destIdBySlug["georgia"];
  let geoCount = 0;
  for (const prog of GEORGIA_PROGRAMS) {
    for (const h of prog.hotels) {
      const ppn = parseFloat((h.d / 7).toFixed(2));
      const sppn = parseFloat((h.s / 7).toFixed(2));
      await db.insert(hotelsTable).values({
        destinationId: geoId,
        name: `[${prog.programName}] ${h.name}`,
        area: prog.programName,
        stars: h.stars,
        mealBasis: h.meal,
        currency: "JOD",
        dblPricePerNight: S(ppn),
        sglPricePerNight: S(sppn),
        tplPricePerNight: S(ppn),
        periodLabel: "May 2026 — 7 Nights",
      });
      hotelCount++;
      geoCount++;
    }
  }
  console.log(`  Georgia: ${geoCount} program/hotel combinations`);

  console.log(`\n  Total hotels inserted: ${hotelCount}\n`);

  // ── 5. Insert charter flights ────────────────────────────────────────────
  console.log("Inserting charter flights...");
  let flightCount = 0;
  for (const f of CHARTER_FLIGHTS) {
    if (f.price === 0) continue;
    const destId = destIdBySlug[f.destSlug];
    if (!destId) {
      console.warn(`  Warning: no destination found for slug "${f.destSlug}", skipping.`);
      continue;
    }
    const nights = parseDurNights(f.dur);
    await db.insert(charterFlightsTable).values({
      destinationId: destId,
      airline: f.airline,
      departure: "Amman (AMM)",
      arrival: DESTINATIONS.find(d => d.slug === f.destSlug)?.name ?? f.destSlug,
      departureTime: f.days,
      returnTime: f.days,
      durationNights: nights,
      roundTripPriceJod: S(f.price),
      oneWayPriceJod: f.owOut ? S(f.owOut) : null,
      periodLabel: "May–Jun 2026",
    });
    flightCount++;
  }
  console.log(`  Inserted ${flightCount} charter flight records.\n`);

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log("=== Seed Complete ===");
  console.log(`  Destinations:    ${insertedDests.length}`);
  console.log(`  Pricing settings:${pricingRows.length}`);
  console.log(`  Hotels:          ${hotelCount}`);
  console.log(`  Charter flights: ${flightCount}`);
}

main()
  .catch((err) => { console.error("Seed failed:", err); process.exit(1); })
  .finally(() => process.exit(0));
