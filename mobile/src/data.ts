export const FIELDS = ['Medicin', 'Klimat', 'AI', 'Psykologi', 'Fysik', 'Neurovetenskap', 'Biologi', 'Kemi', 'Rymden', 'Teknik', 'Ekonomi', 'Samhälle', 'Historia', 'Utbildning'];
// Categories shown in the feed until the user picks their own in feed settings
export const DEFAULT_FIELDS = FIELDS.slice(0, 6);

export type Paper = {
  id: number; field: string; journal: string; date: string; read: number;
  title: string; simple: string; why: string; abstract: string; doi?: string;
  // by: the account that posted it, a PEOPLE id or 'me'
  by: string; authors: string; likes: number; liked: boolean; saved: boolean; mine: boolean;
};

// shortcut: in-memory demo data, swap for a real API (e.g. OpenAlex/arXiv) when going past prototype.
export const PAPERS: Paper[] = [
  { id: 1, field: "Neurovetenskap", journal: "Journal of Sleep Studies", date: "2 dagar sedan", read: 3,
    title: "Korta tupplurar förbättrar minnet hos tonåringar",
    simple: "Tonåringar som sov 20 minuter efter lunch kom ihåg 15 % mer av det de lärt sig under förmiddagen jämfört med de som var vakna.",
    why: "Skolor kan behöva tänka om kring raster och schemaläggning.",
    abstract: "We conducted a randomized controlled trial with 212 participants aged 14–17. Participants in the nap condition (20 min) showed significantly improved declarative memory consolidation (p < .01) relative to controls...",
    by: "anna", authors: "A. Lind, M. Okafor, S. Berg", likes: 241, liked: false, saved: false, mine: false },
  { id: 2, field: "Klimat", journal: "Nordic Climate Review", date: "3 dagar sedan", read: 4,
    title: "Sjögräs binder mer kol än man tidigare trott",
    simple: "Ängar av sjögräs längs Östersjökusten lagrar ungefär dubbelt så mycket kol i bottnen som tidigare uppskattningar visat.",
    why: "Att skydda sjögräsängar kan vara ett billigt sätt att bromsa klimatförändringarna.",
    abstract: "Sediment cores from 48 eelgrass meadows were analysed for organic carbon content. Mean stocks were 2.1× higher than previously reported regional estimates...",
    by: "amir", authors: "A. Haddad, K. Johansson, P. Nieminen", likes: 512, liked: false, saved: false, mine: false },
  { id: 3, field: "AI", journal: "Proceedings of Applied ML", date: "5 dagar sedan", read: 5,
    title: "Liten språkmodell hittar fel i röntgenbilder lika bra som läkare",
    simple: "En AI-modell som tränats på 40 000 röntgenbilder upptäckte benbrott lika ofta som erfarna radiologer, men på en bråkdel av tiden.",
    why: "Kan korta väntetider på akuten, men modellen behöver testas på fler sjukhus först.",
    abstract: "We present a compact vision-language model (1.3B parameters) fine-tuned on 40k annotated radiographs. On a held-out test set, sensitivity for fracture detection was 0.94 (radiologists: 0.93)...",
    by: "mei", authors: "M. Chen, L. Andersson, R. Patel", likes: 889, liked: false, saved: false, mine: false },
  { id: 4, field: "Psykologi", journal: "Scandinavian Journal of Psychology", date: "1 vecka sedan", read: 3,
    title: "Promenader i naturen minskar stress mer än stadspromenader",
    simple: "Personer som gick 30 minuter i skog hade lägre nivåer av stresshormonet kortisol efteråt än de som gick lika länge i stadsmiljö.",
    why: "Grönområden i städer kan vara en folkhälsofråga.",
    abstract: "In a within-subjects design (n = 96), salivary cortisol was measured before and after 30-minute walks in forest versus urban environments...",
    by: "hanna", authors: "H. Virtanen, E. Moreau", likes: 330, liked: false, saved: false, mine: false },
  { id: 5, field: "Fysik", journal: "Physical Letters Nordic", date: "1 vecka sedan", read: 6,
    title: "Nytt material leder ström utan förlust vid högre temperatur",
    simple: "Forskare har hittat ett material som blir supraledande – alltså leder el helt utan energiförlust – vid −70 °C, varmare än de flesta kända material.",
    why: "Ett steg mot effektivare elnät och billigare MR-kameror.",
    abstract: "We report superconductivity at 203 K in a hydride compound under moderate pressure. Resistance measurements and magnetic susceptibility confirm a Meissner transition...",
    by: "lina", authors: "L. Persson, T. Nakamura, F. Holm", likes: 1204, liked: false, saved: false, mine: false },
  { id: 6, field: "Medicin", journal: "Clinical Nutrition Today", date: "2 veckor sedan", read: 4,
    title: "Fiberrik kost kopplas till bättre sömn",
    simple: "Personer som åt mer fibrer sov djupare och vaknade färre gånger under natten, enligt en studie med över 2 000 deltagare.",
    why: "Visar ett samband, inte orsak – men ger en idé om vad som kan testas vidare.",
    abstract: "Cross-sectional analysis of 2,148 adults found dietary fibre intake positively associated with slow-wave sleep duration (β = 0.18) after adjustment for confounders...",
    by: "oskar", authors: "O. Nyström, S. Ahmed, B. Karlsson", likes: 176, liked: false, saved: false, mine: false },
];

export type Person = { id: string; name: string; role: string; bio: string; fields: string[] };
// `from` is 'me' or the other person's id. A message has text, a shared paper, or both.
export type Message = { from: string; text?: string; paperId?: number; at: number };

// shortcut: fictional demo people and chats, kept in memory; replace with real accounts + a chat backend.
export const PEOPLE: Person[] = [
  { id: 'amir', name: 'Amir Haddad', role: 'Postdoc i klimatvetenskap · Lunds universitet', fields: ['Klimat', 'Fysik'],
    bio: 'Forskar på hur kustekosystem lagrar kol. Gillar att förklara klimatforskning för fler än kollegorna.' },
  { id: 'sara', name: 'Sara Lindqvist', role: 'Masterstudent i psykologi · Göteborgs universitet', fields: ['Psykologi', 'Neurovetenskap'],
    bio: 'Skriver uppsats om stress och återhämtning. Letar alltid efter nya studier om sömn.' },
  { id: 'jonas', name: 'Jonas Ek', role: 'Gymnasielärare i biologi', fields: ['Medicin', 'Klimat'],
    bio: 'Använder ny forskning i undervisningen. Inte forskare själv, men nyfiken på allt.' },
  { id: 'mei', name: 'Mei Chen', role: 'Doktorand i maskininlärning · KTH', fields: ['AI'],
    bio: 'Bygger AI-modeller för medicinska bilder. Öppen för samarbeten!' },
  { id: 'oskar', name: 'Oskar Nyström', role: 'Läkare och forskare · Karolinska institutet', fields: ['Medicin', 'Neurovetenskap'],
    bio: 'Forskar om kost och sömn. Svarar gärna på frågor från studenter.' },
  { id: 'lina', name: 'Lina Persson', role: 'Doktorand i fysik · Chalmers', fields: ['Fysik'],
    bio: 'Supraledare, kaffe och klättring. I den ordningen, för det mesta.' },
  { id: 'ahmed', name: 'Ahmed Yusuf', role: 'Vetenskapsjournalist', fields: ['Klimat', 'AI', 'Medicin'],
    bio: 'Skriver om ny forskning för en bred publik. Tipsa mig om spännande studier!' },
  { id: 'anna', name: 'Anna Lind', role: 'Docent i neurovetenskap · Uppsala universitet', fields: ['Neurovetenskap', 'Psykologi'],
    bio: 'Leder en forskargrupp om sömn och minne hos unga. Handleder gärna nya doktorander.' },
  { id: 'hanna', name: 'Hanna Virtanen', role: 'Forskare i miljöpsykologi · Umeå universitet', fields: ['Psykologi', 'Samhälle'],
    bio: 'Hur påverkar natur och stadsmiljö vårt mående? Det är min fråga.' },
  { id: 'elsa', name: 'Elsa Berg', role: 'Gymnasieelev · Naturvetenskapsprogrammet', fields: ['Rymden', 'Fysik'],
    bio: 'Vill bli astronom. Läser allt om rymden jag hittar.' },
  { id: 'karim', name: 'Karim Saleh', role: 'Sjuksköterska', fields: ['Medicin'],
    bio: 'Försöker hänga med i ny vårdforskning mellan passen.' },
  { id: 'johan', name: 'Johan Åkesson', role: 'Doktorand i ekonomisk historia · Stockholms universitet', fields: ['Ekonomi', 'Historia'],
    bio: 'Forskar om hur städer växte under 1800-talet. Söker samarbete med geografer!' },
];

export const CONTACTS = ['amir', 'sara'];

const ago = (min: number) => Date.now() - min * 60_000;
export const CHATS: Record<string, Message[]> = {
  amir: [
    { from: 'amir', text: 'Hej! Såg att du också är intresserad av klimatforskning.', at: ago(180) },
    { from: 'me', text: 'Ja! Särskilt havet. Har du läst något bra nyligen?', at: ago(175) },
    { from: 'amir', paperId: 2, text: 'Den här om sjögräs är riktigt intressant', at: ago(170) },
  ],
  sara: [
    { from: 'sara', text: 'Tack för tipset om tupplurs-studien, perfekt till min uppsats!', at: ago(1440) },
  ],
};
