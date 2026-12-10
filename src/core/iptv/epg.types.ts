export type EpgProgram = {
  id: string;
  title: string;
  description: string | null;
  startTimestamp: number;
  endTimestamp: number;
};
