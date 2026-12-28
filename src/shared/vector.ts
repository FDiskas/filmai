const INT8_MAX = 127;

export const encodeVector = (vector: readonly number[]): string => {
  const quantized = Int8Array.from(vector, (value) =>
    Math.round(Math.max(-1, Math.min(1, value)) * INT8_MAX),
  );
  return btoa(String.fromCharCode(...new Uint8Array(quantized.buffer)));
};

export const decodeVector = (encoded: string): Float32Array => {
  const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
  return Float32Array.from(
    new Int8Array(bytes.buffer),
    (value) => value / INT8_MAX,
  );
};
