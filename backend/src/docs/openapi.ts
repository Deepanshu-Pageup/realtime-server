import { API_PREFIX, env } from "../config/env.js";

export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Realtime Server API",
    version: env.API_VERSION,
    description:
      "Self-hosted, multi-tenant, Pusher-like real-time WebSocket platform API.",
  },
  servers: [
    {
      url: `http://localhost:${env.PORT}`,
      description: `Local (${env.NODE_ENV})`,
    },
  ],
  tags: [
    { name: "System", description: "Health & service metadata" },
    { name: "Apps", description: "Project registry & lifecycle" },
    { name: "Events", description: "Event ingestion & WebSocket fan-out" },
  ],
  components: {
    schemas: {
      AppPublicInfo: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", example: "chat-app" },
          isActive: { type: "boolean", example: true },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        required: ["id", "name", "isActive", "createdAt", "updatedAt"],
      },
      AppWithCredentials: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", example: "chat-app" },
          appKey: { type: "string", example: "pk_9f8a7b6c5d4e3f2a1b0c9d8e" },
          appSecret: {
            type: "string",
            example: "sk_1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f",
          },
          isActive: { type: "boolean", example: true },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        required: [
          "id",
          "name",
          "appKey",
          "appSecret",
          "isActive",
          "createdAt",
          "updatedAt",
        ],
      },
      PaginationMeta: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 20 },
          total: { type: "integer", example: 42 },
          totalPages: { type: "integer", example: 3 },
          hasNextPage: { type: "boolean", example: true },
          hasPrevPage: { type: "boolean", example: false },
        },
        required: [
          "page",
          "limit",
          "total",
          "totalPages",
          "hasNextPage",
          "hasPrevPage",
        ],
      },
      ErrorResponse: {
        type: "object",
        properties: {
          ok: { type: "boolean", example: false },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "VALIDATION_ERROR" },
              message: { type: "string", example: "Validation failed" },
              details: {},
            },
            required: ["code", "message"],
          },
        },
        required: ["ok", "error"],
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["System"],
        summary: "Health check",
        responses: {
          "200": {
            description: "Service is healthy",
          },
        },
      },
    },
    [`${API_PREFIX}/apps`]: {
      post: {
        tags: ["Apps"],
        summary: "Create a new project",
        description:
          "Creates a project and returns its generated appKey (pk_*) and appSecret (sk_*).",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: {
                    type: "string",
                    minLength: 1,
                    maxLength: 100,
                    example: "my-realtime-app",
                  },
                },
                required: ["name"],
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Project created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AppWithCredentials" },
                  },
                },
              },
            },
          },
          "400": {
            description: "Validation or JSON error",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    [`${API_PREFIX}/apps/list`]: {
      post: {
        tags: ["Apps"],
        summary: "List projects with pagination, search, and filters",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  page: { type: "integer", minimum: 1, default: 1 },
                  limit: {
                    type: "integer",
                    minimum: 1,
                    maximum: 100,
                    default: 20,
                  },
                  search: { type: "string", example: "chat" },
                  isActive: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Paginated project list (without keys)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/AppPublicInfo" },
                    },
                    meta: { $ref: "#/components/schemas/PaginationMeta" },
                  },
                },
              },
            },
          },
        },
      },
    },
    [`${API_PREFIX}/apps/{id}`]: {
      get: {
        tags: ["Apps"],
        summary: "Get project info by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "200": {
            description: "Project public info (without keys)",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AppPublicInfo" },
                  },
                },
              },
            },
          },
          "404": {
            description: "Project not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Apps"],
        summary: "Delete project by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "200": { description: "Project deleted" },
          "404": {
            description: "Project not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    [`${API_PREFIX}/apps/{id}/toggle`]: {
      patch: {
        tags: ["Apps"],
        summary: "Toggle project active status",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "200": {
            description: "Updated project public info",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    data: { $ref: "#/components/schemas/AppPublicInfo" },
                  },
                },
              },
            },
          },
          "404": {
            description: "Project not found",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    [`${API_PREFIX}/events`]: {
      post: {
        tags: ["Events"],
        summary: "Publish a real-time event to a channel",
        parameters: [
          {
            name: "x-app-key",
            in: "header",
            required: true,
            schema: { type: "string", example: "pk_..." },
          },
          {
            name: "x-app-secret",
            in: "header",
            required: true,
            schema: { type: "string", example: "sk_..." },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  channel: { type: "string", example: "chat-room-1" },
                  event: { type: "string", example: "new-message" },
                  data: { example: { text: "Hello world!" } },
                  excludeSocketId: { type: "string", format: "uuid" },
                },
                required: ["channel", "event", "data"],
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Event broadcasted",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean", example: true },
                    channel: { type: "string", example: "chat-room-1" },
                    event: { type: "string", example: "new-message" },
                    delivered: { type: "integer", example: 1 },
                  },
                },
              },
            },
          },
          "400": {
            description: "Invalid channel, event, data, or excludeSocketId",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "401": {
            description: "Missing or invalid app credentials",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "403": {
            description: "App is disabled",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
  },
} as const;
