/** Served from /public by Vercel. Replace the PDF in place to update it. */
export const RESUME_URL = "/Varun_Sharma_Resume.pdf";

export const CONTACT_EMAIL = "varunsharma2k1@gmail.com";

/**
 * Free Web3Forms access key (https://web3forms.com): contact-form messages are emailed to you.
 * It is safe to expose in the browser. Set VITE_WEB3FORMS_KEY in .env.local and in Vercel's
 * Environment Variables. If it is empty, the form opens the visitor's mail app instead.
 */
export const WEB3FORMS_KEY: string = import.meta.env.VITE_WEB3FORMS_KEY ?? "";

export const LINKS = {
  github: "https://github.com/Varunsharma2k1",
  linkedin: "https://www.linkedin.com/in/varun-sharma-76a3bb184",
  email: `mailto:${CONTACT_EMAIL}`,
};

export const METRICS = [
  { value: "3+", unit: "yrs", label: "backend at TCS" },
  { value: "99.9", unit: "%", label: "uptime, patient-critical services" },
  { value: "500k", unit: "+", label: "records behind NLP-ranked search" },
  { value: "768", unit: "d", label: "vectors in my semantic search" },
];

export type Job = {
  role: string;
  org: string;
  period: string;
  tag: string;
  stack: string[];
  points: string[];
};

export const JOBS: Job[] = [
  {
    role: "Software Developer",
    org: "Tata Consultancy Services",
    period: "Dec 2023 — Present",
    tag: "prod",
    stack: ["Node.js", "Express", "REST", "Microservices", "AWS", "CloudWatch", "OpenSearch", "NLP"],
    points: [
      "Engineer and deploy production-grade Node.js microservices and REST APIs that handle the platform's core asynchronous, HTTP-based workflows.",
      "Tuned NLP-based query logic to improve data retrieval across 500k+ records, bringing AI-driven ranking into backend search.",
      "Built real-time monitoring and alerting with AWS CloudWatch, sustaining 99.9% uptime on patient-critical data services.",
      "Partner with cross-functional Agile teams to turn business requirements into technical solutions, shipping key features on schedule.",
    ],
  },
  {
    role: "Full Stack Developer Intern",
    org: "MRIIC",
    period: "May 2023 — Nov 2023",
    tag: "staging",
    stack: ["React.js", "Node.js", "Microservices", "Kafka", "MongoDB", "Jenkins", "Bootstrap"],
    points: [
      "Built internal admin tools and responsive applications end to end, with a focus on code quality and reliability.",
      "Developed full-stack features with React.js and Node.js: secure REST endpoints and data-protection logic connecting the frontend to MongoDB.",
      "Contributed to scalable microservices, integrating Apache Kafka for resilient, asynchronous message processing across distributed modules.",
      "Applied established design patterns to debug and implement architectural changes as operational needs evolved.",
    ],
  },
];

export type Project = {
  route: string;
  title: string;
  summary: string;
  points?: string[];
  tech: string[];
  link?: string;
  /** Button text for `link`; defaults to "Live". Use "Demo" for videos. */
  linkLabel?: string;
  repo?: string;
  featured?: boolean;
  /** Still being built: shows "202 ACCEPTED" instead of "200 OK" and hides missing links. */
  inProgress?: boolean;
  method?: "GET" | "POST";
};

export const PROJECTS: Project[] = [
  {
    route: "/trips/triptape",
    method: "POST",
    title: "TripTape",
    summary:
      "A travel video and booking app. Travellers watch short travel videos (\u201ctapes\u201d), book trips from travel agencies, and post verified tapes from trips they actually took. Built end to end, with an Android release on the way.",
    points: [
      "Modular Express backend: JWT auth with rotating refresh tokens and stolen-token detection, Google sign-in, rate limiting, input sanitization and a 47-test suite.",
      "Video pipeline: direct-to-R2 uploads via size-locked presigned URLs, server-side FFmpeg to HLS + MP4, and an infinite-scroll feed tuned for low-memory Android devices.",
      "Real-time chat over Socket.IO with presence, typing indicators and read receipts, plus communities, likes, comments and booking-verified tagging.",
      "Dockerized and deployed on Render, with a GitHub Actions pipeline for lint, tests, security audit and image build.",
    ],
    tech: ["React Native (Expo)", "Node.js", "Express", "MongoDB", "Socket.IO", "Cloudflare R2", "FFmpeg", "Docker"],
    featured: true,
    inProgress: true,
  },
  {
    route: "/search/semantic",
    title: "Vector-Based Search Engine",
    summary:
      "Search that understands intent: ask for a “corporate commute” outfit and it returns blazers, even when the word “corporate” is nowhere in the product text.",
    points: [
      "all-mpnet-base-v2 embeddings turn queries into 768-dimensional vectors.",
      "Node.js backend runs real-time similarity matching in OpenSearch.",
      "Custom vector index schema improved precision by 35% on conceptual queries.",
    ],
    tech: ["Node.js", "OpenSearch", "NLP", "Transformers"],
    link: "https://www.youtube.com/watch?v=B0JBXnDBZl4",
    linkLabel: "Demo",
    repo: "https://github.com/Varunsharma2k1/VectorSearch",
  },
  {
    route: "/web/portfolio",
    title: "This Portfolio",
    summary:
      "React + three.js, deployed on Vercel. The 3D scene is a live AWS-style topology with bloom, light-trail request packets and a camera that changes pose per section, then rearranges into a tiered architecture diagram.",
    tech: ["React", "TypeScript", "three.js", "React Three Fiber", "Vercel"],
    link: "https://portfolio-seven-smoky-73.vercel.app/",
    repo: "https://github.com/Varunsharma2k1/Portfolio",
  },
  {
    route: "/api/donors",
    title: "Blood Donation App",
    summary:
      "Users register as donors, and people who need blood can find and connect with them directly.",
    tech: ["Node.js", "Express", "MongoDB", "React"],
    link: "https://www.youtube.com/watch?v=LTOvl8RLGC0",
    linkLabel: "Demo",
    repo: "https://github.com/Varunsharma2k1/backendbdn",
  },
  {
    route: "/web/school",
    title: "Chanakya Vidya Mandir",
    summary: "Responsive school website built with Django, hosted on PythonAnywhere.",
    tech: ["Python", "Django", "Bootstrap"],
    link: "https://chanakyavidyamandir.pythonanywhere.com/",
    repo: "https://github.com/Varunsharma2k1/SchoolWebsite",
  },
];

export const STACK: { layer: string; items: string[] }[] = [
  { layer: "Languages", items: ["JavaScript", "Java", "Node.js", "Express", "React.js", "HTML5 / CSS3"] },
  { layer: "API", items: ["REST APIs", "Microservices", "Apache Kafka", "WebSockets / Socket.IO", "JWT & OAuth"] },
  { layer: "Cloud", items: ["EC2", "ECS", "Lambda", "S3", "API Gateway", "DynamoDB", "CloudWatch", "Cloudflare R2"] },
  { layer: "DevOps", items: ["Docker", "Kubernetes", "GitHub Actions", "Jenkins", "CI/CD"] },
  { layer: "Search & Data", items: ["OpenSearch", "Elasticsearch", "Vector search", "SQL", "MongoDB", "Redis"] },
  { layer: "Practice", items: ["Git", "Postman", "OOP", "Design patterns", "DSA", "Agile / SDLC", "Functional & regression testing"] },
];

export const CERTS: { name: string; issuer: string; url: string }[] = [
  {
    name: "AWS Certified Developer – Associate",
    issuer: "Amazon Web Services",
    url: "https://www.credly.com/badges/4f32887b-ec95-47f7-b928-cd179f086b3c/public_url",
  },
  {
    name: "Claude Certified Developer – Foundations",
    issuer: "Anthropic",
    url: "https://www.credly.com/badges/4fc861be-cb98-4dc2-93ea-c9e252759eec/public_url",
  },
  {
    name: "Kubernetes",
    issuer: "KodeKloud",
    url: "https://www.udemy.com/certificate/UC-66152fcf-1941-406d-8e18-ead2ee5eb39e/",
  },
  {
    name: "Docker",
    issuer: "KodeKloud",
    url: "https://www.udemy.com/certificate/UC-8e6d10f1-5d09-4fb3-bfbb-6baedb3990c6/",
  },
];

export const HOBBIES = [
  "Guitar — played university music events",
  "Table tennis — represented my university",
  "Badminton",
  "Football",
  "Music",
  "Travelling",
  "Movies",
  "Reading",
];
