/* VigSharm catalog: groups, filters, search, render — port of original behaviour */
(function () {
  'use strict';

  /* «Универсальные» — без своего кружка. Детская карточка видна у мальчиков и девочек, взрослая — у него и у неё. */
  var BOUQUET_KINDS = ['Букет из шаров', 'Цветы из шаров', 'Букет с мишками', 'Букет с бабочками', 'Букет из мыльных роз'];
  var READY_SUBCATS = ['Для девочки', 'Для мальчика', 'Для неё', 'Для мамы', 'Для него', 'На выписку', 'Фигуры из шаров', 'Букеты'].concat(BOUQUET_KINDS, ['Арки', 'Шар-сюрприз', 'Коробка-сюрприз', 'Гендер-пати', 'Из роз', 'Мишки из роз', 'Мыльные розы', 'Крафтовый букет']);
  var UNIT_SUBCATS = ['Латексные шары', 'Кристалл Ассорти', 'Металлик Ассорти', 'Пастель MACARON Ассорти', 'Пастель Ассорти', 'Сердце Ассорти', 'Шары с рисунком', 'Фольгированные фигуры', 'Ходячие фигуры', 'Круги, звёзды и сердца', 'Шары с конфетти', 'Шары хром', 'Шары Браш', 'Дабл стафф', 'Шары Super Agate', 'Шары Bubble', 'Парящие шары', 'Светящиеся шары', 'Фольгированные цифры', 'Именные шары'];
  var UNIT_COLLECTIONS = ['Шары с рисунком', 'Латексные шары', 'Фольгированные фигуры', 'Ходячие фигуры', 'Круги, звёзды и сердца', 'Шары с конфетти', 'Шары хром', 'Шары Браш', 'Дабл стафф', 'Шары Super Agate', 'Шары Bubble', 'Парящие шары', 'Светящиеся шары', 'Фольгированные цифры'];
  var DETAIL_FILTERS = ['Для мальчика', 'Для девочки', 'Детские', 'Для него', 'Для неё', 'На выписку', 'Праздники', 'Персонажи'];
  var HOLIDAYS = ['Новый год', '14 февраля', '23 февраля', '8 марта', '9 мая', 'Выпускной', '1 сентября', 'День учителя', 'Хэллоуин'];
  var SINGLE_GIFTS = ['Фигуры из шаров', 'Букеты'].concat(BOUQUET_KINDS, ['Арки', 'Арка из шаров', 'Шар-сюрприз', 'Крафтовый букет', 'Коробка-сюрприз', 'Гендер-пати', 'Из роз', 'Мишки из роз', 'Мыльные розы']);
  var AUDIENCE = ['Для девочки', 'Для мальчика', 'Универсальные', 'Для неё', 'Для него', 'Для мамы', 'На выписку', '1 годик', 'Юбилей', 'Свадьба и девичник', 'Крещение'];
  var GROUPS = [
    { id: 'ready', title: 'Готовые решения', mobile: 'Готовые', icon: 'ready', chipImg: 'icons/group-ready.webp?v=8', note: 'Композиции для любого повода' },
    { id: 'characters', title: 'Персонажи', mobile: 'Персонажи', icon: 'characters', chipImg: 'icons/group-characters.webp?v=8', note: 'Любимые герои детей' },
    { id: 'unit', title: 'Шары поштучно', mobile: 'Шары', icon: 'unit', chipImg: 'icons/group-balloons.webp?v=8', note: 'Отдельные шары и фигуры' },
    { id: 'holidays', title: 'Праздники', mobile: 'Праздники', icon: 'holidays', chipImg: 'icons/group-holidays.webp?v=8', note: 'Сезонные коллекции' }
  ];
  var ALL_CHIP_IMG = 'icons/group-all.webp?v=8';
  var PRICES = [
    { label: 'Любая стоимость', min: 0, max: Infinity },
    { label: 'до 1 000 ₽', min: 0, max: 1000 },
    { label: '1 000–2 000 ₽', min: 1000, max: 2000 },
    { label: '2 000–3 500 ₽', min: 2000, max: 3500 },
    { label: '3 500–5 000 ₽', min: 3500, max: 5000 },
    { label: '5 000–8 000 ₽', min: 5000, max: 8000 },
    { label: 'от 8 000 ₽', min: 8000, max: Infinity }
  ];
  var PAGE_SIZE = 24;

  function plural(n) {
    var t = n % 100, d = n % 10;
    if (t >= 11 && t <= 14) return 'вариантов';
    if (d === 1) return 'вариант';
    if (d >= 2 && d <= 4) return 'варианта';
    return 'вариантов';
  }
  function norm(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
  }
  /* One typo / insert / delete — for words from 4 letters (котф → кота). */
  function nearTypo(a, b) {
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    if (la > lb) return nearTypo(b, a);
    var i = 0, j = 0, misses = 0;
    while (i < la && j < lb) {
      if (a.charAt(i) === b.charAt(j)) { i++; j++; continue; }
      if (++misses > 1) return false;
      if (la === lb) { i++; j++; }
      else j++;
    }
    return true;
  }
  function stemHit(term, w) {
    if (term.length < 4 || w.length < 4) return false;
    /* Падеж только у окончаний: папа/папы. «парк» больше не рифмуется с «парн». */
    var ends = 'аяиыуюеойь';
    if (ends.indexOf(term.charAt(term.length - 1)) < 0) return false;
    if (ends.indexOf(w.charAt(w.length - 1)) < 0) return false;
    return term.slice(0, -1) === w.slice(0, -1);
  }
  function termInHay(term, hay) {
    if (!term) return true;
    var words = String(hay || '').split(' ');
    var i, w;
    for (i = 0; i < words.length; i++) {
      w = words[i];
      if (!w) continue;
      if (w === term) return true;
      if (term.length >= 3 && w.indexOf(term) === 0) return true;
      if (stemHit(term, w)) return true;
      /* Опечатка от 5 букв и с тем же началом: «браш» больше не цепляет «бравл». */
      if (term.length >= 5 && w.length >= 4 && term.charAt(0) === w.charAt(0) && term.charAt(1) === w.charAt(1) && nearTypo(term, w)) return true;
    }
    /* Длинное слово может стоять внутри «superпапа». Короткие — только целое слово. */
    if (term.length >= 5 && String(hay || '').indexOf(term) >= 0) return true;
    return false;
  }
  function termInHayStrict(term, hay) {
    if (!term) return true;
    var words = String(hay || '').split(' ');
    var i, w;
    for (i = 0; i < words.length; i++) {
      w = words[i];
      if (!w) continue;
      if (w === term) return true;
      if (term.length >= 3 && w.indexOf(term) === 0) return true;
      if (stemHit(term, w)) return true;
    }
    return false;
  }
  var SEARCH_STOP = {
    'для': 1, 'на': 1, 'с': 1, 'со': 1, 'из': 1, 'по': 1, 'в': 1, 'во': 1,
    'к': 1, 'ко': 1, 'от': 1, 'и': 1, 'или': 1, 'а': 1,
    'шар': 1, 'шары': 1, 'шаров': 1, 'шарик': 1, 'шарики': 1, 'шариков': 1,
    'подарок': 1, 'подарки': 1, 'подарка': 1, 'подарков': 1,
    'композиция': 1, 'композиции': 1, 'набор': 1, 'наборы': 1
  };
  var SEARCH_INTENTS = [
    {
      id: 'dad',
      keys: ['папа', 'папе', 'папы', 'папу', 'папой', 'папочка', 'папочке', 'папочки', 'папуле', 'папуля', 'отец', 'отцу', 'отца', 'отцом'],
      phrases: ['день отца'],
      labels: ['Для него'],
      extraLabels: ['23 февраля'],
      needles: ['пап', 'отец', 'отц'],
      hint: 'Подарки папе'
    },
    {
      id: 'mom',
      keys: ['мама', 'маме', 'мамы', 'маму', 'мамой', 'мамочка', 'мамочке', 'мамочки', 'мамуля', 'мамуле', 'мамули'],
      phrases: ['день мамы', 'день матери'],
      labels: ['Для мамы'],
      extraLabels: [],
      needles: ['мам'],
      hint: 'Подарки маме'
    },
    {
      id: 'grandma',
      keys: ['бабушка', 'бабушке', 'бабушки', 'бабушку', 'бабушкой'],
      phrases: [],
      labels: ['Для мамы'],
      extraLabels: [],
      needles: ['бабушк'],
      hint: 'Подарки бабушке'
    },
    {
      id: 'grandpa',
      keys: ['дедушка', 'дедушке', 'дедушки', 'дедушку', 'дедушкой', 'деду', 'деда', 'дедом'],
      phrases: [],
      labels: ['Для него'],
      extraLabels: ['23 февраля'],
      needles: ['дедушк'],
      hint: 'Подарки дедушке'
    },
    {
      id: 'him',
      keys: ['муж', 'мужу', 'мужа', 'мужем', 'парень', 'парню', 'парня', 'парнем', 'мужчина', 'мужчине', 'мужчины', 'мужчиной', 'другу', 'друга', 'другом'],
      phrases: [],
      labels: ['Для него'],
      extraLabels: [],
      needles: ['муж', 'парн', 'мужчин'],
      hint: 'Подарки для него'
    },
    {
      id: 'her',
      keys: ['жена', 'жене', 'жены', 'жену', 'женой', 'девушка', 'девушке', 'девушки', 'девушку', 'девушкой', 'женщина', 'женщине', 'женщины', 'женщиной', 'подруга', 'подруге', 'подруги', 'подругой'],
      phrases: [],
      labels: ['Для неё'],
      extraLabels: [],
      needles: ['жен', 'девушк', 'женщин', 'подруг'],
      hint: 'Подарки для неё'
    },
    {
      id: 'boy',
      keys: ['сыну', 'сына', 'сыном', 'сынок', 'сыночек', 'сыночку', 'мальчику', 'мальчиком'],
      phrases: [],
      labels: ['Для мальчика'],
      extraLabels: [],
      needles: ['сын', 'мальчик'],
      hint: 'Подарки мальчику'
    },
    {
      id: 'girl',
      keys: ['дочке', 'дочки', 'дочку', 'дочкой', 'дочери', 'доченьке', 'девочке', 'девочкой'],
      phrases: [],
      labels: ['Для девочки'],
      extraLabels: [],
      needles: ['дочк', 'дочер', 'девочк'],
      hint: 'Подарки девочке'
    },
    {
      id: 'teacher',
      keys: ['учитель', 'учителю', 'учителя', 'учителем', 'воспитатель', 'воспитателю', 'воспитателя', 'воспитателем'],
      phrases: ['день учителя'],
      labels: ['День учителя'],
      extraLabels: [],
      needles: ['учител', 'воспитател'],
      hint: 'Подарки учителю'
    },
    {
      id: 'defender',
      keys: ['защитник', 'защитнику', 'защитника', 'защитником'],
      phrases: [],
      labels: ['23 февраля'],
      extraLabels: [],
      needles: ['защитник'],
      hint: 'К 23 февраля'
    },
    {
      id: 'colleague',
      keys: ['коллега', 'коллеге', 'коллеги', 'коллегу', 'коллегой', 'сотрудник', 'сотруднику', 'сотрудника', 'сотрудником', 'сотрудница', 'сотруднице', 'сотрудницу', 'начальник', 'начальнику', 'начальника', 'начальником', 'начальница', 'начальнице'],
      phrases: [],
      labels: ['Для него', 'Для неё'],
      extraLabels: [],
      needles: ['коллег', 'сотрудник', 'начальник'],
      hint: 'Подарки коллеге'
    },
    {
      id: 'brother',
      keys: ['брат', 'брату', 'брата', 'братом', 'братик', 'братику', 'братика', 'братишка', 'братишке'],
      phrases: [],
      labels: ['Для него', 'Для мальчика'],
      extraLabels: [],
      needles: [],
      hint: 'Подарки брату'
    },
    {
      id: 'sister',
      keys: ['сестра', 'сестре', 'сестры', 'сестру', 'сестрой', 'сестренка', 'сестренке', 'сестрёнка', 'сестрёнке'],
      phrases: [],
      labels: ['Для неё', 'Для девочки'],
      extraLabels: [],
      needles: ['сестр'],
      hint: 'Подарки сестре'
    },
    {
      id: 'godchild',
      keys: ['крестник', 'крестнику', 'крестника', 'крестником', 'крестница', 'крестнице', 'крестницу'],
      phrases: [],
      labels: ['Крещение'],
      extraLabels: [],
      needles: ['крещен', 'крестник', 'крестниц'],
      hint: 'К крещению'
    }
  ];
  var SEARCH_WORD_ALIAS = {
    'ходячка': 'ходячие',
    'ходячку': 'ходячие',
    'ходячки': 'ходячие',
    'ходячек': 'ходячие',
    'ходячая': 'ходячие',
    'ходячий': 'ходячие'
  };
  var SEARCH_BIRTHDAY_FILL = {
    'день': 1, 'дня': 1, 'днем': 1, 'рождения': 1, 'рождение': 1, 'рожденья': 1, 'др': 1
  };
  function searchIntentByKey() {
    if (searchIntentByKey.map) return searchIntentByKey.map;
    var map = {};
    SEARCH_INTENTS.forEach(function (intent) {
      intent.keys.forEach(function (key) { map[key] = intent; });
    });
    searchIntentByKey.map = map;
    return map;
  }
  function parseSearch(query) {
    var raw = norm(query);
    var tokens = raw ? raw.split(' ') : [];
    var used = tokens.map(function () { return false; });
    var intents = [];
    var seen = {};
    var keyMap = searchIntentByKey();
    function addIntent(intent) {
      if (!intent || seen[intent.id]) return;
      seen[intent.id] = 1;
      intents.push(intent);
    }
    SEARCH_INTENTS.forEach(function (intent) {
      (intent.phrases || []).forEach(function (phrase) {
        var parts = phrase.split(' ');
        var i, j, ok;
        for (i = 0; i <= tokens.length - parts.length; i++) {
          ok = true;
          for (j = 0; j < parts.length; j++) {
            if (used[i + j] || tokens[i + j] !== parts[j]) { ok = false; break; }
          }
          if (!ok) continue;
          for (j = 0; j < parts.length; j++) used[i + j] = true;
          addIntent(intent);
        }
      });
    });
    var rest = [];
    var intentTokens = [];
    tokens.forEach(function (token, i) {
      if (used[i] || SEARCH_STOP[token]) return;
      if (keyMap[token]) {
        addIntent(keyMap[token]);
        intentTokens.push(token);
        return;
      }
      rest.push(SEARCH_WORD_ALIAS[token] || token);
    });
    var birthday = searchHasBirthday(tokens);
    if (birthday) {
      rest = rest.filter(function (token) { return !SEARCH_BIRTHDAY_FILL[token]; });
    }
    var pulledAge = pullSearchAge(rest);
    rest = pulledAge.tokens;
    var pulledChar = pullSearchCharacter(rest);
    rest = pulledChar.tokens;
    if (!rest.length && !intents.length && !birthday && pulledAge.age == null && !pulledChar.character) rest = tokens.slice();
    return {
      raw: raw,
      tokens: tokens,
      rest: rest,
      intents: intents,
      intentTokens: intentTokens,
      age: pulledAge.age,
      ageDigit: pulledAge.digitWord,
      character: pulledChar.character,
      characterLabel: pulledChar.label,
      characterTokens: pulledChar.charTokens,
      birthday: birthday
    };
  }
  function searchHasBirthday(tokens) {
    var i, joined = tokens.join(' ');
    if (tokens.indexOf('др') >= 0) return true;
    if (joined.indexOf('день рождения') >= 0 || joined.indexOf('дня рождения') >= 0) return true;
    if (joined.indexOf('днем рождения') >= 0) return true;
    for (i = 0; i < tokens.length - 1; i++) {
      if ((tokens[i] === 'день' || tokens[i] === 'дня' || tokens[i] === 'днем') && tokens[i + 1].indexOf('рожден') === 0) return true;
    }
    return false;
  }
  var SEARCH_AGE_UNITS = { 'лет': 1, 'год': 1, 'года': 1, 'годик': 1, 'годика': 1, 'годиков': 1 };
  var SEARCH_AGE_WORDS = {
    'один': 1, 'одна': 1, 'одного': 1,
    'два': 2, 'две': 2, 'двух': 2,
    'три': 3, 'трех': 3,
    'четыре': 4, 'четырех': 4,
    'пять': 5, 'пяти': 5,
    'шесть': 6, 'шести': 6,
    'семь': 7, 'семи': 7,
    'восемь': 8, 'восьми': 8,
    'девять': 9, 'девяти': 9,
    'десять': 10, 'десяти': 10,
    'одиннадцать': 11, 'двенадцать': 12, 'тринадцать': 13, 'четырнадцать': 14,
    'пятнадцать': 15, 'шестнадцать': 16, 'семнадцать': 17, 'восемнадцать': 18, 'девятнадцать': 19,
    'двадцать': 20, 'тридцать': 30, 'сорок': 40, 'пятьдесят': 50,
    'шестьдесят': 60, 'семьдесят': 70, 'восемьдесят': 80, 'девяносто': 90
  };
  /* Только поиск. Кружки персонажей по-прежнему смотрят CHAR_ALIASES. */
  var SEARCH_CHAR_NICK = {
    'спайдермен': 'человек паук',
    'спайдер мен': 'человек паук',
    'spider man': 'человек паук',
    'spiderman': 'человек паук',
    'spider': 'человек паук',
    'человек паук': 'человек паук',
    'хелоу кити': 'hello kitty',
    'хеллоу китти': 'hello kitty',
    'хелло кити': 'hello kitty',
    'хелоу китти': 'hello kitty',
    'хелло китти': 'hello kitty',
    'hello kitty': 'hello kitty',
    'batman': 'бэтмен',
    'бэтмэн': 'бэтмен',
    'бэтмен': 'бэтмен',
    'майнкрафт': 'minecraft',
    'майн крафт': 'minecraft',
    'minecraft': 'minecraft',
    'ледибаг': 'леди баг',
    'lady bug': 'леди баг',
    'губка боб': 'губка боб',
    'sponge bob': 'губка боб',
    'spongebob': 'губка боб',
    'щенячий патруль': 'щенячий патруль',
    'paw patrol': 'щенячий патруль',
    'холодное сердце': 'холодное сердце',
    'frozen': 'холодное сердце',
    'бравл старс': 'brawl stars',
    'бравл': 'brawl stars',
    'brawl stars': 'brawl stars',
    'амонг ас': 'among us',
    'among us': 'among us',
    'уэнздэй': 'уэнсдей',
    'wednesday': 'уэнсдей',
    'sonic': 'соник',
    'тачки': 'тачки',
    'маккуин': 'молния маккуин',
    'маквин': 'молния маккуин',
    'маквейн': 'молния маккуин'
  };
  function searchAgeNumber(token) {
    if (/^\d{1,2}$/.test(token)) {
      var n = Number(token);
      return n >= 1 && n <= 99 ? n : null;
    }
    return SEARCH_AGE_WORDS[token] || null;
  }
  function pullSearchAge(tokens) {
    var out = [];
    var age = null;
    var digitWord = false;
    var i = 0;
    while (i < tokens.length) {
      var n = searchAgeNumber(tokens[i]);
      var next = tokens[i + 1] || '';
      if (n != null && SEARCH_AGE_UNITS[next]) {
        age = n;
        i += 2;
        continue;
      }
      if ((tokens[i] === 'цифра' || tokens[i] === 'цифру' || tokens[i] === 'цифры') && searchAgeNumber(next) != null) {
        age = searchAgeNumber(next);
        digitWord = true;
        i += 2;
        continue;
      }
      if (n != null && (next === 'цифра' || next === 'цифру')) {
        age = n;
        digitWord = true;
        i += 2;
        continue;
      }
      out.push(tokens[i]);
      i++;
    }
    return { tokens: out, age: age, digitWord: digitWord };
  }
  function searchCharCanIndex(phrase) {
    if (!phrase || SEARCH_STOP[phrase]) return false;
    if (phrase === 'lol') return true;
    if (phrase.indexOf(' ') >= 0) return phrase.length >= 5;
    return phrase.length >= 4;
  }
  function searchCharIndex() {
    if (searchCharIndex.list === products && searchCharIndex.map) return searchCharIndex.map;
    var map = {};
    function put(phrase, key, label) {
      phrase = norm(phrase);
      key = norm(key);
      if (!searchCharCanIndex(phrase) || !key) return;
      var prev = map[phrase];
      if (!prev) map[phrase] = { key: key, label: label || key };
      else if (label && prev.label === prev.key) prev.label = label;
    }
    var i, p, name, series;
    for (i = 0; i < products.length; i++) {
      p = products[i];
      name = String(p.character_name || '').trim();
      series = String(p.series_name || '').trim();
      if (name) put(name, name, name);
      if (series) put(series, series, series);
    }
    if (typeof CHAR_ALIASES !== 'undefined') {
      var aliasKey, aliases, a;
      for (aliasKey in CHAR_ALIASES) {
        if (!Object.prototype.hasOwnProperty.call(CHAR_ALIASES, aliasKey)) continue;
        put(aliasKey, aliasKey, map[norm(aliasKey)] && map[norm(aliasKey)].label);
        aliases = CHAR_ALIASES[aliasKey] || [];
        for (a = 0; a < aliases.length; a++) put(aliases[a], aliasKey, map[norm(aliasKey)] && map[norm(aliasKey)].label);
      }
    }
    var nick;
    for (nick in SEARCH_CHAR_NICK) {
      if (!Object.prototype.hasOwnProperty.call(SEARCH_CHAR_NICK, nick)) continue;
      put(nick, SEARCH_CHAR_NICK[nick], map[norm(SEARCH_CHAR_NICK[nick])] && map[norm(SEARCH_CHAR_NICK[nick])].label);
      put(SEARCH_CHAR_NICK[nick], SEARCH_CHAR_NICK[nick], map[norm(SEARCH_CHAR_NICK[nick])] && map[norm(SEARCH_CHAR_NICK[nick])].label);
    }
    searchCharIndex.map = map;
    searchCharIndex.list = products;
    return map;
  }
  function resolveSearchCharacter(phrase) {
    phrase = norm(phrase);
    if (!phrase) return null;
    var nick = SEARCH_CHAR_NICK[phrase];
    var map = searchCharIndex();
    if (nick) {
      var nickKey = norm(nick);
      return { key: nickKey, label: (map[nickKey] && map[nickKey].label) || nick };
    }
    return map[phrase] || null;
  }
  function pullSearchCharacter(tokens) {
    var empty = { character: '', label: '', tokens: tokens, charTokens: [] };
    if (!tokens.length) return empty;
    var hit = resolveSearchCharacter(tokens.join(' '));
    if (hit) return { character: hit.key, label: hit.label, tokens: [], charTokens: tokens.slice() };
    var best = null;
    var len, i, found;
    for (len = tokens.length - 1; len >= 1; len--) {
      for (i = 0; i <= tokens.length - len; i++) {
        found = resolveSearchCharacter(tokens.slice(i, i + len).join(' '));
        if (!found) continue;
        if (!best || len > best.len) best = { found: found, i: i, len: len };
      }
      if (best) break;
    }
    if (!best) return empty;
    return {
      character: best.found.key,
      label: best.found.label,
      tokens: tokens.slice(0, best.i).concat(tokens.slice(best.i + best.len)),
      charTokens: tokens.slice(best.i, best.i + best.len)
    };
  }
  function searchCharTerms(canonical) {
    var key = norm(canonical);
    var terms = {};
    function add(term) {
      term = norm(term);
      if (term) terms[term] = 1;
    }
    add(key);
    var nick, aliasKey, aliases, i;
    for (nick in SEARCH_CHAR_NICK) {
      if (!Object.prototype.hasOwnProperty.call(SEARCH_CHAR_NICK, nick)) continue;
      if (norm(SEARCH_CHAR_NICK[nick]) === key || nick === key) {
        add(nick);
        add(SEARCH_CHAR_NICK[nick]);
      }
    }
    if (typeof CHAR_ALIASES !== 'undefined') {
      for (aliasKey in CHAR_ALIASES) {
        if (!Object.prototype.hasOwnProperty.call(CHAR_ALIASES, aliasKey)) continue;
        aliases = CHAR_ALIASES[aliasKey] || [];
        if (norm(aliasKey) === key || aliases.some(function (alias) { return norm(alias) === key; })) {
          add(aliasKey);
          for (i = 0; i < aliases.length; i++) add(aliases[i]);
        }
      }
    }
    return Object.keys(terms);
  }
  function searchCharacterMatches(p, canonical) {
    if (!canonical) return false;
    var terms = searchCharTerms(canonical);
    var blobs = [norm(p.character_name), norm(p.series_name), norm(p.title)];
    var i, j;
    for (i = 0; i < terms.length; i++) {
      for (j = 0; j < blobs.length; j++) {
        if (hasCharTerm(blobs[j], terms[i])) return true;
      }
    }
    return false;
  }
  function searchCharacterTextHit(p, parsed) {
    var hay = productHay(p);
    var tokens = parsed.characterTokens || [];
    var i;
    if (!tokens.length) return false;
    for (i = 0; i < tokens.length; i++) {
      if (!termInHay(tokens[i], hay)) return false;
    }
    return true;
  }
  function productAgeBlob(p) {
    return norm([
      p.title, p.short_description, p.description, p.seo_title, p.composition, p.category
    ].concat(p.tags || []).filter(Boolean).join(' '));
  }
  function ageMentioned(p, age) {
    if (age == null) return false;
    if (age === 1 && productHasLabel(p, '1 годик')) return true;
    var words = productAgeBlob(p).split(' ');
    var n = String(age);
    var word = '';
    var key;
    for (key in SEARCH_AGE_WORDS) {
      if (SEARCH_AGE_WORDS[key] === age) { word = key; break; }
    }
    var i;
    for (i = 0; i < words.length - 1; i++) {
      if ((words[i] === n || (word && words[i] === word)) && SEARCH_AGE_UNITS[words[i + 1]]) return true;
    }
    return false;
  }
  function digitFitRank(p, age) {
    if (!p || !p.has_digit_choice || age == null) return 0;
    var count = Number(p.digit_count_on_photo) || 1;
    var locked = !!(p.digit_count_locked || p.is_floor_composition);
    if (age >= 1 && age <= 9) {
      if (count === 1) return 2;
      if (count === 2 && !locked) return 1;
      return 0;
    }
    if (age >= 10 && age <= 99) {
      if (count >= 2) return 2;
      if (count === 1 && !locked) return 1;
      return 0;
    }
    return 0;
  }
  function productLooksKids(p) {
    if (String(p.character_name || '').trim()) return true;
    return productHasLabel(p, 'Для мальчика') || productHasLabel(p, 'Для девочки')
      || productHasLabel(p, 'Детские') || productHasLabel(p, '1 годик') || productHasLabel(p, 'Геймерам');
  }
  function productFitsAge(p, parsed) {
    var age = parsed.age;
    if (age == null) return true;
    if (ageMentioned(p, age) || digitFitRank(p, age)) return true;
    if (!parsed.ageDigit) return false;
    var hay = productHay(p) + ' ' + norm(p.seo_title);
    var words = hay.split(' ');
    if (words.indexOf(String(age)) < 0) return false;
    return hay.indexOf('цифр') >= 0 || productHasLabel(p, 'Фольгированные цифры');
  }
  function ageHint(age) {
    if (age === 1) return 'На 1 годик';
    var t = age % 100, d = age % 10;
    var unit = 'лет';
    if (t < 11 || t > 14) {
      if (d === 1) unit = 'год';
      else if (d >= 2 && d <= 4) unit = 'года';
    }
    return 'На ' + age + ' ' + unit;
  }
  function productHay(p) {
    var hay = norm([
      p.title, p.sku, p.short_description, p.description, p.composition,
      p.category, p.character_name, p.series_name, p.age_group
    ].concat(p.tags || []).filter(Boolean).join(' '));
    if ((p.client_options && p.client_options.unit_type === 'brush') || hay.indexOf('браш') >= 0) hay += ' brush';
    if ((p.client_options && p.client_options.unit_type === 'led') || hay.indexOf('светящ') >= 0) hay += ' led светодиод';
    return hay;
  }
  function searchIntentLabelHit(p, parsed) {
    var i, j, labels;
    for (i = 0; i < parsed.intents.length; i++) {
      labels = parsed.intents[i].labels || [];
      for (j = 0; j < labels.length; j++) {
        if (productHasLabel(p, labels[j])) return 1;
      }
    }
    return 0;
  }
  function searchEmptySuggestions(parsed) {
    var tokens = (parsed.tokens || []).filter(function (token) {
      return token && !SEARCH_STOP[token] && !SEARCH_BIRTHDAY_FILL[token];
    });
    var pool = products.filter(function (p) {
      if (isUnitProduct(p) || isArchProduct(p)) return false;
      return priceInBucket(p.price, priceIdx);
    });
    function overlap(p) {
      var hay = productHay(p) + ' ' + norm(p.seo_title) + ' ' + norm(p.seo_description);
      var n = 0;
      tokens.forEach(function (token) {
        var word = SEARCH_WORD_ALIAS[token] || token;
        if (termInHay(word, hay)) n++;
      });
      return n;
    }
    var hit = pool.filter(function (p) { return overlap(p) > 0; });
    hit.sort(function (a, b) { return overlap(b) - overlap(a); });
    if (hit.length) return hit.slice(0, 4);
    return pool.slice(0, 4);
  }
  function productMatchesIntent(p, intent) {
    var labels = (intent.labels || []).concat(intent.extraLabels || []);
    var i, hay;
    for (i = 0; i < labels.length; i++) {
      if (productHasLabel(p, labels[i])) return true;
    }
    hay = productHay(p);
    for (i = 0; i < (intent.needles || []).length; i++) {
      if (termInHay(intent.needles[i], hay)) return true;
    }
    return false;
  }
  function productMatchesSearch(p, parsed) {
    var hay = productHay(p);
    var i, textOk = true;
    for (i = 0; i < parsed.rest.length; i++) {
      if (!termInHay(parsed.rest[i], hay)) { textOk = false; break; }
    }
    if (!textOk) return false;
    if (parsed.character) {
      if (!searchCharacterMatches(p, parsed.character) && !searchCharacterTextHit(p, parsed)) return false;
    }
    if (!productFitsAge(p, parsed)) return false;
    if (parsed.birthday && !parsed.intents.length && !productFitsBirthday(p)) return false;
    if (!parsed.intents.length) return true;
    for (i = 0; i < parsed.intents.length; i++) {
      if (productMatchesIntent(p, parsed.intents[i])) return true;
    }
    for (i = 0; i < parsed.intentTokens.length; i++) {
      if (termInHayStrict(parsed.intentTokens[i], hay)) return true;
    }
    return false;
  }
  function productBirthdayBlob(p) {
    return productHay(p) + ' ' + norm(p.seo_title) + ' ' + norm(p.seo_description);
  }
  function productMentionsBirthday(p) {
    var blob = productBirthdayBlob(p);
    if (blob.indexOf('день рождения') >= 0 || blob.indexOf('дня рождения') >= 0 || blob.indexOf('днем рождения') >= 0) return true;
    return (' ' + blob + ' ').indexOf(' др ') >= 0;
  }
  function productFitsBirthday(p) {
    return productMentionsBirthday(p);
  }
  function searchTitleHit(p, parsed) {
    var title = norm(p.title);
    var i;
    if (parsed.age != null && ageMentioned(p, parsed.age)) return 1;
    if (parsed.birthday && productMentionsBirthday(p)) return 1;
    if (parsed.character && searchCharacterMatches(p, parsed.character) && termInHay(norm(parsed.character).split(' ')[0], title)) return 1;
    for (i = 0; i < parsed.tokens.length; i++) {
      if (!parsed.tokens[i] || SEARCH_STOP[parsed.tokens[i]]) continue;
      if (parsed.age != null && (searchAgeNumber(parsed.tokens[i]) != null || SEARCH_AGE_UNITS[parsed.tokens[i]] || parsed.tokens[i] === 'цифра' || parsed.tokens[i] === 'цифру' || parsed.tokens[i] === 'цифры')) continue;
      if (parsed.birthday && SEARCH_BIRTHDAY_FILL[parsed.tokens[i]]) continue;
      if (parsed.intentTokens.indexOf(parsed.tokens[i]) >= 0) {
        if (termInHayStrict(parsed.tokens[i], title)) return 1;
        continue;
      }
      if (termInHay(parsed.tokens[i], title)) return 1;
    }
    return 0;
  }
  function searchScore(p, parsed) {
    var title = norm(p.title);
    var shortHay = norm(p.short_description);
    var score = 0;
    parsed.tokens.forEach(function (token) {
      if (!token || SEARCH_STOP[token]) return;
      if (parsed.age != null && (searchAgeNumber(token) != null || SEARCH_AGE_UNITS[token])) return;
      if (parsed.birthday && SEARCH_BIRTHDAY_FILL[token]) return;
      if (parsed.intentTokens.indexOf(token) >= 0) {
        if (termInHayStrict(token, title)) score += 40;
        else if (termInHayStrict(token, shortHay)) score += 16;
        return;
      }
      if (termInHay(token, title)) score += 40;
      else if (termInHay(token, shortHay)) score += 16;
    });
    parsed.intents.forEach(function (intent) {
      var i, hitLabel = false, hitExtra = false;
      for (i = 0; i < (intent.labels || []).length; i++) {
        if (productHasLabel(p, intent.labels[i])) { hitLabel = true; break; }
      }
      if (hitLabel) score += 20;
      for (i = 0; i < (intent.extraLabels || []).length; i++) {
        if (productHasLabel(p, intent.extraLabels[i])) { hitExtra = true; break; }
      }
      if (hitExtra) score += 8;
    });
    if (parsed.character && searchCharacterMatches(p, parsed.character)) score += 24;
    if (parsed.birthday && productMentionsBirthday(p)) score += 28;
    if (parsed.age != null && ageMentioned(p, parsed.age)) score += 36;
    if (parsed.age != null && productLooksKids(p)) score += 10;
    if (parsed.age != null) score += digitFitRank(p, parsed.age) * 4;
    if (!isUnitProduct(p)) score += 6;
    return score;
  }
  function searchScopeText() {
    var parsed = parseSearch(q);
    var bits = [];
    if (parsed.intents.length === 1) bits.push(parsed.intents[0].hint);
    if (parsed.birthday && !parsed.intents.length) bits.push('На день рождения');
    if (parsed.character) bits.push(parsed.characterLabel || parsed.character);
    if (parsed.age != null) bits.push(parsed.ageDigit ? ('Цифра ' + parsed.age) : ageHint(parsed.age));
    if (bits.length === 1 && parsed.intents.length === 1 && !parsed.character && parsed.age == null) return bits[0];
    if (bits.length) return bits.join(' · ');
    return 'Ищем по всему каталогу';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function revealReadyPhotos(scope) {
    if (!scope) return;
    scope.querySelectorAll('.catalog-card-image img').forEach(function (img) {
      function ready() { img.classList.add('is-ready'); }
      if (img.complete && img.naturalWidth) ready();
      else img.addEventListener('load', ready, { once: true });
    });
  }

  var catalogPhotoLbOpenedAt = 0;
  function closeCatalogPhotoZoom() {
    var lb = document.getElementById('catalog-photo-lightbox');
    if (!lb || lb.hidden) return;
    if (lb._vigPhotoZoom) lb._vigPhotoZoom.reset();
    lb.hidden = true;
    lb.classList.remove('is-ready');
    document.body.classList.remove('has-catalog-photo-lightbox');
    if (typeof window.vigResetStuckPageZoom === 'function') {
      setTimeout(window.vigResetStuckPageZoom, 80);
    }
  }
  function openCatalogPhotoZoom(src, alt, title) {
    if (!src) return;
    var lb = document.getElementById('catalog-photo-lightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.id = 'catalog-photo-lightbox';
      lb.className = 'catalog-photo-lightbox';
      lb.hidden = true;
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Увеличенное фото');
      lb.innerHTML =
        '<button type="button" class="catalog-photo-lightbox-close" data-lb-close aria-label="Закрыть">×</button>' +
        '<figure class="catalog-photo-lightbox-frame">' +
        '<img alt="" decoding="async"/>' +
        '<figcaption class="catalog-photo-lightbox-cap" hidden></figcaption>' +
        '</figure>';
      document.body.appendChild(lb);
      if (window.vigBindPhotoZoom) {
        window.vigBindPhotoZoom(lb, {
          img: function () { return lb.querySelector('img'); },
          justOpened: function () { return (Date.now() - catalogPhotoLbOpenedAt) < 400; },
          onTap: function () { closeCatalogPhotoZoom(); }
        });
      } else {
        lb.addEventListener('click', function () {
          if ((Date.now() - catalogPhotoLbOpenedAt) < 400) return;
          closeCatalogPhotoZoom();
        });
      }
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && lb && !lb.hidden) {
          e.preventDefault();
          closeCatalogPhotoZoom();
        }
      });
    }
    var img = lb.querySelector('img');
    var cap = lb.querySelector('.catalog-photo-lightbox-cap');
    if (lb._vigPhotoZoom) lb._vigPhotoZoom.reset();
    if (img) {
      img.classList.remove('is-ready');
      img.onload = function () { img.classList.add('is-ready'); };
      img.src = src;
      img.alt = alt || title || '';
      if (img.complete && img.naturalWidth) img.classList.add('is-ready');
    }
    if (cap) {
      if (title) {
        cap.hidden = false;
        cap.textContent = title;
      } else {
        cap.hidden = true;
        cap.textContent = '';
      }
    }
    catalogPhotoLbOpenedAt = Date.now();
    lb.hidden = false;
    lb.classList.add('is-ready');
    document.body.classList.add('has-catalog-photo-lightbox');
    var closeBtn = lb.querySelector('[data-lb-close]');
    if (closeBtn) closeBtn.focus();
  }
  function bindCatalogPhotoZoom() {
    if (!resultsSection || resultsSection._vigPhotoZoom) return;
    resultsSection._vigPhotoZoom = true;
    resultsSection.addEventListener('click', function (e) {
      var img = e.target && e.target.closest ? e.target.closest('.catalog-card-image img') : null;
      if (!img || !resultsSection.contains(img)) return;
      if (img.closest('.catalog-card-skeleton')) return;
      /* Zoom only for unit/piece cards — compositions open the product page */
      var wrap = img.closest('.catalog-card-wrap');
      var isUnitCard = !!(wrap && wrap.querySelector('[data-unit-step]'));
      if (!isUnitCard) return;
      e.preventDefault();
      e.stopPropagation();
      var key = img.getAttribute('data-key');
      var zoom = img.getAttribute('data-zoom');
      var wide = window.matchMedia && window.matchMedia('(min-width:1021px)').matches;
      var src = zoom || catalogFullPhoto(wrap, key, wide) || (img.currentSrc || img.src);
      var card = img.closest('.catalog-card, .catalog-card-wrap');
      var titleEl = card && card.querySelector('.catalog-card-copy > strong');
      var title = (titleEl && titleEl.textContent) || img.getAttribute('alt') || '';
      openCatalogPhotoZoom(src, img.getAttribute('alt') || '', title.trim());
    }, true);
  }
  function tagsOf(p) { return [p.category].concat(p.tags || []).filter(Boolean); }
  function displayCategory(cat) {
    var s = String(cat || '').trim();
    if (!s || s === 'Универсальные') return 'Композиция';
    if (s === 'Фольгированные цифры') return 'Цифры';
    if (s === 'Фольгированные фигуры') return 'Фигуры';
    if (s === 'Ходячие фигуры') return 'Ходячие';
    if (s === 'Букет из шаров' || s === 'Крафтовый букет') return 'Из шаров';
    if (s === 'Букет с мишками') return 'С мишками';
    if (s === 'Букет с бабочками') return 'С бабочками';
    if (s === 'Букет из мыльных роз') return 'Из мыльных роз';
    return s;
  }
  function isUnitProduct(p) {
    var r = tagsOf(p);
    var cat = String(p.category || '');
    return cat === 'Шары поштучно' || UNIT_SUBCATS.indexOf(cat) >= 0 || (
      !r.some(function (x) { return SINGLE_GIFTS.indexOf(x) >= 0; }) && r.indexOf('Шары поштучно') >= 0
    );
  }
  function readyCircle(name) {
    if (!readyCircle.set) {
      readyCircle.set = {};
      READY_SUBCATS.concat(READY_MORE, READY_WHAT, ['Геймерам']).forEach(function (n) {
        if (n && n !== 'Универсальные' && n !== 'Напольные композиции') readyCircle.set[n] = 1;
      });
    }
    return !!readyCircle.set[name];
  }
  function inGroup(p, group) {
    var r = tagsOf(p);
    var cat = String(p.category || '');
    var isUnit = isUnitProduct(p);
    var isHoliday = r.some(function (x) { return HOLIDAYS.indexOf(x) >= 0; });
    var hasChar = !!(p.character_name || '').trim();
    var isIdea = !isUnit && !isHoliday && !!cat && AUDIENCE.indexOf(cat) < 0;
    var inReadyCircle = r.some(function (x) { return readyCircle(x); });
    if (group === 'unit') return isUnit;
    // Праздники: в т.ч. фольга/ходячие/круги поштучно с тегом праздника
    if (group === 'holidays') return isHoliday;
    // Персонажи: товар с героем. Поштучные шары — только когда выбран конкретный персонаж.
    // Кружок узнаёт и серию («Hello Kitty», «Щенячий патруль»), даже если поле персонажа на другом языке или пустое.
    if (group === 'characters') {
      if (character && characterMatches(p, character)) return true;
      return hasChar && (!isUnit || !!character);
    }
    if (group === 'all') return true;
    if (group === 'ideas') return isIdea;
    // Готовые: отмеченный кружок («для кого», повод, тип) не прячется из‑за даты или персонажа.
    if (group === 'ready') {
      if (isUnit) return false;
      if (inReadyCircle) return true;
      return !isHoliday && !hasChar;
    }
    return !isUnit && !isHoliday && !hasChar && !isIdea;
  }
  /* Полка ассорти латекса — по названию. Та же проверка в админке (latexAssortLabel). */
  function latexAssortLabel(p) {
    var opts = (p && p.client_options) || {};
    var tags = (p && p.tags) || [];
    if (opts.unit_type !== 'latex' && tags.indexOf('Латексные шары') < 0) return '';
    var title = String((p && p.title) || '').trim().toLowerCase();
    if (title.indexOf('сердце ') === 0) return 'Сердце Ассорти';
    if (title.indexOf('макарон') >= 0) return 'Пастель MACARON Ассорти';
    if (title.indexOf('кристалл ') === 0) return 'Кристалл Ассорти';
    if (title.indexOf('металлик ') === 0) return 'Металлик Ассорти';
    if (title.indexOf('пастель ') === 0) return 'Пастель Ассорти';
    return '';
  }
  var WHO_CIRCLES = ['Для мальчика', 'Для девочки', 'Для него', 'Для неё'];
  var EXPLICIT_WHO = ['Для мальчика', 'Для девочки', 'Для него', 'Для неё', 'Для мамы', 'Геймерам'];
  function productLabels(p) {
    return [p && p.category].concat((p && p.tags) || []).filter(Boolean);
  }
  function productIsUniversal(p) {
    return productLabels(p).indexOf('Универсальные') >= 0;
  }
  function productHasExplicitWho(p) {
    var labels = productLabels(p);
    return EXPLICIT_WHO.some(function (name) { return labels.indexOf(name) >= 0; });
  }
  /* Нейтральная карточка без явного «кому». Выписка и 1 годик остаются на своих полках. */
  function productUniversalFitsWho(p, label) {
    if (WHO_CIRCLES.indexOf(label) < 0) return false;
    if (!productIsUniversal(p) || productHasExplicitWho(p) || isUnitProduct(p)) return false;
    var labels = productLabels(p);
    if (labels.indexOf('На выписку') >= 0 || labels.indexOf('1 годик') >= 0) return false;
    var age = String((p && p.age_group) || '').trim();
    if (label === 'Для мальчика' || label === 'Для девочки') return age !== 'Для взрослых';
    return age === 'Для взрослых' || age === 'Для любого возраста';
  }
  var SHELF_WHO = {
    'На выписку': [['Мальчик', 'Для мальчика'], ['Девочка', 'Для девочки']],
    '1 годик': [['Мальчик', 'Для мальчика'], ['Девочка', 'Для девочки']],
    'Юбилей': [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки']],
    'Фигуры из шаров': [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки']],
    'Коробка-сюрприз': [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки']],
    'Фотозона': [['Для него', 'Для него'], ['Для неё', 'Для неё'], ['Для мальчика', 'Для мальчика'], ['Для девочки', 'Для девочки']]
  };
  function shelfWhoPicks(name) {
    return SHELF_WHO[name] || [];
  }
  function productOnReadyShelf(p, shelf) {
    return !isUnitProduct(p) && productHasLabel(p, shelf);
  }
  function productShelfWhoMark(p) {
    var opts = p && p.client_options;
    if (typeof opts === 'string') {
      try { opts = JSON.parse(opts); } catch (e) { opts = null; }
    }
    return String((opts && opts.shelf_who) || '').trim();
  }
  /* Узкий поиск живёт внутри полки. Пометка shelf_who не открывает общий кружок. */
  function productFitsShelfWho(p, who) {
    var mark = productShelfWhoMark(p);
    if (mark === who) return true;
    if (mark === 'Универсальные') {
      var shelfAge = String((p && p.age_group) || '').trim();
      if (who === 'Для мальчика' || who === 'Для девочки') return shelfAge !== 'Для взрослых';
      if (who === 'Для него' || who === 'Для неё') return shelfAge === 'Для взрослых' || shelfAge === 'Для любого возраста';
      return false;
    }
    if (mark) return false;
    if (p.category === who || (p.tags || []).indexOf(who) >= 0) return true;
    if (!productIsUniversal(p) || productHasExplicitWho(p) || isUnitProduct(p)) return false;
    var age = String((p && p.age_group) || '').trim();
    if (who === 'Для мальчика' || who === 'Для девочки') return age !== 'Для взрослых';
    if (who === 'Для него' || who === 'Для неё') return age === 'Для взрослых' || age === 'Для любого возраста';
    return false;
  }
  function shelfWhoReady(shelf) {
    var picks = shelfWhoPicks(shelf);
    if (!picks.length || !products.length) return false;
    var rows = products.filter(function (p) { return productOnReadyShelf(p, shelf); });
    if (!rows.length) return false;
    var marked = rows.filter(function (p) {
      return picks.some(function (row) { return productFitsShelfWho(p, row[1]); });
    }).length;
    var chips = picks.filter(function (row) {
      return rows.some(function (p) { return productFitsShelfWho(p, row[1]); });
    });
    return chips.length >= 2 && marked * 2 >= rows.length;
  }
  function visibleShelfWho(shelf) {
    if (!shelfWhoReady(shelf)) return [];
    var rows = products.filter(function (p) { return productOnReadyShelf(p, shelf); });
    return shelfWhoPicks(shelf).filter(function (row) {
      return rows.some(function (p) { return productFitsShelfWho(p, row[1]); });
    });
  }
  function shelfWhoBand(shelf) {
    var rows = visibleShelfWho(shelf);
    if (!rows.length) return '';
    return '<div class="pick-band pick-band-why"><p class="pick-kicker">Кому</p><div class="pick-more">' +
      rows.map(function (row) {
        var on = filter === row[1];
        return '<button type="button" class="' + (on ? 'is-on' : '') + '" data-shelf-who="' + esc(row[1]) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(row[0]) + '</button>';
      }).join('') + '</div></div>';
  }
  function productHasLabel(p, label) {
    var tags = p.tags || [];
    if (p.category === label || tags.indexOf(label) >= 0) return true;
    if (productUniversalFitsWho(p, label)) return true;
    if (latexAssortLabel(p) === label) return true;
    /* Кружок «Арки» на витрине, в карточке категория «Арка из шаров». */
    if (label === 'Арки') return p.category === 'Арка из шаров' || tags.indexOf('Арка из шаров') >= 0;
    if (label === 'Букеты') {
      return BOUQUET_KINDS.concat(['Крафтовый букет']).some(function (name) {
        return p.category === name || tags.indexOf(name) >= 0;
      });
    }
    /* Старое имя полки: крафт на витрине живёт в «Букет из шаров». */
    if (label === 'Крафтовый букет') {
      return p.category === 'Крафтовый букет' || tags.indexOf('Крафтовый букет') >= 0
        || p.category === 'Букет из шаров' || tags.indexOf('Букет из шаров') >= 0;
    }
    if (label === 'Из роз') {
      return ['Из роз', 'Мишки из роз', 'Мыльные розы'].some(function (name) {
        return p.category === name || tags.indexOf(name) >= 0;
      });
    }
    return false;
  }
  /** Home / sheet labels often differ from D1 character field — expand aliases. */
  var CHAR_ALIASES = {
    'леди баг и супер-кот': ['леди баг'],
    'единороги': ['единорог'],
    'свинка пеппа': ['пеппа', 'свинка пеппа'],
    'уэнсдей': ['уэнсдей', 'уэнздей', 'уэнздей аддамс'],
    'уэнздей': ['уэнсдей', 'уэнздей'],
    'хагги вагги': ['хагги вагги', 'хаги ваги', 'хагги'],
    'хаги ваги': ['хагги вагги', 'хаги ваги', 'хагги'],
    'миньоны': ['миньон', 'миньоны'],
    'куклы lol': ['куклы lol', 'кукла lol', 'lol'],
    'микки маус и минни маус': ['минни маус', 'микки маус', 'микки', 'минни'],
    'холодное сердце': ['холодное сердце', 'эльза'],
    'герои в масках': ['герои в масках', 'герои в пижамах'],
    /* «Губка Боб» — официальное имя персонажа в D1, «Спанч Боб» — подпись на кружке витрины. */
    'спанч боб': ['спанч боб', 'спанч', 'sponge', 'губка боб'],
    'my little pony': ['my little pony', 'пинки пай', 'радуга дэш'],
    'мстители': ['мстители', 'капитан америка', 'тор', 'халк', 'железный человек'],
    'hello kitty': ['hello kitty', 'хелло китти', 'китти'],
    'лабубу': ['лабубу', 'labubu', 'ла бу'],
    /* Кружок латиницей, в D1 одна карточка записана кириллицей. */
    'roblox': ['roblox', 'роблокс'],
    /* «Вспыш» (кружок) не ловит «Вспышка» по короткому гласному окончанию — явный алиас. */
    'вспыш': ['вспыш', 'вспышка']
  };
  function foldChar(s) {
    return String(s || '').toLowerCase().replace(/ё/g, 'е');
  }
  /* Word-boundary aware matching — plain indexOf() let short aliases like
     «тор» (Тор) match anywhere inside unrelated words («трактор», «торт»,
     «восторг»), pulling random cards into a character shelf. A match now
     needs a real left word boundary, and on the right allows only a short
     vowel-led tail so Russian case endings still work («Тора», «Тору»)
     while consonant continuations («торт», «торжественность») are rejected. */
  var CHAR_TERM_VOWELS = 'аеиоуыэюя';
  function escRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  function hasCharTerm(haystack, term) {
    if (!haystack || !term) return false;
    var left = '(^|[^a-zа-я0-9])';
    var right = '(?:[' + CHAR_TERM_VOWELS + '][a-zа-я]{0,2})?($|[^a-zа-я0-9])';
    var re = new RegExp(left + escRe(term) + right, 'i');
    return re.test(' ' + haystack + ' ');
  }
  function characterMatches(p, character) {
    if (!character) return true;
    var ch = foldChar(character);
    var blobs = [foldChar(p.character_name), foldChar(p.title), foldChar(p.series_name)];
    /* Только имя/серия товара (не заголовок) — title может случайно содержать
       обычное слово-омоним алиаса (напр. «Вспышка» и в названии «Вспышка чувств»,
       юбилейное оформление без отношения к мультику). Основной термин кружка
       title всё ещё проверяет — так уже работало и ломать не хочется. */
    var ownBlobs = [blobs[0], blobs[2]];
    var terms = CHAR_ALIASES[ch] || [ch];
    if (terms.indexOf(ch) < 0) terms = [ch].concat(terms);
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      if (!t) continue;
      var scan = (t === ch) ? blobs : ownBlobs;
      for (var j = 0; j < scan.length; j++) {
        if (hasCharTerm(scan[j], t)) return true;
      }
    }
    return false;
  }

  // ---------- state ----------
  var products = [];
  var loading = true;
  var loadError = false;
  var q = '', category = 'Все товары', priceIdx = 0, age = '', character = '', filter = '', shape = '', group = 'ready', sortMode = '';
  var unitStep = '';
  var sheetDraft = '';
  var filtersOpen = false;
  var fromUrl = false;
  var pendingScrollFromUrl = false;
  var navSignature = '';
  var searchTimer = null;
  var visibleCount = PAGE_SIZE;
  var showAllReady = false;
  var showAllHeroes = false;

  function urlHasDeepLink() {
    return category !== 'Все товары'
      || !!character
      || !!filter
      || !!age
      || !!shape
      || priceIdx !== 0
      || !!q.trim()
      || (group !== 'ready' && group !== 'all');
  }

  /* Deep links: age → age; unit second step → assort/who; bouquets → Какие; else grid. */
  function deepLinkScrollMode() {
    if (!urlHasDeepLink()) return null;
    if ((category === 'Для девочки' || category === 'Для мальчика') && !age) return 'age';
    if (group === 'ready' && (category === 'Букеты' || category === 'Из роз')) {
      return 'bouquet';
    }
    if (group === 'ready' && category !== 'Все товары') return 'shelf';
    if (group === 'holidays' && category !== 'Все товары') return 'shelf';
    if (group === 'unit') {
      var type = activeUnitType();
      if (type && type[2] === 'latex') {
        var onAssort = LATEX_TYPES.some(function (row) { return row[2] === category; });
        if (!onAssort) return 'unitExtra';
      } else if (type && type[2] === 'who') {
        if (!filter) return 'unitExtra';
      } else if (type && type[3] === 'Именные шары') {
        if (!shape) return 'unitExtra';
      }
    }
    return true;
  }

  function readUrl() {
    var sp = new URLSearchParams(window.location.search);
    var c = sp.get('category'), query = sp.get('query'), ch = sp.get('character'),
        a = sp.get('age'), f = sp.get('filter'), g = sp.get('group'), s = sp.get('sort'),
        mn = Number(sp.get('min') || 0), mxRaw = sp.get('max'), mx = mxRaw ? Number(mxRaw) : Infinity;
    if (s === 'price-asc' || s === 'price-desc') sortMode = s;
    if (g === 'ideas') group = 'ready';
    else if (g === 'all' || GROUPS.some(function (x) { return x.id === g; })) group = g;
    if (c) {
      /* Прайс/старые ссылки: «Крафтовый букет» на витрине = полка «Из шаров». */
      if (c === 'Крафтовый букет') c = 'Букет из шаров';
      if (c === 'Шары Brush') c = 'Шары Браш';
      category = (c === 'Шары поштучно') ? 'Все товары' : c;
      if (c === 'Шары поштучно' || UNIT_SUBCATS.indexOf(c) >= 0) group = 'unit';
      else if (HOLIDAYS.indexOf(c) >= 0) group = 'holidays';
      else if (AUDIENCE.indexOf(c) < 0) group = 'ready';
    }
    if (query) q = query;
    if (ch) { character = ch; group = 'characters'; }
    if (a) age = a;
    if (f) filter = f;
    var sh = sp.get('shape');
    if (sh && NAMED_SHAPES.some(function (row) { return row[0] === sh; })) shape = sh;
    var pi = PRICES.findIndex(function (x) { return x.min === mn && x.max === mx; });
    if (pi >= 0) priceIdx = pi;
  }
  function writeUrl() {
    if (!fromUrl) return;
    var sp = new URLSearchParams();
    if (group !== 'all') sp.set('group', group);
    if (q.trim()) sp.set('query', q.trim());
    if (category !== 'Все товары') sp.set('category', category);
    if (character) sp.set('character', character);
    if (age) sp.set('age', age);
    if (filter) sp.set('filter', filter);
    if (shape) sp.set('shape', shape);
    if (priceIdx !== 0) {
      sp.set('min', String(PRICES[priceIdx].min));
      if (isFinite(PRICES[priceIdx].max)) sp.set('max', String(PRICES[priceIdx].max));
    }
    if (sortMode) sp.set('sort', sortMode);
    var s = sp.toString();
    window.history.replaceState({}, '', s ? 'catalog.html?' + s : 'catalog.html');
  }

  // ---------- dom ----------
  var controlsEl = document.querySelector('.catalog-controls');
  var searchInput = document.querySelector('.catalog-search input');
  var priceSelect = controlsEl ? controlsEl.querySelector('select[aria-label="Стоимость"]') : null;
  var ageSelect = controlsEl ? controlsEl.querySelector('select[aria-label="Возраст"]') : null;
  var filterToggle = controlsEl ? controlsEl.querySelector('.catalog-mobile-filter-toggle') : null;
  var groupNav = document.querySelector('.catalog-group-nav');
  var subNav = document.querySelector('.catalog-subcategories');
  var resultsSection = document.querySelector('.catalog-results');
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-unit-add], [data-unit-digit]') : null;
    if (!btn || !window.vigUnitList) return;
    e.preventDefault();
    e.stopPropagation();
    var payload = {
      id: btn.getAttribute('data-id'),
      slug: btn.getAttribute('data-slug'),
      title: btn.getAttribute('data-title'),
      sku: btn.getAttribute('data-sku'),
      price: Number(btn.getAttribute('data-price')) || 0,
      qty: 1,
      perMeter: btn.getAttribute('data-meter') === '1',
      thumb: btn.getAttribute('data-thumb') || '',
      fillKind: btn.getAttribute('data-fill') || ''
    };
    if (btn.getAttribute('data-assort') && window.vigUnitList.pickShape) {
      var assortKind = btn.getAttribute('data-assort');
      var assortItems = (window.vigShapeAssort && window.vigShapeAssort[assortKind]) || [];
      if (assortItems.length) window.vigUnitList.pickShape(assortKind, assortItems);
      return;
    }
    if (btn.getAttribute('data-named') === '1' && window.vigUnitList.pickNamed) {
      payload.inkTone = btn.getAttribute('data-ink') === 'dark' ? 'dark' : 'light';
      payload.photo = btn.getAttribute('data-photo') || '';
      window.vigUnitList.pickNamed(payload);
      return;
    }
    if (btn.getAttribute('data-bubble') === '1' && window.vigUnitList.pickBubble) {
      window.vigUnitList.pickBubble(payload);
      return;
    }
    if (btn.getAttribute('data-unit-digit') === '1' && window.vigUnitList.pickDigits) {
      window.vigUnitList.pickDigits(payload);
      return;
    }
    window.vigUnitList.add(payload);
  });

  var filterPanel = controlsEl ? controlsEl.querySelector('.catalog-filter-panel') : null;
  var filterSheet = null;
  var readySheet = null;

  function filterBadgeCount() {
    return (priceIdx !== 0 ? 1 : 0) + (age ? 1 : 0) + (filter ? 1 : 0);
  }

  function isMobileFilters() {
    return window.matchMedia('(max-width: 1020px)').matches;
  }

  function syncFilterToggle() {
    if (!filterToggle) return;
    filterToggle.setAttribute('aria-expanded', filtersOpen ? 'true' : 'false');
    filterToggle.classList.toggle('is-open', filtersOpen);
    filterToggle.classList.toggle('has-active-filters', filterBadgeCount() > 0);
    var badge = filterToggle.querySelector('b');
    var n = filterBadgeCount();
    if (n && !badge) {
      badge = document.createElement('b');
      filterToggle.appendChild(badge);
    }
    if (badge) {
      if (n) badge.textContent = String(n);
      else badge.remove();
    }
  }

  function closeFilterSheet(opts) {
    filtersOpen = false;
    if (controlsEl) controlsEl.classList.remove('mobile-filters-open');
    syncFilterToggle();
    if (!filterSheet) {
      document.body.style.overflow = '';
      return;
    }
    var sheet = filterSheet;
    filterSheet = null;
    function finish() {
      if (filterPanel && controlsEl && sheet.contains(filterPanel)) {
        controlsEl.appendChild(filterPanel);
      }
      sheet.remove();
      if (!readySheet) document.body.style.overflow = '';
    }
    if (opts && opts.instant) finish();
    else if (window.vigCloseMotion) window.vigCloseMotion(sheet, finish);
    else finish();
  }

  function paintFilterSheetBody() {
    if (!filterSheet) return;
    var body = filterSheet.querySelector('.catalog-filter-sheet-body');
    if (!body) return;
    var ages = collectAges();
    var html = '<p class="catalog-filter-kicker">Стоимость</p><div class="catalog-filter-chips" role="listbox" aria-label="Стоимость">';
    PRICES.forEach(function (p, i) {
      html += '<button type="button" role="option" class="catalog-filter-chip' + (priceIdx === i ? ' is-on' : '') + '" aria-selected="' + (priceIdx === i ? 'true' : 'false') + '" data-price-idx="' + i + '">' + esc(p.label) + '</button>';
    });
    html += '</div>';
    if (ages.length) {
      html += '<p class="catalog-filter-kicker">Возраст</p><div class="catalog-filter-chips" role="listbox" aria-label="Возраст">';
      html += '<button type="button" role="option" class="catalog-filter-chip' + (!age ? ' is-on' : '') + '" aria-selected="' + (!age ? 'true' : 'false') + '" data-age-val="">Любой возраст</button>';
      ages.forEach(function (a) {
        html += '<button type="button" role="option" class="catalog-filter-chip' + (age === a ? ' is-on' : '') + '" aria-selected="' + (age === a ? 'true' : 'false') + '" data-age-val="' + esc(a) + '">' + esc(a) + '</button>';
      });
      html += '</div>';
    }
    body.innerHTML = html;
    body.querySelectorAll('[data-price-idx]').forEach(function (b) {
      b.addEventListener('click', function () {
        priceIdx = Number(b.getAttribute('data-price-idx')) || 0;
        if (priceSelect) priceSelect.value = String(priceIdx);
        render({ resultsOnly: true, keepVisible: false });
        paintFilterSheetBody();
        syncFilterToggle();
      });
    });
    body.querySelectorAll('[data-age-val]').forEach(function (b) {
      b.addEventListener('click', function () {
        age = b.getAttribute('data-age-val') || '';
        if (ageSelect) ageSelect.value = age;
        render({ resultsOnly: true, keepVisible: false });
        paintFilterSheetBody();
        syncFilterToggle();
      });
    });
  }

  function openFilterSheet() {
    if (!isMobileFilters()) {
      filtersOpen = !filtersOpen;
      if (controlsEl) controlsEl.classList.toggle('mobile-filters-open', filtersOpen);
      syncFilterToggle();
      return;
    }
    if (filterSheet) {
      closeFilterSheet();
      return;
    }
    filtersOpen = true;
    filterSheet = document.createElement('div');
    filterSheet.className = 'catalog-filter-sheet';
    filterSheet.setAttribute('role', 'presentation');
    filterSheet.innerHTML =
      '<button type="button" class="catalog-filter-sheet-backdrop" aria-label="Закрыть фильтры"></button>' +
      '<section class="catalog-filter-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="catalog-filter-title">' +
      '<div class="catalog-filter-sheet-handle" aria-hidden="true"></div>' +
      '<header class="catalog-filter-sheet-head">' +
      '<div><h2 id="catalog-filter-title">Фильтры</h2></div>' +
      '<button type="button" class="catalog-filter-sheet-close" aria-label="Закрыть">×</button>' +
      '</header>' +
      '<div class="catalog-filter-sheet-body"></div>' +
      '<footer class="catalog-filter-sheet-foot">' +
      '<button type="button" class="catalog-filter-sheet-reset" data-sheet-reset>Сбросить</button>' +
      '<button type="button" class="catalog-filter-sheet-done" data-sheet-done>Показать</button>' +
      '</footer></section>';
    var panel = filterSheet.querySelector('.catalog-filter-sheet-panel');
    if (panel) {
      panel.style.setProperty('padding', '8px 14px 20px', 'important');
      panel.style.setProperty('overflow', 'visible', 'important');
      panel.style.setProperty('max-height', 'none', 'important');
    }
    var foot = filterSheet.querySelector('.catalog-filter-sheet-foot');
    if (foot) {
      foot.style.setProperty('padding', '12px 0 0', 'important');
      foot.style.setProperty('margin', '8px 0 0', 'important');
      foot.style.setProperty('background', 'transparent', 'important');
      foot.style.setProperty('box-shadow', 'none', 'important');
      foot.style.setProperty('border-radius', '0', 'important');
      foot.style.setProperty('border-top', '1px solid #f0e8e4', 'important');
    }
    document.body.appendChild(filterSheet);
    document.body.style.overflow = 'hidden';
    paintFilterSheetBody();
    syncFilterToggle();
    syncControls();
    filterSheet.querySelector('.catalog-filter-sheet-backdrop').addEventListener('click', closeFilterSheet);
    filterSheet.querySelector('.catalog-filter-sheet-close').addEventListener('click', closeFilterSheet);
    filterSheet.querySelector('[data-sheet-done]').addEventListener('click', closeFilterSheet);
    filterSheet.querySelector('[data-sheet-reset]').addEventListener('click', function () {
      priceIdx = 0;
      age = '';
      filter = '';
      if (priceSelect) priceSelect.value = '0';
      if (ageSelect) ageSelect.value = '';
      render({ resultsOnly: true });
      paintFilterSheetBody();
      syncFilterToggle();
    });
    filterSheet.querySelector('.catalog-filter-sheet-close').focus();
  }

  function ensureResetBtn() {
    if (!controlsEl) return;
    var show = q || category !== 'Все товары' || priceIdx !== 0 || character || age || filter || group !== 'all' || sortMode;
    var btn = controlsEl.querySelector('.catalog-reset');
    if (show && !btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'catalog-reset';
      btn.textContent = 'Сбросить';
      btn.addEventListener('click', resetAll);
      controlsEl.appendChild(btn);
    } else if (!show && btn) {
      btn.remove();
    }
    ensureSearchClear();
  }

  function hasActiveFilters() {
    return !!(
      String(q || '').trim() ||
      category !== 'Все товары' ||
      priceIdx !== 0 ||
      character ||
      age ||
      filter ||
      sortMode
    );
  }

  function ensureSearchClear() {
    var wrap = document.querySelector('.catalog-search');
    if (!wrap || !searchInput) return;
    var btn = wrap.querySelector('.catalog-search-clear');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'catalog-search-clear';
      btn.setAttribute('aria-label', 'Сбросить поиск и фильтры');
      btn.innerHTML = '<span aria-hidden="true">×</span>';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        clearTimeout(searchTimer);
        resetAll();
        if (searchInput) searchInput.focus();
      });
      wrap.appendChild(btn);
    }
    var on = hasActiveFilters();
    btn.hidden = !on;
    btn.setAttribute('aria-hidden', on ? 'false' : 'true');
    wrap.classList.toggle('has-clear', on);
  }

  function resetAll() {
    q = ''; category = 'Все товары'; priceIdx = 0; character = ''; age = ''; filter = ''; shape = ''; group = 'ready'; sortMode = '';
    visibleCount = PAGE_SIZE;
    showAllReady = false;
    showAllHeroes = false;
    if (searchInput) searchInput.value = '';
    window.history.replaceState({}, '', 'catalog.html');
    closeFilterSheet();
    render();
  }

  function collectAges() {
    var ages = [];
    var seen = {};
    products.forEach(function (p) {
      if (p.age_group && !seen[p.age_group]) {
        seen[p.age_group] = 1;
        ages.push(p.age_group);
      }
    });
    return ages;
  }

  function subcatList() {
    if (group === 'all') return [];
    if (group === 'characters') {
      var set = {};
      products.forEach(function (p) {
        if (inGroup(p, 'characters') && (p.character_name || '').trim()) set[p.character_name] = 1;
      });
      if (character) set[character] = 1;
      return Object.keys(set).sort(function (a, b) { return a.localeCompare(b, 'ru'); });
    }
    if (group === 'holidays') {
      return HOLIDAYS.filter(function (x) {
        return products.some(function (p) { return inGroup(p, 'holidays') && productHasLabel(p, x); });
      });
    }
    if (group === 'unit') {
      var present = {};
      products.forEach(function (p) {
        if (!inGroup(p, 'unit')) return;
        tagsOf(p).forEach(function (t) { present[t] = 1; });
      });
      return UNIT_SUBCATS.filter(function (x) { return present[x]; });
    }
    return READY_SUBCATS.filter(function (x) {
      return products.some(function (p) { return inGroup(p, 'ready') && productHasLabel(p, x); });
    });
  }

  /** Half-open [min, max); last bucket (max=Infinity) => price >= min */
  function priceInBucket(price, idx) {
    if (!idx) return true;
    var pr = PRICES[idx];
    var n = Number(price) || 0;
    if (!isFinite(pr.max)) return n >= pr.min;
    return n >= pr.min && n < pr.max;
  }

  function isArchProduct(p) {
    return productHasLabel(p, 'Арки');
  }

  function filtered() {
    var parsed = parseSearch(q);
    var searched = parsed.tokens.length > 0;
    var list = products.filter(function (p) {
      /* Без бюджета «Готовые» — только полки «для кого». С бюджетом открываем и букеты/цветы,
         но не арки и не поштучные (поштучные и так вне inGroup ready). */
      var readyHub = group === 'ready' && category === 'Все товары' && !searched;
      var audienceOnly = readyHub && priceIdx === 0;
      var hideIdea = audienceOnly && !!p.category && AUDIENCE.indexOf(p.category) < 0;
      var hideArchOnBudget = readyHub && priceIdx !== 0 && isArchProduct(p);
      /* Герой не прячет карточку из выбранного кружка. В общей ленте «Готовые» она остаётся только у персонажа. */
      var inChosenCircle = group === 'ready' && category !== 'Все товары'
        && productHasLabel(p, category)
        && (!isUnitProduct(p) || category === 'Гендер-пати');
      /* Search looks across the whole shop (ready + unit), chips don't narrow it. */
      var inG = searched || inChosenCircle || (group === 'all' ? !inGroup(p, 'unit') : inGroup(p, group));
      var matchQ = !searched || productMatchesSearch(p, parsed);
      var matchC = searched || category === 'Все товары' || productHasLabel(p, category);
      var matchP = priceInBucket(p.price, priceIdx);
      var matchF = searched || !filter || (shelfWhoPicks(category).length
        ? productFitsShelfWho(p, filter)
        : (p.category === filter || (p.tags || []).indexOf(filter) >= 0));
      var matchCh = searched || !character || characterMatches(p, character);
      var matchA = searched || !age || p.age_group === age;
      var matchShape = searched || !shape || namedShapeKey(p) === shape;
      return !hideIdea && !hideArchOnBudget && inG && matchQ && matchC && matchP && matchF && matchCh && matchA && matchShape;
    });
    if (sortMode === 'price-asc' || sortMode === 'price-desc') {
      var dir = sortMode === 'price-asc' ? 1 : -1;
      list = list.slice().sort(function (a, b) {
        var d = (Number(a.price) || 0) - (Number(b.price) || 0);
        if (d) return d * dir;
        return String(a.id || a.slug || '').localeCompare(String(b.id || b.slug || ''), 'ru');
      });
    } else if (searched) {
      list = list.slice().sort(function (a, b) {
        var unit = (isUnitProduct(a) ? 1 : 0) - (isUnitProduct(b) ? 1 : 0);
        if (unit) return unit;
        if (parsed.age != null) {
          var ageText = (ageMentioned(b, parsed.age) ? 1 : 0) - (ageMentioned(a, parsed.age) ? 1 : 0);
          if (ageText) return ageText;
          var kids = (productLooksKids(b) ? 1 : 0) - (productLooksKids(a) ? 1 : 0);
          if (kids) return kids;
          var fit = digitFitRank(b, parsed.age) - digitFitRank(a, parsed.age);
          if (fit) return fit;
        }
        if (parsed.birthday) {
          var birthHit = (productMentionsBirthday(b) ? 1 : 0) - (productMentionsBirthday(a) ? 1 : 0);
          if (birthHit) return birthHit;
        }
        if (parsed.intents.length) {
          var labelHit = (searchIntentLabelHit(b, parsed) ? 1 : 0) - (searchIntentLabelHit(a, parsed) ? 1 : 0);
          if (labelHit) return labelHit;
        }
        if (parsed.character) {
          var charHit = (searchCharacterMatches(b, parsed.character) ? 1 : 0) - (searchCharacterMatches(a, parsed.character) ? 1 : 0);
          if (charHit) return charHit;
        }
        var titleHit = searchTitleHit(b, parsed) - searchTitleHit(a, parsed);
        if (titleHit) return titleHit;
        return searchScore(b, parsed) - searchScore(a, parsed);
      });
    } else if (group === 'characters' || group === 'holidays') {
      list = list.slice().sort(function (a, b) {
        return (isUnitProduct(a) ? 1 : 0) - (isUnitProduct(b) ? 1 : 0);
      });
    }
    /* Закрепление — только внутри выбранной полки. Поиск и сортировка по цене снимают. */
    if (!searched && sortMode !== 'price-asc' && sortMode !== 'price-desc' && category !== 'Все товары') {
      var pinned = [];
      var rest = [];
      list.forEach(function (p) {
        var pin = p && p.client_options && (p.client_options.catalog_pin === true || p.client_options.catalog_pin === 1);
        (pin ? pinned : rest).push(p);
      });
      if (pinned.length) list = pinned.concat(rest);
    }
    return list;
  }

  /* Одноцветные сердца и звёзды по 300 ₽ на полке кругов. Та же проверка в админке. */
  function shapeAssortKind(p) {
    if (Number(p && p.price) !== 300) return '';
    var tags = [p.category].concat(p.tags || []);
    var opts = p.client_options || {};
    if (tags.indexOf('Круги, звёзды и сердца') < 0 && opts.unit_type !== 'shapes') return '';
    var title = norm(p.title);
    if (title.indexOf('сердце ') === 0) return 'heart';
    if (title.indexOf('звезда ') === 0) return 'star';
    return '';
  }
  function assortColorName(kind, p) {
    var title = String((p && p.title) || '').trim();
    return title.replace(kind === 'heart' ? /^сердце\s+/i : /^звезда\s+/i, '').trim() || title;
  }
  function productPhoto(p, size) {
    var key = (window.vigCatalogThumb ? window.vigCatalogThumb(p) : '') ||
      (window.vigGridPhoto ? window.vigGridPhoto(p) : '') ||
      p.thumb_photo ||
      (p.image_keys && p.image_keys[0]) ||
      (p.photos && p.photos[0]) ||
      p.main_photo ||
      '';
    if (key && typeof key !== 'string') key = key.url || '';
    // Сетка: 640 — чётко на Retina; меньше даёт «мыло».
    var w = Number(size) || 640;
    if (w < 400) w = 400;
    return key && window.vigImage ? window.vigImage(key, w) : '';
  }
  function productZoomPhoto(p, size) {
    var key = (window.vigProductPhoto ? window.vigProductPhoto(p) : '') ||
      (p && p.main_photo) ||
      (p && p.image_keys && p.image_keys[0]) ||
      (p && p.photos && p.photos[0]) ||
      '';
    if (key && typeof key !== 'string') key = key.url || '';
    var w = Number(size) || 1400;
    return key && window.vigImage ? window.vigImage(key, w) : '';
  }
  function catalogFullPhoto(wrap, key, wide) {
    var size = wide ? 1600 : 1400;
    var step = wrap && wrap.querySelector('[data-unit-step]');
    var id = step && (step.getAttribute('data-id') || step.getAttribute('data-slug'));
    if (id) {
      for (var i = 0; i < products.length; i++) {
        var p = products[i];
        if (String(p.id) === String(id) || String(p.slug || '') === String(id)) {
          var full = productZoomPhoto(p, size);
          if (full) return full;
          break;
        }
      }
    }
    return key && window.vigImage ? window.vigImage(key, size) : '';
  }
  var shapeAssort = { heart: [], star: [] };
  function foldShapeAssort(list) {
    shapeAssort.heart = [];
    shapeAssort.star = [];
    window.vigShapeAssort = shapeAssort;
    if (q.trim() || category !== 'Круги, звёзды и сердца') return list;
    var groups = { heart: [], star: [] };
    var rest = [];
    list.forEach(function (p) {
      var kind = shapeAssortKind(p);
      if (kind) groups[kind].push(p);
      else rest.push(p);
    });
    var head = [];
    ['heart', 'star'].forEach(function (kind) {
      var items = groups[kind];
      if (items.length < 2) {
        rest = items.concat(rest);
        return;
      }
      items.sort(function (a, b) {
        return assortColorName(kind, a).localeCompare(assortColorName(kind, b), 'ru');
      });
      shapeAssort[kind] = items;
      head.push({ assort: kind, items: items, price: 300 });
    });
    if (sortMode === 'price-asc' || sortMode === 'price-desc') {
      var dir = sortMode === 'price-asc' ? 1 : -1;
      return head.concat(rest).sort(function (a, b) {
        var pa = a.assort ? a.price : (Number(a.price) || 0);
        var pb = b.assort ? b.price : (Number(b.price) || 0);
        if (pa !== pb) return (pa - pb) * dir;
        return 0;
      });
    }
    return head.concat(rest);
  }
  function assortCardHtml(card, i) {
    var kind = card.assort;
    var items = card.items || [];
    var title = kind === 'heart' ? 'Сердца' : 'Звёзды';
    var picks = [];
    if (items.length <= 4) picks = items.slice();
    else {
      [0, Math.floor(items.length / 3), Math.floor(items.length * 2 / 3), items.length - 1].forEach(function (idx) {
        if (picks.indexOf(items[idx]) < 0) picks.push(items[idx]);
      });
    }
    var mosaic = picks.map(function (p, n) {
      var src = productPhoto(p, 400);
      var zoom = productZoomPhoto(p, 1400);
      return src
        ? '<img src="' + src + '" data-zoom="' + esc(zoom) + '" alt="" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async" width="400" height="400" onload="this.classList.add(\'is-ready\')"/>'
        : '';
    }).join('');
    var cat = 'Круги, звёзды и сердца';
    var cardInner = '<span class="catalog-card-image catalog-assort-mosaic">' + mosaic + '</span>' +
      '<span class="catalog-card-copy"><span class="catalog-card-meta"><small>' + esc(displayCategory(cat)) + '</small></span>' +
      '<strong>' + esc(title) + '</strong>' +
      '<small class="catalog-card-size">' + items.length + ' ' + (function (n) {
        var t = n % 100, d = n % 10;
        if (t >= 11 && t <= 14) return 'цветов';
        if (d === 1) return 'цвет';
        if (d >= 2 && d <= 4) return 'цвета';
        return 'цветов';
      })(items.length) + '</small>' +
      '<span class="catalog-card-price"><small>Цена за штуку</small><b>' + Number(card.price).toLocaleString('ru-RU') + ' ₽</b></span>' +
      '</span>';
    return '<div class="catalog-card-wrap"><div class="catalog-card color-' + (i % 5) + '">' + cardInner + '</div>' +
      '<div class="catalog-unit-step" data-unit-step data-assort="' + esc(kind) + '"></div></div>';
  }
  function renderCard(item, i) {
    return item && item.assort ? assortCardHtml(item, i) : cardHtml(item, i);
  }

  function cardHtml(p, i) {
    var key = (window.vigCatalogThumb ? window.vigCatalogThumb(p) : '') ||
      (window.vigGridPhoto ? window.vigGridPhoto(p) : '') ||
      p.thumb_photo ||
      (p.image_keys && p.image_keys[0]) ||
      (p.photos && p.photos[0]) ||
      p.main_photo ||
      '';
    var img = key
      ? '<img src="' + window.vigImage(key, 640) + '" data-key="' + esc(key) + '"' + (isUnitProduct(p) ? ' data-zoom="' + esc(productZoomPhoto(p, 1400)) + '"' : '') + ' alt="' + esc(p.title) + '" loading="' + (i < 4 ? 'eager' : 'lazy') + '" decoding="async"' + (i === 0 ? ' fetchpriority="high"' : '') + ' width="640" height="640" onload="this.classList.add(\'is-ready\')"/>'
      : '';
    var optsEarly = p.client_options || {};
    var from = (p.tags || []).indexOf('Цена от') >= 0 ? 'от ' : '';
    var catLabel = String(p.category || '').trim();
    var unitShelf = ['Шары с конфетти', 'Шары хром', 'Шары Super Agate', 'Шары Браш', 'Дабл стафф', 'Шары Bubble', 'Парящие шары', 'Светящиеся шары', 'Латексные шары', 'Шары с рисунком', 'Фольгированные фигуры', 'Ходячие фигуры', 'Круги, звёзды и сердца', 'Фольгированные цифры', 'Именные шары']
      .filter(function (name) { return catLabel === name || (p.tags || []).indexOf(name) >= 0; })[0];
    var isArchCard = catLabel === 'Арка из шаров' || (p.tags || []).indexOf('Арка из шаров') >= 0 || (p.tags || []).indexOf('Цена за метр') >= 0;
    var priceNote = isArchCard
      ? 'Цена за метр'
      : ((catLabel === 'Шары поштучно' || unitShelf || (p.tags || []).indexOf('Шары поштучно') >= 0) ? 'Цена за штуку' : 'Цена за композицию');
    if (optsEarly.price_caption) priceNote = String(optsEarly.price_caption);
    else if (optsEarly.surprise_money || optsEarly.surprise_bills) priceNote = 'Купюры отдельно';
    var cat = unitShelf || catLabel;
    var requestBadge = p.available_on_request ? '<em class="product-request-badge">Под заказ</em>' : '';
    /* Advance badge only when category is missing — avoid noisy repeat on every card */
    var advanceBadge = (!requestBadge && p.needs_advance_order && !cat)
      ? '<em class="product-advance-badge">Заказ за 1–2 дня</em>'
      : '';
    var badge = requestBadge || advanceBadge;
    /* Don't echo «кому» / active filter on every card — duplicates the pick strip */
    var whoCats = READY_MAIN || ['Для девочки', 'Для мальчика', 'Для неё', 'Для него'];
    var hideMetaCat = !cat
      || cat === category
      || whoCats.indexOf(cat) >= 0
      || cat === 'Для мамы'
      || cat === 'Универсальные';
    var metaCatHtml = hideMetaCat
      ? ''
      : (categoryMark(cat) + esc(displayCategory(cat)));
    var metaRow = (metaCatHtml || badge)
      ? '<span class="catalog-card-meta">' + (metaCatHtml ? '<small>' + metaCatHtml + '</small>' : '') + badge + '</span>'
      : '';
    var isPiece = priceNote === 'Цена за штуку';
    var perMeter = (p.tags || []).indexOf('Цена за метр') >= 0;
    function unitFillKind(product) {
      var t = [product.title, product.short_description, product.composition].join(' ')
        .toLowerCase().replace(/ё/g, 'е');
      if (/стеклян/.test(t) && /конфетти/.test(t)) return 'glassconf';
      if (/стеклян/.test(t)) return 'glass';
      if (/пенопласт|крупин/.test(t)) return 'foam';
      if (/дроблен/.test(t)) return 'crush';
      if (/конфетти/.test(t)) return 'confetti';
      if (/перь/.test(t)) return 'feathers';
      if (/шарик/.test(t)) return 'balls';
      return '';
    }
    var opts = p.client_options || {};
    var isDigitCard = unitShelf === 'Фольгированные цифры' || opts.unit_type === 'digit';
    var printedDigit = isDigitCard && (
      !!String(opts.unit_holiday || '').trim()
      || /^цифра\s/i.test(String(p.title || '').trim())
    );
    var digitPick = isDigitCard && !printedDigit && p.has_digit_choice !== false;
    var bubbleCard = opts.unit_type === 'bubble' || catLabel === 'Шары Bubble' || (p.tags || []).indexOf('Шары Bubble') >= 0;
    var namedCard = opts.unit_type === 'named' || catLabel === 'Именные шары' || (p.tags || []).indexOf('Именные шары') >= 0;
    var letterInk = opts.letter_ink === 'dark' ? 'dark' : 'light';
    var thumb = key && window.vigImage ? window.vigImage(key, 160) : '';
    var photo = namedCard && key && window.vigImage ? window.vigImage(key, 640) : '';
    var cardInner = '<span class="catalog-card-image">' + img + '</span>' +
      '<span class="catalog-card-copy">' + metaRow +
      '<strong>' + esc(p.title) + '</strong>' +
      (function () {
        var sizeOpts = p.client_options || {};
        var size = String(sizeOpts.balloon_size || '').trim();
        return size ? '<small class="catalog-card-size">' + esc(size) + '</small>' : '';
      })() +
      '<span class="catalog-card-price"><small>' + priceNote + '</small><b>' + from + Number(p.price).toLocaleString('ru-RU') + ' ₽</b></span>' +
      '</span>';
    var orderPage = String((p.client_options || {}).order_page || '');
    if (!/^[a-z0-9-]+\.html$/.test(orderPage)) orderPage = '';
    var cardHref = orderPage || ('product.html?slug=' + encodeURIComponent(p.slug || p.id));
    var heroAttr = '';
    if (!isPiece && cardHref.indexOf('product.html') === 0 && window.vigHeroSrc) {
      var heroSrc = window.vigHeroSrc(p);
      if (heroSrc) heroAttr = ' data-hero="' + esc(heroSrc) + '"';
    }
    var card = isPiece
      ? '<div class="catalog-card color-' + (i % 5) + '">' + cardInner + '</div>'
      : '<a class="catalog-card color-' + (i % 5) + '" href="' + esc(cardHref) + '"' + heroAttr + ' aria-label="Подробнее: ' + esc(p.title) + '">' + cardInner + '</a>';
    if (!isPiece) return card;
    return '<div class="catalog-card-wrap">' + card +
      '<div class="catalog-unit-step" data-unit-step data-id="' + esc(p.id) + '" data-slug="' + esc(p.slug || p.id) + '" data-title="' + esc(p.title) + '" data-sku="' + esc(p.sku || p.article || '') + '" data-price="' + (Number(p.price) || 0) + '" data-meter="' + (perMeter ? '1' : '0') + '" data-digit="' + (digitPick ? '1' : '0') + '" data-bubble="' + (bubbleCard ? '1' : '0') + '" data-named="' + (namedCard ? '1' : '0') + '" data-ink="' + esc(namedCard ? letterInk : '') + '" data-photo="' + esc(photo) + '" data-fill="' + esc(bubbleCard ? unitFillKind(p) : '') + '" data-thumb="' + esc(thumb) + '"></div></div>';
  }

  function requestSummary() {
    var parts = [];
    if (priceIdx !== 0) parts.push('бюджет — ' + PRICES[priceIdx].label);
    if (category !== 'Все товары') parts.push('категория — ' + displayCategory(category));
    if (filter) parts.push('повод — ' + filter);
    if (character) parts.push('персонаж — ' + character);
    if (age) parts.push('возраст — ' + age);
    if (shape) {
      var shapeRow = NAMED_SHAPES.filter(function (row) { return row[0] === shape; })[0];
      if (shapeRow) parts.push('форма — ' + shapeRow[1] + ', ' + shapeRow[2]);
    }
    if (q.trim()) parts.push('поиск — «' + q.trim() + '»');
    return parts;
  }

  function syncControls() {
    if (searchInput && searchInput.value !== q) searchInput.value = q;
    if (priceSelect) {
      priceSelect.value = String(priceIdx);
      priceSelect.classList.toggle('has-value', priceIdx !== 0);
    }
    if (ageSelect) {
      var ages = collectAges();
      var hasAges = ages.length > 0;
      var hideAge = !loading && !loadError && !hasAges;
      ageSelect.innerHTML = '<option value="">Любой возраст</option>' + ages.map(function (a) {
        return '<option value="' + esc(a) + '">' + esc(a) + '</option>';
      }).join('');
      if (hideAge) age = '';
      ageSelect.value = age;
      ageSelect.hidden = hideAge;
      ageSelect.disabled = hideAge;
      ageSelect.classList.toggle('has-value', !!age);
      if (controlsEl) controlsEl.classList.toggle('no-age-filter', hideAge);
    }
    if (controlsEl && !isMobileFilters()) controlsEl.classList.toggle('mobile-filters-open', filtersOpen);
    syncFilterToggle();
  }

  var SECTION_UI = [
    { id: 'ready', label: 'Готовые', off: 'icons/sections/section-ready-off.webp', on: 'icons/sections/section-ready-on.webp' },
    { id: 'characters', label: 'Персонажи', off: 'icons/sections/section-heroes-off.webp', on: 'icons/sections/section-heroes-on.webp' },
    { id: 'unit', label: 'Шары', off: 'icons/sections/section-balloons-off.webp', on: 'icons/sections/section-balloons-on.webp' },
    { id: 'holidays', label: 'Праздники', off: 'icons/sections/section-holidays-off.webp', on: 'icons/sections/section-holidays-on.webp' }
  ];
  var READY_WHO = AUDIENCE;
  var READY_MAIN = ['Для девочки', 'Для мальчика', 'Для неё', 'Для него'];
  var READY_MORE = ['На выписку', '1 годик', 'Юбилей', 'Для мамы', 'Геймерам', 'Свадьба и девичник', 'Крещение'];
  var READY_WHAT = ['Фигуры из шаров', 'Букеты', 'Коробка-сюрприз', 'Фотозона', 'Гендер-пати', 'Арки', 'Шар-сюрприз', 'Из роз'];
  var AGE_PICKS = [
    ['Малыши', 'Для малышей', '1–3'],
    ['Дети', 'Для детей', '4–11'],
    ['Подростки', 'Для подростков', '12–17']
  ];
  var ROSE_KINDS = ['Мишки из роз', 'Мыльные розы'];
  var BOUQUET_ICONS = {
    'Букет из шаров': 'icons/comp-bouquet.webp?v=20261217-bqt-p',
    'Цветы из шаров': 'icons/comp-tulip.webp?v=20261217-tulip3p',
    'Букет с мишками': 'icons/comp-teddy.webp?v=20261217-teddy-p',
    'Букет с бабочками': 'icons/comp-butterfly.webp?v=20261217-btf-p',
    'Букет из мыльных роз': 'icons/comp-rose.webp?v=20261217-rose2p',
    'Крафтовый букет': 'icons/comp-bouquet.webp?v=20261217-bqt-p'
  };
  function categoryMark(name) {
    var src = BOUQUET_ICONS[name] || '';
    if (!src) return '';
    return '<img class="cat-ico" src="' + src + '" alt="" width="20" height="20"/>';
  }
  var READY_PHOTOS = {
    'Фигуры из шаров': 'images/ready/what-figures.webp?v=20261218-clay1',
    'Букеты': 'images/ready/what-bouquet.webp?v=20261218-clay1',
    'Коробка-сюрприз': 'images/ready/what-box.webp?v=20261218-clay1',
    'Фотозона': 'images/ready/what-photozone.webp?v=20261218-clay1',
    'Гендер-пати': 'images/idea-gender.webp?v=20261218-clay1',
    'Арки': 'images/ready/what-arch.webp?v=20261218-clay1',
    'Шар-сюрприз': 'images/ready/what-surprise.webp?v=20261218-clay1',
    'Из роз': 'images/ready/what-roses.webp?v=20261218-ready5d',
    'На выписку': 'images/idea-discharge.webp?v=20261218-clay1',
    'Юбилей': 'images/idea-jubilee.webp?v=20261218-clay1',
    '1 годик': 'images/idea-1year.webp?v=20261218-clay1'
  };
  var WHO_PICKS = [
    ['Для неё', 'Для неё'],
    ['Для него', 'Для него'],
    ['Девочкам', 'Для девочки'],
    ['Мальчикам', 'Для мальчика'],
    ['Геймерам', 'Геймерам'],
    ['Выписка', 'На выписку'],
    ['Свадьба&Девичник', 'Свадьба и девичник'],
    ['1 годик', '1 годик']
  ];
  var UNIT_TYPES = [
    ['Латекс', 'icons/unit-pick-latex.webp?v=20261218-unit22', 'latex', 'Латексные шары'],
    ['С рисунком', 'icons/unit-pick-print.webp?v=20261218-unit22', 'who', 'Шары с рисунком'],
    ['Фольга', 'icons/unit-pick-foil.webp?v=20261218-unit22', 'who', 'Фольгированные фигуры'],
    ['Ходячие', 'icons/unit-pick-walker.webp?v=20261218-unit22', 'who', 'Ходячие фигуры'],
    ['Сердца/звёзды', 'icons/unit-pick-shapes.webp?v=20261218-unit22', 'who', 'Круги, звёзды и сердца'],
    ['Конфетти', 'icons/unit-pick-confetti.webp?v=20261218-unit22', '', 'Шары с конфетти'],
    ['Хром', 'icons/unit-pick-chrome.webp?v=20261218-unit22', '', 'Шары хром'],
    ['Браш', 'icons/unit-pick-brush.webp?v=20261218-unit22', '', 'Шары Браш'],
    ['Дабл стафф', 'icons/unit-pick-double.webp?v=20261218-unit22', '', 'Дабл стафф'],
    ['Парящие', 'icons/unit-pick-float.webp?v=20261218-unit22', '', 'Парящие шары'],
    ['Светящиеся', 'icons/unit-pick-led.webp?v=20261228-led2', '', 'Светящиеся шары'],
    ['Super Agate', 'icons/unit-pick-agate.webp?v=20261218-unit22', '', 'Шары Super Agate'],
    ['Bubble', 'icons/unit-pick-bubble.webp?v=20261218-unit22', '', 'Шары Bubble'],
    ['Цифры', 'icons/unit-pick-digit.webp?v=20261218-unit22', '', 'Фольгированные цифры'],
    ['С надписью', 'icons/unit-pick-name.webp?v=20261218-unit22', '', 'Именные шары']
  ];
  var NAMED_SHAPES = [
    ['heart-77', 'Большое сердце', '77 см'],
    ['heart-45', 'Сердце', '45 см'],
    ['star-77', 'Большая звезда', '77 см'],
    ['star-45', 'Звезда', '45 см']
  ];
  function namedShapeKey(p) {
    var title = norm([p.title, p.short_description].join(' '));
    var heart = title.indexOf('сердц') >= 0;
    var star = title.indexOf('звезд') >= 0;
    if (heart === star) return '';
    var raw = String((p.client_options || {}).balloon_size || '');
    var found = raw.match(/(\d+)/);
    var cm = found ? found[1] : '';
    if (cm !== '45' && cm !== '77') return '';
    return (heart ? 'heart-' : 'star-') + cm;
  }
  var LATEX_TYPES = [
    ['Кристалл Ассорти', '', 'Кристалл Ассорти'],
    ['Металлик Ассорти', '', 'Металлик Ассорти'],
    ['Пастель MACARON Ассорти', '', 'Пастель MACARON Ассорти'],
    ['Пастель Ассорти', '', 'Пастель Ассорти'],
    ['Сердце Ассорти', '', 'Сердце Ассорти']
  ];
  var HOLIDAY_PHOTOS = [
    ['Новый год', 'images/holidays/holiday-newyear.webp?v=20260924c'],
    ['14 февраля', 'images/holidays/holiday-feb14.webp?v=20260924c'],
    ['23 февраля', 'images/holidays/holiday-feb23.webp?v=20260926'],
    ['8 марта', 'images/holidays/holiday-mar8.webp?v=20260926'],
    ['9 мая', 'images/holidays/holiday-may9.webp?v=20260924c'],
    ['Выпускной', 'images/holidays/holiday-grad.webp?v=20260924c'],
    ['1 сентября', 'images/holidays/holiday-sep1.webp?v=20260924c'],
    ['День учителя', 'images/holidays/holiday-teacher.webp?v=20260926'],
    ['Хэллоуин', 'images/holidays/holiday-halloween.webp?v=20260924c']
  ];
  /* Same 38 as homepage character-scroll — keep names in sync with index.html links */
  var HERO_PHOTOS = [
    ['Hello Kitty', 'images/characters/hero-hello-kitty.webp?v=20261215-perf'],
    ['My Little Pony', 'images/characters/hero-my-little-pony.webp?v=20261215-perf'],
    ['Микки Маус и Минни Маус', 'images/characters/hero-mickey-minnie.webp?v=20261215-perf'],
    ['Три кота', 'images/characters/hero-three-cats.webp?v=20261215-perf'],
    ['Герои в масках', 'images/characters/hero-pj-masks.webp?v=20261215-perf'],
    ['Brawl Stars', 'images/characters/hero-brawl-stars.webp?v=20261215-perf'],
    ['Roblox', 'images/characters/hero-roblox.webp?v=20261215-perf'],
    ['Бэтмен', 'images/characters/hero-batman.webp?v=20261215-perf'],
    ['Миньоны', 'images/characters/hero-minions.webp?v=20261215-perf'],
    ['Minecraft', 'images/characters/hero-minecraft.webp?v=20261215-perf'],
    ['Хагги Вагги', 'images/characters/hero-hagi-wagi.webp?v=20261215-perf'],
    ['Уэнсдей', 'images/characters/hero-wednesday.webp?v=20261215-perf'],
    ['Щенячий патруль', 'images/characters/hero-paw-patrol.webp?v=20261215-perf'],
    ['Человек-паук', 'images/characters/hero-spiderman.webp?v=20261215-perf'],
    ['Мстители', 'images/characters/hero-avengers.webp?v=20261215-perf'],
    ['Синий трактор', 'images/characters/hero-blue-tractor.webp?v=20261215-perf'],
    ['Куклы LOL', 'images/characters/hero-lol.webp?v=20261215-perf'],
    ['Трансформеры', 'images/characters/hero-transformers.webp?v=20261215-perf'],
    ['Леди Баг', 'images/characters/hero-ladybug.webp?v=20261215-perf'],
    ['Гарри Поттер', 'images/characters/hero-harry-potter.webp?v=20261215-perf'],
    ['Черепашки-ниндзя', 'images/characters/hero-tmnt.webp?v=20261215-perf'],
    ['Вспыш', 'images/characters/hero-blaze.webp?v=20261215-perf'],
    ['Холодное сердце', 'images/characters/hero-frozen.webp?v=20261215-perf'],
    ['Единорог', 'images/characters/hero-unicorn.webp?v=20261215-perf'],
    ['Фламинго', 'images/characters/hero-flamingo.webp?v=20261215-perf'],
    ['Among Us', 'images/characters/hero-among-us.webp?v=20261215-perf'],
    ['Спанч Боб', 'images/characters/hero-spongebob.webp?v=20261215-perf'],
    ['Буба', 'images/characters/hero-booba.webp?v=20261215-perf'],
    ['Сказочный патруль', 'images/characters/hero-fairy-patrol.webp?v=20261215-perf'],
    ['Свинка Пеппа', 'images/characters/hero-peppa.webp?v=20261215-perf', 'Пеппа'],
    ['Фиксики', 'images/characters/hero-fixies.webp?v=20261215-perf'],
    ['Соник', 'images/characters/hero-sonic.webp?v=20261215-perf'],
    ['Лабубу', 'images/characters/hero-labubu.webp?v=20261215-perf'],
    ['Русалочка', 'images/characters/hero-mermaid.webp?v=20261219-chars3'],
    ['Тачки', 'images/characters/hero-cars.webp?v=20261219-chars3'],
    ['Чебурашка', 'images/characters/hero-cheburashka.webp?v=20261219-chars3'],
    ['Маша и Медведь', 'images/characters/hero-masha-bear.webp?v=20261219-chars5'],
    ['Беззубик', 'images/characters/hero-toothless.webp?v=20261219-chars5']
  ];
  var sheetQuery = '';

  function pickLabel() {
    if (group === 'characters' && character) return character;
    if (filter) return filter;
    if (category !== 'Все товары') return displayCategory(category);
    return '';
  }

  function ensureSheet() {
    if (document.getElementById('catalog-pick-sheet')) return;
    var el = document.createElement('div');
    el.id = 'catalog-pick-sheet';
    el.className = 'pick-sheet';
    el.hidden = true;
    el.innerHTML =
      '<button type="button" class="pick-sheet-back" aria-label="Закрыть"></button>' +
      '<div class="pick-panel" role="dialog" aria-modal="true" aria-labelledby="catalog-pick-title">' +
      '<div class="pick-handle"></div>' +
      '<div class="pick-panel-head"><div><h2 id="catalog-pick-title"></h2><p id="catalog-pick-lead"></p></div>' +
      '<button type="button" class="pick-close" aria-label="Закрыть">×</button></div>' +
      '<input class="pick-sheet-search" id="catalog-pick-search" type="search" placeholder="Найти" hidden/>' +
      '<div class="pick-sheet-body" id="catalog-pick-body"></div>' +
      '<div class="pick-foot"><button type="button" class="pick-reset" id="catalog-pick-back">Все</button>' +
      '<button type="button" class="pick-done" id="catalog-pick-done">Показать</button></div></div>';
    document.body.appendChild(el);
    el.querySelector('.pick-sheet-back').addEventListener('click', closePickSheet);
    el.querySelector('.pick-close').addEventListener('click', closePickSheet);
    el.querySelector('#catalog-pick-back').addEventListener('click', function () {
      if (unitStep === 'who' || unitStep === 'latex') {
        sheetDraft = '';
        applyPick();
        return;
      }
      if (unitStep) { unitStep = ''; paintPickSheet(); return; }
      sheetDraft = '';
      paintPickSheet();
    });
    el.querySelector('#catalog-pick-done').addEventListener('click', applyPick);
    el.querySelector('#catalog-pick-search').addEventListener('input', function (e) {
      sheetQuery = norm(e.target.value);
      paintPickSheet();
    });
  }

  function closePickSheet() {
    var el = document.getElementById('catalog-pick-sheet');
    if (!el || el.hidden) {
      document.body.style.overflow = '';
      return;
    }
    function finish() {
      el.hidden = true;
      el.classList.remove('is-leaving');
      el.removeAttribute('data-leaving');
      document.body.style.overflow = '';
    }
    if (window.vigCloseMotion) window.vigCloseMotion(el, finish);
    else finish();
  }

  function openPickSheet() {
    ensureSheet();
    unitStep = '';
    sheetQuery = '';
    sheetDraft = pickLabel();
    var search = document.getElementById('catalog-pick-search');
    if (search) search.value = '';
    paintPickSheet();
    var el = document.getElementById('catalog-pick-sheet');
    el.classList.remove('is-leaving');
    el.removeAttribute('data-leaving');
    el.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function readyPhotoButtons(list) {
    return '<div class="pick-heroes">' + list.map(function (row) {
      var on = sheetDraft === row[0];
      return '<button type="button" class="pick-hero' + (on ? ' is-on' : '') + '" data-pick="' + esc(row[0]) + '">' +
        '<span class="pick-hero-ring">' + (row[1] ? '<img class="is-contain" src="' + row[1] + '" alt=""/>' : '') + '</span><b>' + esc(row[2] || row[0]) + '</b></button>';
    }).join('') + '</div>';
  }

  function photoButtons(list, contain) {
    return '<div class="pick-heroes">' + list.map(function (row) {
      var on = sheetDraft === row[0] || sheetDraft === row[3];
      return '<button type="button" class="pick-hero' + (on ? ' is-on' : '') + '" data-pick="' + esc(row[0]) + '">' +
        '<span class="pick-hero-ring">' + (row[1] ? '<img class="' + (contain ? 'is-contain' : '') + '" src="' + row[1] + '" alt=""/>' : '') + '</span><b>' + esc(row[0]) + '</b></button>';
    }).join('') + '</div>';
  }

  function textButtons(list) {
    return '<div class="pick-choices">' + list.map(function (name) {
      var on = sheetDraft === name;
      return '<button type="button" class="' + (on ? 'is-on' : '') + '" data-pick="' + esc(name) + '">' + esc(name) + '</button>';
    }).join('') + '</div>';
  }

  function choicesWithProducts(list, grp) {
    return list.filter(function (name) {
      return products.some(function (p) { return inGroup(p, grp) && productHasLabel(p, name); });
    });
  }

  function paintPickSheet() {
    var el = document.getElementById('catalog-pick-sheet');
    if (!el) return;
    var title = 'Выбор';
    var lead = '';
    var html = '';
    var search = document.getElementById('catalog-pick-search');
    search.hidden = group !== 'characters' || !!unitStep;
    document.getElementById('catalog-pick-back').textContent = (unitStep === 'who' || unitStep === 'latex') ? 'Все шары' : (unitStep ? 'Назад' : 'Все');
    if (group === 'ready') {
      title = 'Кому и что';
      lead = '';
      var who = [
        ['Для девочки', 'images/who/who-girl.webp?v=20261218-clay1'],
        ['Для мальчика', 'images/who/who-boy.webp?v=20261218-clay1'],
        ['Для неё', 'images/who/who-her.webp?v=20261218-clay1'],
        ['Для него', 'images/who/who-him.webp?v=20261218-clay1']
      ];
      var occasions = READY_MORE.concat(['Гендер-пати']);
      var what = READY_WHAT.filter(function (name) { return name !== 'Гендер-пати'; }).map(function (name) {
        return [name, READY_PHOTOS[name] || '', ideaLabel(name)];
      });
      html = '<div class="pick-band pick-band-who"><p class="pick-kicker">Кому</p>' + photoButtons(who, false) + '</div>' +
        '<div class="pick-band pick-band-why"><p class="pick-kicker">Повод</p><div class="pick-more">' + occasions.map(function (name) {
          return '<button type="button" class="' + (sheetDraft === name ? 'is-on' : '') + '" data-pick="' + esc(name) + '">' + esc(name) + '</button>';
        }).join('') + '</div></div>' +
        '<div class="pick-band pick-band-what"><p class="pick-kicker">Что заказать</p>' + readyPhotoButtons(what) + '</div>';
    } else if (group === 'holidays') {
      title = 'Какой праздник?';
      lead = 'Дата или повод — одним нажатием.';
      var days = HOLIDAY_PHOTOS.filter(function (row) {
        return products.some(function (p) { return inGroup(p, 'holidays') && productHasLabel(p, row[0]); });
      });
      html = photoButtons(days.length ? days : HOLIDAY_PHOTOS, true);
    } else if (group === 'unit' && unitStep === 'latex') {
      title = 'Какое ассорти?';
      lead = '';
      html = '<div class="pick-choices">' + LATEX_TYPES.map(function (row) {
        var on = sheetDraft === row[0] || sheetDraft === row[2];
        return '<button type="button" class="' + (on ? 'is-on' : '') + '" data-pick="' + esc(row[0]) + '">' + esc(row[0]) + '</button>';
      }).join('') + '</div>';
    } else if (group === 'unit' && unitStep === 'who') {
      title = 'Кому шар?';
      lead = '';
      html = '<div class="pick-choices">' + WHO_PICKS.map(function (row) {
        var on = sheetDraft === row[1] || sheetDraft === row[0];
        return '<button type="button" class="' + (on ? 'is-on' : '') + '" data-pick="' + esc(row[1]) + '">' + esc(row[0]) + '</button>';
      }).join('') + '</div>';
    } else if (group === 'unit') {
      title = 'Какие шары?';
      lead = 'Выберите вид шара';
      html = photoButtons(UNIT_TYPES, false);
    } else if (group === 'characters') {
      title = 'Кого позовём?';
      lead = 'Все персонажи из каталога';
      var heroes = HERO_PHOTOS.filter(function (h) { return !sheetQuery || norm(h[0]).indexOf(sheetQuery) >= 0; });
      var known = {};
      HERO_PHOTOS.forEach(function (h) {
        known[norm(h[0])] = 1;
        if (h[2]) known[norm(h[2])] = 1;
        if (h[3]) known[norm(h[3])] = 1;
      });
      var extra = subcatList().filter(function (name) {
        return !known[norm(name)] && (!sheetQuery || norm(name).indexOf(sheetQuery) >= 0);
      });
      html = '<p class="pick-kicker">Персонажи</p>' + photoButtons(heroes, false);
      if (extra.length) {
        html += '<p class="pick-kicker">Ещё в ассортименте</p><div class="pick-more">' + extra.map(function (name) {
          return '<button type="button" class="' + (sheetDraft === name ? 'is-on' : '') + '" data-pick="' + esc(name) + '">' + esc(name) + '</button>';
        }).join('') + '</div>';
      }
    }
    document.getElementById('catalog-pick-title').textContent = title;
    var leadEl = document.getElementById('catalog-pick-lead');
    leadEl.textContent = lead;
    leadEl.hidden = !lead;
    var done = document.getElementById('catalog-pick-done');
    if (done) done.hidden = group === 'ready';
    var body = document.getElementById('catalog-pick-body');
    body.innerHTML = html;
    body.querySelectorAll('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-pick');
        if (group === 'ready') {
          sheetDraft = sheetDraft === name ? '' : name;
          applyPick();
          return;
        }
        sheetDraft = name;
        paintPickSheet();
      });
    });
    scheduleCenterActiveRails(body);
  }

  function applyPick() {
    if (group === 'unit' && !unitStep) {
      var type = UNIT_TYPES.filter(function (row) { return row[0] === sheetDraft; })[0];
      if (type && type[2]) {
        category = type[3];
        character = '';
        filter = '';
        unitStep = type[2];
        sheetDraft = '';
        paintPickSheet();
        render();
        return;
      }
    }
    if (group === 'characters') {
      character = sheetDraft;
      category = 'Все товары';
      filter = '';
    } else if (group === 'unit' && unitStep === 'latex') {
      var latex = LATEX_TYPES.filter(function (row) { return row[0] === sheetDraft; })[0];
      category = latex ? latex[2] : category;
      character = '';
      filter = '';
    } else if (group === 'unit' && unitStep === 'who') {
      filter = sheetDraft;
      character = '';
    } else if (group === 'unit') {
      var plain = UNIT_TYPES.filter(function (row) { return row[0] === sheetDraft; })[0];
      category = plain ? plain[3] : (sheetDraft || 'Все товары');
      character = '';
      filter = '';
    } else {
      category = sheetDraft || 'Все товары';
      character = '';
      filter = '';
    }
    unitStep = '';
    closePickSheet();
    render({ scroll: group === 'ready' ? readyScrollTarget(category) : false });
  }

  function renderCapsule() {
    var old = document.getElementById('catalog-pick-capsule');
    var label = pickLabel();
    if (group === 'all' || group === 'ready' || group === 'characters' || group === 'unit' || group === 'holidays' || !label) {
      if (old) old.remove();
      return;
    }
    if (!old) {
      old = document.createElement('button');
      old.id = 'catalog-pick-capsule';
      old.type = 'button';
      old.className = 'pick-capsule';
      var chrome = groupNav && groupNav.closest
        ? groupNav.closest('.catalog-sticky-chrome')
        : null;
      if (chrome) chrome.after(old);
      else if (groupNav) groupNav.after(old);
      old.addEventListener('click', openPickSheet);
    }
    old.innerHTML = '<span><strong>' + esc(label) + '</strong><small>Изменить</small></span>';
  }

  function renderGroupNav() {
    if (!groupNav) return;
    groupNav.classList.add('catalog-sections');
    groupNav.classList.toggle('is-picked', group !== 'all');
    groupNav.innerHTML = SECTION_UI.map(function (g) {
      var on = group === g.id;
      return '<button type="button" class="' + (on ? 'is-on' : '') + '" data-group="' + g.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + g.label + '</button>';
    }).join('');
    groupNav.querySelectorAll('[data-group]').forEach(function (b) {
      b.addEventListener('click', function () {
        var next = b.getAttribute('data-group');
        if (next !== group) {
          group = next;
          category = 'Все товары';
          character = '';
          filter = '';
          age = '';
          closeReadySheet();
          unitStep = '';
          sheetQuery = '';
          showAllReady = false;
          showAllHeroes = false;
        }
        render();
        closePickSheet();
      });
    });
    scheduleCenterActiveRails(groupNav);
  }

  function renderSubNav() {
    var detailNav = document.querySelector('.catalog-detail-categories');
    if (detailNav) detailNav.remove();
    if (!subNav) return;
    subNav.hidden = true;
    subNav.style.display = 'none';
    subNav.innerHTML = '';
    renderBoard();
    renderCapsule();
  }

  function ideaLabel(name) {
    if (name === 'Шар-сюрприз') return 'Сюрприз';
    if (name === 'Букеты') return 'Букеты';
    if (name === 'Букет из шаров' || name === 'Крафтовый букет') return 'Из шаров';
    if (name === 'Букет с мишками') return 'С мишками';
    if (name === 'Букет с бабочками') return 'С бабочками';
    if (name === 'Букет из мыльных роз') return 'Из мыльных роз';
    if (name === 'Из роз') return 'Из роз';
    return String(name || '').replace(' из шаров', '').replace('-сюрприз', '');
  }

  function categoryRows(names, idea) {
    var first = {};
    products.forEach(function (p) {
      if (!p.category || first[p.category]) return;
      var cat = String(p.category);
      var match = idea ? (AUDIENCE.indexOf(cat) < 0 && inGroup(p, 'ideas')) : (AUDIENCE.indexOf(cat) >= 0 && inGroup(p, 'ready'));
      if (match) first[cat] = p;
    });
    var order = names.filter(function (name) { return first[name]; });
    if (idea) {
      Object.keys(first).forEach(function (name) {
        if (order.indexOf(name) < 0) order.push(name);
      });
      order.sort(function (a, b) {
        var ia = names.indexOf(a), ib = names.indexOf(b);
        if (ia >= 0 && ib >= 0) return ia - ib;
        if (ia >= 0) return -1;
        if (ib >= 0) return 1;
        return a.localeCompare(b, 'ru');
      });
    }
    return order.map(function (name) { return { name: name, product: first[name] }; });
  }

  function circleRow(items) {
    return '<div class="catalog-idea-grid catalog-rail">' + items.map(function (item) {
      var src = READY_PHOTOS[item.name] || '';
      if (!src && item.product) {
        var key = (window.vigCatalogThumb ? window.vigCatalogThumb(item.product) : '') ||
          (window.vigGridPhoto ? window.vigGridPhoto(item.product) : (window.vigProductThumb ? window.vigProductThumb(item.product) : ''));
        src = key && window.vigImage ? window.vigImage(key, 200) : '';
      }
      var on = category === item.name;
      return '<button type="button" class="pick-hero' + (on ? ' is-on' : '') + '" data-idea="' + esc(item.name) + '">' +
        '<span class="pick-hero-ring">' + (src ? '<img src="' + src + '" alt=""/>' : '') + '</span><b>' + esc(ideaLabel(item.name)) + '</b></button>';
    }).join('') + '</div>';
  }

  function readyWhatItems() {
    var first = {};
    products.forEach(function (p) {
      if (p.category && !first[p.category]) first[p.category] = p;
    });
    return READY_WHAT.map(function (name) { return { name: name, product: first[name] || null }; });
  }

  function whoChip(name, extra) {
    return '<button type="button" class="' + extra + (category === name ? ' is-on' : '') + '" data-idea="' + esc(name) + '">' + esc(name) + '</button>';
  }

  function readyBands() {
    var who = [
      ['Для девочки', 'images/who/who-girl.webp?v=20261218-clay1'],
      ['Для мальчика', 'images/who/who-boy.webp?v=20261218-clay1'],
      ['Для неё', 'images/who/who-her.webp?v=20261218-clay1'],
      ['Для него', 'images/who/who-him.webp?v=20261218-clay1']
    ];
    var occasions = READY_MORE.concat(['Гендер-пати']);
    var what = READY_WHAT.filter(function (name) { return name !== 'Гендер-пати'; });
    function hero(name, src, label) {
      var bouquetOn = name === 'Букеты' && (category === 'Букеты' || BOUQUET_KINDS.indexOf(category) >= 0 || category === 'Крафтовый букет');
      var roseOn = name === 'Из роз' && (category === 'Из роз' || ROSE_KINDS.indexOf(category) >= 0);
      var on = (bouquetOn || roseOn || category === name) ? ' is-on' : '';
      return '<button type="button" class="pick-hero' + on + '" data-idea="' + esc(name) + '">' +
        '<span class="pick-hero-ring">' + (src ? '<img class="is-contain" src="' + src + '" alt=""/>' : '') + '</span><b>' + esc(label) + '</b></button>';
    }
    var bouquetOpen = category === 'Букеты' || BOUQUET_KINDS.indexOf(category) >= 0 || category === 'Крафтовый букет';
    var bouquetChips = bouquetOpen
      ? '<div class="pick-band pick-band-why"><p class="pick-kicker">Какие</p><div class="pick-more">' +
        BOUQUET_KINDS.map(function (name) {
          return '<button type="button" class="pick-kind' + (category === name ? ' is-on' : '') + '" data-idea="' + esc(name) + '">' +
            categoryMark(name) + esc(ideaLabel(name)) + '</button>';
        }).join('') + '</div></div>'
      : '';
    var ageOpen = category === 'Для девочки' || category === 'Для мальчика';
    var ageChips = ageOpen
      ? '<div class="pick-band pick-band-why"><p class="pick-kicker">Возраст</p><div class="pick-more">' +
        AGE_PICKS.map(function (row) {
          return '<button type="button" class="pick-age' + (age === row[1] ? ' is-on' : '') + '" data-age-pick="' + esc(row[1]) + '"><span>' + esc(row[0]) + '</span><small>' + esc(row[2]) + '</small></button>';
        }).join('') + '</div></div>'
      : '';
    var roseOpen = category === 'Из роз' || ROSE_KINDS.indexOf(category) >= 0;
    var roseChips = roseOpen
      ? '<div class="pick-band pick-band-why"><p class="pick-kicker">Какие</p><div class="pick-more">' +
        ROSE_KINDS.map(function (name) {
          return '<button type="button" class="' + (category === name ? 'is-on' : '') + '" data-idea="' + esc(name) + '">' + esc(name) + '</button>';
        }).join('') + '</div></div>'
      : '';
    return '<div class="pick-band pick-band-who"><p class="pick-kicker">Кому</p><div class="pick-heroes">' +
      who.map(function (row) { return hero(row[0], row[1], row[0]); }).join('') + '</div></div>' +
      '<div class="pick-band pick-band-why"><p class="pick-kicker">Повод</p><div class="pick-more">' +
      occasions.map(function (name) {
        return '<button type="button" class="' + (category === name ? 'is-on' : '') + '" data-idea="' + esc(name) + '">' + esc(name) + '</button>';
      }).join('') + '</div></div>' +
      '<div class="pick-band pick-band-what"><p class="pick-kicker">Что заказать</p><div class="pick-heroes">' +
      what.map(function (name) { return hero(name, READY_PHOTOS[name] || '', ideaLabel(name)); }).join('') + '</div></div>' +
      bouquetChips +
      roseChips +
      ageChips +
      shelfWhoBand(category);
  }

  function closeReadySheet() {
    if (!readySheet) {
      if (!filterSheet) document.body.style.overflow = '';
      return;
    }
    var sheet = readySheet;
    readySheet = null;
    function finish() {
      sheet.remove();
      if (!filterSheet) document.body.style.overflow = '';
    }
    if (window.vigCloseMotion) window.vigCloseMotion(sheet, finish);
    else finish();
  }

  function paintReadySheet() {
    if (!readySheet) return;
    var body = readySheet.querySelector('.catalog-filter-sheet-body');
    body.innerHTML = readyBands();
    body.querySelectorAll('[data-idea]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-idea');
        var next = category === name ? 'Все товары' : name;
        if (next !== 'Для девочки' && next !== 'Для мальчика') {
          if (AGE_PICKS.some(function (row) { return row[1] === age; })) age = '';
        }
        category = next;
        character = '';
        filter = '';
        showAllReady = false;
        render({ resultsOnly: true });
        paintReadySheet();
      });
    });
    body.querySelectorAll('[data-age-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var value = b.getAttribute('data-age-pick');
        age = age === value ? '' : value;
        render({ resultsOnly: true });
        paintReadySheet();
      });
    });
    body.querySelectorAll('[data-shelf-who]').forEach(function (b) {
      b.addEventListener('click', function () {
        var value = b.getAttribute('data-shelf-who');
        filter = filter === value ? '' : value;
        render({ resultsOnly: true });
        paintReadySheet();
      });
    });
    scheduleCenterActiveRails(body);
  }

  function openReadySheet() {
    if (readySheet) return;
    closeFilterSheet({ instant: true });
    readySheet = document.createElement('div');
    readySheet.className = 'catalog-filter-sheet catalog-ready-sheet';
    readySheet.setAttribute('role', 'presentation');
    readySheet.innerHTML =
      '<button type="button" class="catalog-filter-sheet-backdrop" aria-label="Закрыть подбор"></button>' +
      '<section class="catalog-filter-sheet-panel" role="dialog" aria-modal="true" aria-labelledby="catalog-ready-title">' +
      '<div class="catalog-filter-sheet-handle" aria-hidden="true"></div>' +
      '<header class="catalog-filter-sheet-head"><div><h2 id="catalog-ready-title">Каталог</h2></div>' +
      '<button type="button" class="catalog-filter-sheet-close" aria-label="Закрыть">×</button></header>' +
      '<div class="catalog-filter-sheet-body"></div>' +
      '<footer class="catalog-filter-sheet-foot">' +
      '<button type="button" class="catalog-filter-sheet-reset" data-ready-reset>Сбросить</button>' +
      '<button type="button" class="catalog-filter-sheet-done" data-ready-done>Показать</button>' +
      '</footer></section>';
    var readyPanel = readySheet.querySelector('.catalog-filter-sheet-panel');
    if (readyPanel) {
      readyPanel.style.setProperty('padding', '12px 16px 32px', 'important');
      readyPanel.style.setProperty('overflow', 'visible', 'important');
    }
    var readyFoot = readySheet.querySelector('.catalog-filter-sheet-foot');
    if (readyFoot) {
      readyFoot.style.setProperty('padding', '12px 0 8px', 'important');
      readyFoot.style.setProperty('margin-top', '8px', 'important');
    }
    document.body.appendChild(readySheet);
    document.body.style.overflow = 'hidden';
    paintReadySheet();
    readySheet.querySelector('.catalog-filter-sheet-backdrop').addEventListener('click', closeReadySheet);
    readySheet.querySelector('.catalog-filter-sheet-close').addEventListener('click', closeReadySheet);
    readySheet.querySelector('[data-ready-done]').addEventListener('click', closeReadySheet);
    readySheet.querySelector('[data-ready-reset]').addEventListener('click', function () {
      category = 'Все товары';
      age = '';
      filter = '';
      render({ resultsOnly: true });
      paintReadySheet();
    });
  }

  function circleOn(selected, row) {
    if (!selected) return false;
    if (selected === row[0]) return true;
    if (row[2] && selected === row[2]) return true;
    if (row[3] && selected === row[3]) return true;
    return false;
  }

  function staticCircles(rows, selected, contain) {
    return '<div class="catalog-idea-grid">' + rows.map(function (row) {
      var on = circleOn(selected, row);
      return '<button type="button" class="pick-hero' + (on ? ' is-on' : '') + '" data-pick="' + esc(row[0]) + '">' +
        '<span class="pick-hero-ring">' + (row[1] ? '<img class="' + (contain ? 'is-contain' : '') + '" src="' + row[1] + '" alt=""/>' : '') + '</span><b>' + esc(row[0]) + '</b></button>';
    }).join('') + '</div>';
  }

  function activeUnitType() {
    return UNIT_TYPES.filter(function (row) {
      if (category === row[3] || category === row[0]) return true;
      if (row[2] === 'latex') return LATEX_TYPES.some(function (latex) { return latex[2] === category; });
      return false;
    })[0];
  }

  function bandCircles(rows, selected, bandClass, kicker, contain) {
    var buttons = rows.map(function (row) {
      var on = circleOn(selected, row);
      return '<button type="button" class="pick-hero' + (on ? ' is-on' : '') + '" data-pick="' + esc(row[0]) + '">' +
        '<span class="pick-hero-ring">' + (row[1] ? '<img class="' + (contain ? 'is-contain' : '') + '" src="' + row[1] + '" alt=""/>' : '') + '</span><b>' + esc(row[0]) + '</b></button>';
    }).join('');
    return '<div class="pick-band ' + bandClass + '">' +
      (kicker ? '<p class="pick-kicker">' + kicker + '</p>' : '') +
      '<div class="pick-heroes">' + buttons + '</div></div>';
  }

  function boardHtml() {
    if (group === 'ready') return readyBands();
    if (group === 'holidays') {
      return bandCircles(HOLIDAY_PHOTOS, category, 'pick-band-why', 'Праздник');
    }
    if (group === 'characters') {
      var heroes = HERO_PHOTOS.filter(function (h) {
        if (!sheetQuery) return true;
        var q = norm(sheetQuery);
        return norm(h[0]).indexOf(q) >= 0 || (h[2] && norm(h[2]).indexOf(q) >= 0);
      });
      var known = {};
      HERO_PHOTOS.forEach(function (h) {
        known[norm(h[0])] = 1;
        if (h[2]) known[norm(h[2])] = 1;
        if (h[3]) known[norm(h[3])] = 1;
      });
      var extra = subcatList().filter(function (name) {
        return !known[norm(name)] && (!sheetQuery || norm(name).indexOf(sheetQuery) >= 0);
      });
      var heroOpen = showAllHeroes || extra.some(function (name) { return character === name; });
      var html = bandCircles(heroes, character, 'pick-band-who', 'Персонажи');
      if (extra.length && heroOpen) {
        html += '<div class="pick-band pick-band-why"><p class="pick-kicker">Ещё</p><div class="pick-more">' + extra.map(function (name) {
          return '<button type="button" class="' + (character === name ? 'is-on' : '') + '" data-hero="' + esc(name) + '">' + esc(name) + '</button>';
        }).join('') + '</div></div>';
      } else if (extra.length) {
        html += '<div class="catalog-load-more catalog-hero-more"><button type="button" data-more-heroes>Ещё персонажи <span>' + extra.length + '</span></button></div>';
      }
      return html;
    }
    if (group === 'unit') {
      var type = activeUnitType();
      var html = bandCircles(UNIT_TYPES, type ? type[0] : '', 'pick-band-what', 'Какие шары');
      if (type && type[2] === 'latex') {
        html += '<div class="pick-band pick-band-who"><p class="pick-kicker">Ассорти</p><div class="pick-more">' + LATEX_TYPES.map(function (row) {
          return '<button type="button" class="' + (category === row[2] ? 'is-on' : '') + '" data-pick="' + esc(row[0]) + '">' + esc(row[0]) + '</button>';
        }).join('') + '</div></div>';
      } else if (type && type[2] === 'who') {
        html += '<div class="pick-band pick-band-why"><p class="pick-kicker">Кому шар</p><div class="pick-more">' + WHO_PICKS.map(function (row) {
          return '<button type="button" class="' + (filter === row[1] ? 'is-on' : '') + '" data-who="' + esc(row[1]) + '">' + esc(row[0]) + '</button>';
        }).join('') + '</div></div>';
      } else if (type && type[3] === 'Именные шары') {
        html += '<div class="pick-band pick-band-why"><p class="pick-kicker">Форма</p><div class="pick-more">' + NAMED_SHAPES.map(function (row) {
          var on = shape === row[0];
          return '<button type="button" class="pick-age pick-shape' + (on ? ' is-on' : '') + '" data-shape="' + esc(row[0]) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span>' + esc(row[1]) + '</span><small>' + esc(row[2]) + '</small></button>';
        }).join('') + '</div></div>';
      }
      return html;
    }
    return '';
  }

  function syncCatalogStickyPad() {
    var root = document.documentElement;
    if (!(window.matchMedia && window.matchMedia('(max-width:1020px)').matches)) {
      root.style.removeProperty('--catalog-sticky-top');
      root.style.removeProperty('--catalog-sticky-chrome-h');
      root.style.removeProperty('--catalog-controls-h');
      return;
    }
    var header = document.querySelector('.site-header');
    var chrome = document.querySelector('.catalog-sticky-chrome');
    /* Live bottom keeps search flush if the header height changes on scroll. */
    var stickyTop = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 76;
    var chromeH = chrome ? Math.round(chrome.getBoundingClientRect().height) : 120;
    root.style.setProperty('--catalog-sticky-top', stickyTop + 'px');
    root.style.setProperty('--catalog-sticky-chrome-h', chromeH + 'px');
    root.style.removeProperty('--catalog-controls-h');
  }

  function catalogScrollGap() {
    var gap = 12;
    var header = document.querySelector('.site-header');
    if (header) gap += header.getBoundingClientRect().height;
    if (window.matchMedia && window.matchMedia('(max-width:1020px)').matches) {
      syncCatalogStickyPad();
      var chrome = document.querySelector('.catalog-sticky-chrome');
      if (chrome) gap += chrome.getBoundingClientRect().height;
    }
    return gap;
  }

  function scrollElBelowHeader(el) {
    if (!el) return;
    var root = document.documentElement;
    var gap = catalogScrollGap();
    var top = el.getBoundingClientRect().top + window.pageYOffset - gap;
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, Math.max(0, top));
    root.style.scrollBehavior = prev;
  }

  function catalogEaseScroll(top, box) {
    top = Math.max(0, top);
    if (window.vigScrollTo) window.vigScrollTo(top, box ? { el: box } : null);
    else if (box) box.scrollTop = top;
    else window.scrollTo(0, top);
  }

  function scrollToResults() {
    if (!resultsSection) return;
    var gap = catalogScrollGap();
    var top = resultsSection.getBoundingClientRect().top + window.pageYOffset - gap;
    catalogEaseScroll(top);
  }

  function scrollToAgeBand() {
    var board = document.getElementById('catalog-idea-board');
    var pill = board && board.querySelector('[data-age-pick]');
    var target = pill && pill.closest('.pick-band');
    if (!target) return scrollToResults();
    var gap = catalogScrollGap();
    var top = target.getBoundingClientRect().top + window.pageYOffset - gap;
    catalogEaseScroll(top);
  }

  /* Букеты / из роз: к полоске «Какие», не к сетке. */
  function scrollToBouquetBand() {
    var board = document.getElementById('catalog-idea-board');
    var target = null;
    if (board) {
      board.querySelectorAll('.pick-band').forEach(function (band) {
        if (target) return;
        var kicker = band.querySelector('.pick-kicker');
        if (kicker && kicker.textContent.trim() === 'Какие') target = band;
      });
    }
    if (!target) return scrollToResults();
    var gap = catalogScrollGap();
    var top = target.getBoundingClientRect().top + window.pageYOffset - gap;
    catalogEaseScroll(top);
  }

  function readyScrollTarget(next) {
    if (!next || next === 'Все товары') return false;
    if (next === 'Для девочки' || next === 'Для мальчика') return 'age';
    if (next === 'Букеты' || next === 'Из роз') return 'bouquet';
    return 'shelf';
  }

  function scrollToReadyShelf() {
    var who = document.querySelector('#catalog-idea-board [data-shelf-who]');
    var whoBand = who && who.closest('.pick-band');
    var heading = document.querySelector('.catalog-results-heading');
    var target = whoBand || heading;
    if (!target) return;
    var gap = catalogScrollGap();
    var top = target.getBoundingClientRect().top + window.pageYOffset - gap;
    catalogEaseScroll(top);
  }

  function scrollToUnitExtra() {
    var board = document.getElementById('catalog-idea-board');
    if (!board) return scrollToResults();
    var bands = board.querySelectorAll('.pick-band');
    var target = bands.length > 1 ? bands[bands.length - 1] : null;
    if (!target) return scrollToResults();
    if (board.scrollHeight > board.clientHeight + 8) {
      var topIn = target.getBoundingClientRect().top - board.getBoundingClientRect().top + board.scrollTop;
      catalogEaseScroll(Math.max(0, topIn - 8), board);
      return;
    }
    var gap = catalogScrollGap();
    var top = target.getBoundingClientRect().top + window.pageYOffset - gap;
    catalogEaseScroll(top);
  }

  function centerRailItem(rail, item) {
    if (!rail || !item || rail.scrollWidth <= rail.clientWidth + 2) return;
    var railRect = rail.getBoundingClientRect();
    var itemRect = item.getBoundingClientRect();
    var delta = (itemRect.left + itemRect.width / 2) - (railRect.left + railRect.width / 2);
    var max = Math.max(0, rail.scrollWidth - rail.clientWidth);
    rail.scrollLeft = Math.max(0, Math.min(max, rail.scrollLeft + delta));
  }

  /* Any horizontal chip/circle strip: put the active button in the middle. */
  function centerActiveRails(root) {
    if (!root) return;
    var rails = [];
    if (root.matches && root.matches('.pick-heroes, .pick-more, .catalog-rail, .catalog-group-nav')) {
      rails.push(root);
    }
    root.querySelectorAll('.pick-heroes, .pick-more, .catalog-rail, .catalog-group-nav').forEach(function (rail) {
      rails.push(rail);
    });
    rails.forEach(function (rail) {
      var on = rail.querySelector('.is-on');
      if (on) centerRailItem(rail, on);
    });
  }

  function scheduleCenterActiveRails(root) {
    if (!root) return;
    requestAnimationFrame(function () {
      centerActiveRails(root);
      requestAnimationFrame(function () { centerActiveRails(root); });
    });
  }

  function renderBoard() {
    var old = document.getElementById('catalog-idea-board');
    if (group === 'all' || q.trim()) {
      if (old) old.remove();
      return;
    }
    if (!old) {
      old = document.createElement('div');
      old.id = 'catalog-idea-board';
      old.className = 'catalog-idea-board';
      var chrome = groupNav && groupNav.closest
        ? groupNav.closest('.catalog-sticky-chrome')
        : null;
      if (chrome) chrome.after(old);
      else if (groupNav) groupNav.after(old);
    }
    /* Keep horizontal pick rails where the user left them (phone).
       Active chip overrides — centered after layout. */
    var railScroll = [];
    old.querySelectorAll('.pick-heroes, .pick-more, .catalog-rail').forEach(function (rail, idx) {
      railScroll.push({ idx: idx, left: rail.scrollLeft || 0 });
    });
    old.innerHTML = boardHtml();
    old.querySelectorAll('.pick-heroes, .pick-more, .catalog-rail').forEach(function (rail, idx) {
      if (rail.querySelector('.is-on')) return;
      var saved = railScroll.filter(function (row) { return row.idx === idx; })[0];
      if (saved && saved.left) rail.scrollLeft = saved.left;
    });
    scheduleCenterActiveRails(old);
    old.querySelectorAll('[data-open-ready]').forEach(function (b) {
      b.addEventListener('click', openReadySheet);
    });
    old.querySelectorAll('[data-clear-ready]').forEach(function (b) {
      b.addEventListener('click', function () {
        category = 'Все товары';
        render({ resultsOnly: true });
      });
    });
    old.querySelectorAll('[data-idea]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-idea');
        var next = category === name ? 'Все товары' : name;
        if (next !== 'Для девочки' && next !== 'Для мальчика') {
          if (AGE_PICKS.some(function (row) { return row[1] === age; })) age = '';
        }
        category = next;
        character = '';
        filter = '';
        showAllReady = false;
        render({ scroll: readyScrollTarget(next) });
      });
    });
    old.querySelectorAll('[data-age-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var value = b.getAttribute('data-age-pick');
        age = age === value ? '' : value;
        render();
      });
    });
    old.querySelectorAll('[data-shelf-who]').forEach(function (b) {
      b.addEventListener('click', function () {
        var value = b.getAttribute('data-shelf-who');
        filter = filter === value ? '' : value;
        render({ resultsOnly: true });
      });
    });
    old.querySelectorAll('[data-pick]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-pick');
        if (group === 'holidays') {
          category = category === name ? 'Все товары' : name;
          character = '';
          filter = '';
          render({ scroll: category !== 'Все товары' ? 'shelf' : false });
          return;
        }
        if (group === 'characters') {
          character = character === name ? '' : name;
          category = 'Все товары';
          filter = '';
          render({ scroll: !!character });
          return;
        }
        var type = UNIT_TYPES.filter(function (row) { return row[0] === name; })[0];
        var latex = LATEX_TYPES.filter(function (row) { return row[0] === name; })[0];
        if (latex && activeUnitType() && activeUnitType()[2] === 'latex') {
          category = category === latex[2] ? 'Латексные шары' : latex[2];
          filter = '';
          showAllReady = false;
          render({ scroll: category !== 'Латексные шары' });
          return;
        }
        if (type) {
          var same = category === type[3] || (type[2] === 'latex' && LATEX_TYPES.some(function (row) { return row[2] === category; }));
          var openingNamed = !same && type[3] === 'Именные шары';
          category = same ? 'Все товары' : type[3];
          filter = '';
          character = '';
          showAllReady = false;
          if (!same && (type[2] || openingNamed)) render({ scroll: 'unitExtra' });
          else render({ scroll: !same });
        }
      });
    });
    old.querySelectorAll('[data-more-heroes]').forEach(function (b) {
      b.addEventListener('click', function () {
        showAllHeroes = true;
        render();
      });
    });
    old.querySelectorAll('[data-hero]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-hero');
        character = character === name ? '' : name;
        category = 'Все товары';
        filter = '';
        showAllReady = false;
        render({ scroll: !!character });
      });
    });
    old.querySelectorAll('[data-shape]').forEach(function (b) {
      b.addEventListener('click', function () {
        var value = b.getAttribute('data-shape');
        shape = shape === value ? '' : value;
        render();
      });
    });
    old.querySelectorAll('[data-who]').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.getAttribute('data-who');
        filter = filter === name ? '' : name;
        /* On phone keep the board in view while tuning Who chips (like search). */
        var mobile = window.matchMedia && window.matchMedia('(max-width:1020px)').matches;
        render({ scroll: !!filter && !mobile });
      });
    });
  }

  function computeNavSignature() {
    var ages = collectAges();
    return [
      group,
      category,
      character,
      filter,
      q.trim() ? 1 : 0,
      filtersOpen ? 1 : 0,
      loading ? 1 : 0,
      products.length,
      priceIdx !== 0 ? 1 : 0,
      age,
      shape,
      ages.length,
      subcatList().join(','),
      showAllHeroes ? 1 : 0
    ].join('|');
  }

  function render(opts) {
    opts = opts || {};
    if (category !== 'Именные шары') shape = '';
    if (!opts.keepVisible) visibleCount = PAGE_SIZE;
    writeUrl();
    ensureResetBtn();
    syncControls();
    var sig = computeNavSignature();
    /* Rebuild shelf chrome only when filters/group actually change — not on sort. */
    if (sig !== navSignature) {
      navSignature = sig;
      renderGroupNav();
      renderSubNav();
    }
    if (!opts.resultsOnly) renderRecent();
    renderResults();
    /* Shelf switch reflows the page. Keep the scroll and the hidden search
       row, otherwise that reflow looks like a swipe and the tabs jump. */
    if (!opts.scroll) holdCatalogScroll();
    syncCatalogStickyPad();
    if (opts.scroll === 'age') {
      requestAnimationFrame(function () { scrollToAgeBand(); });
    } else if (opts.scroll === 'shelf' || opts.scroll === 'who') {
      requestAnimationFrame(function () { scrollToReadyShelf(); });
    } else if (opts.scroll === 'bouquet') {
      requestAnimationFrame(function () { scrollToBouquetBand(); });
    } else if (opts.scroll === 'unitExtra') {
      requestAnimationFrame(function () { scrollToUnitExtra(); });
    } else if (opts.scroll) {
      requestAnimationFrame(function () { scrollToResults(); });
    }
  }

  function groupTitle() {
    if (q.trim()) return 'Поиск: «' + q.trim() + '»';
    if (filter && !shelfWhoPicks(category).length) return filter;
    if (character) return character;
    if (category !== 'Все товары') return displayCategory(category);
    return '';
  }

  function renderResults() {
    if (!resultsSection) return;
    var list = foldShapeAssort(filtered());
    var searching = !!q.trim();
    var shown = list.slice(0, visibleCount);
    var hasMore = list.length > visibleCount;
    function sortChip(value, label) {
      var on = sortMode === value;
      return '<button type="button" class="' + (on ? 'selected' : '') + '" data-sort="' + value + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + label + '</button>';
    }
    var title = groupTitle();
    var browseHub = (group === 'ready' || group === 'characters' || group === 'unit') && category === 'Все товары' && !searching && !character && !filter && !showAllReady && priceIdx === 0;
    var headTitle = browseHub ? 'Популярное' : title;
    var head =
      '<div class="catalog-results-heading"><div>' +
      (headTitle ? '<h2>' + esc(headTitle) + '</h2>' : '') +
      (searching ? '<p class="catalog-search-scope">' + esc(searchScopeText()) + '</p>' : '') +
      '</div>' +
      (browseHub ? '' :
      '<div class="catalog-results-tools">' +
      '<span role="status" aria-live="polite">' + (loading ? 'Загружаем варианты…' : list.length + ' ' + plural(list.length)) + '</span>' +
      '<div class="catalog-sort" role="group" aria-label="Сортировка">' +
      sortChip('price-asc', 'Дешевле') +
      sortChip('price-desc', 'Дороже') +
      '</div>' +
      '</div>') +
      '</div>';
    var budget = '';
    if (priceIdx !== 0) {
      budget = '<div class="catalog-active-budget" role="status"><span><img class="catalog-budget-ico" src="icons/budget-ruble.webp?v=20261217" alt="" width="48" height="48" decoding="async"/><span>Бюджет: <strong>' + esc(PRICES[priceIdx].label) + '</strong></span></span><button type="button" data-clearprice>Сбросить бюджет</button></div>';
    }
    var collections = '';
    var showCollections = false;
    if (showCollections) {
      var cards = UNIT_COLLECTIONS.map(function (name) {
        var items = products.filter(function (p) { return p.category === name; });
        if (!items.length) return '';
        var imgs = items.slice(0, 3).map(function (p) {
          var k = (window.vigCatalogThumb ? window.vigCatalogThumb(p) : '') ||
            (window.vigGridPhoto ? window.vigGridPhoto(p) : '') || p.thumb_photo || (p.image_keys && p.image_keys[0]) || '';
          return k ? '<img src="' + window.vigImage(k, 200) + '" data-key="' + esc(k) + '" alt="" loading="lazy" decoding="async"/>' : '';
        }).join('');
        return '<button type="button" class="catalog-collection-card" data-coll="' + esc(name) + '"><span class="catalog-collection-images" aria-hidden="true">' + imgs + '</span>' +
          '<span class="catalog-collection-copy"><small>Отдельная категория</small><strong>' + esc(name) + '</strong><span>' + items.length + ' ' + plural(items.length) + '</span></span><b aria-hidden="true">→</b></button>';
      }).join('');
      if (cards) collections = '<div class="catalog-collection-grid">' + cards + '</div>';
    }
    var body = '';
    if (loading) {
      var skel = '';
      for (var si = 0; si < 6; si++) {
        skel += '<div class="catalog-card catalog-card-skeleton" aria-hidden="true"><span class="catalog-card-image"></span><span class="catalog-card-copy"><i></i><i></i><i></i></span></div>';
      }
      body = '<div class="catalog-grid catalog-grid-skeleton" aria-busy="true" aria-label="Загружаем каталог">' + skel + '</div>';
    } else if (loadError) {
      body = '<div class="catalog-empty" role="alert"><h3>Каталог не загрузился</h3><p>Проверьте соединение и попробуйте ещё раз. Выбранные фильтры сохранятся.</p><button type="button" data-retry>Попробовать ещё раз</button></div>';
    } else if (list.length && browseHub) {
      var popular = list.slice(0, 12);
      body = '<div class="catalog-grid">' + popular.map(renderCard).join('') + '</div>';
      body += '<div class="catalog-load-more"><button type="button" data-show-ready>Показать все <span>' + list.length + '</span></button></div>';
    } else if (list.length) {
      body = '<div class="catalog-grid">' + shown.map(renderCard).join('') + '</div>';
      if (hasMore) {
        body += '<div class="catalog-load-more"><button type="button" data-more>Показать ещё <span>' + Math.min(PAGE_SIZE, list.length - visibleCount) + '</span></button><small>Показано ' + shown.length + ' из ' + list.length + '</small></div>';
      }
    } else {
      var emptyUnitType = group === 'unit' && category !== 'Все товары';
      var searchedEmpty = !!q.trim();
      var sugg = emptyUnitType ? [] : searchedEmpty ? searchEmptySuggestions(parseSearch(q)) : products.filter(function (p) {
          if (!(group === 'all' || inGroup(p, group))) return false;
          /* В подсказках «Готовые» не предлагаем арки — их полка отдельно. */
          if (group === 'ready' && isArchProduct(p)) return false;
          return priceInBucket(p.price, priceIdx);
        }).slice(0, 4);
      var emptyLead = emptyUnitType
        ? 'Таких шаров в каталоге пока нет. Сбросьте фильтр или напишите нам — подскажем, что можно заказать.'
        : searchedEmpty
          ? 'Попробуйте имя героя, возраст или повод. Если нужно, напишите нам — подберём композицию.'
          : 'Попробуйте изменить запрос или напишите нам — подберём композицию под ваш праздник и бюджет.';
      body = '<div class="catalog-empty"><h3>Пока ничего не нашли</h3><p>' + emptyLead + '</p>' +
        '<div class="catalog-empty-actions"><button type="button" class="secondary" data-reset>Сбросить поиск и фильтры</button><button type="button" data-help>Помочь с выбором</button></div></div>';
      if (sugg.length) {
        body += '<section class="catalog-empty-suggestions" aria-labelledby="empty-suggestions-title"><div><p class="eyebrow">Возможно, вам подойдёт</p><h3 id="empty-suggestions-title">Посмотрите ещё</h3></div>' +
          '<div class="catalog-grid">' + sugg.map(cardHtml).join('') + '</div></section>';
      }
    }
    var nyBanner = '';
    if (!loading && !loadError && group === 'holidays' && category === 'Новый год' && list.length) {
      var mosaicSrc = [];
      for (var mi = 0; mi < list.length && mosaicSrc.length < 4; mi++) {
        var mk = (window.vigCatalogThumb ? window.vigCatalogThumb(list[mi]) : '') ||
          (window.vigGridPhoto ? window.vigGridPhoto(list[mi]) : '') ||
          list[mi].thumb_photo ||
          (list[mi].image_keys && list[mi].image_keys[0]) ||
          list[mi].main_photo || '';
        if (!mk) continue;
        var murl = window.vigImage ? window.vigImage(mk, 400) : mk;
        if (mosaicSrc.indexOf(murl) >= 0) continue;
        mosaicSrc.push(murl);
      }
      if (mosaicSrc.length) {
        nyBanner =
          '<aside class="catalog-ny-banner is-on" aria-label="Новый год">' +
          '<div class="catalog-ny-banner-mosaic" aria-hidden="true">' +
          mosaicSrc.map(function (src) {
            return '<img src="' + src + '" alt="" width="400" height="400" loading="lazy" decoding="async"/>';
          }).join('') +
          '</div>' +
          '<div class="catalog-ny-banner-copy">' +
          '<strong>Новогодняя полка</strong>' +
          '<span>Ёлочные шары, фигуры и композиции. Изготовим за 2–3 дня · заказы до 30 декабря.</span>' +
          '<a href="newyear.html">Открыть подборку к Новому году <span aria-hidden="true">→</span></a>' +
          '</div></aside>';
      }
    }
    resultsSection.innerHTML = head + nyBanner + budget + collections + body;
    if (window.vigUnitList) window.vigUnitList.mount();
    bindCatalogPhotoZoom();

    var sa = resultsSection.querySelector('[data-showall]');
    if (sa) sa.addEventListener('click', function () { group = 'all'; category = 'Все товары'; character = ''; filter = ''; age = ''; render(); });
    resultsSection.querySelectorAll('[data-sort]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-sort') || '';
        sortMode = sortMode === v ? '' : v;
        render({ resultsOnly: true, keepVisible: true, scroll: false });
      });
    });
    var cp = resultsSection.querySelector('[data-clearprice]');
    if (cp) cp.addEventListener('click', function () { priceIdx = 0; render(); });
    var rt = resultsSection.querySelector('[data-retry]');
    if (rt) rt.addEventListener('click', load);
    var rs = resultsSection.querySelector('[data-reset]');
    if (rs) rs.addEventListener('click', resetAll);
    var showReady = resultsSection.querySelector('[data-show-ready]');
    if (showReady) showReady.addEventListener('click', function () {
      showAllReady = true;
      visibleCount = PAGE_SIZE;
      render({ resultsOnly: true, keepVisible: true });
    });
    bindLoadMoreButton();
    resultsSection.querySelectorAll('[data-coll]').forEach(function (b) {
      b.addEventListener('click', function () { category = b.getAttribute('data-coll'); character = ''; filter = ''; render(); });
    });
    resultsSection.querySelectorAll('[data-help]').forEach(function (b) {
      b.addEventListener('click', function () { openCatalogModal(); });
    });
    revealReadyPhotos(resultsSection);
    settleCatalogCards(resultsSection);
  }

  function bindLoadMoreButton() {
    if (!resultsSection) return;
    var more = resultsSection.querySelector('[data-more]');
    if (!more || more._vigBound) return;
    more._vigBound = true;
    more.addEventListener('click', function () {
      appendMoreCards();
    });
  }

  /** Дописывает следующую порцию карточек без пересборки уже загруженных фото. */
  function appendMoreCards() {
    if (!resultsSection || loading || loadError) return;
    var list = foldShapeAssort(filtered());
    var start = visibleCount;
    if (start >= list.length) return;
    visibleCount = Math.min(list.length, visibleCount + PAGE_SIZE);
    var chunk = list.slice(start, visibleCount);
    var grid = resultsSection.querySelector('.catalog-grid');
    if (!grid || !chunk.length) {
      render({ resultsOnly: true, keepVisible: true });
      return;
    }
    var wrap = document.createElement('div');
    wrap.innerHTML = chunk.map(function (item, idx) {
      return renderCard(item, start + idx);
    }).join('');
    var added = [];
    while (wrap.firstChild) {
      added.push(wrap.firstChild);
      grid.appendChild(wrap.firstChild);
    }
    if (window.vigUnitList) window.vigUnitList.mount();
    var oldMore = resultsSection.querySelector('.catalog-load-more');
    if (oldMore) oldMore.remove();
    if (visibleCount < list.length) {
      var moreWrap = document.createElement('div');
      moreWrap.className = 'catalog-load-more';
      moreWrap.innerHTML =
        '<button type="button" data-more>Показать ещё <span>' +
        Math.min(PAGE_SIZE, list.length - visibleCount) +
        '</span></button><small>Показано ' + visibleCount + ' из ' + list.length + '</small>';
      grid.insertAdjacentElement('afterend', moreWrap);
      bindLoadMoreButton();
    }
    revealReadyPhotos(grid);
    settleCatalogCards(null, added.filter(function (n) {
      return n && n.classList && n.classList.contains('catalog-card');
    }));
    var card = added[0];
    if (!card) return;
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { scrollElBelowHeader(card); });
    });
  }

  function renderRecent() {
    var old = document.querySelector('.recent-products');
    if (old) old.remove();
    var ids = [];
    try { ids = JSON.parse(localStorage.getItem('vigsharm_recent_products') || '[]'); } catch (e) { ids = []; }
    ids = (Array.isArray(ids) ? ids : []).filter(function (x) { return Number.isInteger(x); }).slice(0, 8);
    var items = ids.map(function (id) { return products.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean).slice(0, 4);
    if (!items.length || !resultsSection) return;
    var sec = document.createElement('section');
    sec.className = 'recent-products';
    sec.setAttribute('aria-labelledby', 'recent-products-title');
    sec.innerHTML = '<div class="recent-products-heading"><div><p class="eyebrow">Можно вернуться</p><h2 id="recent-products-title">Недавно смотрели</h2></div><button type="button">Очистить</button></div>' +
      '<div class="recent-products-list">' + items.map(function (p) {
        var key = (window.vigCatalogThumb ? window.vigCatalogThumb(p) : '') ||
          (window.vigGridPhoto ? window.vigGridPhoto(p) : '') || p.thumb_photo || (p.image_keys && p.image_keys[0]) || '';
        var img = key ? '<img src="' + window.vigImage(key, 480) + '" data-key="' + esc(key) + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async" width="480" height="480"/>' : '';
        var recentPage = String((p.client_options || {}).order_page || '');
        if (!/^[a-z0-9-]+\.html$/.test(recentPage)) recentPage = '';
        var recentHref = recentPage || ('product.html?slug=' + encodeURIComponent(p.slug || p.id));
        var heroAttr = '';
        if (recentHref.indexOf('product.html') === 0 && window.vigHeroSrc) {
          var heroSrc = window.vigHeroSrc(p);
          if (heroSrc) heroAttr = ' data-hero="' + esc(heroSrc) + '"';
        }
        return '<a href="' + esc(recentHref) + '"' + heroAttr + '><span>' + img + '</span><span><strong>' + esc(p.title) + '</strong><small>' + Number(p.price).toLocaleString('ru-RU') + ' ₽</small></span></a>';
      }).join('') + '</div>';
    sec.querySelector('button').addEventListener('click', function () {
      try { localStorage.removeItem('vigsharm_recent_products'); } catch (e) {}
      renderRecent();
    });
    resultsSection.before(sec);
  }

  /* ---------- catalog contact modal (with request summary) ---------- */
  var PHONE = '79284440142', PHONE_LABEL = '+7 928 444-01-42';
  var MAX_URL = 'https://max.ru/u/f9LHodD0cOJwY09H6Zj63nYK_X8tPZGb3CODIvTT7FWkRzrgbh5F582AiB8';
  var TG_URL = 'https://t.me/Olgamzz';
  var WA_ICON = '<img src="icons/brand-whatsapp.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var TG_ICON = '<img src="icons/brand-telegram.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var MAX_ICON = '<img src="icons/brand-max.webp?v=9" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';
  var PHONE_ICON = '<img src="icons/phone-smartphone.webp?v=1" alt="" width="40" height="40" decoding="async" aria-hidden="true"/>';

  function openCatalogModal() {
    if (document.querySelector('.catalog-modal-wrap')) return;
    var parts = requestSummary();
    var msg = parts.length
      ? 'Здравствуйте! Помогите подобрать композицию. Я выбрал(а): ' + parts.join(', ') + '.'
      : 'Здравствуйте! Помогите подобрать композицию под мой праздник и бюджет.';
    var wrap = document.createElement('div');
    wrap.className = 'modal-backdrop catalog-modal-wrap';
    wrap.setAttribute('role', 'presentation');
    wrap.innerHTML =
      '<section class="contact-modal" role="dialog" aria-modal="true" aria-labelledby="catalog-contact-title">' +
      '<button class="modal-close" type="button" aria-label="Закрыть">×</button>' +
      '<h2 id="catalog-contact-title">Как удобнее написать?</h2>' +
      '<p>Расскажите о празднике и бюджете — подберём композицию.</p>' +
      (parts.length ? '<div class="contact-request-summary"><strong>Ваш выбор сохранён</strong><span>' + esc(parts.join(' · ')) + '</span></div>' : '') +
      '<div class="contact-options">' +
      '<a class="contact-option whatsapp" target="_blank" rel="noreferrer" href="https://wa.me/' + PHONE + '?text=' + encodeURIComponent(msg) + '"><span>' + WA_ICON + '</span><div><strong>WhatsApp</strong><small>Сообщение уже подготовлено</small></div></a>' +
      '<a class="contact-option telegram" target="_blank" rel="noreferrer" href="' + TG_URL + '?text=' + encodeURIComponent(msg) + '"><span>' + TG_ICON + '</span><div><strong>Telegram</strong><small>Текст скопируется · личный чат</small></div></a>' +
      '<a class="contact-option max" target="_blank" rel="noreferrer" href="' + MAX_URL + '"><span>' + MAX_ICON + '</span><div><strong>MAX</strong><small>Текст обращения скопируется</small></div></a>' +
      '<a class="contact-option phone" href="tel:+' + PHONE + '"><span>' + PHONE_ICON + '</span><div><strong>Позвонить</strong><small>' + PHONE_LABEL + '</small></div></a>' +
      '</div><p class="modal-note">Заказ оформляется только после нашего подтверждения.</p></section>';
    function close() {
      function finish() {
        wrap.remove();
        document.body.style.overflow = '';
      }
      if (window.vigCloseMotion) window.vigCloseMotion(wrap, finish);
      else finish();
    }
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('.modal-close').addEventListener('click', close);
    wrap.querySelector('.contact-option.telegram').addEventListener('click', function () {
      window.vigCopy(msg);
    });
    wrap.querySelector('.contact-option.max').addEventListener('click', function () {
      window.vigCopy(msg).then(function () {
        window.vigToast('Текст обращения скопирован в буфер! Зажмите поле ввода в MAX и нажмите «Вставить».');
      });
    });
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';
    wrap.querySelector('.modal-close').focus();
  }

  function settleCatalogCards(scope, nodes) {
    var reduce = window.vigPrefersReducedMotion
      ? window.vigPrefersReducedMotion()
      : false;
    if (reduce) return;
    var list = nodes;
    if (!list || !list.length) {
      if (!scope) return;
      list = scope.querySelectorAll('.catalog-grid > .catalog-card:not(.catalog-card-skeleton)');
    }
    var max = Math.min(list.length, 8);
    for (var i = 0; i < max; i++) {
      list[i].classList.remove('catalog-card-enter');
      list[i].style.removeProperty('--mm-d');
      void list[i].offsetWidth;
      list[i].style.setProperty('--mm-d', (i * 40) + 'ms');
      list[i].classList.add('catalog-card-enter');
    }
  }

  // ---------- events ----------
  if (filterToggle) {
    filterToggle.addEventListener('click', function () {
      openFilterSheet();
    });
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var pick = document.getElementById('catalog-pick-sheet');
      if (pick && !pick.hidden) { closePickSheet(); return; }
      if (filterSheet) closeFilterSheet();
    }
  });
  if (searchInput) {
    var searchWasActive = false;
    searchInput.addEventListener('input', function () {
      q = searchInput.value;
      ensureSearchClear();
      clearTimeout(searchTimer);
      // Только обновляем выдачу — без scroll, иначе якорь рвёт набор на телефоне.
      searchTimer = setTimeout(function () {
        searchWasActive = !!q.trim();
        render({ resultsOnly: true, scroll: false });
      }, 320);
    });
    searchInput.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      clearTimeout(searchTimer);
      q = searchInput.value;
      searchWasActive = !!q.trim();
      searchInput.blur();
      render({ resultsOnly: true, scroll: !!q.trim() });
    });
  }
  if (priceSelect) priceSelect.addEventListener('change', function () {
    priceIdx = Number(priceSelect.value);
    render({ resultsOnly: true, keepVisible: false });
    syncFilterToggle();
  });
  if (ageSelect) ageSelect.addEventListener('change', function () {
    age = ageSelect.value;
    render({ resultsOnly: true, keepVisible: false });
    syncFilterToggle();
  });

  function load() {
    loading = true; loadError = false;
    navSignature = '';
    render();
    (window.vigFetchProducts
      ? window.vigFetchProducts()
      : fetch('https://vigsharm-api.vigsharm.workers.dev/api/products', { cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error('x'); return r.json(); })
          .then(function (data) { return (data.ok && Array.isArray(data.products)) ? data.products : []; })
    )
      .then(function (raw) {
        products = (window.vigStorefrontProducts || window.vigNormalizeProducts)(raw || []);
        loading = false;
        navSignature = '';
        var scrollIn = pendingScrollFromUrl;
        pendingScrollFromUrl = false;
        render(scrollIn ? { scroll: scrollIn } : {});
      })
      .catch(function () {
        products = []; loading = false; loadError = true;
        navSignature = '';
        var scrollIn = pendingScrollFromUrl;
        pendingScrollFromUrl = false;
        render(scrollIn ? { scroll: scrollIn } : {});
      });
  }

  readUrl();
  fromUrl = true;
  pendingScrollFromUrl = deepLinkScrollMode();
  if (searchInput) searchWasActive = !!q.trim();
  /* Phone/tablet: hide search row on scroll down, show on scroll up; tabs stay. */
  var stickyChrome = document.querySelector('.catalog-sticky-chrome');
  var searchAway = false;
  var searchAwayY = window.pageYOffset || 0;
  var stickyPadRaf = 0;
  var searchAwayLock = false;
  var searchAwayLockToken = 0;
  var heldScrollY = null;

  function searchRowPinned() {
    if (!controlsEl) return false;
    var active = document.activeElement;
    return !!(active && controlsEl.contains(active));
  }

  function lockSearchAwayScroll() {
    searchAwayLock = true;
    var token = ++searchAwayLockToken;
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (token !== searchAwayLockToken) return;
        searchAwayY = window.pageYOffset || 0;
        searchAwayLock = false;
      });
    });
  }

  function applySearchAway(next) {
    if (!stickyChrome || next === searchAway) return;
    var y = window.pageYOffset || 0;
    var before = stickyChrome.getBoundingClientRect().height;
    searchAway = next;
    stickyChrome.classList.toggle('is-search-away', searchAway);
    var after = stickyChrome.getBoundingClientRect().height;
    /* Chrome got shorter: content rose. Scroll up by the same amount so the
       catalog under the tabs stays put. Showing the search does the reverse. */
    var shift = Math.round(before - after);
    lockSearchAwayScroll();
    if (shift) window.scrollTo(0, Math.max(0, y - shift));
    searchAwayY = window.pageYOffset || 0;
    syncCatalogStickyPad();
  }

  function holdCatalogScroll() {
    if (!(window.matchMedia && window.matchMedia('(max-width:1020px)').matches)) return;
    heldScrollY = window.pageYOffset || 0;
    lockSearchAwayScroll();
    if (Math.abs((window.pageYOffset || 0) - heldScrollY) > 1) {
      window.scrollTo(0, heldScrollY);
    }
    searchAwayY = window.pageYOffset || 0;
    var keep = heldScrollY;
    window.requestAnimationFrame(function () {
      if (heldScrollY !== keep) return;
      if (Math.abs((window.pageYOffset || 0) - keep) > 1) window.scrollTo(0, keep);
      searchAwayY = window.pageYOffset || 0;
      heldScrollY = null;
    });
  }

  function syncSearchAway() {
    if (!stickyChrome) return;
    if (!(window.matchMedia && window.matchMedia('(max-width:1020px)').matches)) {
      if (searchAway) {
        searchAway = false;
        stickyChrome.classList.remove('is-search-away');
      }
      return;
    }
    var y = window.pageYOffset || 0;
    if (searchAwayLock) {
      searchAwayY = y;
      return;
    }
    var delta = y - searchAwayY;
    searchAwayY = y;
    var next = searchAway;
    /* After the search row hides, scroll is shifted up by that row's height.
       A small leftover offset must not count as "back at the top". */
    if (y <= 0 || searchRowPinned() || (y < 48 && !searchAway)) next = false;
    else if (delta > 10) next = true;
    else if (delta < -10) next = false;
    if (next === searchAway) return;
    applySearchAway(next);
  }

  function onCatalogChromeLayout() {
    searchAwayY = window.pageYOffset || 0;
    syncSearchAway();
    syncCatalogStickyPad();
  }

  syncCatalogStickyPad();
  window.addEventListener('resize', onCatalogChromeLayout);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onCatalogChromeLayout);
  }

  window.addEventListener('scroll', function () {
    if (stickyPadRaf) return;
    stickyPadRaf = window.requestAnimationFrame(function () {
      stickyPadRaf = 0;
      syncSearchAway();
      syncCatalogStickyPad();
    });
  }, { passive: true });

  if (searchInput) {
    searchInput.addEventListener('focus', function () {
      if (searchAway && stickyChrome) applySearchAway(false);
    });
  }
  if (controlsEl) {
    controlsEl.addEventListener('focusin', function () {
      if (searchAway && stickyChrome) applySearchAway(false);
    });
  }

  load();
})();
