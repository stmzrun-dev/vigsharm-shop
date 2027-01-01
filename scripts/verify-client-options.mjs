#!/usr/bin/env node
/**
 * Verifies vigNormalizeProduct maps admin + legacy client_options
 * and storefront visibility rules.
 */
import { readFileSync } from 'fs';
import vm from 'vm';

const src = readFileSync(new URL('../assets/site.js', import.meta.url), 'utf8');
const sandbox = {
  window: { addEventListener() {}, removeEventListener() {} },
  document: {
    readyState: 'complete',
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getElementById() { return null; },
    createElement() { return { style: {}, setAttribute() {}, appendChild() {} }; },
    body: { appendChild() {}, style: {} }
  },
  location: { protocol: 'https:', href: 'https://example.test/' },
  navigator: { share: undefined, clipboard: undefined },
  console,
  fetch() {
    return Promise.resolve({ ok: false, json() { return Promise.resolve({}); } });
  }
};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const { vigNormalizeProduct, vigIsStorefrontVisible, vigStorefrontProducts } = sandbox.window;

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const adminFlat = vigNormalizeProduct({
  title: 'A',
  article: 'BOY-001',
  photos: ['x'],
  composition: ['a'],
  status: 'published',
  show_on_site: true,
  client_options: {
    available_on_request: true,
    advance_order_1_2_days: true,
    number_choice: true,
    personal_inscription: true,
    photozone_rental: true
  }
});
assert(adminFlat.has_digit_choice === true, 'number_choice → has_digit_choice');
assert(adminFlat.digit_count_on_photo === 1, 'default digit_count_on_photo = 1');
assert(adminFlat.has_inscription === true, 'personal_inscription → has_inscription');
assert(adminFlat.inscription_price === 0, 'default inscription_price = 0');
assert(adminFlat.has_rental === true, 'photozone_rental → has_rental');
assert(adminFlat.available_on_request === true, 'available_on_request mapped');
assert(adminFlat.needs_advance_order === true, 'advance_order_1_2_days mapped');
assert(/фотозон/i.test(adminFlat.rental_item || ''), 'rental default item');

const floorFallback = vigNormalizeProduct({
  title: 'Floor',
  scene: 'floor',
  status: 'published',
  client_options: {}
});
assert(floorFallback.needs_advance_order !== true, 'plain floor does not auto-advance');

const floorAirAdvance = vigNormalizeProduct({
  title: 'Floor air',
  scene: 'floor',
  status: 'published',
  client_options: { floor_type: 'air' }
});
assert(floorAirAdvance.needs_advance_order === true, 'floor_type air implies advance order');

const figuresAdvance = vigNormalizeProduct({
  title: 'Figure',
  scene: 'balloon_figures',
  status: 'published',
  client_options: {}
});
assert(figuresAdvance.needs_advance_order === true, 'balloon_figures implies advance order');

const ceilingPlain = vigNormalizeProduct({
  title: 'Ceiling',
  scene: 'ceiling',
  status: 'published',
  client_options: {}
});
assert(ceilingPlain.needs_advance_order !== true, 'ceiling does not auto-advance');
assert(ceilingPlain.has_rental !== true, 'ceiling is not a photozone rental');

const wallInscription = vigNormalizeProduct({
  title: 'Wall bubble',
  scene: 'wall_only',
  status: 'published',
  composition: ['10 шаров', '1 баблс с надписью', '1 звезда с надписью'],
  client_options: {}
});
assert(wallInscription.has_inscription === true, 'wall_only + «с надписью» in composition → has_inscription');

const floorInscription = vigNormalizeProduct({
  title: 'Floor set',
  scene: 'floor',
  status: 'published',
  composition: ['1 сердце с надписью', 'арка'],
  client_options: {}
});
assert(floorInscription.has_inscription === true, 'floor + «с надписью» in composition → has_inscription');

const wallNoInscription = vigNormalizeProduct({
  title: 'Wall plain',
  scene: 'wall_only',
  status: 'published',
  composition: ['1 баблс с перьями', '5 латексных'],
  client_options: {}
});
assert(wallNoInscription.has_inscription === false, 'wall_only without надпись stays off');

const boxInscription = vigNormalizeProduct({
  title: 'Box',
  scene: 'floor',
  status: 'published',
  composition: ['коробка 70x70x70 с индивидуальной надписью', 'шары'],
  client_options: {}
});
assert(boxInscription.has_inscription === true, 'коробка с индивидуальной надписью → has_inscription');

const boxShort = vigNormalizeProduct({
  title: 'Box short',
  scene: 'floor',
  status: 'published',
  composition: ['коробка', 'шары'],
  client_options: {}
});
assert(boxShort.has_inscription === true, 'просто «коробка» → has_inscription');
assert(String(boxShort.composition).indexOf('коробка 70x70x70 с декором') >= 0, 'витрина: «коробка» без надписи → размер и декор');
assert(String(boxShort.composition).indexOf('индивидуальн') < 0, 'витрина не дописывает надпись, если её не было');

const boxNamed = vigNormalizeProduct({
  title: 'Box named',
  scene: 'floor',
  status: 'published',
  composition: ['коробка с надписью', 'шары'],
  client_options: {}
});
assert(String(boxNamed.composition).indexOf('коробка 70x70x70 с индивидуальной надписью и декором') >= 0, 'витрина: «коробка с надписью» → полный шаблон');

const floorOneDigit = vigNormalizeProduct({
  title: 'Floor 1',
  scene: 'floor',
  status: 'published',
  composition: ['10 шаров', '1 цифра', 'звезда'],
  client_options: {}
});
assert(floorOneDigit.has_digit_choice === true, 'floor + «1 цифра» → digit choice');
assert(floorOneDigit.digit_count_on_photo === 1, 'floor one digit count');
assert(floorOneDigit.digit_count_locked === true, 'floor digit count locked');

const floorTwoDigits = vigNormalizeProduct({
  title: 'Floor 2',
  scene: 'floor',
  status: 'published',
  composition: ['2 фольгированные цифры', 'арка'],
  client_options: { number_choice: true, digit_choice: { enabled: true, count_on_photo: 2 } }
});
assert(floorTwoDigits.digit_count_on_photo === 2, 'floor two digits');
assert(floorTwoDigits.digit_count_locked === true, 'floor two digits locked');

const wallTwoDigits = vigNormalizeProduct({
  title: 'Wall 2',
  scene: 'wall_only',
  status: 'published',
  composition: ['две цифры', 'баблс'],
  client_options: {}
});
assert(wallTwoDigits.has_digit_choice === true, 'wall + «две цифры» → digit choice');
assert(wallTwoDigits.digit_count_on_photo === 2, 'wall two digits');
assert(wallTwoDigits.digit_count_locked === true, 'wall digit count locked');

const bouquetOneDigit = vigNormalizeProduct({
  title: 'Bouquet digit',
  scene: 'handheld_bouquet',
  status: 'published',
  composition: ['5 шаров', '1 цифра'],
  client_options: {}
});
const teddyOff = vigNormalizeProduct({
  title: 'Розовая нежность',
  scene: 'handheld_bouquet',
  category: 'Букет с мишками',
  status: 'published',
  composition: ['букет с мишками'],
  client_options: { bouquet_type: 'teddy', personal_inscription: false, advance_order_1_2_days: true }
});
assert(teddyOff.has_inscription === false, 'teddy with personal_inscription false stays off');

const teddyBare = vigNormalizeProduct({
  title: 'Мишки',
  scene: 'handheld_bouquet',
  category: 'Букет с мишками',
  tags: ['Букет с мишками'],
  status: 'published',
  client_options: { bouquet_type: 'teddy' }
});
assert(teddyBare.has_inscription === false, 'teddy without inscription flag stays off');

const teddyOn = vigNormalizeProduct({
  title: 'Мишки с надписью',
  scene: 'handheld_bouquet',
  category: 'Букет с мишками',
  status: 'published',
  client_options: { bouquet_type: 'teddy', personal_inscription: true }
});
assert(teddyOn.has_inscription === true, 'teddy with personal_inscription true stays on');

const foilOff = vigNormalizeProduct({
  title: 'Фольга',
  scene: 'handheld_bouquet',
  category: 'Букет из шаров',
  status: 'published',
  client_options: { personal_inscription: false }
});
assert(foilOff.has_inscription === false, 'explicit false wins over bouquet default');

const foilBare = vigNormalizeProduct({
  title: 'Фольга без флага',
  scene: 'handheld_bouquet',
  category: 'Букет из шаров',
  status: 'published',
  client_options: {}
});
assert(foilBare.has_inscription === true, 'foil bouquet without flag still gets inscription');

const advanceOff = vigNormalizeProduct({
  title: 'Без заранее',
  scene: 'handheld_bouquet',
  category: 'Букет из шаров',
  status: 'published',
  client_options: { advance_order_1_2_days: false, personal_inscription: true }
});
assert(advanceOff.needs_advance_order === false, 'explicit advance false on bouquet stays off');
assert(advanceOff.has_inscription === true, 'explicit inscription true stays on');

const digitOff = vigNormalizeProduct({
  title: 'Без цифры',
  scene: 'floor',
  category: 'Напольные композиции',
  status: 'published',
  composition: ['10 шаров', '1 цифра'],
  client_options: { number_choice: false, advance_order_1_2_days: false }
});
assert(digitOff.has_digit_choice === false, 'explicit number_choice false wins over composition');
assert(digitOff.needs_advance_order === false, 'explicit advance false on floor shelf stays off');

const pzOff = vigNormalizeProduct({
  title: 'Фотозона без аренды',
  scene: 'photozone',
  category: 'Фотозона',
  status: 'published',
  client_options: {
    photozone_type: 'easel',
    personal_inscription: false,
    advance_order_1_2_days: false,
    photozone_rental: false
  }
});
assert(pzOff.has_inscription === false, 'explicit inscription false on easel stays off');
assert(pzOff.needs_advance_order === false, 'explicit advance false on photozone stays off');
assert(pzOff.has_rental === false, 'explicit rental false on photozone stays off');

assert(bouquetOneDigit.has_digit_choice === true, 'bouquet + «1 цифра» → digit choice anywhere');
assert(bouquetOneDigit.digit_count_on_photo === 1, 'bouquet one digit count');
assert(bouquetOneDigit.digit_count_locked !== true, 'bouquet digit count not locked');

const bareDigitsWord = vigNormalizeProduct({
  title: 'Bare цифры',
  scene: 'floor',
  status: 'published',
  composition: ['шары', 'цифры', 'звезда'],
  client_options: {}
});
assert(bareDigitsWord.has_digit_choice === true, 'просто «цифры» → digit choice');
assert(bareDigitsWord.digit_count_on_photo === 1, 'просто «цифры» → count 1');

const pzFrame = vigNormalizeProduct({
  title: 'PZ frame',
  scene: 'photozone',
  status: 'published',
  client_options: { photozone_type: 'frame' }
});
assert(pzFrame.needs_advance_order === true, 'photozone implies advance');
assert(pzFrame.has_rental === true, 'photozone implies rental');
assert(pzFrame.rental_item === 'Каркас фотозоны', 'frame rental item');
assert(pzFrame.rental_days === 3, 'photozone free days = 3');
assert(pzFrame.keep_price_delta === 500, 'photozone extra = 500/day');

const pzEasel = vigNormalizeProduct({
  title: 'PZ easel',
  scene: 'photozone',
  status: 'published',
  client_options: {
    photozone_type: 'easel',
    rental: { enabled: true, item: 'Мольберт с кругом из полистирола', days: 3, keep_price_delta: 500 }
  }
});
assert(pzEasel.has_rental === true, 'easel rental on');
assert(pzEasel.has_inscription === true, 'easel implies inscription');
assert(/мольбер/i.test(pzEasel.rental_item || ''), 'easel rental item');
assert(pzEasel.keep_price_delta === 500, 'easel keep_price_delta');

const pzFromCompEasel = vigNormalizeProduct({
  title: 'PZ from text',
  scene: 'photozone',
  status: 'published',
  composition: ['фотозона на мольберте', 'круг полистирол'],
  client_options: {}
});
assert(pzFromCompEasel.has_rental === true, 'photozone from composition still rental');
assert(pzFromCompEasel.has_inscription === true, 'мольберте in composition → inscription');

const pzFromCompFrame = vigNormalizeProduct({
  title: 'PZ frame text',
  scene: 'photozone',
  status: 'published',
  composition: ['фотозона на каркасе'],
  client_options: {}
});
assert(pzFromCompFrame.has_rental === true, 'каркасе composition → rental');
assert(pzFromCompFrame.has_inscription !== true, 'каркас without easel → no auto inscription');

const legacy = vigNormalizeProduct({
  title: 'B',
  status: 'published',
  show_on_site: 1,
  client_options: {
    digit_choice: { enabled: true, count_on_photo: 2 },
    inscription: { enabled: true, price: 200 },
    rental: { enabled: true, item: 'Арка', days: 2, keep_price_delta: 500 }
  }
});
assert(legacy.has_digit_choice && legacy.digit_count_on_photo === 2, 'legacy digit_choice');
assert(legacy.has_inscription && legacy.inscription_price === 200, 'legacy inscription');
assert(legacy.has_rental && legacy.rental_item === 'Арка' && legacy.rental_days === 2, 'legacy rental');

assert(vigIsStorefrontVisible({ status: 'published', show_on_site: true }) === true, 'visible published+on');
assert(vigIsStorefrontVisible({ status: 'draft', show_on_site: true }) === false, 'hide draft');
assert(vigIsStorefrontVisible({ status: 'published', show_on_site: false }) === false, 'hide published if show_on_site false');
assert(vigIsStorefrontVisible({ status: 'published', show_on_site: 0 }) === false, 'hide show_on_site=0');
assert(vigIsStorefrontVisible({ status: 'published' }) === true, 'legacy published without flag stays visible');
assert(vigIsStorefrontVisible({ status: 'published', show_on_site: 1 }) === true, 'visible show_on_site=1');

const withPhotos = vigNormalizeProduct({
  title: 'C',
  status: 'published',
  photos: ['https://res.cloudinary.com/example/a.png'],
  main_photo: 'https://res.cloudinary.com/example/a.png'
});
assert(withPhotos.image_keys[0].indexOf('cloudinary') > 0, 'photos → image_keys');
assert(sandbox.window.vigProductPhoto(withPhotos).indexOf('cloudinary') > 0, 'vigProductPhoto');
assert(sandbox.window.vigImage('../images/category-girl.png') === 'images/category-girl.png', 'relative image path');
assert(sandbox.window.vigImage('https://cdn.example/x.webp') === 'https://cdn.example/x.webp', 'https passthrough');

const list = vigStorefrontProducts([
  { id: 1, status: 'published', show_on_site: true, client_options: { number_choice: true }, photos: ['https://x/1.png'] },
  { id: 2, status: 'draft', show_on_site: true, client_options: {} },
  { id: 3, status: 'published', show_on_site: false, client_options: {}, photos: ['https://x/3.png'] }
]);
assert(list.length === 1, 'vigStorefrontProducts drops published with show_on_site false');
assert(list[0].id === 1, 'only visible published kept');
assert(list[0].has_digit_choice === true, 'storefront list still maps options');
assert(list.every(function (p) { return !!sandbox.window.vigProductPhoto(p); }), 'photos resolved');

const adminExt = readFileSync(new URL('../admin/admin-extended.js', import.meta.url), 'utf8');
assert(adminExt.includes('if (fromMarker === 1 || fromMarker === 2) return fromMarker'), 'manual digit chip wins over composition text');
assert(adminExt.includes('digit_from_marker = savedDigitCount'), 'saved digit count restored on edit');
assert(adminExt.includes('!!this._aiCardFilled'), 'manual fields start right after AI fill');
assert(adminExt.includes('cardFieldsAreManual'), 'saved card keeps manual fields');
assert(adminExt.includes('if (this.cardFieldsAreManual())'), 'scene rules skip a saved card');
assert(adminExt.includes('(?!фигур)'), '«2 фигуры … цифра» is not two digits');

function digitCountFromText(text) {
  const t = String(text || '').toLowerCase().replace(/ё/g, 'е');
  if (/(?:^|[^\d])2\s*(?:(?!фигур)[а-яa-z-]*\s*){0,3}цифр/.test(t)
    || /(?:^|[^а-яa-z0-9])две\s*(?:(?!фигур)[а-яa-z-]*\s*){0,2}цифр/.test(t)) return 2;
  if (/цифр/.test(t)) return 1;
  return 0;
}
assert(digitCountFromText('2 фольгированные фигуры бабочек цифра') === 1, 'butterfly figures + цифра → 1');
assert(digitCountFromText('2 фольгированные цифры') === 2, '2 фольгированные цифры → 2');
assert(digitCountFromText('две цифры') === 2, 'две цифры → 2');
assert(digitCountFromText('2цифры') === 2, '2цифры → 2');
assert(digitCountFromText('2цифр') === 2, '2цифр → 2');
assert(digitCountFromText('(2цифры)') === 2, 'скобки 2цифры → 2');

console.log('✓ client options normalize + visibility OK');
