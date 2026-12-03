// Works out the bounding box of SVG shapes, so the linter can check that
// every point of an icon stays inside the live area.
//
// Curves and arcs are sampled at many points instead of solved exactly. At
// 64 samples the error is far below the 0.01 tolerance the linter uses.

const SAMPLES = 64;
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/;

/**
 * @typedef {{ minX: number, minY: number, maxX: number, maxY: number }} Box
 * @typedef {[number, number]} Point
 */

/**
 * Returns the points that outline one shape element: its corners, plus many
 * points along each curve. Returns an empty list for elements with no geometry.
 *
 * @param {string} name element name
 * @param {Record<string, string>} attributes
 * @returns {Point[]}
 */
export function shapePoints(name, attributes) {
  const n = (key) => Number(attributes[key] ?? 0);
  switch (name) {
    case "path":
      return pathPoints(attributes.d ?? "");
    case "circle":
      return ellipsePoints(n("cx"), n("cy"), n("r"), n("r"));
    case "ellipse":
      return ellipsePoints(n("cx"), n("cy"), n("rx"), n("ry"));
    case "rect":
      return [
        [n("x"), n("y")],
        [n("x") + n("width"), n("y") + n("height")],
      ];
    case "line":
      return [
        [n("x1"), n("y1")],
        [n("x2"), n("y2")],
      ];
    case "polyline":
    case "polygon": {
      const values = (attributes.points ?? "")
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      /** @type {Point[]} */
      const points = [];
      for (let i = 0; i + 1 < values.length; i += 2) points.push([values[i], values[i + 1]]);
      return points;
    }
    default:
      return [];
  }
}

/**
 * @param {Point[]} points
 * @returns {Box | null}
 */
export function boundingBox(points) {
  if (points.length === 0) return null;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const [x, y] of points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  return { minX, minY, maxX, maxY };
}

/**
 * @returns {Point[]}
 */
function ellipsePoints(cx, cy, rx, ry) {
  return [
    [cx - rx, cy - ry],
    [cx + rx, cy + ry],
  ];
}

/**
 * Parses path data (all commands, absolute and relative) and returns points
 * along the whole outline.
 *
 * @param {string} d
 * @returns {Point[]}
 */
export function pathPoints(d) {
  let i = 0;
  const skip = () => {
    while (i < d.length && /[\s,]/.test(d.charAt(i))) i++;
  };
  const number = () => {
    skip();
    const match = NUMBER.exec(d.slice(i));
    if (!match) throw new Error(`path data: expected a number at character ${i}`);
    i += match[0].length;
    return Number(match[0]);
  };
  // Arc flags are a single 0 or 1 and may be written without separators ("a1 1 0 011 1").
  const flag = () => {
    skip();
    const c = d.charAt(i);
    if (c !== "0" && c !== "1")
      throw new Error(`path data: expected an arc flag at character ${i}`);
    i++;
    return c === "1";
  };

  /** @type {Point[]} */
  const points = [];
  let command = "";
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  // The last control point, for the smooth curve commands S and T.
  let controlX = 0;
  let controlY = 0;
  let previous = "";

  while (true) {
    skip();
    if (i >= d.length) break;
    const c = d.charAt(i);
    if (/[a-zA-Z]/.test(c)) {
      command = c;
      i++;
    } else if (command === "M") {
      command = "L"; // numbers after a moveto are implicit linetos
    } else if (command === "m") {
      command = "l";
    } else if (command === "" || command === "Z" || command === "z") {
      throw new Error(`path data: unexpected "${c}" at character ${i}`);
    }

    const relative = command === command.toLowerCase();
    const ox = relative ? x : 0;
    const oy = relative ? y : 0;
    const upper = command.toUpperCase();

    switch (upper) {
      case "M":
        x = ox + number();
        y = oy + number();
        startX = x;
        startY = y;
        points.push([x, y]);
        break;
      case "L":
        x = ox + number();
        y = oy + number();
        points.push([x, y]);
        break;
      case "H":
        x = ox + number();
        points.push([x, y]);
        break;
      case "V":
        y = oy + number();
        points.push([x, y]);
        break;
      case "C": {
        const x1 = ox + number();
        const y1 = oy + number();
        const x2 = ox + number();
        const y2 = oy + number();
        const ex = ox + number();
        const ey = oy + number();
        cubic(points, x, y, x1, y1, x2, y2, ex, ey);
        controlX = x2;
        controlY = y2;
        x = ex;
        y = ey;
        break;
      }
      case "S": {
        const smooth = previous === "C" || previous === "S";
        const x1 = smooth ? 2 * x - controlX : x;
        const y1 = smooth ? 2 * y - controlY : y;
        const x2 = ox + number();
        const y2 = oy + number();
        const ex = ox + number();
        const ey = oy + number();
        cubic(points, x, y, x1, y1, x2, y2, ex, ey);
        controlX = x2;
        controlY = y2;
        x = ex;
        y = ey;
        break;
      }
      case "Q": {
        const x1 = ox + number();
        const y1 = oy + number();
        const ex = ox + number();
        const ey = oy + number();
        quadratic(points, x, y, x1, y1, ex, ey);
        controlX = x1;
        controlY = y1;
        x = ex;
        y = ey;
        break;
      }
      case "T": {
        const smooth = previous === "Q" || previous === "T";
        const x1 = smooth ? 2 * x - controlX : x;
        const y1 = smooth ? 2 * y - controlY : y;
        const ex = ox + number();
        const ey = oy + number();
        quadratic(points, x, y, x1, y1, ex, ey);
        controlX = x1;
        controlY = y1;
        x = ex;
        y = ey;
        break;
      }
      case "A": {
        const rx = number();
        const ry = number();
        const rotation = number();
        const large = flag();
        const sweep = flag();
        const ex = ox + number();
        const ey = oy + number();
        arc(points, x, y, rx, ry, rotation, large, sweep, ex, ey);
        x = ex;
        y = ey;
        break;
      }
      case "Z":
        x = startX;
        y = startY;
        break;
      default:
        throw new Error(`path data: unknown command "${command}"`);
    }
    previous = upper;
  }
  return points;
}

/** @param {Point[]} out */
function cubic(out, x0, y0, x1, y1, x2, y2, x3, y3) {
  for (let k = 1; k <= SAMPLES; k++) {
    const t = k / SAMPLES;
    const u = 1 - t;
    out.push([
      u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
      u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
    ]);
  }
}

/** @param {Point[]} out */
function quadratic(out, x0, y0, x1, y1, x2, y2) {
  for (let k = 1; k <= SAMPLES; k++) {
    const t = k / SAMPLES;
    const u = 1 - t;
    out.push([u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2]);
  }
}

/**
 * Samples an elliptical arc, after converting it from SVG's endpoint form to
 * centre form (SVG 1.1 specification, appendix F.6.5).
 *
 * @param {Point[]} out
 */
function arc(out, x1, y1, rxIn, ryIn, rotation, large, sweep, x2, y2) {
  if (x1 === x2 && y1 === y2) return;
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) {
    out.push([x2, y2]);
    return;
  }
  const phi = (rotation * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;

  // Radii that are too small to reach the end point are scaled up.
  const lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) {
    rx *= Math.sqrt(lambda);
    ry *= Math.sqrt(lambda);
  }

  const numerator = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const denominator = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let coefficient = Math.sqrt(Math.max(0, numerator / denominator));
  if (large === sweep) coefficient = -coefficient;
  const cxp = (coefficient * rx * y1p) / ry;
  const cyp = (-coefficient * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;

  const angle = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const start = angle(1, 0, ux, uy);
  let delta = angle(ux, uy, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && delta > 0) delta -= 2 * Math.PI;
  else if (sweep && delta < 0) delta += 2 * Math.PI;

  for (let k = 1; k <= SAMPLES; k++) {
    const t = start + (delta * k) / SAMPLES;
    const ex = rx * Math.cos(t);
    const ey = ry * Math.sin(t);
    out.push([cx + ex * cos - ey * sin, cy + ex * sin + ey * cos]);
  }
}
