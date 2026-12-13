"use client";

import React, { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import { Node, mergeAttributes } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import ImageExt from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import LinkExt from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Highlighter,
  Heading2,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  ImagePlus,
  Video,
  Palette,
  Sparkles,
  Loader2,
  Youtube,
  Lightbulb,
  EyeOff,
  Mic,
  GraduationCap,
} from "lucide-react";
import DoodlePadModal from "./DoodlePadModal";
import AudioRecorderModal from "./AudioRecorderModal";
import { WRITING_PROMPTS } from "@/lib/themes";
import { analyzeWriting, type WritingReport } from "@/lib/writing-helper";

const VideoNode = Node.create({
  name: "video",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      src: { default: null },
      poster: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "video" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "video",
      mergeAttributes(HTMLAttributes, {
        controls: "true",
        playsinline: "true",
        preload: "metadata",
      }),
    ];
  },
});

const AudioNode = Node.create({
  name: "audioNote",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      src: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "audio" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "audio",
      mergeAttributes(HTMLAttributes, {
        controls: "true",
        preload: "metadata",
      }),
    ];
  },
});

const YouTubeNode = Node.create({
  name: "youtubeEmbed",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      videoId: { default: null },
    };
  },
  parseHTML() {
    return [
      {
        tag: "div.yt-embed",
        getAttrs: (el) => {
          if (typeof el === "string") return false;
          const iframe = el.querySelector("iframe");
          const src = iframe?.getAttribute("src") || "";
          const m = /embed\/([a-zA-Z0-9_-]{11})/.exec(src);
          return m ? { videoId: m[1] } : false;
        },
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    const id = HTMLAttributes.videoId;
    return [
      "div",
      { class: "yt-embed" },
      [
        "iframe",
        {
          src: `https://www.youtube-nocookie.com/embed/${id}`,
          title: "YouTube video",
          allow:
            "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
          allowfullscreen: "true",
        },
      ],
    ];
  },
});

const CalloutNode = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-callout": "true" }), 0];
  },
});

const SpoilerNode = Node.create({
  name: "spoiler",
  group: "block",
  atom: true,
  addAttributes() {
    return {
      label: { default: "👀 Spoiler / Secret (click to reveal)" },
      secret: { default: "" },
    };
  },
  parseHTML() {
    return [
      {
        tag: "details[data-spoiler]",
        getAttrs: (el) => {
          if (typeof el === "string") return false;
          const summary = el.querySelector("summary")?.textContent || "👀 Spoiler / Secret (click to reveal)";
          const p = el.querySelector("p")?.textContent || "";
          return { label: summary, secret: p };
        },
      },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "details",
      { "data-spoiler": "true" },
      ["summary", {}, HTMLAttributes.label || "👀 Spoiler / Secret (click to reveal)"],
      ["p", {}, HTMLAttributes.secret || ""],
    ];
  },
});

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = re.exec(url.trim());
    if (m) return m[1];
  }
  return null;
}

function countWordsFromHtml(html: string): number {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return 0;
  return text.split(" ").length;
}

interface RichEditorProps {
  value: string;
  onChange: (html: string) => void;
  isDark?: boolean;
}

export default function RichEditor({
  value,
  onChange,
  isDark = false,
}: RichEditorProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [doodleOpen, setDoodleOpen] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [promptTip, setPromptTip] = useState<string | null>(null);
  const [writingReport, setWritingReport] = useState<WritingReport | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Highlight,
      LinkExt.configure({ openOnClick: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
      ImageExt.configure({ allowBase64: false }),
      VideoNode,
      AudioNode,
      YouTubeNode,
      CalloutNode,
      SpoilerNode,
      Placeholder.configure({
        placeholder:
          "Start typing your story, drop photos or videos right here, or click Spark Me for an idea...",
      }),
    ],
    content: value,
    onUpdate({ editor: ed }) {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  async function uploadAndInsert(
    file: File | Blob,
    isDoodle = false,
    overrideName?: string
  ) {
    if (!editor) return;
    setUploading(
      isDoodle
        ? "Saving doodle..."
        : file.type.startsWith("audio/")
          ? "Saving voice note..."
          : file.type.startsWith("video/")
            ? "Compressing video (this can take a moment)..."
            : "Optimizing photo & stripping location data..."
    );
    try {
      const fd = new FormData();
      fd.append(
        "file",
        file,
        overrideName || (file instanceof File ? file.name : "doodle.png")
      );
      if (isDoodle) fd.append("isDoodle", "1");

      const res = await fetch("/api/media/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Upload failed");
        return;
      }

      if (data.kind === "video") {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "video",
            attrs: { src: data.url, poster: data.posterUrl || null },
          })
          .insertContent("<p></p>")
          .run();
      } else if (data.kind === "audio") {
        editor
          .chain()
          .focus()
          .insertContent({
            type: "audioNote",
            attrs: { src: data.url },
          })
          .insertContent("<p></p>")
          .run();
      } else {
        editor
          .chain()
          .focus()
          .setImage({ src: data.url, alt: isDoodle ? "Doodle" : "Photo" })
          .insertContent("<p></p>")
          .run();
      }
    } finally {
      setUploading(null);
    }
  }

  function insertYouTube() {
    if (!editor) return;
    const url = window.prompt("Paste a YouTube video link (e.g. https://youtu.be/...):");
    if (!url) return;
    const id = extractYouTubeId(url);
    if (!id) {
      alert("That doesn't look like a valid YouTube link.");
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent({ type: "youtubeEmbed", attrs: { videoId: id } })
      .insertContent("<p></p>")
      .run();
  }

  function insertCallout() {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: "callout",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "💡 Fun fact or highlight: " }],
          },
        ],
      })
      .run();
  }

  function insertSpoiler() {
    if (!editor) return;
    const label =
      window.prompt(
        "Spoiler box title (what people see before clicking):",
        "👀 Spoiler! Click to reveal"
      ) || "👀 Spoiler! Click to reveal";
    const secret = window.prompt("Hidden text inside the spoiler box:");
    if (!secret) return;
    editor
      .chain()
      .focus()
      .insertContent({ type: "spoiler", attrs: { label, secret } })
      .insertContent("<p></p>")
      .run();
  }

  function rollPrompt() {
    const random =
      WRITING_PROMPTS[Math.floor(Math.random() * WRITING_PROMPTS.length)];
    setPromptTip(random);
  }

  const wordCount = countWordsFromHtml(value);
  const readMins = Math.max(1, Math.round(wordCount / 180));

  const btnBase = isDark
    ? "p-2 rounded-lg text-slate-300 hover:bg-white/10 transition"
    : "p-2 rounded-lg text-slate-700 hover:bg-slate-200/70 transition";
  const btnActive = isDark
    ? "bg-indigo-500/30 text-cyan-300"
    : "bg-indigo-100 text-indigo-700";

  return (
    <div
      className={`rounded-2xl border overflow-hidden ${
        isDark
          ? "bg-slate-900/70 border-slate-700"
          : "bg-white border-slate-200 shadow-sm"
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files);
        for (const f of files) {
          if (f.type.startsWith("image/") || f.type.startsWith("video/")) {
            void uploadAndInsert(f);
          }
        }
      }}
    >
      {/* Toolbar */}
      <div
        className={`flex flex-wrap items-center gap-1 px-3 py-2 border-b ${
          isDark
            ? "bg-slate-950/60 border-slate-800"
            : "bg-slate-50 border-slate-200"
        }`}
      >
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBold().run()}
          className={`${btnBase} ${editor?.isActive("bold") ? btnActive : ""}`}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          className={`${btnBase} ${editor?.isActive("italic") ? btnActive : ""}`}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          className={`${btnBase} ${editor?.isActive("underline") ? btnActive : ""}`}
          title="Underline"
        >
          <UnderlineIcon className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleHighlight().run()}
          className={`${btnBase} ${editor?.isActive("highlight") ? btnActive : ""}`}
          title="Highlight"
        >
          <Highlighter className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-400/30 mx-1" />

        <button
          type="button"
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
          className={`${btnBase} ${editor?.isActive("heading", { level: 2 }) ? btnActive : ""}`}
          title="Heading"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          className={`${btnBase} ${editor?.isActive("bulletList") ? btnActive : ""}`}
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          className={`${btnBase} ${editor?.isActive("orderedList") ? btnActive : ""}`}
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleTaskList().run()}
          className={`${btnBase} ${editor?.isActive("taskList") ? btnActive : ""}`}
          title="Checklist"
        >
          <CheckSquare className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          className={`${btnBase} ${editor?.isActive("blockquote") ? btnActive : ""}`}
          title="Quote"
        >
          <Quote className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-400/30 mx-1" />

        <button
          type="button"
          onClick={() => imageInputRef.current?.click()}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-sky-500/15 text-sky-500 hover:bg-sky-500/25 transition"
        >
          <ImagePlus className="w-4 h-4" /> Photo
        </button>
        <button
          type="button"
          onClick={() => videoInputRef.current?.click()}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-violet-500/15 text-violet-400 hover:bg-violet-500/25 transition"
        >
          <Video className="w-4 h-4" /> Video
        </button>
        <button
          type="button"
          onClick={() => setDoodleOpen(true)}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-pink-500/15 text-pink-500 hover:bg-pink-500/25 transition"
        >
          <Palette className="w-4 h-4" /> Doodle
        </button>
        <button
          type="button"
          onClick={() => setAudioOpen(true)}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 transition"
          title="Record a voice note"
        >
          <Mic className="w-4 h-4" /> Voice
        </button>
        <button
          type="button"
          onClick={insertYouTube}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-red-500/15 text-red-500 hover:bg-red-500/25 transition"
          title="Embed a YouTube video"
        >
          <Youtube className="w-4 h-4" /> YouTube
        </button>
        <button
          type="button"
          onClick={insertCallout}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-indigo-500/15 text-indigo-400 hover:bg-indigo-500/25 transition"
          title="Insert a highlight callout box"
        >
          <Lightbulb className="w-4 h-4" /> Callout
        </button>
        <button
          type="button"
          onClick={insertSpoiler}
          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 transition"
          title="Insert a click-to-reveal spoiler box"
        >
          <EyeOff className="w-4 h-4" /> Spoiler
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => setWritingReport(analyzeWriting(value))}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-cyan-500/15 text-cyan-500 hover:bg-cyan-500/25 transition"
            title="Get friendly tips to polish your writing"
          >
            <GraduationCap className="w-4 h-4" /> Writing Helper
          </button>
          <button
            type="button"
            onClick={rollPrompt}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 transition"
          >
            <Sparkles className="w-4 h-4" /> Spark Me
          </button>
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            for (const f of files) void uploadAndInsert(f);
            e.target.value = "";
          }}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void uploadAndInsert(f);
            e.target.value = "";
          }}
        />
      </div>

      {promptTip && (
        <div className="px-4 py-2.5 bg-amber-500/15 border-b border-amber-500/25 flex items-center justify-between gap-3 text-sm">
          <div>
            <span className="font-bold text-amber-500 mr-2">💡 Writing Spark:</span>
            <span className={isDark ? "text-amber-100" : "text-amber-950"}>
              {promptTip}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={rollPrompt}
              className="text-xs font-semibold underline text-amber-500"
            >
              Another
            </button>
            <button
              type="button"
              onClick={() => setPromptTip(null)}
              className="text-xs opacity-60 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {writingReport && (
        <div className="px-4 py-3 bg-cyan-500/10 border-b border-cyan-500/25 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-cyan-500">
              📝 Writing Helper · {writingReport.wordCount} words · {writingReport.sentenceCount} sentences
            </span>
            <button
              type="button"
              onClick={() => setWritingReport(null)}
              className="opacity-60 hover:opacity-100 font-semibold"
            >
              Close
            </button>
          </div>
          <ul className="space-y-1">
            {writingReport.tips.map((t, idx) => (
              <li
                key={idx}
                className={isDark ? "text-slate-200" : "text-slate-800"}
              >
                <span className="mr-1.5">{t.type === "praise" ? "🌟" : "💡"}</span>
                {t.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {uploading && (
        <div className="px-4 py-2 bg-indigo-500/15 border-b border-indigo-500/25 flex items-center gap-2 text-xs font-semibold text-indigo-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          {uploading}
        </div>
      )}

      <div className="p-5 min-h-[320px] blog-prose">
        <EditorContent editor={editor} />
      </div>

      {/* Live Word Count Footer */}
      <div
        className={`px-4 py-2 border-t flex items-center justify-between text-xs ${
          isDark
            ? "bg-slate-950/40 border-slate-800 text-slate-400"
            : "bg-slate-50 border-slate-200 text-slate-500"
        }`}
      >
        <span>Tip: Drag & drop photos or videos right into the editor</span>
        <span className="font-bold">
          {wordCount} {wordCount === 1 ? "word" : "words"} · ~{readMins} min read
        </span>
      </div>

      <DoodlePadModal
        open={doodleOpen}
        onClose={() => setDoodleOpen(false)}
        onSave={async (blob) => {
          await uploadAndInsert(blob, true);
        }}
      />

      <AudioRecorderModal
        open={audioOpen}
        onClose={() => setAudioOpen(false)}
        onSave={async (blob, filename) => {
          await uploadAndInsert(blob, false, filename);
        }}
      />
    </div>
  );
}
