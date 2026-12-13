# Daily briefing prompt

Copy everything below the line into Claude (claude.ai with web search on, or Claude Code).
Replace `{{DATE}}` with today's date (YYYY-MM-DD) and `{{COMPANIES}}` with your focus
companies (currently Google). Save the JSON it returns as `data/issues/YYYY-MM-DD.json`,
then run `python3 scripts/build_index.py`.

---

Search for and deliver the daily PM interview prep briefing for {{DATE}}.

Audience: people preparing for product manager interviews at {{COMPANIES}}: students and
APM candidates, software engineers moving into PM, and experienced PMs. Always prioritize
news and moves most relevant to {{COMPANIES}}, their competitors, and the AI and product
trends they care about most.

Rules:
- Use only news published in the 24 hours before {{DATE}}. Search the web to find it.
- Every item must come from a source you actually found, with its real URL. Never make up
  an item, a quote, a number or a URL. If a section has no real news, give fewer items or none.
- Write plainly. Each "what" and "why" is one sentence.

**Section 1: {{COMPANIES}}** (category "focus"). Any news from the last 24 hours: product
launches, executive changes, earnings, partnerships, regulatory actions, or anything a PM
candidate should know before walking in. Up to 4 items.

**Section 2: FAANG and major AI company moves** (category "bigtech"). What did major tech
companies do strategically in the last 24 hours? Prioritize product launches,
acquisitions, partnerships, and competitive moves. One sentence on what happened and one
on why it matters. Up to 5 items.

**Section 3: Policy and legal** (category "policy"). What happened in AI regulation, legal
cases involving tech, or government actions? One sentence on what changed and one on what
it means. Up to 3 items.

End with two tasks for today:
1. Pick one item from sections 1 or 2 and frame it as a question to analyze:
   "Why would [company] do [this move] right now?" Add a one-line hint on angles to cover.
2. Name one AI or tech product from today's briefing worth 5 minutes of hands-on time,
   with its URL and what to look for.

For each item, `companies` lists the companies involved, and `segments` lists who it's most
useful for: "student" (APM candidates), "swe-to-pm", "pm" (experienced PMs), "everyone"
(general product news). Include every segment that applies.

Return only JSON, with no text before or after it, in exactly this shape:

```json
{
  "date": "{{DATE}}",
  "title": "Short headline for the day",
  "intro": "One or two sentences summarizing the day.",
  "items": [
    {
      "category": "focus",
      "title": "Headline",
      "what": "One sentence: what happened (or what changed, for policy).",
      "why": "One sentence: why it matters (or what it means, for policy).",
      "companies": ["Google"],
      "segments": ["student", "pm"],
      "url": "https://the-real-source-url",
      "source": "Publication name"
    }
  ],
  "tasks": {
    "question": { "text": "Why would [company] do [this move] right now?", "hint": "Angles to cover." },
    "tryProduct": { "name": "Product name", "url": "https://product-url", "why": "What to look for." }
  }
}
```

`category` is one of "focus", "bigtech", "policy".
