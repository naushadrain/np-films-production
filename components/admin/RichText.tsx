"use client";
/** Small text editor for studio descriptions. Emits HTML, which the server cleans before saving. */
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

type Button = {
  label: string;
  title: string;
  active?: [name: string, attributes?: Record<string, unknown>];
  run: (editor: Editor) => void;
};
const buttons: Button[] = [
  { label: "B", title: "Bold", active: ["bold"], run: (e) => e.chain().focus().toggleBold().run() },
  { label: "I", title: "Italic", active: ["italic"], run: (e) => e.chain().focus().toggleItalic().run() },
  { label: "U", title: "Underline", active: ["underline"], run: (e) => e.chain().focus().toggleUnderline().run() },
  { label: "Heading", title: "Heading", active: ["heading", { level: 2 }], run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: "Subheading", title: "Subheading", active: ["heading", { level: 3 }], run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: "• List", title: "Bulleted list", active: ["bulletList"], run: (e) => e.chain().focus().toggleBulletList().run() },
  { label: "1. List", title: "Numbered list", active: ["orderedList"], run: (e) => e.chain().focus().toggleOrderedList().run() },
  { label: "Quote", title: "Quote", active: ["blockquote"], run: (e) => e.chain().focus().toggleBlockquote().run() },
  { label: "Link", title: "Add or remove link", active: ["link"], run: editLink },
  { label: "↶", title: "Undo", run: (e) => e.chain().focus().undo().run() },
  { label: "↷", title: "Redo", run: (e) => e.chain().focus().redo().run() },
];

function editLink(editor: Editor) {
  const href = window.prompt(
    "Link address (a page like /booking or a full https:// link). Leave empty to remove the link.",
    editor.getAttributes("link").href ?? "https://",
  );
  if (href === null) return;
  const chain = editor.chain().focus().extendMarkRange("link");
  if (!href.trim() || href.trim() === "https://") chain.unsetLink().run();
  else chain.setLink({ href: href.trim() }).run();
}

export default function RichText({
  value,
  onChange,
  label,
}: {
  /** Read once when the editor opens. Remount to load different text. */
  value: string;
  onChange: (html: string) => void;
  label: string;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: { openOnClick: false },
      }),
    ],
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "rich-input", role: "textbox", "aria-multiline": "true", "aria-label": label },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => buttons.map((b) => Boolean(b.active && e?.isActive(...b.active))),
  });
  return (
    <div className="rich-text">
      <div className="rich-tools" role="toolbar" aria-label={label + " formatting"}>
        {buttons.map((b, i) => (
          <button
            key={b.title}
            type="button"
            title={b.title}
            aria-label={b.title}
            aria-pressed={b.active ? Boolean(active?.[i]) : undefined}
            disabled={!editor}
            onClick={() => editor && b.run(editor)}
          >
            {b.label}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
