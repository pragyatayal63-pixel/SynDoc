import ParagraphBlock from "./blocks/ParagraphBlock";
import HeadingBlock from "./blocks/HeadingBlock";
import CodeBlock from "./blocks/CodeBlock";
import ListBlock from "./blocks/ListBlock";

export default function Block({ block, locked = false, onChange }) {
  const props = { block, locked, onChange };
  switch (block.type) {
    case "heading":
      return <HeadingBlock {...props} />;
    case "paragraph":
      return <ParagraphBlock {...props} />;
    case "code":
      return <CodeBlock {...props} />;
    case "list":
      return <ListBlock {...props} />;
    default:
      return null;
  }
}
