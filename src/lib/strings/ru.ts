import { plural } from '../format.ts';
import type { CategoryIcon } from '../icons.ts';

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
    lookButton: (name: string) => `Цвет и иконка категории ${name}`,
    lookHint: 'Открывает выбор цвета и иконки',
    colorLabel: 'Цвет',
    color: (hex: string) => `Цвет ${hex}`,
    iconLabel: 'Иконка',
    /** What each icon shows, read out by the screen reader in the icon picker */
    icons: {
      tag: 'Ярлык',
      cart: 'Тележка',
      bag: 'Сумка',
      fork: 'Вилка и нож',
      cup: 'Чашка',
      home: 'Дом',
      building: 'Здание',
      bolt: 'Молния',
      phone: 'Телефон',
      car: 'Машина',
      bus: 'Автобус',
      plane: 'Самолёт',
      pill: 'Таблетка',
      heart: 'Сердце',
      card: 'Карта',
      coins: 'Монеты',
      wallet: 'Кошелёк',
      briefcase: 'Портфель',
      laptop: 'Ноутбук',
      gift: 'Подарок',
      book: 'Книга',
      shirt: 'Футболка',
      baby: 'Коляска',
      paw: 'Лапа',
      dumbbell: 'Гантель',
      gamepad: 'Геймпад',
      ticket: 'Билет',
      music: 'Музыка',
      wrench: 'Гаечный ключ',
      dots: 'Три точки',
    } satisfies Record<CategoryIcon, string>,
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
    /** Detail of the Сарфа Pro row */
    proOn: 'Включено',
    proMore: 'Подробнее',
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
  pro: {
    title: 'Сарфа Pro',
    tagline: 'Платите один раз и пользуетесь всегда. Без подписки.',
    thanks: 'Pro включён. Спасибо, что поддерживаете Сарфу!',
    features: {
      budgets: {
        title: 'Бюджеты по категориям',
        text: 'Лимит на месяц для категории расходов. На «Обзоре» видно, сколько осталось, а полоска краснеет при перерасходе.',
      },
      recurring: {
        title: 'Повторяющиеся записи',
        text: 'Аренда, зарплата, оплата связи добавляются сами каждый месяц.',
      },
      backup: {
        title: 'Экспорт и резервная копия',
        text: 'Все записи в CSV для Excel и Google Таблиц. Копия переносит данные на новый телефон.',
      },
      lock: {
        title: 'Блокировка',
        text: 'Face ID, отпечаток или код телефона при открытии Сарфы.',
      },
      scan: {
        title: 'Сканирование чеков',
        text: 'Сфотографируйте чек: Сарфа сама найдёт сумму, магазин и дату и подберёт категорию. Фото не покидает телефон.',
      },
    },
    /** `price` comes from the store, already with its currency */
    buy: (price: string) => `Купить за ${price}`,
    buyNoPrice: 'Купить Pro',
    loadingPrice: 'Узнаём цену в магазине…',
    noPrice: 'Магазин не ответил. Проверьте интернет и откройте этот экран снова.',
    unavailable: 'Купить Pro можно в версии из App Store или Google Play.',
    pending: 'Платёж ещё подтверждается. Pro включится сам, как только он пройдёт.',
    restore: 'Восстановить покупку',
    restored: 'Покупка восстановлена',
    restoredText: 'Pro снова включён.',
    notFound: 'Покупка не найдена',
    notFoundText: 'Проверьте, что телефон вошёл в ту же учётную запись App Store или Google Play, с которой покупали Pro.',
    error: 'Не получилось',
    errorText: 'Магазин не завершил покупку. Попробуйте ещё раз чуть позже.',
    restoreFailed: 'Не удалось связаться с магазином. Проверьте интернет и попробуйте ещё раз.',
    storeNote: 'Оплата проходит через App Store или Google Play. Записи по-прежнему хранятся только на телефоне.',
    badge: 'PRO',
    devToggle: 'Pro в сборке для разработки',
  },
  /** The sheet a category on Обзор opens. `pct` is a whole number or "<1" */
  categorySheet: {
    share: {
      expense: (pct: string) => `${pct}% расходов за месяц`,
      income: (pct: string) => `${pct}% доходов за месяц`,
    },
    empty: 'В этом месяце в категории нет записей.',
    openHint: 'Показывает записи категории',
  },
  /** Receipt scanning (Pro) */
  scan: {
    /** On Обзор and the add form; also the title of the camera-or-photo choice on Android */
    button: 'Сканировать чек',
    camera: 'Сфотографировать чек',
    library: 'Выбрать фото',
    reading: 'Читаю чек…',
    /** Under the receipt photo once it was read */
    check: 'Сумма, магазин и категория взяты из чека. Проверьте их перед сохранением.',
    noAmount: 'Сумму на чеке найти не удалось. Введите её сами.',
    another: 'Другое фото',
    photo: 'Фото чека',
    failed: 'Не получилось',
    failedText: 'Чек не прочитался. Сфотографируйте его целиком, ровно и при хорошем свете.',
    noPhoto: 'Камера или фото сейчас недоступны.',
    noCamera: 'Нет доступа к камере',
    noCameraText: 'Разрешите Сарфе пользоваться камерой в настройках телефона.',
    openSettings: 'Открыть настройки',
  },
  budgets: {
    title: 'Бюджеты',
    label: (symbol: string) => `Бюджет на месяц, ${symbol}`,
    placeholder: 'Без лимита',
    spent: (spent: string, budget: string) => `${spent} из ${budget}`,
    left: (amount: string) => `Осталось ${amount}`,
    over: (amount: string) => `Перерасход ${amount}`,
  },
  recurring: {
    title: 'Повторяющиеся записи',
    toggle: 'Повторять каждый месяц',
    toggleNote: (day: number) => `Сарфа будет добавлять её ${day}-го числа каждого месяца.`,
    help: 'Эти записи Сарфа добавляет сама каждый месяц. Нажмите на запись, чтобы перестать её повторять.',
    every: (day: number) => `${day}-го числа`,
    empty: 'Повторяющихся записей нет',
    emptyText: 'Включите «Повторять каждый месяц», когда добавляете аренду, зарплату или оплату связи.',
    shortMonths: 'Если в месяце нет такого числа, запись добавится в его последний день.',
    stopTitle: 'Больше не повторять?',
    stopText: 'Записи, которые уже добавлены, останутся.',
    stop: 'Не повторять',
  },
  lock: {
    section: 'Защита',
    toggle: 'Блокировать Сарфу',
    note: 'При открытии Сарфа попросит Face ID, отпечаток или код телефона.',
    locked: 'Сарфа заблокирована',
    unlock: 'Разблокировать',
    prompt: 'Разблокируйте Сарфу',
    confirm: 'Подтвердите, чтобы включить блокировку',
    noPasscode: 'На телефоне нет кода-пароля',
    noPasscodeText: 'Задайте код-пароль в настройках телефона, и тогда Сарфу можно будет заблокировать.',
  },
  data: {
    section: 'Данные',
    exportCsv: 'Экспорт в CSV',
    backup: 'Сохранить резервную копию',
    restore: 'Восстановить из копии',
    note: 'CSV открывается в Excel и Google Таблицах. Копию сохраните в «Файлы», на Google Диск или отправьте себе в Telegram.',
    /** Column headings of the exported CSV */
    csvHeader: ['Дата', 'Тип', 'Сумма', 'Категория', 'Описание'],
    restoreTitle: 'Восстановить из копии?',
    /** `records` is "5 записей", `date` "28 ноября 2026" */
    restoreText: (records: string, date: string) =>
      `Копия от ${date}, в ней ${records}. Все записи, категории и цель на этом телефоне заменятся данными из неё.`,
    restoreButton: 'Заменить',
    restored: 'Данные восстановлены',
    invalidFile: 'Это не резервная копия Сарфы',
    invalidText: 'Выберите файл, который сохранила кнопка «Сохранить резервную копию».',
    newerFile: 'Копия из более новой Сарфы',
    newerText: 'Обновите приложение и попробуйте ещё раз.',
    failed: 'Не получилось',
    failedText: 'Попробуйте ещё раз.',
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
