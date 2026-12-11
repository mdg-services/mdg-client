/** A text with the invisible Unicode isolate marks (U+2066 to U+2069) taken out: the letters a reader sees. */
export function withoutIsolates(text: string): string {
  return text.replace(/[⁦-⁩]/g, '');
}
