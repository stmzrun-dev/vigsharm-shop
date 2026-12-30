// Склеивает для показа обрывки состава, которые админка раньше резала по «и» и запятым:
// ["баблс с перьями", "купюрами", "надписью"] → ["баблс с перьями, купюрами и надписью"].
// Сохранённые данные не меняются. Та же логика для витрины — vigJoinComposition в assets/site.js.

function norm(s) {
  return String(s || '').toLowerCase().replace(/ё/g, 'е');
}

function opensWithPhrase(line) {
  const t = norm(line);
  return /(?:^|\s)со?\s+\S/.test(t) && !/(?:^|\s)с\s+\S+\s+сторон/.test(t);
}

function isWithFragment(line) {
  const words = norm(line).split(/\s+/)
    .map((w) => w.replace(/^[^a-zа-я0-9]+|[^a-zа-я0-9]+$/g, ''))
    .filter(Boolean);
  const start = /^\d/.test(words[0] || '') ? 1 : 0;
  for (let i = start; i < words.length && i < 4; i++) {
    const w = words[i];
    if (/^(?:с|со|из|в|во|на|для|без|под|над|от|по|к)$/.test(w)) return i > start;
    if (/^(?:хром|дом|гном|альбом|объем|шлем|крем|герой|слой|змей|хоккей|юбилей|музей|клей|дисплей|ручей|воробей|соловей)$/.test(w)) return false;
    if (/^(?:(?:не)?больш|золот|голуб|друг|втор|шест|седьм|восьм|прост|дорог|молод|крут|цветн|резн|смешн|жив|родн|прям|морск|двойн|именн|надувн|подвесн|расписн|ручн|стальн|светов|озорн|пуст|боков|шаров)ой$/.test(w) && i + 1 < words.length) continue;
    return /(?:[ое]м|[ое]й|[ое]ю|ью|[аяыиь]ми)$/.test(w);
  }
  return false;
}

export function joinCompositionFragments(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i];
    const tail = [];
    if (opensWithPhrase(head)) {
      while (i + 1 < lines.length && isWithFragment(lines[i + 1])) tail.push(lines[++i]);
    }
    if (!tail.length) {
      out.push(head);
      continue;
    }
    const last = tail.pop();
    const glue = /\sи\s/i.test(last) ? ', ' : ' и ';
    out.push([head].concat(tail).join(', ') + glue + last);
  }
  return out;
}
