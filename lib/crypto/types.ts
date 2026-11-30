export type Envelope = {
  v: 1;
  iv: string;
  ct: string;
};

export type KdfParams = {
  alg: "argon2id";
  v: 19;
  memoryKiB: number;
  iterations: number;
  parallelism: number;
  salt: string;
};
