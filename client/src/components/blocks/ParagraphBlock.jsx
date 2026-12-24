export default function ParagraphBlock({ block, locked, onChange }) {
  return (
    <p
      className="block paragraph"
      contentEditable={!locked}
      suppressContentEditableWarning
      onBlur={(e) => onChange(block.id, { text: e.currentTarget.textContent })}
    >
      {block.text}
    </p>
  );
}
