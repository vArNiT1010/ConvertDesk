export function evaluate(expression, degrees = true, scientific = true) {
  const source = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/\s+/g, '');
  const tokens = source.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-z]+|[()+\-*/^!%]/gi) || [];
  if (!source || tokens.join('') !== source || tokens.length > 300) throw new Error('Invalid expression');
  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const angle = x => degrees ? x * Math.PI / 180 : x;
  const unangle = x => degrees ? x * 180 / Math.PI : x;
  const functions = {
    sin: x => Math.sin(angle(x)), cos: x => Math.cos(angle(x)), tan: x => Math.tan(angle(x)),
    asin: x => unangle(Math.asin(x)), acos: x => unangle(Math.acos(x)), atan: x => unangle(Math.atan(x)),
    sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, log: Math.log10, abs: Math.abs,
    exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round
  };
  function sum() {
    let v = product();
    while (peek() === '+' || peek() === '-') { const op = take(); const b = product(); v = op === '+' ? v + b : v - b; }
    return v;
  }
  function product() {
    let v = unary();
    while (peek() === '*' || peek() === '/' || peek() === '(' || /^[a-z]+$/i.test(peek() || '')) {
      const op = peek() === '*' || peek() === '/' ? take() : '*';
      const b = unary();
      if (op === '/' && b === 0) throw new Error('Division by zero');
      v = op === '*' ? v * b : v / b;
    }
    return v;
  }
  function unary() {
    if (peek() === '+') { take(); return unary(); }
    if (peek() === '-') { take(); return -unary(); }
    return power();
  }
  function power() {
    let v = postfix();
    if (peek() === '^') { if (!scientific) throw new Error('Use Scientific Calculator'); take(); v = Math.pow(v, unary()); }
    return v;
  }
  function postfix() {
    let v = primary();
    while (peek() === '%' || peek() === '!') {
      const op = take();
      if (op === '%') v /= 100;
      else {
        if (!scientific || !Number.isInteger(v) || v < 0 || v > 170) throw new Error('Factorial requires an integer from 0 to 170');
        let f = 1; for (let i = 2; i <= v; i++) f *= i; v = f;
      }
    }
    return v;
  }
  function primary() {
    const token = take();
    if (token === '(') {
      const v = sum(); if (take() !== ')') throw new Error('Missing closing parenthesis'); return v;
    }
    if (token && /^(?:\d|\.)/.test(token)) return Number(token);
    if (scientific && token === 'pi') return Math.PI;
    if (scientific && token === 'e') return Math.E;
    if (scientific && Object.hasOwn(functions, token)) {
      if (take() !== '(') throw new Error('Use parentheses after the function');
      const v = sum(); if (take() !== ')') throw new Error('Missing closing parenthesis');
      return functions[token](v);
    }
    throw new Error('Invalid expression');
  }
  const value = sum();
  if (pos !== tokens.length || !Number.isFinite(value)) throw new Error('Result is outside the real number range');
  return value;
}
export function formatNumber(value) {
  return Number(value.toPrecision(14)).toString();
}
