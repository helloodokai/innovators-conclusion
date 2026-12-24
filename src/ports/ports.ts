import type { Board } from "../domain/board.js";
import type { Result } from "../domain/result.js";

export interface BoardStore {
  load(): Promise<Result<Board[]>>;
  save(board: Board): Promise<Result<null>>;
  remove(id: string): Promise<Result<null>>;
}

export interface Thinker {
  askJson(prompt: string, signal: AbortSignal): Promise<Result<unknown>>;
  /** Like askJson, but looks things up on the web first. */
  searchJson(prompt: string, signal: AbortSignal): Promise<Result<unknown>>;
  /** Calls onText with the whole answer so far as it is written. */
  askText(prompt: string, signal: AbortSignal, onText: (soFar: string) => void): Promise<Result<string>>;
}

export interface Exporter {
  copy(text: string): Promise<Result<null>>;
  download(filename: string, text: string): Promise<Result<null>>;
}
