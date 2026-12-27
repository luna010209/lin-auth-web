/** Lin AI's one-color symbol, the same artwork as public/logo/linai_symbol_mono.svg. It takes the text color. */
export function AssistantSymbol({ size = 28 }) {
  return (
    <svg viewBox="40 28 184 184" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M54 64A30 30 0 0 1 114 64V130Q114 146 130 146H172A30 30 0 0 1 172 206H80Q54 206 54 180ZM63 69.5V86.5A7.5 7.5 0 0 0 78 86.5V69.5A7.5 7.5 0 0 0 63 69.5ZM90 69.5V86.5A7.5 7.5 0 0 0 105 86.5V69.5A7.5 7.5 0 0 0 90 69.5Z"
      />
      <path d="M168 40Q174 78 212 84Q174 90 168 128Q162 90 124 84Q162 78 168 40Z" />
    </svg>
  );
}
