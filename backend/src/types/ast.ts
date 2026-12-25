export type ClientBlockType = 'heading' | 'paragraph' | 'code' | 'list';

export interface HeadingBlock {
  id: string;
  type: 'heading';
  level: 1 | 2 | 3;
  text: string;
}

export interface ParagraphBlock {
  id: string;
  type: 'paragraph';
  text: string;
}

export interface CodeBlock {
  id: string;
  type: 'code';
  language?: string;
  text: string;
}

export interface ListBlock {
  id: string;
  type: 'list';
  ordered: boolean;
  items: string[];
}

export type ClientBlock = HeadingBlock | ParagraphBlock | CodeBlock | ListBlock;

export type AstNodeType =
  | 'doc'
  | 'heading'
  | 'paragraph'
  | 'codeBlock'
  | 'bulletList'
  | 'orderedList'
  | 'listItem'
  | 'blockquote'
  | 'text';

export interface AstMark {
  type: 'bold' | 'italic' | 'code' | 'link';
  attrs?: {
    href?: string;
  };
}

export interface AstNode {
  type: AstNodeType;
  attrs?: Record<string, unknown>;
  text?: string;
  marks?: AstMark[];
  content?: AstNode[];
}
