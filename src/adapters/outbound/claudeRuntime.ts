type Snapshot = { exists: boolean; data(): unknown };
export type Db = {
  collection(path: string): { get(): Promise<{ docs: Snapshot[] }> };
  doc(path: string): { set(value: object): Promise<unknown>; delete(): Promise<unknown> };
};
type SampleOptions = {
  signal: AbortSignal;
  modelTier?: "default" | "complex";
  cache?: boolean;
  webSearch?: boolean;
  onText?: (progress: { text: string }) => void;
};
export type Sample = {
  (input: string, options: SampleOptions): Promise<{ text: string }>;
  json(input: string, options: SampleOptions): Promise<unknown>;
  limits(): Promise<{ webSearch?: boolean }>;
};
type Capabilities = {
  db: Db;
  sample: Sample;
  user: { id(): Promise<string | null> };
  downloads: { save(file: { filename: string; data: string }): Promise<unknown> };
};
type Hot = {
  data?: unknown;
  snapshot(read: () => unknown): void;
  ready?(start: (data: unknown) => void): void;
};

declare global {
  interface Window {
    claude?: { use<K extends keyof Capabilities>(name: K): Promise<Capabilities[K] | null>; hot?: Hot };
  }
}

export const use = async <K extends keyof Capabilities>(name: K): Promise<Capabilities[K] | null> =>
  (await window.claude?.use(name)) ?? null;
