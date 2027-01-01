/** A mind-chunk: one piece of what an agent learned. */
export interface Chunk {
  readonly id: string;
  readonly agentId: string;
  readonly summary: string;
  readonly text: string;
}

/** Search and ranking belong to Fabric. The agent reads and writes chunks, not how they rank. */
export interface MemoryStore {
  readonly put: (chunk: Chunk) => Promise<void>;
  readonly search: (query: string, limit: number) => Promise<readonly Chunk[]>;
}
