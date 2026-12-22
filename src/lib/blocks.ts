// The sections that can be added below the first screen: what each is called,
// which fields its entries have, and what it starts with.
import { t } from "@/i18n";
import { uid } from "./ids";
import { type Samples } from "./samples";
import type { Block, BlockItem, BlockKind } from "./types";

type TextField = "title" | "text" | "note" | "price" | "label" | "url";

export interface FieldInfo {
  field: TextField;
  label: string;
  /** More than one line. */
  long?: boolean;
  hint?: string;
}

export interface BlockInfo {
  kind: BlockKind;
  label: string;
  description: string;
  /** Words on the button that adds an entry, and the name of an entry that has none yet. */
  add: string;
  entry: string;
  fields: readonly FieldInfo[];
  /** Whether an entry has a picture, and whether it is nothing without one. */
  picture?: "must" | "may";
  title: string;
  text: string;
  items: readonly Partial<Pick<BlockItem, TextField | "strong">>[];
}

export const BLOCKS: readonly BlockInfo[] = [
  {
    kind: "features",
    label: "Features",
    description: "What it does, in a few short entries side by side.",
    add: "Add a feature",
    entry: "Feature",
    fields: [
      { field: "title", label: "Title" },
      { field: "text", label: "Text", long: true },
    ],
    title: "Three good reasons",
    text: "",
    items: [
      { title: "Quick to start", text: "Two clicks and you are in. The third one is only for show." },
      { title: "Made for the phone", text: "Built for small screens first, and tested on a cracked one." },
      { title: "Yours to keep", text: "Take everything with you whenever you leave, in files that open anywhere." },
    ],
  },
  {
    kind: "questions",
    label: "Questions and answers",
    description: "A list of questions that open on a click.",
    add: "Add a question",
    entry: "Question",
    fields: [
      { field: "title", label: "Question" },
      { field: "text", label: "Answer", long: true },
    ],
    title: "Good questions",
    text: "",
    items: [
      { title: "When does it start?", text: "On the day shown above. Everybody on the list hears from us that morning." },
      { title: "What will it cost?", text: "Nothing until it opens. We tell you the price before we ask for it." },
      { title: "Can I try it earlier?", text: "A few people can. Answer our welcome email and say why it should be you." },
    ],
  },
  {
    kind: "pictures",
    label: "Pictures",
    description: "Up to 24 pictures, the first one large.",
    add: "Add pictures",
    entry: "Picture",
    fields: [
      { field: "title", label: "What the picture shows", hint: "Read out to people who cannot see it." },
      { field: "text", label: "Caption" },
    ],
    picture: "must",
    title: "A first look",
    text: "",
    items: [],
  },
  {
    kind: "team",
    label: "Team",
    description: "Names and roles, with a photo or the initials.",
    add: "Add a person",
    entry: "Person",
    fields: [
      { field: "title", label: "Name" },
      { field: "text", label: "Role" },
    ],
    picture: "may",
    title: "Who is behind it",
    text: "",
    items: [
      { title: "Mira Toast", text: "Has the ideas before breakfast" },
      { title: "Otis Lampshade", text: "Builds things, breaks few" },
      { title: "Juno Pickle", text: "Answers every email, even yours" },
    ],
  },
  {
    kind: "quote",
    label: "Quote",
    description: "One sentence that somebody said, set large.",
    add: "Add a quote",
    entry: "Quote",
    fields: [
      { field: "text", label: "What was said", long: true },
      { field: "title", label: "Who said it" },
      { field: "note", label: "Role or company" },
    ],
    picture: "may",
    title: "",
    text: "",
    items: [{ text: "“I only came to look, and now I have told the whole street.”", title: "Edda Crumb", note: "First customer" }],
  },
  {
    kind: "prices",
    label: "Prices",
    description: "Plans next to each other, one of them emphasised.",
    add: "Add a plan",
    entry: "Plan",
    fields: [
      { field: "title", label: "Name of the plan" },
      { field: "price", label: "Price" },
      { field: "note", label: "Note under the price" },
      { field: "text", label: "What is included", long: true, hint: "One line for each point." },
      { field: "label", label: "Words on the button", hint: "Leave empty for no button." },
      { field: "url", label: "Address the button opens" },
    ],
    title: "What it costs",
    text: "",
    items: [
      { title: "Taster", price: "$0", note: "for as long as you like", text: "One project\nAll the basics\nNo card needed" },
      { title: "Regular", price: "$9", note: "a month", text: "Ten projects\nEverything in Taster\nAnswers within a day", strong: true },
      { title: "Whole crew", price: "$29", note: "a month for five people", text: "As many projects as you like\nEverything in Regular\nOne bill for all" },
    ],
  },
  {
    kind: "text",
    label: "Text",
    description: "A heading and a few paragraphs.",
    add: "",
    entry: "",
    fields: [],
    title: "The story so far",
    text: "It began with a drawing on the back of a receipt. The receipt is gone, the idea stayed.\n\nSince then we have measured twice, cut once and drunk a great deal of tea. The rest you can see on the day we open.",
    items: [],
  },
];

export const blockInfo = (kind: BlockKind): BlockInfo => BLOCKS.find((one) => one.kind === kind) ?? BLOCKS[0];

export const newItem = (values: Partial<BlockItem> = {}): BlockItem => ({ title: "", text: "", note: "", price: "", label: "", url: "", image: null, strong: false, ...values, id: uid("it") });

/** A new section with its sample content, and the note which of its texts are samples. */
export function newBlock(kind: BlockKind): { block: Block; samples: Samples } {
  const info = blockInfo(kind);
  const samples: Record<string, string> = {};
  const id = uid("bl");
  const say = (place: string, key: string | undefined) => {
    if (key) samples[place] = key;
    return key ? t(key) : "";
  };
  const items = info.items.map((one) => {
    const item = newItem({ strong: one.strong ?? false });
    for (const { field } of info.fields) item[field] = say(`item.${item.id}.${field}`, one[field]);
    return item;
  });
  return { block: { id, kind, hidden: false, tone: kind === "quote" ? "accent" : "page", title: say(`block.${id}.title`, info.title), text: say(`block.${id}.text`, info.text), items }, samples };
}

/** The name of a section in a list: its heading, or what kind it is. */
export const blockName = (block: Block): string => block.title.trim() || t(blockInfo(block.kind).label);
