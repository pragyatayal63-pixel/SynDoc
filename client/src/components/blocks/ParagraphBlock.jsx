export default function ParagraphBlock({ block, onChange }) {
  return (
    <p
      className="block paragraph"
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => onChange(block.id, { text: e.currentTarget.textContent })}
    >
      {block.text}
    </p>
  );
}
