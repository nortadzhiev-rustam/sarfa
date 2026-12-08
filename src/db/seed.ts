import type { Category } from '@/lib/types';

/** Starting categories, matching the web page the app grew out of. */
export const SEED_CATEGORIES: Omit<Category, 'sort'>[] = [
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

/** Colours offered for new categories and in the colour picker. */
export const PALETTE = [
  '#e8875a', '#ff6f59', '#f2a8c9', '#e06c9f', '#c98bf0', '#b0a2ff', '#6c8cff',
  '#5fb3f0', '#4fd1c5', '#58c9a0', '#7ccf6b', '#9bb86a', '#f5c84c', '#d9a066', '#a7b4b0',
];
