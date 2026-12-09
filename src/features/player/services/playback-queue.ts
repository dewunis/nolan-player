let playbackQueue: Promise<void> = Promise.resolve();

export function enqueuePlayback(operation: () => Promise<void>): Promise<void> {
  const result = playbackQueue.then(operation);

  playbackQueue = result.catch(() => undefined);

  return result;
}
