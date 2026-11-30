export type JournalContentBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "mermaid"; code: string; caption?: string };

export type JournalPost = {
  slug: string;
  title: string;
  seoTitle?: string;
  description: string;
  excerpt: string;
  date: string;
  updatedDate?: string;
  readTime: string;
  category: string;
  keywords?: string[];
  quickAnswer?: string;
  coverImage?: string;
  coverAlt?: string;
  href?: string;
  content?: JournalContentBlock[];
  published: boolean;
};

export const journalPosts: JournalPost[] = [
  {
    slug: "production-readiness-architecture-audit",
    title: "I Built a Production-Ready Architecture. Then I Audited It.",
    seoTitle: "Production Readiness Architecture Audit | Anvik Labs",
    description:
      "A practical production readiness audit checklist covering caching, pagination, security, observability, and reliability lessons from a real project.",
    excerpt:
      "Why implementing system design features is only half the job. A practical look at auditing a working Resources page for real production readiness.",
    date: "2026-11-24",
    updatedDate: "2026-11-24",
    readTime: "8 min read",
    category: "Engineering",
    keywords: [
      "production readiness audit",
      "system design audit",
      "architecture audit checklist",
      "web application reliability",
      "caching and observability",
    ],
    quickAnswer:
      "A production-ready architecture is not proven by features working on the happy path. It becomes trustworthy only after auditing failures, caching, pagination, security, observability, and deployment behavior with evidence.",
    content: [
      {
        type: "paragraph",
        text: "Why implementing system design features is only half the job.",
      },
      {
        type: "paragraph",
        text: "When I started building my Resources page, my main concern was simple: make everything work.",
      },
      {
        type: "paragraph",
        text: "The page had three major sections: Courses, Notes, and 3D Models. The architecture was straightforward: React → Express.js → Prisma → PostgreSQL. I was using React Router for navigation, Clerk for authentication, Sharp for image processing, and Vercel for deployment.",
      },
      {
        type: "paragraph",
        text: "Whenever someone opened the Resources page, the frontend made three API requests in parallel to fetch the available resources. It worked. But as I started thinking about production, I realized that working functionality and production readiness are two very different things.",
      },
      {
        type: "paragraph",
        text: "A system can work perfectly with a small dataset and still struggle when traffic increases, APIs fail, users navigate away during requests, or the database becomes unavailable. That made me revisit the architecture.",
      },
      {
        type: "mermaid",
        caption: "Initial Resources page architecture",
        code: `flowchart TD
    U["User"] --> R["React Frontend"]
    R --> E["Express.js API"]
    E --> P["Prisma ORM"]
    P --> DB[("PostgreSQL")]

    R -.-> RR["React Router"]
    R -.-> C["Clerk Authentication"]
    E -.-> S["Sharp Image Processing"]
    E -.-> V["Vercel Deployment"]

    style R fill:#29213D,stroke:#9B7AFF,color:#fff
    style E fill:#29213D,stroke:#9B7AFF,color:#fff
    style DB fill:#183B35,stroke:#55C9A5,color:#fff`,
      },
      { type: "heading", text: "1. Looking beyond the happy path" },
      {
        type: "paragraph",
        text: "I started reviewing the Resources page from a system design perspective. Instead of asking whether the page worked, I started asking different questions:",
      },
      {
        type: "list",
        items: [
          "What happens if one API fails?",
          "What happens if the user refreshes the page?",
          "Are we downloading the entire course catalogue?",
          "What happens when multiple users search simultaneously?",
          "Can public APIs be abused?",
          "Does a 304 response actually save database work?",
          "Can the application recover from temporary failures?",
          "How will I know when something breaks in production?",
        ],
      },
      {
        type: "mermaid",
        caption: "Original request flow and missing production capabilities",
        code: `flowchart TD
    A["User Opens Resources Page"] --> B["React Frontend"]
    B --> C["Promise.all()"]
    C --> D["Courses API"]
    C --> E["Notes API"]
    C --> F["3D Models API"]

    D --> G["Single Loading Flow"]
    E --> G
    F --> G

    G --> H{"Did Every Request Succeed?"}
    H -->|Yes| I["Render Resources"]
    H -->|No| J["Entire Request Flow Can Fail"]

    K["Missing Capabilities"] --> L["No Shared Client Cache"]
    K --> M["No Pagination"]
    K --> N["No Request Cancellation"]
    K --> O["Frontend Search and Filtering"]

    style J fill:#542626,stroke:#F87171,color:#fff
    style K fill:#29213D,stroke:#9B7AFF,color:#fff`,
      },
      {
        type: "paragraph",
        text: "These questions exposed several architectural gaps. The original implementation had HTTP caching through Cache-Control and ETags, but no shared client-side cache. There was no pagination for the course listing. The page used Promise.all(), meaning one failed request could affect the entire loading flow. There was no proper request cancellation, and search and filtering were handled on the frontend. I also needed better rate limiting, observability, and security controls. The application worked, but I hadn't fully considered what would happen under real production conditions.",
      },
      { type: "heading", text: "2. Evolving the architecture" },
      {
        type: "paragraph",
        text: "I started addressing these problems one by one.",
      },
      { type: "heading", text: "Client-side data management" },
      {
        type: "paragraph",
        text: "I introduced TanStack Query to manage resource requests. The objective wasn't simply to add another library. I wanted a shared cache, better request management, background refetching, and independent loading and error states. I also separated Courses, Notes and Models into independent queries. Now, a failure in the Notes API should not prevent Courses and Models from loading.",
      },
      {
        type: "paragraph",
        text: "I worked on bounded retries, exponential backoff, timeouts, request cancellation and stale-data fallback. One important behavior I wanted was this: if a background request fails, don't immediately remove the data users already have. Keep the cached data visible while recovery happens.",
      },
      {
        type: "mermaid",
        caption: "Client-side data management with TanStack Query",
        code: `flowchart TD
    U["User"] --> R["React Resources Page"]

    R --> Q["TanStack Query"]

    Q --> C["Courses Query"]
    Q --> N["Notes Query"]
    Q --> M["3D Models Query"]

    C --> CA["Courses Cache"]
    N --> NA["Notes Cache"]
    M --> MA["Models Cache"]

    C --> API1["Courses API"]
    N --> API2["Notes API"]
    M --> API3["Models API"]

    API1 --> DB[("PostgreSQL")]
    API2 --> DB
    API3 --> DB

    C -.-> RET["Bounded Retries"]
    N -.-> RET
    M -.-> RET

    RET --> BACK["Exponential Backoff"]
    RET --> TIME["Request Timeouts"]
    RET --> STALE["Stale Data Fallback"]

    style Q fill:#29213D,stroke:#9B7AFF,color:#fff
    style CA fill:#183B35,stroke:#55C9A5,color:#fff
    style NA fill:#183B35,stroke:#55C9A5,color:#fff
    style MA fill:#183B35,stroke:#55C9A5,color:#fff`,
      },
      { type: "heading", text: "Backend pagination" },
      {
        type: "paragraph",
        text: "Fetching every published course might be acceptable with a small catalogue, but it isn't a sustainable approach as the dataset grows. I moved toward cursor-based pagination with a default page size of 12, stable ordering, a unique tie-breaker, cursor-based database queries, and a response containing items, nextCursor and hasMore. This allows the frontend to request additional courses instead of downloading the entire catalogue.",
      },
      {
        type: "mermaid",
        caption: "Cursor-based pagination flow",
        code: `sequenceDiagram
    autonumber
    actor User
    participant UI as React Frontend
    participant API as Express API
    participant DB as PostgreSQL

    User->>UI: Open Courses
    UI->>API: GET /courses?limit=12
    API->>DB: Fetch first 12 records
    DB-->>API: Records + next cursor
    API-->>UI: Items, nextCursor, hasMore
    UI-->>User: Display 12 courses

    User->>UI: Load More
    UI->>API: GET /courses?limit=12&cursor=xyz
    API->>DB: Fetch next 12 records
    DB-->>API: Next records + cursor
    API-->>UI: Next page response
    UI-->>User: Append next 12 courses`,
      },
      { type: "heading", text: "Backend search and filtering" },
      {
        type: "paragraph",
        text: "Frontend filtering works when the complete dataset is already available. But as the catalogue grows, downloading everything just to filter it in the browser becomes inefficient. I wanted search, filtering and sorting to happen at the backend, with PostgreSQL returning only the relevant results. Debouncing search input also became important. Instead of sending a request on every keystroke, the application waits briefly after the user stops typing.",
      },
      { type: "heading", text: "Rate limiting and security" },
      {
        type: "paragraph",
        text: "Public APIs introduce another concern: abuse. I considered separate rate-limit policies for anonymous and authenticated users. Anonymous users should have stricter IP-based limits, while authenticated users can have higher limits based on verified Clerk identity. But application-level rate limiting is not the same as DDoS protection. That requires thinking about protection at the CDN and WAF layers too. I also revisited authorization, image processing, SSRF protection, CSP and the handling of paid course content.",
      },
      {
        type: "mermaid",
        caption: "Rate limiting and security layers",
        code: `flowchart TD
    U["Incoming User Request"] --> CDN["CDN Layer"]
    CDN --> WAF["Web Application Firewall"]
    WAF --> RL["Rate Limiter"]

    RL --> AUTH{"Authenticated?"}

    AUTH -->|Yes| CLERK["Verify Clerk Identity"]
    AUTH -->|No| IP["Anonymous IP-Based Limits"]

    CLERK --> API["Express.js API"]
    IP --> API

    API --> AUTHZ["Authorization Checks"]
    AUTHZ --> SSRF["SSRF Protection"]
    SSRF --> DB[("PostgreSQL")]

    API -.-> CSP["Content Security Policy"]
    API -.-> IMG["Secure Image Processing"]

    style WAF fill:#29213D,stroke:#9B7AFF,color:#fff
    style RL fill:#29213D,stroke:#9B7AFF,color:#fff
    style DB fill:#183B35,stroke:#55C9A5,color:#fff`,
      },
      { type: "heading", text: "Caching beyond the browser" },
      {
        type: "paragraph",
        text: "Another important lesson was understanding that caching isn't a single feature. There are different layers: TanStack Query's in-memory cache, IndexedDB persistence if required, browser HTTP caching, CDN/shared caching, and backend caching where justified. Each solves a different problem.",
      },
      {
        type: "paragraph",
        text: "For the initial implementation, I chose to defer IndexedDB rather than introduce persistent caching before it was necessary. I also realized that an ETag returning HTTP 304 does not automatically mean PostgreSQL was skipped. If the server queries the database before generating the ETag, the database work has already happened. That distinction matters.",
      },
      {
        type: "mermaid",
        caption: "Caching layers across the system",
        code: `flowchart TD
    U["User"] --> F["React Frontend"]

    F --> TQ["TanStack Query Cache"]
    TQ --> HTTP["Browser HTTP Cache"]
    HTTP --> CDN["CDN / Shared Cache"]
    CDN --> API["Express.js Backend"]

    API --> BC["Backend Cache (When Justified)"]
    BC --> DB[("PostgreSQL")]

    TQ -.-> IDB["IndexedDB Persistence (Deferred)"]

    HTTP -.-> ETag["ETag / Conditional Requests"]
    ETag -.-> STATUS["HTTP 304 Not Modified"]

    style TQ fill:#29213D,stroke:#9B7AFF,color:#fff
    style CDN fill:#183B35,stroke:#55C9A5,color:#fff
    style DB fill:#183B35,stroke:#55C9A5,color:#fff`,
      },
      {
        type: "heading",
        text: "3. The part I almost overlooked: auditing the implementation",
      },
      {
        type: "paragraph",
        text: "After working through the architecture, I wanted to know whether the implementation actually matched the design. Not whether the packages were installed. Not whether the configuration files existed. Not whether the feature names appeared in the code. I wanted to verify the complete execution flow.",
      },
      {
        type: "paragraph",
        text: "So I used OpenCode to perform a repository-level system design audit. I deliberately split the audit into seven parts and instructed the agent to inspect the actual code, trace requests across layers, identify missing safeguards, and provide evidence using file paths and line numbers. I also made one rule explicit: do not modify anything during the audit. I wanted findings, not automatic fixes.",
      },
      {
        type: "table",
        headers: ["Part", "What I audited"],
        rows: [
          ["1", "Repository and architecture verification"],
          ["2", "Frontend reliability and caching"],
          ["3", "Backend APIs, pagination and database"],
          ["4", "HTTP caching, CDN and image processing"],
          ["5", "Authentication, authorization and security"],
          ["6", "Observability, resilience and scalability"],
          ["7", "Final production readiness assessment"],
        ],
      },
      {
        type: "mermaid",
        caption: "Repository-level system design audit flow",
        code: `flowchart TD
    A["OpenCode AI Agent"] --> B["Repository Inspection"]

    B --> C["Frontend Audit"]
    B --> D["Backend Audit"]
    B --> E["Database Audit"]
    B --> F["Security Audit"]
    B --> G["Infrastructure Audit"]

    C --> H["Trace Actual Execution Flow"]
    D --> H
    E --> H
    F --> H
    G --> H

    H --> I["Identify Architectural Gaps"]
    I --> J["Collect File Paths and Line Numbers"]
    J --> K["Generate Audit Findings"]

    K --> L["Production Readiness Assessment"]

    M["Audit Rule: No Code Modifications"] -.-> A

    style A fill:#29213D,stroke:#9B7AFF,color:#fff
    style L fill:#183B35,stroke:#55C9A5,color:#fff`,
      },
      { type: "heading", text: "4. What the audit taught me" },
      {
        type: "paragraph",
        text: "The most important lesson was that an implementation can be partially correct while the overall architecture remains incomplete. For example: having TanStack Query installed doesn't prove caching is configured correctly; having an AbortController doesn't prove every fetch request consumes its signal; having cursor fields in an API response doesn't prove pagination is actually cursor-based; having Cache-Control headers doesn't prove CDN caching works; having Redis doesn't prove rate limiting is distributed correctly; having Clerk doesn't mean paid content is protected; having structured logs doesn't mean the system has complete observability; passing tests doesn't prove the application can handle production traffic.",
      },
      {
        type: "paragraph",
        text: "The audit highlighted areas needing investigation: database migration consistency, verified cursor pagination and backend search/filtering, rate limiting and SSRF protection, preventing long-lived cache headers on errors, request-level logs/metrics/alerting, and deployment-level CDN/WAF/CSP confirmation.",
      },
      { type: "heading", text: "5. What I would do differently next time" },
      {
        type: "paragraph",
        text: "If I were starting this system again, I would define production requirements much earlier. Before implementing a feature, I would ask: What problem does this solve? Which layer should own the responsibility? What happens when this component fails? How will the behavior be tested? How will I observe it in production? What evidence will prove that it works?",
      },
      {
        type: "paragraph",
        text: "I would also avoid introducing infrastructure just because it is popular. Not every application needs microservices, Kubernetes, Redis caching or a complicated distributed architecture. Sometimes a well-structured modular backend, a properly configured database, sensible caching and good observability are enough. The goal should be to solve actual engineering problems, not to make the architecture look impressive.",
      },
      { type: "heading", text: "Final takeaway" },
      {
        type: "paragraph",
        text: "This exercise changed my understanding of system design. Earlier, I mostly thought about how different components communicate and how to make the application work. Now, I think much more about failure scenarios, data consistency, security boundaries, resource constraints, observability and operational behavior.",
      },
      {
        type: "paragraph",
        text: "Building a feature proves that it works. Auditing its architecture helps establish whether it can be trusted. I'm still working through the production-readiness gaps, but the process itself has been valuable. Because production engineering isn't just about choosing the right technologies. It's about understanding what happens when those technologies don't behave as expected.",
      },
      {
        type: "paragraph",
        text: "I'd be interested in hearing from engineers who have taken an application from a working implementation to production. What do you usually audit first: database performance, caching, security, reliability or observability?",
      },
      {
        type: "mermaid",
        caption: "Production-ready architecture overview",
        code: `flowchart TD
    U["Users"] --> CDN["CDN / WAF"]
    CDN --> FE["React Frontend"]

    FE --> TQ["TanStack Query"]
    TQ --> API["Express.js API"]

    API --> AUTH["Clerk Authentication"]
    API --> RL["Rate Limiting"]
    API --> PAG["Pagination / Search / Filtering"]

    PAG --> ORM["Prisma ORM"]
    ORM --> DB[("PostgreSQL")]

    API --> CACHE["Backend Cache"]
    CACHE --> DB

    API --> IMG["Sharp Image Processing"]

    API --> OBS["Logs / Metrics / Monitoring"]
    DB --> OBS

    OBS --> ALERT["Alerts and Diagnostics"]

    style CDN fill:#29213D,stroke:#9B7AFF,color:#fff
    style API fill:#29213D,stroke:#9B7AFF,color:#fff
    style DB fill:#183B35,stroke:#55C9A5,color:#fff
    style OBS fill:#183B35,stroke:#55C9A5,color:#fff`,
      },
    ],
    published: true,
  },
  {
  slug: "building-dr-color-engine",
  title: "Building a Color Engine That Designers Can Actually Work With",
  seoTitle: "Building @dr/color-engine | Anvik Labs",
  description:
    "The engineering behind @dr/color-engine, a client-side color generation engine built for Designers Room. A look at OKLCH, color harmony, shade generation, overrides, contrast utilities, and versioning.",
  excerpt:
    "I wanted to build a color engine that could do more than generate a few shades from a HEX value. This is how I approached the problem, the decisions behind the implementation, and what I would change in the next version.",
  date: "2026-11-30",
  updatedDate: "2026-11-30",
  readTime: "10 min read",
  category: "Engineering",
  keywords: [
    "color palette generator",
    "OKLCH color generation",
    "color engine",
    "color system generator",
    "color harmony algorithm",
    "design system colors",
    "Anvik Labs",
    "Designers Room",
  ],
  quickAnswer:
    "@dr/color-engine is a client-side color generation engine built for Designers Room. It generates structured color scales, semantic colors, and harmony-based palettes using OKLCH, while supporting manual overrides, locked shades, color conversions, and contrast utilities.",
  content: [
    {
      type: "paragraph",
      text: "I wanted to build a color system generator for Designers Room. Not another tool that takes a HEX value and returns a handful of lighter and darker colors. I wanted something that could generate a structured color system, let designers control individual values, and keep those decisions intact when the palette changes.",
    },
    {
      type: "paragraph",
      text: "Designers Room is a product of Anvik Labs, and @dr/color-engine is the engine behind its color system generation. I built it as a separate package because I didn't want the color generation logic tied directly to the interface. The UI should be able to change without having to rewrite the underlying color logic.",
    },
    {
      type: "paragraph",
      text: "That separation also gave me a clearer engineering problem to solve: define a configuration, generate a palette from it, and make the result predictable enough that the same configuration always produces the same output.",
    },
    {
      type: "mermaid",
      caption: "Where the color engine fits inside Designers Room",
      code: `flowchart TD
    U["Designer"] --> UI["Designers Room UI"]
    UI --> CFG["Palette Configuration"]
    CFG --> ENGINE["@dr/color-engine"]
    ENGINE --> OUT["Generated Palette"]
    OUT --> UI

    UI --> STORE["Configuration Storage"]
    STORE --> CFG

    style UI fill:#29213D,stroke:#9B7AFF,color:#fff
    style ENGINE fill:#183B35,stroke:#55C9A5,color:#fff
    style OUT fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "heading",
      text: "1. Separating configuration from generation",
    },
    {
      type: "paragraph",
      text: "One of the first decisions was to keep the engine client-side. The backend doesn't need to calculate or store generated palettes. It only needs to store the configuration that describes how a palette should be generated.",
    },
    {
      type: "paragraph",
      text: "That configuration contains the base colors, harmony mode, shade overrides, semantic overrides, locked values, and theme-related settings. The engine takes this configuration and produces a GeneratedPalette.",
    },
    {
      type: "paragraph",
      text: "I preferred this approach because palette generation is deterministic. There is no reason to make a network request every time someone changes a color or adjusts a shade. The interface can generate the result immediately, while the backend remains responsible for persisting the user's configuration.",
    },
    {
      type: "mermaid",
      caption: "Configuration-driven palette generation",
      code: `flowchart TD
    A["PaletteConfig"] --> B["@dr/color-engine"]
    B --> C["Generate Color Scales"]
    B --> D["Generate Semantic Colors"]
    B --> E["Apply Overrides"]
    B --> F["Preserve Locked Values"]

    C --> G["GeneratedPalette"]
    D --> G
    E --> G
    F --> G

    G --> H["Designers Room Preview"]
    A --> I["Backend Storage"]

    style B fill:#29213D,stroke:#9B7AFF,color:#fff
    style G fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "paragraph",
      text: "This also makes the engine easier to test. I can pass a configuration into the generator and inspect the output without needing a database, API server, or browser interface.",
    },
    {
      type: "heading",
      text: "2. Defining the color system",
    },
    {
      type: "paragraph",
      text: "I settled on four main color scales: primary, secondary, accent, and neutral. Each scale contains eleven shades, from 50 to 950.",
    },
    {
      type: "paragraph",
      text: "The idea was to give the designer a complete scale rather than a collection of unrelated colors. A primary color can be used for the main brand identity, secondary and accent colors can add variation, and the neutral scale provides the foundation for surfaces, borders, and text.",
    },
    {
      type: "table",
      headers: ["Scale", "Purpose"],
      rows: [
        ["Primary", "The main brand color and its tonal range"],
        ["Secondary", "A supporting color generated through the selected harmony"],
        ["Accent", "An additional color for emphasis and variation"],
        ["Neutral", "A tinted grayscale scale for surfaces and structure"],
      ],
    },
    {
      type: "paragraph",
      text: "Alongside these scales, I added four semantic colors: success, warning, error, and info. These are handled separately because their meaning should remain recognizable regardless of the selected brand color.",
    },
    {
      type: "mermaid",
      caption: "The generated color system",
      code: `flowchart TD
    P["Generated Palette"] --> S["Color Scales"]
    P --> SEM["Semantic Colors"]

    S --> PR["Primary: 50–950"]
    S --> SE["Secondary: 50–950"]
    S --> AC["Accent: 50–950"]
    S --> NE["Neutral: 50–950"]

    SEM --> SU["Success"]
    SEM --> WA["Warning"]
    SEM --> ER["Error"]
    SEM --> IN["Info"]

    style P fill:#29213D,stroke:#9B7AFF,color:#fff
    style S fill:#183B35,stroke:#55C9A5,color:#fff
    style SEM fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "heading",
      text: "3. Why I chose OKLCH",
    },
    {
      type: "paragraph",
      text: "The color space was an important decision. I didn't want to generate shades by simply mixing a color with white or black. That approach can produce uneven results, especially when the goal is to create a scale that feels visually consistent.",
    },
    {
      type: "paragraph",
      text: "I used OKLCH as the main working color space. It gives me separate controls for lightness, chroma, and hue. That makes it easier to generate a tonal scale while keeping the color's character relatively consistent.",
    },
    {
      type: "paragraph",
      text: "For each shade, the engine uses a predefined lightness target. The scale moves from very light at 50 to very dark at 950. Chroma follows a sine-shaped curve so saturation doesn't remain constant across every shade. I also apply a small lightness bias based on the source color.",
    },
    {
      type: "table",
      headers: ["Shade", "Target lightness"],
      rows: [
        ["50", "0.97"],
        ["100", "0.94"],
        ["200", "0.88"],
        ["300", "0.81"],
        ["400", "0.72"],
        ["500", "0.63"],
        ["600", "0.54"],
        ["700", "0.45"],
        ["800", "0.36"],
        ["900", "0.28"],
        ["950", "0.18"],
      ],
    },
    {
      type: "paragraph",
      text: "I used culori for color conversion and formatting. Chroma is clamped during generation to avoid values that produce problematic colors when converted into the target output space. This is a practical constraint, although it isn't the same as calculating the maximum available chroma for every hue and lightness combination.",
    },
    {
      type: "mermaid",
      caption: "How an individual color scale is generated",
      code: `flowchart TD
    A["Base Color"] --> B["Convert to OKLCH"]
    B --> C["Read Lightness, Chroma, Hue"]
    C --> D["Apply Shade Lightness Targets"]
    D --> E["Apply Lightness Bias"]
    E --> F["Calculate Chroma Curve"]
    F --> G["Clamp Chroma"]
    G --> H["Convert and Format with culori"]
    H --> I["11 Generated Shades"]

    style B fill:#29213D,stroke:#9B7AFF,color:#fff
    style G fill:#29213D,stroke:#9B7AFF,color:#fff
    style I fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "paragraph",
      text: "I also had to account for hue drift. Secondary and accent colors can shift slightly across their tonal scales. Without that, some colors can feel flat or lose their character as they move from light to dark.",
    },
    {
      type: "heading",
      text: "4. Generating color harmony",
    },
    {
      type: "paragraph",
      text: "A color system shouldn't require the designer to manually choose every supporting color. I added harmony modes to generate secondary and accent base colors from the primary color.",
    },
    {
      type: "paragraph",
      text: "The available modes are analogous, complementary, triadic, split-complementary, and monochrome. For example, analogous generation uses nearby hues. In the current implementation, the secondary and accent hues are offset by +30 and -30 degrees. Complementary generation places the secondary hue 180 degrees away from the primary.",
    },
    {
      type: "paragraph",
      text: "I also made sure the designer isn't forced to use generated harmony. Secondary and accent base colors can be supplied manually. The harmony mode provides a starting point, not a restriction.",
    },
    {
      type: "table",
      headers: ["Harmony mode", "Approach"],
      rows: [
        ["Analogous", "Uses nearby hues around the primary"],
        ["Complementary", "Uses an opposing hue"],
        ["Triadic", "Uses three hues distributed around the color wheel"],
        ["Split-complementary", "Uses two hues around the complementary position"],
        ["Monochrome", "Uses variations of the same hue"],
      ],
    },
    {
      type: "mermaid",
      caption: "Harmony generation flow",
      code: `flowchart TD
    A["Primary Base Color"] --> B{"Harmony Mode"}

    B --> C["Analogous"]
    B --> D["Complementary"]
    B --> E["Triadic"]
    B --> F["Split Complementary"]
    B --> G["Monochrome"]

    C --> H["Generated Secondary and Accent"]
    D --> H
    E --> H
    F --> H
    G --> H

    I["Manual Secondary / Accent"] --> J["Use Supplied Base Colors"]
    H --> K["Generate Color Scales"]
    J --> K

    style B fill:#29213D,stroke:#9B7AFF,color:#fff
    style K fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "heading",
      text: "5. Building a neutral scale",
    },
    {
      type: "paragraph",
      text: "Neutral colors are easy to overlook in a palette generator, but they have a significant impact on how a design system feels. A neutral scale derived from the primary color can give the interface a subtle warm or cool character without making every surface look tinted.",
    },
    {
      type: "paragraph",
      text: "I derive the neutral scale from the primary color, reduce its chroma, and allow a warm, cool, or neutral tint option. This keeps the neutral scale connected to the palette while making it less saturated than the main brand colors.",
    },
    {
      type: "paragraph",
      text: "The current implementation reduces chroma but doesn't enforce a minimum chroma floor. That means some neutral scales can become nearly grayscale, depending on the source color and settings.",
    },
    {
      type: "heading",
      text: "6. Semantic colors need their own rules",
    },
    {
      type: "paragraph",
      text: "Success, warning, error, and info colors have a different job from brand colors. Their meaning needs to remain familiar, so I didn't generate them by simply rotating the primary hue.",
    },
    {
      type: "paragraph",
      text: "Instead, I use fixed hue anchors: success at 150 degrees, warning at 88 degrees, error at 28 degrees, and info at 255 degrees. Lightness and chroma are derived in relation to the primary color, while a deterministic seed rotation helps vary the generated result. Manual semantic overrides are supported too.",
    },
    {
      type: "table",
      headers: ["Semantic role", "Hue anchor"],
      rows: [
        ["Success", "150°"],
        ["Warning", "88°"],
        ["Error", "28°"],
        ["Info", "255°"],
      ],
    },
    {
      type: "paragraph",
      text: "The important distinction is that the semantic role determines the general color direction, while the primary palette influences the generated color characteristics. A designer can still replace any semantic base color manually.",
    },
    {
      type: "heading",
      text: "7. Overrides and locked shades",
    },
    {
      type: "paragraph",
      text: "This was one of the more important parts of the engine. Generating a palette is relatively straightforward. Keeping a designer's manual decisions intact while regenerating it is harder.",
    },
    {
      type: "paragraph",
      text: "I separated overrides from locks. Overrides let the designer specify a value at different levels: an entire role base, an individual shade, or a semantic base color. Locks determine which existing values should be preserved during regeneration.",
    },
    {
      type: "paragraph",
      text: "That distinction matters. A value can be manually overridden without necessarily being locked forever. A lock is specifically about protecting that value when the rest of the palette is regenerated.",
    },
    {
      type: "mermaid",
      caption: "Regenerating a palette while preserving locked values",
      code: `flowchart TD
    A["User Changes Base Color"] --> B["Start Regeneration"]
    B --> C["Generate New Palette"]
    C --> D{"Is Value Locked?"}

    D -->|Yes| E["Preserve Existing Value"]
    D -->|No| F["Use Newly Generated Value"]

    E --> G["Apply Overrides"]
    F --> G

    G --> H["Updated Palette"]

    style B fill:#29213D,stroke:#9B7AFF,color:#fff
    style E fill:#183B35,stroke:#55C9A5,color:#fff
    style H fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "paragraph",
      text: "I implemented regenerateUnlocked() for this behavior. It generates the palette using the base configuration and the requested seed, then writes the generated values for unlocked entries into overrides. Locked entries retain their existing values.",
    },
    {
      type: "paragraph",
      text: "This makes regeneration a controlled operation rather than a complete reset. The designer can experiment with a new base color without losing every adjustment made along the way.",
    },
    {
      type: "heading",
      text: "8. Contrast utilities",
    },
    {
      type: "paragraph",
      text: "Generating a visually consistent palette doesn't automatically make every color combination readable. I added contrast utilities so the engine can help evaluate foreground and background combinations.",
    },
    {
      type: "paragraph",
      text: "The engine uses culori's WCAG contrast calculation. The current utilities include contrastRatio, contrastCheck, readableTextColor, and suggestFix. The default contrast check uses a 4.5:1 threshold.",
    },
    {
      type: "paragraph",
      text: "suggestFix compares available shades from the color scales and the current semantic color against neutral surfaces to suggest alternatives. It is intended as a practical helper, not a complete accessibility solver.",
    },
    {
      type: "paragraph",
      text: "I deliberately kept the first version focused. There is no APCA implementation, and palette generation doesn't automatically solve every shade for contrast. Those are separate problems that deserve their own design and testing.",
    },
    {
      type: "mermaid",
      caption: "Contrast evaluation and suggestions",
      code: `flowchart TD
    A["Foreground and Background"] --> B["Calculate WCAG Contrast"]
    B --> C["contrastRatio"]
    C --> D{"Meets 4.5:1?"}

    D -->|Yes| E["Passes Contrast Check"]
    D -->|No| F["Find Alternative Colors"]

    F --> G["Compare Scale Shades"]
    F --> H["Compare Semantic Colors"]
    G --> I["suggestFix"]
    H --> I

    I --> J["Suggested Alternatives"]

    style C fill:#29213D,stroke:#9B7AFF,color:#fff
    style E fill:#183B35,stroke:#55C9A5,color:#fff
    style J fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "heading",
      text: "9. Color conversion and input handling",
    },
    {
      type: "paragraph",
      text: "The engine also needs to work with the color formats designers already use. I added conversions between HEX, RGB, HSL, OKLCH, and HSV.",
    },
    {
      type: "paragraph",
      text: "Internally, HEX values are normalized to lowercase six-digit values. The custom color picker works with HSV, while the color inspector uses OKLCH. This allows the interface to expose controls that make sense for each interaction without changing the engine's internal color representation.",
    },
    {
      type: "paragraph",
      text: "One edge case I had to handle was grayscale. When saturation is zero, hue becomes undefined or loses practical meaning in HSV-based calculations. The conversion logic needs to account for that rather than assuming every color has a meaningful hue value.",
    },
    {
      type: "paragraph",
      text: "I also added checks for invalid numeric input and conversion round-tripping. A color conversion should not silently produce broken values just because an input is outside the expected range.",
    },
    {
      type: "heading",
      text: "10. Testing the engine",
    },
    {
      type: "paragraph",
      text: "I didn't want to rely on a few visually pleasing palettes as proof that the engine worked. I focused on behavior that could be tested consistently.",
    },
    {
      type: "list",
      items: [
        "The same configuration and seed should produce the same palette.",
        "Changing the seed should produce a different generated result.",
        "Locked values should survive regeneration.",
        "Manual overrides should be respected.",
        "Generated output should contain the documented keys.",
        "Color conversions should support round-tripping.",
        "Grayscale input should not break conversion logic.",
        "Invalid numeric input should be handled safely.",
        "Store behavior should cover undo, redo, normalization, locks, and base resets.",
      ],
    },
    {
      type: "paragraph",
      text: "Determinism was particularly important. If two calls receive the same configuration and seed, they should produce the same output. Without that guarantee, debugging palette differences and reproducing user configurations becomes much harder.",
    },
    {
      type: "heading",
      text: "11. Versioning the generation algorithm",
    },
    {
      type: "paragraph",
      text: "There is one problem with a generator that becomes part of a product: its algorithm will probably change over time. A better generation algorithm might produce different shades from the same configuration. That can unexpectedly change palettes that users have already created.",
    },
    {
      type: "paragraph",
      text: "I didn't want a future improvement to silently change existing user configurations. So I planned versioned generation rather than replacing the original algorithm in place.",
    },
    {
      type: "paragraph",
      text: "The approach is to keep generatePalette() as the public entry point and dispatch internally based on the engine version. Existing configurations without an engine version continue to use v1. New configurations can use v2 through extensions.colorEngineVersion.",
    },
    {
      type: "paragraph",
      text: "The v1 implementation stays frozen as generatePaletteV1(), with golden snapshots to help verify that its output doesn't change. This gives me room to improve the algorithm without breaking palettes created with the earlier version.",
    },
    {
      type: "mermaid",
      caption: "Version-aware palette generation",
      code: `flowchart TD
    A["generatePalette(config)"] --> B["Read Engine Version"]
    B --> C{"Version"}

    C -->|"Missing or v1"| D["generatePaletteV1()"]
    C -->|"v2"| E["generatePaletteV2()"]

    D --> F["Generated Palette"]
    E --> F

    G["Existing Configurations"] --> H["Keep v1 Behavior"]
    I["New Configurations"] --> J["extensions.colorEngineVersion"]
    H --> D
    J --> B

    style B fill:#29213D,stroke:#9B7AFF,color:#fff
    style D fill:#183B35,stroke:#55C9A5,color:#fff
    style E fill:#183B35,stroke:#55C9A5,color:#fff`,
    },
    {
      type: "paragraph",
      text: "The backend still only needs to store configuration data. It doesn't need to store generated shades or understand the internal generation algorithm. That responsibility stays inside the engine.",
    },
    {
      type: "heading",
      text: "12. What is still missing",
    },
    {
      type: "paragraph",
      text: "The first version is useful, but there are several areas I would improve before calling the engine complete.",
    },
    {
      type: "list",
      items: [
        "Chroma is clamped rather than calculated relative to the maximum in-gamut chroma for each hue and lightness.",
        "The primary base color is not guaranteed to match the 500 shade exactly.",
        "Shade lightness values are fixed targets rather than values solved around contrast requirements.",
        "There is no perceptual separation check between generated colors.",
        "Semantic colors use fixed hue anchors rather than a more flexible semantic color model.",
        "Neutral chroma has no minimum floor.",
        "Dark mode is not yet treated as an independently generated palette.",
        "APCA is not implemented.",
        "Engine versioning needs to remain part of the configuration compatibility strategy.",
      ],
    },
    {
      type: "paragraph",
      text: "I don't consider these small details that can all be fixed by adjusting a few numbers. Some of them require changes to how the generation algorithm works. That's why I want to keep the current version stable while exploring improvements separately.",
    },
    {
      type: "heading",
      text: "13. What I want to improve in v2",
    },
    {
      type: "paragraph",
      text: "For v2, I want to focus on improving the actual color generation rather than adding more controls to the interface. Better in-gamut chroma handling, more reliable perceptual spacing, and a stronger approach to light and dark palettes are areas I want to investigate.",
    },
    {
      type: "paragraph",
      text: "The versioning structure gives me a way to do that without changing the output of existing configurations. Old configurations can continue using v1, while new configurations opt into v2. I can also compare the results through tests and visual inspection before making it the default.",
    },
    {
      type: "heading",
      text: "Final thoughts",
    },
    {
      type: "paragraph",
      text: "Building @dr/color-engine made me think about color generation as an engineering problem rather than just a visual one. The output has to look right, but it also needs to be deterministic, editable, testable, and compatible with configurations that users have already created.",
    },
    {
      type: "paragraph",
      text: "The most important decision was keeping generation separate from persistence and the interface. That gave the engine a clear responsibility and made it easier to test each part independently.",
    },
    {
      type: "paragraph",
      text: "There is still work to do, especially around perceptual accuracy and accessibility. But the current implementation gives Designers Room a foundation that can evolve without making every change a breaking change.",
    },
    {
      type: "paragraph",
      text: "@dr/color-engine was built for Designers Room, a product of Anvik Labs. The goal isn't to generate the most colors. It's to give designers a color system they can understand, control, and keep working with.",
    },
  ],
  published: true,
},

];

export function getPublishedJournalPosts(): JournalPost[] {
  return journalPosts
    .filter((post) => post.published)
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));
}

export function getJournalPost(slug: string): JournalPost | undefined {
  return journalPosts.find((post) => post.slug === slug && post.published);
}

export function getJournalPostText(post: JournalPost): string {
  const parts: string[] = [post.title, post.description];
  for (const block of post.content ?? []) {
    if (block.type === "paragraph" || block.type === "heading") parts.push(block.text);
    if (block.type === "list") parts.push(...block.items);
    if (block.type === "table") parts.push(...block.headers, ...block.rows.flat());
    if (block.type === "mermaid" && block.caption) parts.push(block.caption);
  }
  return parts.join("\n");
}
