declare module 'didyoumean2' {
  function didYouMean<T extends string>(str: string, list: T[] | ReadonlyArray<T>): T | null | undefined;
  export default didYouMean;
}

declare module 'an-array-of-english-words' {
  const words: string[];
  export default words;
}