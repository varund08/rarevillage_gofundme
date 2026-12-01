export const CATEGORIES = [
  "Research",
  "Medical care",
  "Therapy",
  "Medication",
  "Equipment",
  "Travel for care",
  "Home & vehicle modifications",
  "Conference & advocacy",
  "Other",
] as const;

export const TEMPLATES = [
  {
    value: "STORY",
    name: "Our story",
    blurb: "A big photo up top and room to tell your family's story. Good for most families.",
  },
  {
    value: "JOURNEY",
    name: "Research journey",
    blurb: "Puts milestones and your research partner first. Good when you're funding a specific project.",
  },
  {
    value: "SIMPLE",
    name: "Short & simple",
    blurb: "A smaller photo and a quick read. Good for sharing in a text or on social media.",
  },
] as const;
