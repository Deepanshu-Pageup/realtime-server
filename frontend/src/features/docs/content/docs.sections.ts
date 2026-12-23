import type { DocsSectionLink } from "../types/docs.types";

export const DOCS_SECTIONS: readonly DocsSectionLink[] = [
  { id: "overview", title: "How it works" },
  { id: "quick-start", title: "Quick start" },
  { id: "installation", title: "Installation" },
  { id: "connect", title: "Connect a frontend" },
  { id: "publish", title: "Publish events" },
  { id: "private-channels", title: "Private channels" },
  { id: "connection", title: "Connection and errors" },
  { id: "reference", title: "SDK reference" },
  { id: "production", title: "Going to production" },
  { id: "troubleshooting", title: "Troubleshooting" },
  { id: "migration", title: "Replace websocket.ts" },
  { id: "protocol", title: "Wire protocol" },
];
