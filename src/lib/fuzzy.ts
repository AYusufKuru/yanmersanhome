/** Lower-case and fold Turkish letters, so "MERMR" and "mermer" compare. */
export function foldText(value: string) {
  return value
    .toLocaleLowerCase("tr")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Edit distance with adjacent swaps (Damerau, optimal string alignment). */
function distance(left: string, right: string) {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const table: number[][] = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: cols }, (_, col) =>
      row === 0 ? col : col === 0 ? row : 0,
    ),
  );
  for (let row = 1; row < rows; row += 1) {
    for (let col = 1; col < cols; col += 1) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1;
      let best = Math.min(
        table[row - 1]![col]! + 1,
        table[row]![col - 1]! + 1,
        table[row - 1]![col - 1]! + cost,
      );
      if (
        row > 1 &&
        col > 1 &&
        left[row - 1] === right[col - 2] &&
        left[row - 2] === right[col - 1]
      ) {
        best = Math.min(best, table[row - 2]![col - 2]! + 1);
      }
      table[row]![col] = best;
    }
  }
  return table[rows - 1]![cols - 1]!;
}

function allowed(word: string) {
  if (word.length < 4) {
    return 0;
  }
  return word.length < 8 ? 1 : 2;
}

/**
 * True when every word of the query is close to some word of the text (or a
 * prefix of it), allowing one typo in short words and two in long ones.
 */
export function fuzzyMatches(query: string, text: string) {
  const wanted = foldText(query)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const words = foldText(text)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (wanted.length === 0) {
    return false;
  }
  return wanted.every((term) =>
    words.some((word) => {
      if (word.includes(term)) {
        return true;
      }
      const limit = allowed(term);
      if (limit === 0) {
        return false;
      }
      const prefix = word.slice(0, term.length);
      return distance(term, word) <= limit || distance(term, prefix) <= limit;
    }),
  );
}
