import { NextResponse } from 'next/server';
import didYouMean from 'didyoumean2';
import englishWords from 'an-array-of-english-words';

export const runtime = 'nodejs';

// Load word list once
let WORDS_ARR: string[] | null = null;
let WORDS_SET: Set<string> | null = null;
function getWords() {
  if (!WORDS_ARR || !WORDS_SET) {
    const arr = (englishWords as unknown as string[]).filter((w) => typeof w === 'string' && w.length > 0);
    WORDS_ARR = arr;
    WORDS_SET = new Set(arr);
  }
  return { arr: WORDS_ARR!, set: WORDS_SET! };
}

function preserveCasing(original: string, suggestion: string) {
  if (!suggestion) return original;
  const isAllCaps = original.toUpperCase() === original && /[A-Z]/.test(original);
  const isCapitalized = original[0] === original[0]?.toUpperCase();
  if (isAllCaps) return suggestion.toUpperCase();
  if (isCapitalized) return suggestion.charAt(0).toUpperCase() + suggestion.slice(1);
  return suggestion;
}

export async function POST(req: Request) {
  try {
    const { text } = await req.json();
    if (!text || typeof text !== 'string') {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }
  const dict = getWords();

    // Tokenize preserving punctuation/whitespace
    const tokens = text.match(/[A-Za-z']+|[^A-Za-z']+/g) || [text];
    const details: Array<{ original: string; corrected: string; suggestions: string[] }> = [];

    const corrected = tokens
      .map((tok) => {
        // Non-words: keep as-is
        if (!/^[A-Za-z]([A-Za-z']*[A-Za-z])?$/.test(tok)) return tok;

        const lower = tok.toLowerCase();
        // Skip very short words except 'a' and 'i'
        if (lower.length <= 2 && lower !== 'a' && lower !== 'i') return tok;
        // Ignore words with numbers
        if (/\d/.test(tok)) return tok;

  // If the word exists in our dictionary, keep
  if (dict.set.has(lower)) return tok;

        // Get suggestions using didyoumean2
  const best = didYouMean(lower, dict.arr);
        if (!best) return tok;
        const suggestions = best ? [best] : [];
        const fixed = preserveCasing(tok, best);
        if (fixed !== tok) details.push({ original: tok, corrected: fixed, suggestions });
        return fixed;
      })
      .join('');

    return NextResponse.json({ corrected, details });
  } catch (error: any) {
    console.error('Correction API error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
