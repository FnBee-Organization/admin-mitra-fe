#!/usr/bin/env node
/**
 * Local MCP Server (Read-Only API Requests)
 * Format: relay-mcp-api-bundle (schema v1.0.0)
 * Server: fnbee_api-api v1.0.0
 *
 * Zero external dependencies — runs with Node.js 18+ using built-in modules only.
 * Usage:
 *   node mcp-server.mjs --bundle ./mcp-bundle.json
 *   MCP_BUNDLE_PATH=/path/to/mcp-bundle.json node mcp-server.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BUNDLE_FORMAT = "relay-mcp-api-bundle";
const SERVER_NAME = "fnbee_api-api";
const SERVER_VERSION = "1.0.0";
const DEFAULT_BUNDLE_PATH = path.resolve(__dirname, "mcp-bundle.json");
const SUPPORTED_PROTOCOL_VERSIONS = ['2025-03-26', '2024-11-05'];

function resolveBundlePath(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--bundle' && argv[i + 1]) {
      return path.resolve(argv[i + 1]);
    }
    if (arg.startsWith('--bundle=')) {
      const value = arg.slice('--bundle='.length).trim();
      if (value) return path.resolve(value);
    }
  }
  if (process.env.MCP_BUNDLE_PATH && process.env.MCP_BUNDLE_PATH.trim()) {
    return path.resolve(process.env.MCP_BUNDLE_PATH.trim());
  }
  return DEFAULT_BUNDLE_PATH;
}

const BUNDLE_PATH = resolveBundlePath(process.argv.slice(2));

let cachedBundle = null;
let cachedMtimeMs = -1;

function validateBundleShape(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Bundle must be a JSON object.');
  }
  if (data.format !== BUNDLE_FORMAT) {
    throw new Error(`Invalid bundle format: expected "${BUNDLE_FORMAT}".`);
  }
  if (!Array.isArray(data.collections) || !Array.isArray(data.folders) || !Array.isArray(data.requests) || !Array.isArray(data.environments)) {
    throw new Error('Bundle is missing required arrays (collections, folders, requests, environments).');
  }
  return data;
}

function loadBundle() {
  let stat;
  try {
    stat = fs.statSync(BUNDLE_PATH);
  } catch (err) {
    const msg = err && err.code === 'ENOENT'
      ? `MCP bundle file not found at ${BUNDLE_PATH}. Export mcp-bundle.json and place it there (or pass --bundle <path>).`
      : `Unable to access MCP bundle at ${BUNDLE_PATH}: ${err instanceof Error ? err.message : String(err)}`;
    throw new Error(msg);
  }

  if (cachedBundle && cachedMtimeMs === stat.mtimeMs) {
    return cachedBundle;
  }

  const raw = fs.readFileSync(BUNDLE_PATH, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Failed to parse JSON in ${BUNDLE_PATH}: ${err instanceof Error ? err.message : String(err)}`);
  }

  cachedBundle = validateBundleShape(parsed);
  cachedMtimeMs = stat.mtimeMs;
  return cachedBundle;
}

function toLower(value) {
  return typeof value === 'string' ? value.toLowerCase() : '';
}

function clampLimit(value, fallback = 25, min = 1, max = 100) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function collectAvailableDomains(requests) {
  const counts = new Map();
  for (const req of requests) {
    const key = req.domain || req.host || '';
    if (!key) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([domain, count]) => ({ domain, count }));
}

const TOOLS = [
  {
    name: 'list_collections',
    description: 'List API collections in the exported workspace bundle along with folder/request counts, summary stats, and auth overview (read-only).',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'list_folders',
    description: 'List folders and their nested paths inside the exported bundle. Optionally filter by collectionId or keyword.',
    inputSchema: {
      type: 'object',
      properties: {
        collectionId: {
          type: 'string',
          description: 'Optional collection ID to filter folders.',
        },
        search: {
          type: 'string',
          description: 'Optional case-insensitive filter matching folder name, path, or description.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_requests',
    description: 'Search API requests by keyword, HTTP method, collectionId, folder path, or endpoint domain. Returns compact summaries; call get_request for full details.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Free-text search tokens matching request name, description, URL, folder path, collection name, or domain.',
        },
        method: {
          type: 'string',
          description: 'HTTP method filter (GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS).',
        },
        collectionId: {
          type: 'string',
          description: 'Optional collection ID filter.',
        },
        folder: {
          type: 'string',
          description: 'Optional case-insensitive substring matching folder path (e.g. "Auth" or "Super Admin / Auth").',
        },
        domain: {
          type: 'string',
          description: 'Optional case-insensitive substring matching endpoint domain/host (e.g. "api.example.com").',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of matching requests to return (1-100, default 25).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_request',
    description: 'Get full redacted details for a single API request (URL, params, headers, inherited auth summary, body, variableRefs, and redacted examples).',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Exact request ID (preferred when known from search_requests).',
        },
        name: {
          type: 'string',
          description: 'Request name lookup (exact match first, then substring).',
        },
        method: {
          type: 'string',
          description: 'Optional HTTP method to narrow name lookup.',
        },
        collectionId: {
          type: 'string',
          description: 'Optional collection ID to narrow name lookup.',
        },
        includeExamples: {
          type: 'boolean',
          description: 'Whether to include saved redacted request/response examples (default true).',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'list_environments',
    description: 'List exported environments and their variable keys (secrets are always redacted).',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Optional case-insensitive substring matching environment name.',
        },
      },
      additionalProperties: false,
    },
  },
];

const RESOURCES = [
  {
    uri: 'api://overview',
    name: 'API Bundle Overview',
    description: 'Workspace metadata, bundle stats, schema version, and available domains.',
    mimeType: 'application/json',
  },
  {
    uri: 'api://collections',
    name: 'API Collections',
    description: 'All collections included in the exported MCP bundle.',
    mimeType: 'application/json',
  },
  {
    uri: 'api://environments',
    name: 'API Environments',
    description: 'Exported environment variable keys (secrets redacted).',
    mimeType: 'application/json',
  },
];

function summarizeRequest(req) {
  return {
    id: req.id,
    collectionId: req.collectionId,
    collectionName: req.collectionName,
    folderId: req.folderId,
    folderPath: req.folderPath,
    name: req.name,
    method: req.method,
    url: req.url,
    resolvedUrl: req.resolvedUrl,
    domain: req.domain,
    host: req.host,
    authType: req.auth && req.auth.effectiveType ? req.auth.effectiveType : 'none',
    bodyMode: req.body && req.body.mode ? req.body.mode : 'none',
  };
}

function handleToolCall(name, rawArgs) {
  const args = rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs) ? rawArgs : {};
  const bundle = loadBundle();

  switch (name) {
    case 'list_collections': {
      return {
        isError: false,
        data: {
          workspace: bundle.workspace,
          generatedAt: bundle.generatedAt,
          schemaVersion: bundle.schemaVersion,
          stats: bundle.stats,
          collections: bundle.collections,
        },
      };
    }

    case 'list_folders': {
      const colFilter = typeof args.collectionId === 'string' ? args.collectionId.trim() : '';
      const searchFilter = typeof args.search === 'string' ? toLower(args.search.trim()) : '';

      const folders = bundle.folders.filter((folder) => {
        if (colFilter && folder.collectionId !== colFilter) return false;
        if (searchFilter) {
          const haystack = `${toLower(folder.name)} ${toLower(folder.path)} ${toLower(folder.description)}`;
          if (!haystack.includes(searchFilter)) return false;
        }
        return true;
      });

      return {
        isError: false,
        data: {
          total: folders.length,
          folders,
        },
      };
    }

    case 'search_requests': {
      const queryTokens = typeof args.query === 'string'
        ? toLower(args.query.trim()).split(/\s+/).filter(Boolean)
        : [];
      const methodFilter = typeof args.method === 'string' ? args.method.trim().toUpperCase() : '';
      const colFilter = typeof args.collectionId === 'string' ? args.collectionId.trim() : '';
      const folderFilter = typeof args.folder === 'string' ? toLower(args.folder.trim()) : '';
      const domainFilter = typeof args.domain === 'string' ? toLower(args.domain.trim()) : '';
      const limit = clampLimit(args.limit, 25, 1, 100);

      const matches = bundle.requests.filter((req) => {
        if (colFilter && req.collectionId !== colFilter) return false;
        if (methodFilter && methodFilter !== 'ALL' && toLower(req.method) !== toLower(methodFilter)) {
          return false;
        }
        if (folderFilter && !toLower(req.folderPath).includes(folderFilter)) {
          return false;
        }
        if (domainFilter) {
          const domainHay = `${toLower(req.domain)} ${toLower(req.host)} ${toLower(req.resolvedUrl)} ${toLower(req.url)}`;
          if (!domainHay.includes(domainFilter)) return false;
        }
        if (queryTokens.length > 0) {
          const haystack = [
            req.name,
            req.description,
            req.method,
            req.url,
            req.resolvedUrl,
            req.folderPath,
            req.collectionName,
            req.domain,
            req.host,
          ].map(toLower).join(' ');
          for (const token of queryTokens) {
            if (!haystack.includes(token)) return false;
          }
        }
        return true;
      });

      const returned = matches.slice(0, limit).map(summarizeRequest);
      return {
        isError: false,
        data: {
          totalMatched: matches.length,
          returned: returned.length,
          truncated: matches.length > limit,
          availableDomains: collectAvailableDomains(bundle.requests),
          requests: returned,
        },
      };
    }

    case 'get_request': {
      const id = typeof args.id === 'string' ? args.id.trim() : '';
      const reqName = typeof args.name === 'string' ? toLower(args.name.trim()) : '';
      const methodFilter = typeof args.method === 'string' ? args.method.trim().toUpperCase() : '';
      const colFilter = typeof args.collectionId === 'string' ? args.collectionId.trim() : '';
      const includeExamples = args.includeExamples !== false;

      if (!id && !reqName) {
        return {
          isError: true,
          data: { error: 'Provide either "id" or "name" to fetch a request.' },
        };
      }

      let found = null;
      if (id) {
        found = bundle.requests.find((r) => r.id === id) || null;
        if (!found) {
          return {
            isError: true,
            data: { error: `Request with id "${id}" was not found.` },
          };
        }
      } else {
        const scoped = bundle.requests.filter((r) => {
          if (colFilter && r.collectionId !== colFilter) return false;
          if (methodFilter && methodFilter !== 'ALL' && r.method.toUpperCase() !== methodFilter) return false;
          return true;
        });

        const exactMatches = scoped.filter((r) => toLower(r.name) === reqName);
        const candidates = exactMatches.length > 0
          ? exactMatches
          : scoped.filter((r) => toLower(r.name).includes(reqName) || toLower(r.url).includes(reqName));

        if (candidates.length === 0) {
          return {
            isError: true,
            data: { error: `No request matched name "${args.name}".` },
          };
        }
        if (candidates.length > 1) {
          return {
            isError: false,
            data: {
              matched: false,
              message: `Multiple requests matched "${args.name}". Re-call get_request with an exact id.`,
              candidates: candidates.slice(0, 20).map(summarizeRequest),
            },
          };
        }
        found = candidates[0];
      }

      const payload = includeExamples
        ? found
        : { ...found, examples: undefined };

      return {
        isError: false,
        data: payload,
      };
    }

    case 'list_environments': {
      const nameFilter = typeof args.name === 'string' ? toLower(args.name.trim()) : '';
      const environments = bundle.environments.filter((env) =>
        nameFilter ? toLower(env.name).includes(nameFilter) : true
      );
      return {
        isError: false,
        data: {
          includeNonSecretEnvValues: Boolean(bundle.options && bundle.options.includeNonSecretEnvValues),
          total: environments.length,
          environments,
        },
      };
    }

    default:
      return {
        isError: true,
        data: { error: `Unknown tool: "${name}".` },
      };
  }
}

function handleResourceRead(uri) {
  const bundle = loadBundle();
  switch (uri) {
    case 'api://overview':
      return {
        workspace: bundle.workspace,
        format: bundle.format,
        schemaVersion: bundle.schemaVersion,
        generatedAt: bundle.generatedAt,
        stats: bundle.stats,
        domains: collectAvailableDomains(bundle.requests),
      };
    case 'api://collections':
      return { collections: bundle.collections };
    case 'api://environments':
      return { environments: bundle.environments };
    default:
      return null;
  }
}

function sendMessage(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function sendResult(id, result) {
  sendMessage({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message, data) {
  const error = data === undefined ? { code, message } : { code, message, data };
  sendMessage({ jsonrpc: '2.0', id, error });
}

function handleRequest(msg) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    sendError(null, -32600, 'Invalid Request');
    return;
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const { id, method, params } = msg;

  if (typeof method !== 'string') {
    if (hasId) sendError(id, -32600, 'Invalid Request: missing method');
    return;
  }

  // Notifications never receive responses per JSON-RPC 2.0
  if (!hasId || method.startsWith('notifications/')) {
    return;
  }

  switch (method) {
    case 'initialize': {
      const requested = params && typeof params.protocolVersion === 'string'
        ? params.protocolVersion
        : '';
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
        ? requested
        : '2024-11-05';
      sendResult(id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          resources: { listChanged: false },
        },
        serverInfo: {
          name: SERVER_NAME,
          version: SERVER_VERSION,
        },
      });
      return;
    }

    case 'ping': {
      sendResult(id, {});
      return;
    }

    case 'tools/list': {
      sendResult(id, { tools: TOOLS });
      return;
    }

    case 'tools/call': {
      const toolName = params && typeof params.name === 'string' ? params.name : '';
      const toolArgs = params && params.arguments ? params.arguments : {};
      if (!toolName) {
        sendError(id, -32602, 'Invalid params: missing tool name');
        return;
      }
      try {
        const res = handleToolCall(toolName, toolArgs);
        sendResult(id, {
          content: [{ type: 'text', text: JSON.stringify(res.data, null, 2) }],
          ...(res.isError ? { isError: true } : {}),
        });
      } catch (err) {
        sendResult(id, {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
            },
          ],
          isError: true,
        });
      }
      return;
    }

    case 'resources/list': {
      sendResult(id, { resources: RESOURCES });
      return;
    }

    case 'resources/read': {
      const uri = params && typeof params.uri === 'string' ? params.uri : '';
      if (!uri) {
        sendError(id, -32602, 'Invalid params: missing resource uri');
        return;
      }
      try {
        const data = handleResourceRead(uri);
        if (data === null) {
          sendError(id, -32002, `Resource not found: ${uri}`);
          return;
        }
        sendResult(id, {
          contents: [
            {
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(data, null, 2),
            },
          ],
        });
      } catch (err) {
        sendError(id, -32603, err instanceof Error ? err.message : String(err));
      }
      return;
    }

    default: {
      sendError(id, -32601, `Method not found: ${method}`);
      return;
    }
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    sendError(null, -32700, 'Parse error');
    return;
  }
  handleRequest(parsed);
});

rl.on('close', () => {
  process.exit(0);
});

process.stderr.write(`[${SERVER_NAME}] MCP stdio server ready (bundle: ${BUNDLE_PATH})\n`);
