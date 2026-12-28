import { join } from "node:path";
import { createLimiter } from "../sources/limiter.ts";

const MODEL = "Xenova/all-MiniLM-L6-v2";
const DIMENSIONS = 384;
const MODEL_DIRECTORY = "models";

export interface Embedder {
  readonly model: string;
  readonly dimensions: number;
  /** Returns one unit vector per text. */
  readonly embed: (texts: readonly string[]) => Promise<number[][]>;
}

type Extractor = (texts: readonly string[]) => Promise<number[][]>;

const loadExtractor = async (dataDir: string): Promise<Extractor> => {
  // The library is large, so it loads only when the first vector is needed.
  const { env, pipeline } = await import("@huggingface/transformers");
  env.cacheDir = join(dataDir, MODEL_DIRECTORY);
  const extract = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
  return async (texts) => {
    const output = await extract([...texts], {
      pooling: "mean",
      normalize: true,
    });
    return output.tolist() as number[][];
  };
};

export const createLocalEmbedder = (dataDir: string): Embedder => {
  const runOneByOne = createLimiter({ maxConcurrent: 1, minIntervalMs: 0 });
  let extractor: Promise<Extractor> | null = null;

  const getExtractor = (): Promise<Extractor> => {
    extractor ??= loadExtractor(dataDir).catch((error: unknown) => {
      extractor = null;
      throw error;
    });
    return extractor;
  };

  return {
    model: MODEL,
    dimensions: DIMENSIONS,
    embed: async (texts) => {
      const extract = await getExtractor();
      return runOneByOne(() => extract(texts));
    },
  };
};
