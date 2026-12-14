import type { Category } from '@/lib/types';

/**
 * Starting categories, matching the web page the app grew out of. Their icons are in
 * lib/icons.ts (`BUILT_IN_ICONS`), which backups also use, and are set by database version 5.
 */
export const SEED_CATEGORIES: Omit<Category, 'sort' | 'budget' | 'icon'>[] = [
  { id: 'e_rent', kind: 'expense', name: 'Аренда', color: '#e8875a', keywords: 'аренд, квартплат, за квартиру, ичора', isOther: false },
  { id: 'e_mort', kind: 'expense', name: 'Ипотека', color: '#f2a8c9', keywords: 'ипотек', isOther: false },
  { id: 'e_inst', kind: 'expense', name: 'Рассрочка', color: '#ff6f59', keywords: 'рассроч, кредит, долг', isOther: false },
  { id: 'e_groc', kind: 'expense', name: 'Продукты', color: '#7ccf6b', keywords: 'маркет, бозор, базар, магазин, продукт, хлеб', isOther: false },
  { id: 'e_health', kind: 'expense', name: 'Здоровье', color: '#5fb3f0', keywords: 'анализ, врач, бланк, аптек, лекарств, клиник, больниц', isOther: false },
  { id: 'e_bills', kind: 'expense', name: 'Счета и подписки', color: '#f5c84c', keywords: 'телефон, фактур, apple, интернет, свет, газ, вода, подписк, коммунал', isOther: false },
  { id: 'e_food', kind: 'expense', name: 'Еда вне дома', color: '#c98bf0', keywords: 'завтрак, обед, ужин, кафе, ресторан, кофе', isOther: false },
  { id: 'e_trans', kind: 'expense', name: 'Транспорт', color: '#4fd1c5', keywords: 'такси, автобус, бензин, маршрутк', isOther: false },
  { id: 'e_other', kind: 'expense', name: 'Прочее', color: '#a7b4b0', keywords: '', isOther: true },
  { id: 'i_salary', kind: 'income', name: 'Зарплата', color: '#7ccf6b', keywords: 'зарплат, оклад, аванс, маош', isOther: false },
  { id: 'i_free', kind: 'income', name: 'Фриланс и проекты', color: '#5fb3f0', keywords: 'фриланс, проект, заказ, клиент', isOther: false },
  { id: 'i_side', kind: 'income', name: 'Подработка', color: '#f5c84c', keywords: 'подработ, урок, репетитор', isOther: false },
  { id: 'i_gift', kind: 'income', name: 'Подарки и переводы', color: '#c98bf0', keywords: 'подар, перевод, помощ', isOther: false },
  { id: 'i_other', kind: 'income', name: 'Прочее', color: '#a7b4b0', keywords: '', isOther: true },
];

/**
 * English and Uzbek keywords for the built-in categories, added in database version 2. They're
 * appended to whatever keywords a category has by then (see migrate.ts), so keywords a user typed
 * or removed stay as they were. A keyword matches anywhere in a description, so each is long or
 * specific enough not to hide inside unrelated words ("bus", not "bu"; no "gas", which is fuel in
 * American English and a bill elsewhere).
 */
export const SEED_KEYWORDS_V2: Record<string, string> = {
  e_rent: 'rent, landlord, apartment, ijara, kvartira, uy haqi',
  e_mort: 'mortgage, ipotek',
  e_inst: 'instal, loan, credit, debt, nasiya, kredit, qarz, muddatli',
  e_groc: 'grocer, market, bread, milk, vegetable, fruit, meat, bozor, doʻkon, oziq, meva, sabzavot, goʻsht',
  e_health:
    'doctor, pharmac, medic, clinic, hospital, dentist, shifokor, vrach, dorixona, dori, klinika, kasalxona, tahlil, stomatolog',
  e_bills:
    'phone, internet, electric, water, utilit, subscri, bill, netflix, spotify, youtube, telefon, svet, elektr, gaz, suv, obuna, kommunal',
  e_food:
    'breakfast, lunch, dinner, cafe, café, restaurant, coffee, pizza, nonushta, tushlik, kechki ovqat, kafe, restoran, qahva, kofe, oshxona',
  e_trans: 'taxi, uber, yandex, bus, metro, subway, fuel, petrol, gasoline, parking, taksi, avtobus, benzin, marshrutka',
  i_salary: 'salary, wage, payroll, paycheck, bonus, maosh, oylik, avans',
  i_free: 'freelanc, project, client, invoice, frilans, loyiha, buyurtma, mijoz',
  i_side: 'side job, part-time, part time, tutor, lesson, qoʻshimcha ish, dars, repetitor',
  i_gift: 'gift, transfer, sovgʻa, oʻtkazma, yordam, hadya',
};

/**
 * Words receipts print, added in database version 4 the same way: what a shop sells ("молоко",
 * "АИ-95"), the kind of shop in Russian and Tajik ("АЗС", "дорухона", "мағоза", "ошхона").
 * Not "метан", which hides in "сметана", nor "шир" (milk in Tajik), which starts "ширкат" (company).
 */
export const SEED_KEYWORDS_V4: Record<string, string> = {
  e_groc: 'молок, сыр, мяс, овощ, фрукт, яйц, мағоза, магоза, дӯкон, дукон',
  e_health: 'дорухона, дору, стоматолог, оптик',
  e_food: 'пицц, бургер, шаурм, чайхан, чойхона, ошхона, тарабхона',
  e_trans: 'азс, заправк, топлив, аи-92, аи-95, дизел, пропан, парковк',
};

/** Colours offered for new categories and in the colour picker. */
export const PALETTE = [
  '#e8875a', '#ff6f59', '#f2a8c9', '#e06c9f', '#c98bf0', '#b0a2ff', '#6c8cff',
  '#5fb3f0', '#4fd1c5', '#58c9a0', '#7ccf6b', '#9bb86a', '#f5c84c', '#d9a066', '#a7b4b0',
];
