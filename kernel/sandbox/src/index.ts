/** One microVM, deleted after its job. */
export interface Box {
  readonly exec: (command: readonly string[]) => Promise<{ exitCode: number; output: string }>;
  readonly destroy: () => Promise<void>;
}

export interface Sandbox {
  /** A box with a clone of `commit`. It may reach only the hosts in `allow`. */
  readonly start: (input: { commit: string; allow: readonly string[] }) => Promise<Box>;
}
