// Apply only the part of the text that changed to a Y.Text.
// This lets Yjs merge edits from different users instead of replacing the whole block.
export function applyTextDiff(ytext, newText) {
  const oldText = ytext.toString();
  if (oldText === newText) return;

  let start = 0;
  while (
    start < oldText.length &&
    start < newText.length &&
    oldText[start] === newText[start]
  ) {
    start++;
  }

  let oldEnd = oldText.length;
  let newEnd = newText.length;
  while (
    oldEnd > start &&
    newEnd > start &&
    oldText[oldEnd - 1] === newText[newEnd - 1]
  ) {
    oldEnd--;
    newEnd--;
  }

  if (oldEnd > start) ytext.delete(start, oldEnd - start);
  if (newEnd > start) ytext.insert(start, newText.slice(start, newEnd));
}
