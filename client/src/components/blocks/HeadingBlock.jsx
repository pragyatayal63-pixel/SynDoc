export default function HeadingBlock({ block, locked, onChange }) {
  const Tag = block.level === 1 ? "h2" : "h3";
  return (
    <Tag
      className="block heading"
      contentEditable={!locked}
      suppressContentEditableWarning
      onBlur={(e) => onChange(block.id, { text: e.currentTarget.textContent })}
    >
      {block.text}
    </Tag>
  );
}
