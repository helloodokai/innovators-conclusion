export type Child = Node | string | false | null | undefined;
type Props<K extends keyof HTMLElementTagNameMap> = Partial<
  Omit<HTMLElementTagNameMap[K], "style" | "children">
> & { attrs?: Record<string, string> };

const present = (c: Child): c is Node | string => Boolean(c);

export const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  { attrs = {}, ...props }: Props<K> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const element = Object.assign(document.createElement(tag), props);
  Object.entries(attrs).forEach(([name, value]) => {
    element.setAttribute(name, value);
  });
  element.append(...children.filter(present));
  return element;
};

export const button = (id: string, label: string, onclick: () => void, className = ""): HTMLButtonElement =>
  h("button", { id, type: "button", className, onclick }, label);

/** A text box that grows with its words and reports every change. */
export const writable = (
  id: string,
  label: string,
  value: string,
  onChange: (value: string) => void,
  placeholder = "",
): HTMLTextAreaElement => {
  const box = h("textarea", { id, value, rows: 1, placeholder, attrs: { "aria-label": label } });
  box.oninput = () => onChange(box.value);
  return box;
};

type Caret = { id: string; start: number | null; end: number | null };
const readCaret = (): Caret | null => {
  const active = document.activeElement;
  if (!active?.id) return null;
  const typing =
    active instanceof HTMLTextAreaElement || (active instanceof HTMLInputElement && active.type === "text");
  return {
    id: active.id,
    start: typing ? active.selectionStart : null,
    end: typing ? active.selectionEnd : null,
  };
};

/** Swaps the content while keeping the keyboard and caret where they were. */
export const swap = (host: HTMLElement, ...content: Child[]): void => {
  const caret = readCaret();
  host.replaceChildren(...content.filter(present));
  if (!caret || document.activeElement?.id === caret.id) return;
  const next = document.getElementById(caret.id);
  next?.focus({ preventScroll: true });
  if (caret.start !== null && (next instanceof HTMLTextAreaElement || next instanceof HTMLInputElement))
    next.setSelectionRange(caret.start, caret.end);
};

export const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? "" : "s"}`;
