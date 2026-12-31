// Chance and arithmetic that come out the same on every machine: two computers far apart play one and the same game.
let s = 0;
/** From now on chance follows this number; 0 makes it free again. */
export const seed = (n) => { s = n ? 1 + (Math.abs(n | 0) % 2147483645) : 0; };
/** Where chance stands now, to go on from there on another machine. */
export const chance = (n) => (n === undefined ? s : (s = n | 0));
export const roll = () => (s ? ((s = (s * 16807) % 2147483647) - 1) / 2147483646 : Math.random());
// Browsers may round these a little differently, plus, minus, times, divide and the square root never. So they are built from those.
const { sin, cos } = Math, A = 1.57079632673412561417, B = 6.07710050650619224932e-11, sqrt = Math.sqrt;
const S = (x) => { const z = x * x; return x + x * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); };
const C = (x) => { const z = x * x; return 1 - z * .5 + z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 - z * 1.13596475577881948265e-11))))); };
const turn = (x, k, far) => { if (!(x < 1e6 && x > -1e6)) return far(x); const n = Math.round(x * .636619772367581343), r = x - n * A - n * B; k = (k + n) & 3; return k === 0 ? S(r) : k === 1 ? C(r) : k === 2 ? -S(r) : -C(r); };
const T = [.333333333333329318, -.199999999998764832, .142857142725034663, -.111111104054623558, .0909088713343650656, -.0769187620504482999, .0666107313738753121, -.0583357013379057349, .0497687799461593236, -.0365315727442169155, .0162858201153657823];
const flat = (x) => { const z = x * x; let q = 0; for (let i = 10; i >= 0; i--) q = T[i] + z * q; return x - x * z * q; }, H = Math.PI / 2;
const at = (x) => { const a = Math.abs(x), r = a < .4375 ? flat(a) : a < 2.4375 ? H / 2 + flat((a - 1) / (a + 1)) : H - flat(1 / a); return x < 0 ? -r : r; };
Math.sin = (x) => turn(x, 0, sin); Math.cos = (x) => turn(x, 1, cos);
Math.atan2 = (y, x) => (x > 0 ? at(y / x) : x < 0 ? (y >= 0 && !Object.is(y, -0) ? at(y / x) + Math.PI : at(y / x) - Math.PI) : y > 0 ? H : y < 0 ? -H : Object.is(x, -0) ? (Object.is(y, -0) ? -Math.PI : Math.PI) : y);
Math.exp = (x) => { if (x !== x) return x; if (x > 709) return Infinity; if (x < -745) return 0; const n = Math.round(x * 1.44269504088896340736), r = x - n * .69314718036912381649 - n * 1.90821492927058770002e-10; let t = 1, v = 1; for (let i = 1; i < 18; i++) { t = t * r / i; v += t; } let p = 1, b = n < 0 ? .5 : 2, k = Math.abs(n); while (k) { if (k & 1) p *= b; b *= b; k >>= 1; } return v * p; };
Math.hypot = (...a) => { let q = 0; for (const x of a) q += x * x; return sqrt(q); };
