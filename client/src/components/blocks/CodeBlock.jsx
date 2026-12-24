export default function CodeBlock({ block, locked, onChange }) {
  return (
    <pre
      className="block code"
      contentEditable={locked ? false : "plaintext-only"}
      suppressContentEditableWarning
      spellCheck={false}
      onBlur={(e) => onChange(block.id, { text: e.currentTarget.textContent })}
    >
      {block.text}
    </pre>
  );
}
