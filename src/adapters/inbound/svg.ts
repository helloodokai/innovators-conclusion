const SVG = "http://www.w3.org/2000/svg";

export const svg = (
  tag: string,
  attributes: Record<string, string | number>,
  ...children: Node[]
): SVGElement => {
  const element = document.createElementNS(SVG, tag);
  Object.entries(attributes).forEach(([name, value]) => {
    element.setAttribute(name, String(value));
  });
  element.append(...children);
  return element;
};

const point = (r: number, degrees: number): string => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return `${(r * Math.cos(angle)).toFixed(2)} ${(r * Math.sin(angle)).toFixed(2)}`;
};

/** An arc round the origin, clockwise, with 0 degrees at the top. */
export const arc = (r: number, from: number, to: number): string =>
  `M ${point(r, from)} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(r, to)}`;
