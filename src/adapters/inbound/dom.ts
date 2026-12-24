type Child = Node | string | false | null | undefined;
type Props<K extends keyof HTMLElementTagNameMap> = Partial<
  Omit<HTMLElementTagNameMap[K], "style" | "children">
> & { attrs?: Record<string, string> };

export const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  { attrs = {}, ...props }: Props<K> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const element = Object.assign(document.createElement(tag), props);
  Object.entries(attrs).forEach(([name, value]) => {
    element.setAttribute(name, value);
  });
  element.append(...children.filter((c): c is Node | string => Boolean(c)));
  return element;
};

export const button = (id: string, label: string, onclick: () => void, className = ""): HTMLButtonElement =>
  h("button", { id, type: "button", className, onclick }, label);

/** Swaps the content while keeping the keyboard where it was. */
export const swap = (host: HTMLElement, ...content: Child[]): void => {
  const focused = document.activeElement?.id;
  host.replaceChildren(...content.filter((c): c is Node | string => Boolean(c)));
  if (focused && document.activeElement?.id !== focused) document.getElementById(focused)?.focus();
};

export const plural = (n: number, unit: string): string => `${n} ${unit}${n === 1 ? "" : "s"}`;
