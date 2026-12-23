export default function ListBlock({ block, locked, onChange }) {
  const Tag = block.ordered ? "ol" : "ul";

  function updateItem(index, text) {
    const items = block.items.map((item, i) => (i === index ? text : item));
    onChange(block.id, { items });
  }

  return (
    <Tag className="block list">
      {block.items.map((item, index) => (
        <li
          key={index}
          contentEditable={!locked}
          suppressContentEditableWarning
          onBlur={(e) => updateItem(index, e.currentTarget.textContent)}
        >
          {item}
        </li>
      ))}
    </Tag>
  );
}
