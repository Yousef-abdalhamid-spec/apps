/** بعض أسماء التطبيقات جاية من v1 وفيه &amp; مضاعف الهروب — بنفكها مرة أو مرتين. */
export function decodeName(s: string | null | undefined): string {
  let out = String(s ?? '');
  for (let i = 0; i < 2; i++) {
    if (!/&(amp|lt|gt|quot|#39|#x27);/i.test(out)) break;
    out = out
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&#x27;/gi, "'");
  }
  return out;
}
