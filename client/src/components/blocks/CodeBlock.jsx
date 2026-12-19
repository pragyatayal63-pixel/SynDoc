export default function CodeBlock({ block, onChange }) {
  return (
    <pre
      className="block code"
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      spellCheck={false}
      onBlur={(e) => onChange(block.id, { text: e.currentTarget.textContent })}
    >
      {block.text}
    </pre>
  );
}
