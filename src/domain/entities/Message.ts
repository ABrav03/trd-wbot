export type IncomingMessage = {
  from: string;
  body: string;
  timestamp: number;
};

export type OutgoingMessage = {
  to: string;
  text: string;
};
