
// The maximum Hamming distance between two pHashes to be considered a potential match.
// A lower value is stricter. 3 is a reasonable starting point.
export const PHASH_THRESHOLD = 3;

// The minimum percentage of text similarity required to confirm a duplicate.
// Value is between 0 and 100. 95 is a high-confidence threshold.
export const TEXT_SIMILARITY_THRESHOLD = 95;
