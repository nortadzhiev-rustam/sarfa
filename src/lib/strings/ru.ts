import { plural } from '../format.ts';

/** Record types as headings and filters. Note headings in these words switch the type (see parse.ts). */
const kinds = { expense: 'Расходы', income: 'Доходы', saving: 'Накопления' };

const recordCount = (n: number) =>
  `${n} ${plural('ru', n, { one: 'запись', few: 'записи', many: 'записей', other: 'записи' })}`;

/**
 * Russian, the reference: every other language must have the same keys (see `Strings`).
 * Functions take numbers or already formatted amounts, so word order stays each language's own.
 */
export const ru = {
  common: {
    cancel: 'Отмена',
    delete: 'Удалить',
    save: 'Сохранить',
    done: 'Готово',
    add: 'Добавить',
    /** Stored as the label of a record saved without one */
    noDescription: 'без описания',
  },
  kinds,
  /** The type of a single record, on the add form */
  kind: { expense: 'Расход', income: 'Доход', saving: 'Накопление' },
  /** "5 записей" */
  recordCount,
  tabs: { overview: 'Обзор', records: 'Записи', categories: 'Категории' },
  titles: {
    add: 'Новая запись',
    edit: 'Запись',
    note: 'Вставить заметку',
    goal: 'Цель накоплений',
    settings: 'Настройки',
  },
  overview: {
    balance: 'Остаток',
    addIncome: 'Добавьте доходы, чтобы увидеть остаток',
    overspent: 'Расходы и накопления больше доходов',
    spentSaved: (spent: number, saved: number) => `Потрачено ${spent}%, отложено ${saved}% дохода`,
    noExpenses: 'В этом месяце расходов пока нет',
    addFirst: 'Нажмите «+», чтобы добавить первую запись',
    donutCaption: (symbol: string) => `расходы, ${symbol}`,
    noIncome: 'Доходов за этот месяц нет',
    editGoal: 'Изменить цель накоплений',
    goalReached: (saved: string) => `Цель достигнута: ${saved}`,
    goalProgress: (saved: string, goal: string, left: string) => `${saved} из ${goal} · осталось ${left}`,
    goalAllTime: 'Считаются все накопления, не только за этот месяц',
    goalUnset: (saved: string) => `Отложено всего ${saved}. Нажмите, чтобы задать цель.`,
    footer: (n: number) => `${recordCount(n)} в этом месяце · данные хранятся на телефоне`,
  },
  records: {
    all: 'Все',
    empty: {
      all: 'В этом месяце записей нет',
      expense: 'В этом месяце расходов нет',
      income: 'В этом месяце доходов нет',
      saving: 'В этом месяце накоплений нет',
    },
    emptyText: 'Добавьте запись или вставьте заметку со списком трат.',
    openHint: 'Открыть запись',
  },
  categories: {
    help: 'Запись попадает в категорию по ключевым словам в описании. Пишите их через запятую, хватит начала слова: «рассроч» найдёт «рассрочка».',
    add: 'Добавить категорию',
    newName: 'Новая категория',
    untitled: 'Без названия',
    other: 'Прочее',
    otherText: 'Всё, что не подошло под другие категории',
    deleteTitle: (name: string) => `Удалить «${name}»?`,
    deleteText: 'Записи этой категории перейдут в «Прочее».',
    colorButton: (name: string) => `Цвет категории ${name}`,
    colorHint: 'Открывает выбор цвета',
    color: (hex: string) => `Цвет ${hex}`,
    name: 'Название категории',
    deleteButton: (name: string) => `Удалить ${name}`,
    keywords: 'Ключевые слова',
    keywordsPlaceholder: 'например: такси, автобус',
    keywordsOf: (name: string) => `Ключевые слова: ${name}`,
  },
  add: {
    deleteTitle: 'Удалить запись?',
    amount: 'Сумма',
    description: 'Описание',
    placeholder: { expense: 'Например, маркет', income: 'Например, зарплата', saving: 'Например, на ноутбук' },
    category: 'Категория',
    autoPicked: ' · выбрана автоматически',
    remembered: (label: string) => `Выбор запомнится для «${label}».`,
    date: 'Дата',
    backToToday: 'Вернуть на сегодня',
    saveChanges: 'Сохранить изменения',
    deleteRecord: 'Удалить запись',
  },
  goal: {
    removeTitle: 'Убрать цель?',
    removeText: 'Накопления останутся, пропадут только название и сумма цели.',
    remove: 'Убрать',
    savedSoFar: (saved: string) => `Сейчас отложено всего ${saved}.`,
    name: 'Цель',
    namePlaceholder: 'Например, ноутбук',
    amount: (symbol: string) => `Сумма цели, ${symbol}`,
    invalid: 'Введите сумму числом',
    removeGoal: 'Убрать цель',
  },
  note: {
    /** `line` is the pattern, e.g. "сумма смн - описание" */
    hint: (line: string) =>
      `Каждая строка — «${line}». Строки «${kinds.income}», «${kinds.saving}» или «${kinds.expense}» переключают тип для строк под ними.`,
    amountWord: 'сумма',
    descriptionWord: 'описание',
    defaultKind: 'Тип строк без заголовка',
    /** Labels of the three placeholder lines: 150 …, 88 …, 58 … */
    examples: ['телефон фактура', 'маркет', 'такси'],
    noteText: 'Текст заметки',
    paste: 'Вставить из буфера',
    dateAll: 'Дата всех записей',
    notRecognized: (lines: string) => `Не распознано: ${lines}`,
    addCount: (n: number) => `Добавить ${recordCount(n)}`,
  },
  dateField: {
    earlier: 'На день раньше',
    later: 'На день позже',
    date: 'Дата',
    calendarHint: 'Открывает календарь',
  },
  month: { previous: 'Предыдущий месяц', next: 'Следующий месяц' },
  fab: 'Добавить запись',
  settings: {
    language: 'Язык',
    currency: 'Валюта',
    currencyNote: 'Суммы не пересчитываются: меняется только знак валюты.',
    currencyNames: {
      TJS: 'Таджикский сомони',
      RUB: 'Российский рубль',
      USD: 'Доллар США',
      EUR: 'Евро',
      UZS: 'Узбекский сум',
    },
  },
  /**
   * Built-in categories by id. The Russian names are the ones stored at first launch
   * (db/seed.ts): a category still carrying its Russian name shows in the app language.
   */
  seedCategories: {
    e_rent: 'Аренда',
    e_mort: 'Ипотека',
    e_inst: 'Рассрочка',
    e_groc: 'Продукты',
    e_health: 'Здоровье',
    e_bills: 'Счета и подписки',
    e_food: 'Еда вне дома',
    e_trans: 'Транспорт',
    e_other: 'Прочее',
    i_salary: 'Зарплата',
    i_free: 'Фриланс и проекты',
    i_side: 'Подработка',
    i_gift: 'Подарки и переводы',
    i_other: 'Прочее',
  },
};

export type Strings = typeof ru;
