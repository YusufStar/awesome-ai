import {
  AudioLines,
  Blocks,
  Box,
  Clapperboard,
  Cpu,
  Gamepad2,
  GraduationCap,
  ImageIcon,
  Layers,
  MessagesSquare,
  PenLine,
  Plug,
  SquareTerminal,
  Telescope,
  Workflow,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// Look and feel per category, keyed by the slug of its README heading.
// A category missing here still works: it falls back to the default and the "More" group.
const meta: Record<string, { icon: LucideIcon; hue: number; group: string }> = {
  "chat-assistants": { icon: MessagesSquare, hue: 265, group: "use" },
  "search-research": { icon: Telescope, hue: 220, group: "use" },
  "writing-productivity": { icon: PenLine, hue: 190, group: "use" },
  "coding-agents-ides": { icon: SquareTerminal, hue: 150, group: "build" },
  "mcp-servers": { icon: Plug, hue: 170, group: "build" },
  "agent-skills-plugins": { icon: Blocks, hue: 130, group: "build" },
  "agent-frameworks": { icon: Workflow, hue: 105, group: "build" },
  "open-models-local-ai": { icon: Cpu, hue: 80, group: "build" },
  "llm-developer-tools": { icon: Wrench, hue: 55, group: "build" },
  "image-generation-editing": { icon: ImageIcon, hue: 35, group: "create" },
  "video-generation-editing": { icon: Clapperboard, hue: 15, group: "create" },
  "audio-music-voice": { icon: AudioLines, hue: 345, group: "create" },
  "3d-animation": { icon: Box, hue: 320, group: "create" },
  "game-development": { icon: Gamepad2, hue: 295, group: "create" },
  "learning-community": { icon: GraduationCap, hue: 240, group: "learn" },
};

export const categoryMeta = (slug: string) =>
  meta[slug] ?? { icon: Layers, hue: 250, group: "more" };

export const groups = [
  { id: "build", title: "Build with AI", blurb: "Coding agents, MCP servers, skills, frameworks and models." },
  { id: "create", title: "Create with AI", blurb: "Images, video, audio, 3D and games." },
  { id: "use", title: "Everyday AI", blurb: "Assistants, search and productivity." },
  { id: "learn", title: "Learn", blurb: "Courses, docs and communities." },
  { id: "more", title: "More", blurb: "" },
] as const;

export function groupCategories<T extends { slug: string }>(categories: T[]) {
  return groups
    .map((g) => ({ ...g, categories: categories.filter((c) => categoryMeta(c.slug).group === g.id) }))
    .filter((g) => g.categories.length > 0);
}
