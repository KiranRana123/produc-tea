// Site settings. Edit this file; no build step needed.
window.PM_PULSE_CONFIG = {
  siteName: "Produc-Tea",
  tagline: "The tea behind tech.",
  motto: "Know what's happening. Understand why. Think like a PM.",

  // Companies you're interviewing at. Section 1 of each briefing is about these.
  // Add more later, e.g. ["Google", "Meta"]. Items tagged with any of these
  // companies get a highlight.
  focusCompanies: ["Google"],

  // Sections of a daily briefing, in order. Each item's "category" must be one of these ids.
  // "what"/"why" labels are used for the two sentences on each item.
  sections: [
    { id: "focus", title: "{focus}: last 24 hours", what: "What happened", why: "Why it matters for you" },
    { id: "bigtech", title: "FAANG & major AI company moves", what: "What happened", why: "Why it matters" },
    { id: "policy", title: "Policy & legal", what: "What changed", why: "What it means" },
    { id: "prep", title: "Interview prep", what: "", why: "" },
  ],

  // Who the site is for. `id` is what you put in each item's "segments" list.
  segments: [
    { id: "swe-to-pm", label: "SWE → PM" },
    { id: "student", label: "Students / APM" },
    { id: "pm", label: "PMs & Senior PMs" },
    { id: "everyone", label: "Product news" },
  ],

  // Optional email newsletter (free). Off until you set it up.
  // Buttondown example: formAction = "https://buttondown.com/api/emails/embed-subscribe/YOUR_USERNAME"
  // Any provider that accepts a plain HTML form POST with an "email" field works.
  newsletter: {
    enabled: false,
    formAction: "",
    emailFieldName: "email",
  },

  // Optional discussion under each issue, using Giscus (GitHub Discussions, free).
  // Get these values from https://giscus.app after enabling Discussions on your repo.
  giscus: {
    enabled: false,
    repo: "", // "your-username/produc-tea"
    repoId: "",
    category: "General",
    categoryId: "",
  },
};
