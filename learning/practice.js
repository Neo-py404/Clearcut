const pair = (de, en = de) => ({ de, en });
const item = (prompt, answer, reason, distractors) => ({ prompt, answers: [pair(answer)], distractors: distractors.map(n => pair(String(n))), reason });

export function normalise(value) {
  return value.normalize('NFKC').trim().toLocaleLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[.!?]$/, '');
}

function rational(value) {
  if (/^[+-]?\d+\s*\/\s*[+-]?\d+$/.test(value)) {
    const [numerator, denominator] = value.split('/').map(BigInt);
    return denominator ? [numerator, denominator] : null;
  }
  if (!/^[+-]?\d+(?:[.,]\d+)?$/.test(value)) return null;
  const [whole, decimal = ''] = value.replace(',', '.').split('.');
  const scale = 10n ** BigInt(decimal.length);
  return [BigInt(whole) * scale + BigInt(decimal || 0) * (whole.startsWith('-') ? -1n : 1n), scale];
}

export function matches(value, answers) {
  const typed = normalise(value);
  if (!typed) return false;
  return answers.some(answer => {
    const target = normalise(answer);
    if (typed === target) return true;
    const left = rational(typed);
    const right = rational(target);
    return Boolean(left && right && left[0] * right[1] === right[0] * left[1]);
  });
}

export function generated(topicId, seed, level) {
  const a = (seed >>> 0) % 8 + 2;
  const b = ((seed >>> 0) % 61) % 9 + 2;
  const c = ((seed >>> 0) % 17) + 1;
  switch (topicId) {
    case 'equations': {
      const right = a * b + c;
      return item(pair(`Löse ${a}x + ${c} = ${right}. Gib x an.`, `Solve ${a}x + ${c} = ${right}. Enter x.`), String(b),
        pair(`Ziehe ${c} ab und teile durch ${a}: (${right} − ${c}) ÷ ${a} = ${b}.`, `Subtract ${c}, then divide by ${a}: (${right} − ${c}) ÷ ${a} = ${b}.`), [b + 1, b - 1, a * b]);
    }
    case 'percent': {
      const price = 10 * a;
      const rate = 10 * b;
      const part = a * b;
      const discount = level === 'hard';
      return item(discount ? pair(`Ein Artikel kostet ${price} CHF. Was kostet er in CHF nach ${rate} % Rabatt?`, `An item costs CHF ${price}. Enter the price after a ${rate}% discount.`)
        : pair(`Berechne ${rate} % von ${price}.`, `Calculate ${rate}% of ${price}.`), String(discount ? price - part : part),
        pair(`${price} · ${rate}/100 = ${part}.${discount ? ` Ziehe den Rabatt ab: ${price} − ${part} = ${price - part}.` : ''}`,
          `${price} × ${rate}/100 = ${part}.${discount ? ` Subtract the discount: ${price} − ${part} = ${price - part}.` : ''}`), [price + part, price, part + 1]);
    }
    case 'geometry': {
      const side = level === 'hard' ? a + b : a;
      const answer = side * b;
      return item(pair(`Berechne die Fläche in cm²: Ein Rechteck ist ${side} cm lang und ${b} cm breit.`, `Find the area in cm² of a ${side} cm by ${b} cm rectangle.`),
        String(answer), pair(`Länge mal Breite: ${side} · ${b} = ${answer} cm².`, `Length times width: ${side} × ${b} = ${answer} cm².`), [2 * (side + b), answer + 1, side + b]);
    }
    case 'fractions': {
      const denominator = a * 2 + 1;
      const numerator = a + 2;
      const double = level === 'hard';
      const sum = double ? numerator + a : numerator;
      const prompt = double ? `${numerator}/${denominator} + ${2 * a}/${denominator * 2}` : `${a}/${denominator} + 2/${denominator}`;
      return item(pair(`Berechne ${prompt}.`, `Calculate ${prompt}.`), `${sum}/${denominator}`,
        double ? pair(`Kürze den zweiten Bruch auf ${a}/${denominator}. Addiere die Zähler zu ${sum}/${denominator}.`, `Reduce the second fraction to ${a}/${denominator}. Add the numerators to get ${sum}/${denominator}.`)
          : pair(`Addiere die Zähler und behalte den Nenner: ${sum}/${denominator}.`, `Add the numerators and keep the denominator: ${sum}/${denominator}.`),
        [`${sum}/${denominator * 2}`, `${sum + 1}/${denominator}`, `${sum - 1}/${denominator}`]);
    }
    default: return null;
  }
}

function shuffle(values, seed) {
  const result = [...values];
  let number = seed >>> 0;
  for (let i = result.length - 1; i > 0; i--) {
    number = (Math.imul(1664525, number) + 1013904223) >>> 0;
    const j = number % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function makeQuestion(topic, level, index, seed, lang) {
  const random = index % 3 === 2 ? generated(topic.id, seed, level) : null;
  const base = random || topic.questions[index % topic.questions.length];
  const candidates = [...new Set(base.distractors.map(value => value[lang]))].filter(value => !matches(value, base.answers.map(a => a[lang])));
  const answer = base.answers[0][lang];
  const format = level === 'easy' ? 'choice' : level === 'hard' && !random && index % 2 === 0 ? 'boolean' : 'text';
  const proposed = (Math.floor(index / 2) + seed) % 2 === 0 ? answer : candidates[Math.floor(seed / 2) % candidates.length];
  const answers = base.answers.map(value => value[lang]);
  if (topic.id === 'en-vocab' && answer === 'train station') answers.push('railway station');
  return {
    prompt: base.prompt[lang], format, answer, proposed,
    answers: format === 'boolean' ? [String(matches(proposed, answers))] : answers,
    options: shuffle([answer, ...candidates], seed),
    reason: random?.reason[lang] || topic.reasons[index % topic.questions.length][lang],
    hint: (random ? topic.explanation : topic.steps[1])[lang],
  };
}
