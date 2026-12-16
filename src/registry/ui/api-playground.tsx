"use client";

import type * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircleAlert, Clock, Eye, EyeOff, Loader2, Send, Square } from "lucide-react";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { Badge } from "@/registry/ui/badge";
import { Button } from "@/registry/ui/button";
import { CodeBlock } from "@/registry/ui/code-block";
import { JsonViewer } from "@/registry/ui/json-viewer";
import { KeyValueEditor, type KeyValuePair } from "@/registry/ui/key-value-editor";
import { Select } from "@/registry/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/ui/tabs";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type ApiAuthKind = "none" | "bearer" | "apiKey";

export interface ApiAuth {
  /** Which scheme to send: none, a Bearer token or an API key header. */
  kind: ApiAuthKind;
  /** The token or key. Always shown masked. */
  token: string;
  /** Header name for `apiKey`. */
  header?: string;
}

export interface ApiRequest {
  method: HttpMethod;
  /** The URL with every `{param}` already filled in. */
  url: string;
  /** Headers, including the auth header. */
  headers: Record<string, string>;
  /** Query string values. */
  query: Record<string, string>;
  /** Raw body text, or undefined for methods that don't send one. */
  body?: string;
  /** Aborts when the user presses Stop. */
  signal: AbortSignal;
}

export interface ApiResponse {
  /** HTTP status code. */
  status: number;
  /** Status text, such as "OK". */
  statusText?: string;
  /** Response headers. */
  headers?: Record<string, string>;
  /** Raw body text. JSON is detected and shown in the tree. */
  body?: string;
}

export interface ApiPlaygroundProps {
  /**
   * Starting method.
   * @default "GET"
   */
  method?: HttpMethod;
  /** Starting URL. `{id}` style segments become inputs. */
  url: string;
  /** Methods offered in the picker. */
  methods?: HttpMethod[];
  /** Starting query parameters. */
  query?: { key: string; value: string }[];
  /** Starting headers. */
  headers?: { key: string; value: string }[];
  /** Starting values for the `{param}` inputs, keyed by name. */
  pathParams?: Record<string, string>;
  /** Starting request body, usually JSON. */
  body?: string;
  /** Starting auth. */
  auth?: ApiAuth;
  /**
   * Sends the request. The default uses fetch; pass your own to mock it or to proxy.
   * @default fetch
   */
  send?: (request: ApiRequest) => Promise<ApiResponse>;
  /** Called after every response, including errors. */
  onResponse?: (response: ApiResponse, request: ApiRequest) => void;
  /** Extra classes for the root element. */
  className?: string;
}

const methodStyles: Record<HttpMethod, string> = {
  GET: "bg-primary/12 text-primary",
  POST: "bg-success/15 text-success",
  PUT: "bg-warning/20 text-amber-700 dark:text-warning",
  PATCH: "bg-warning/20 text-amber-700 dark:text-warning",
  DELETE: "bg-destructive/12 text-destructive",
};

const ALL_METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const hasBody = (m: HttpMethod) => m !== "GET";

let seq = 0;
const rows = (list: { key: string; value: string }[] = []): KeyValuePair[] => list.map((p) => ({ id: `ap_${seq++}`, key: p.key, value: p.value }));
const toObject = (list: KeyValuePair[]) => Object.fromEntries(list.filter((p) => p.key.trim()).map((p) => [p.key.trim(), p.value]));

/** Finds `{name}` segments in a URL template. */
export function pathParamNames(url: string): string[] {
  return [...new Set([...url.matchAll(/\{([A-Za-z0-9_-]+)\}/g)].map((m) => m[1]))];
}

/** Fills `{name}` segments, URL-encoding each value. */
export function fillPath(url: string, values: Record<string, string>): string {
  return url.replace(/\{([A-Za-z0-9_-]+)\}/g, (m, name: string) => (values[name] ? encodeURIComponent(values[name]) : m));
}

const withQuery = (url: string, query: Record<string, string>) => {
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== "")).toString();
  return qs ? `${url}${url.includes("?") ? "&" : "?"}${qs}` : url;
};

const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

/** Writes a request as a copyable `curl` command. */
export function toCurl(req: Omit<ApiRequest, "signal">): string {
  const parts = [`curl -X ${req.method} ${shellQuote(withQuery(req.url, req.query))}`];
  for (const [k, v] of Object.entries(req.headers)) parts.push(`  -H ${shellQuote(`${k}: ${v}`)}`);
  if (req.body?.trim()) parts.push(`  -d ${shellQuote(req.body.trim())}`);
  return parts.join(" \\\n");
}

/** Writes a request as a copyable `fetch` call. */
export function toFetch(req: Omit<ApiRequest, "signal">): string {
  const init: string[] = [`  method: ${JSON.stringify(req.method)}`];
  if (Object.keys(req.headers).length) init.push(`  headers: ${JSON.stringify(req.headers, null, 2).replace(/\n/g, "\n  ")}`);
  if (req.body?.trim()) init.push(`  body: JSON.stringify(${req.body.trim()})`);
  return `const res = await fetch(${JSON.stringify(withQuery(req.url, req.query))}, {\n${init.join(",\n")},\n});\nconst data = await res.json();`;
}

const prettyBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(1)} kB` : `${(n / 1024 / 1024).toFixed(2)} MB`);

const statusTone = (status: number) => (status >= 500 || status === 0 ? "destructive" : status >= 400 ? "warning" : status >= 200 && status < 300 ? "success" : "secondary");

const defaultSend = async ({ method, url, headers, query, body, signal }: ApiRequest): Promise<ApiResponse> => {
  const res = await fetch(withQuery(url, query), { method, headers, body, signal });
  const text = await res.text();
  const out: Record<string, string> = {};
  res.headers.forEach((v, k) => (out[k] = v));
  return { status: res.status, statusText: res.statusText, headers: out, body: text };
};

/**
 * A request builder for API docs: method, URL with path params, query, headers, auth and a JSON
 * body, then the response with status, timing, headers, a JSON tree and copyable cURL or fetch.
 */
export function ApiPlayground({
  method: initialMethod = "GET",
  url: initialUrl,
  methods = ALL_METHODS,
  query: initialQuery,
  headers: initialHeaders = [{ key: "Content-Type", value: "application/json" }],
  pathParams: initialPathParams,
  body: initialBody = "",
  auth: initialAuth = { kind: "none", token: "" },
  send = defaultSend,
  onResponse,
  className,
}: ApiPlaygroundProps) {
  const [method, setMethod] = useState<HttpMethod>(initialMethod);
  const [url, setUrl] = useState(initialUrl);
  const [params, setParams] = useState<Record<string, string>>(() => initialPathParams ?? {});
  const [query, setQuery] = useState<KeyValuePair[]>(() => rows(initialQuery));
  const [headers, setHeaders] = useState<KeyValuePair[]>(() => rows(initialHeaders));
  const [body, setBody] = useState(initialBody);
  const [auth, setAuth] = useState<ApiAuth>(initialAuth);
  const [showToken, setShowToken] = useState(false);
  const [tab, setTab] = useState("query");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ res: ApiResponse; ms: number; bytes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const controller = useRef<AbortController | null>(null);
  const live = useRef(true);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      controller.current?.abort();
    };
  }, []);

  const names = useMemo(() => pathParamNames(url), [url]);
  const bodyProblem = useMemo(() => {
    if (!hasBody(method) || !body.trim()) return null;
    try {
      JSON.parse(body);
      return null;
    } catch {
      return "Invalid JSON";
    }
  }, [body, method]);

  const authHeaders = useMemo<Record<string, string>>(() => {
    if (auth.kind === "bearer" && auth.token) return { Authorization: `Bearer ${auth.token}` };
    if (auth.kind === "apiKey" && auth.token) return { [auth.header?.trim() || "X-API-Key"]: auth.token };
    return {};
  }, [auth]);

  const request = useMemo(
    () => ({
      method,
      url: fillPath(url, params),
      headers: { ...toObject(headers), ...authHeaders },
      query: toObject(query),
      body: hasBody(method) && body.trim() ? body : undefined,
    }),
    [method, url, params, headers, authHeaders, query, body]
  );

  const missing = names.filter((n) => !params[n]?.trim());
  const filledQuery = query.filter((p) => p.key.trim()).length;

  const run = useCallback(async () => {
    if (pending || missing.length || bodyProblem) return;
    const ctl = new AbortController();
    controller.current = ctl;
    setPending(true);
    setError(null);
    const started = Date.now();
    try {
      const res = await send({ ...request, signal: ctl.signal });
      if (!live.current || ctl.signal.aborted) return;
      setResult({ res, ms: Date.now() - started, bytes: new TextEncoder().encode(res.body ?? "").length });
      onResponse?.(res, { ...request, signal: ctl.signal });
    } catch (e) {
      if (!live.current) return;
      setError(ctl.signal.aborted ? "Request cancelled." : (e as Error).message || "The request failed.");
      if (!ctl.signal.aborted) setResult(null);
    } finally {
      if (live.current && controller.current === ctl) {
        controller.current = null;
        setPending(false);
      }
    }
  }, [pending, missing.length, bodyProblem, request, send, onResponse]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      run();
    }
  };

  const json = useMemo(() => {
    const text = result?.res.body?.trim();
    if (!text || !/^[[{]/.test(text)) return null;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return null;
    }
  }, [result]);

  const label = "text-[11px] font-medium uppercase tracking-wide text-muted-foreground";
  const field =
    "h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20";

  return (
    <div onKeyDown={onKeyDown} className={cn("grid w-full gap-4 rounded-xl border bg-card p-3 text-left sm:p-4", className)}>
      {/* Request line */}
      <div className="grid gap-2 sm:grid-cols-[132px_minmax(0,1fr)_auto]">
        <Select options={methods.map((m) => ({ value: m, label: m }))} value={method} onValueChange={(v) => setMethod(v as HttpMethod)} aria-label="Method" />
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          spellCheck={false}
          autoComplete="off"
          aria-label="Request URL"
          className={cn(field, "font-mono text-[13px]")}
        />
        {pending ? (
          <Button variant="outline" onClick={() => controller.current?.abort()} className="sm:w-28">
            <Square className="size-3.5" />
            Stop
          </Button>
        ) : (
          <Button onClick={run} disabled={!!missing.length || !!bodyProblem} title="Send (Ctrl or ⌘ + Enter)" aria-keyshortcuts="Control+Enter Meta+Enter" className="sm:w-28">
            <Send />
            Send
          </Button>
        )}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className={cn("rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold", methodStyles[method])}>{method}</span>
        Press <kbd className="rounded border bg-muted px-1 font-sans text-[11px]">Ctrl/⌘</kbd>
        <kbd className="rounded border bg-muted px-1 font-sans text-[11px]">Enter</kbd> to send
      </p>

      {names.length > 0 && (
        <div className="grid gap-2 rounded-lg border border-dashed p-3">
          <span className={label}>Path parameters</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {names.map((n) => (
              <label key={n} className="grid gap-1 text-xs">
                <span className="font-mono text-muted-foreground">{`{${n}}`}</span>
                <input
                  value={params[n] ?? ""}
                  onChange={(e) => setParams((p) => ({ ...p, [n]: e.target.value }))}
                  placeholder={n}
                  spellCheck={false}
                  aria-invalid={!params[n]?.trim() || undefined}
                  className={cn(field, "font-mono text-[13px]", !params[n]?.trim() && "border-warning/60")}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      <Tabs value={tab === "body" && !hasBody(method) ? "query" : tab} onValueChange={setTab} variant="underline">
        <TabsList className="w-full">
          <TabsTrigger value="query">Query{filledQuery > 0 && <span className="text-[11px] text-muted-foreground">{filledQuery}</span>}</TabsTrigger>
          <TabsTrigger value="headers">Headers</TabsTrigger>
          <TabsTrigger value="auth">Auth</TabsTrigger>
          {hasBody(method) && <TabsTrigger value="body">Body</TabsTrigger>}
          <TabsTrigger value="code">Code</TabsTrigger>
        </TabsList>

        <TabsContent value="query">
          <KeyValueEditor value={query} onValueChange={setQuery} keyFormat="free" allowSecrets={false} keyPlaceholder="limit" valuePlaceholder="10" />
        </TabsContent>

        <TabsContent value="headers">
          <KeyValueEditor value={headers} onValueChange={setHeaders} keyFormat="free" allowSecrets={false} keyPlaceholder="Content-Type" valuePlaceholder="application/json" />
        </TabsContent>

        <TabsContent value="auth" className="grid gap-3 sm:max-w-md">
          <label className="grid gap-1.5">
            <span className={label}>Scheme</span>
            <Select
              options={[
                { value: "none", label: "No auth" },
                { value: "bearer", label: "Bearer token" },
                { value: "apiKey", label: "API key header" },
              ]}
              value={auth.kind}
              onValueChange={(v) => setAuth((a) => ({ ...a, kind: v as ApiAuthKind }))}
              aria-label="Auth scheme"
            />
          </label>
          {auth.kind === "apiKey" && (
            <label className="grid gap-1.5">
              <span className={label}>Header name</span>
              <input value={auth.header ?? ""} onChange={(e) => setAuth((a) => ({ ...a, header: e.target.value }))} placeholder="X-API-Key" spellCheck={false} className={cn(field, "font-mono text-[13px]")} />
            </label>
          )}
          {auth.kind !== "none" && (
            <label className="grid gap-1.5">
              <span className={label}>{auth.kind === "bearer" ? "Token" : "Key"}</span>
              <span className="flex items-center rounded-md border border-input bg-background shadow-xs transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
                <input
                  type={showToken ? "text" : "password"}
                  value={auth.token}
                  onChange={(e) => setAuth((a) => ({ ...a, token: e.target.value }))}
                  placeholder="sk_live_…"
                  spellCheck={false}
                  autoComplete="off"
                  className="h-9 min-w-0 flex-1 bg-transparent px-3 font-mono text-[13px] outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((s) => !s)}
                  aria-label={showToken ? "Hide token" : "Show token"}
                  className="mr-1 grid size-7 shrink-0 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {showToken ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
              </span>
            </label>
          )}
        </TabsContent>

        {hasBody(method) && (
          <TabsContent value="body" className="grid gap-1.5">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              spellCheck={false}
              rows={8}
              aria-label="Request body"
              aria-invalid={!!bodyProblem || undefined}
              aria-describedby={bodyProblem ? "api-body-error" : undefined}
              placeholder={`{\n  "name": "Ada"\n}`}
              className={cn(
                "w-full resize-y rounded-md border border-input bg-background p-3 font-mono text-[13px] leading-relaxed shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20",
                bodyProblem && "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
              )}
            />
            <div className="flex items-center justify-between gap-2 text-xs">
              {bodyProblem ? (
                <p id="api-body-error" className="flex items-center gap-1.5 text-destructive">
                  <CircleAlert className="size-3.5 shrink-0" />
                  Invalid JSON
                </p>
              ) : (
                <p className="text-muted-foreground">{body.trim() ? "Valid JSON" : "Empty body"}</p>
              )}
              <button
                type="button"
                disabled={!!bodyProblem || !body.trim()}
                onClick={() => setBody(JSON.stringify(JSON.parse(body), null, 2))}
                className="rounded px-1.5 py-0.5 font-medium text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
              >
                Format
              </button>
            </div>
          </TabsContent>
        )}

        <TabsContent value="code">
          <CodeBlock
            files={[
              { name: "cURL", code: toCurl(request) },
              { name: "fetch.ts", code: toFetch(request) },
            ]}
            lineNumbers={false}
          />
        </TabsContent>
      </Tabs>

      {/* Response */}
      <div className="grid gap-2 border-t pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={label}>Response</span>
          {pending && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Sending…
            </span>
          )}
          {!pending && result && (
            <>
              <Badge variant={statusTone(result.res.status)} dot>
                {result.res.status} {result.res.statusText ?? ""}
              </Badge>
              <span className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                <Clock className="size-3.5" />
                {result.ms} ms · {prettyBytes(result.bytes)}
              </span>
            </>
          )}
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {pending ? "Sending request" : result ? `Response ${result.res.status} in ${result.ms} milliseconds` : error ? error : ""}
        </p>

        {error && (
          <p className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" />
            {error}
          </p>
        )}

        {!result && !error && !pending && <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">Send the request to see the response.</p>}

        {result && (
          <Tabs key={json !== null ? "json" : "raw"} defaultValue={json !== null ? "json" : "raw"} variant="underline">
            <TabsList>
              {json !== null && <TabsTrigger value="json">JSON</TabsTrigger>}
              <TabsTrigger value="raw">Raw</TabsTrigger>
              <TabsTrigger value="headers">Headers</TabsTrigger>
            </TabsList>
            {json !== null && (
              <TabsContent value="json">
                <JsonViewer data={json} defaultExpandDepth={2} rootName="body" searchable={false} maxHeight={320} />
              </TabsContent>
            )}
            <TabsContent value="raw" className="relative">
              <pre className="max-h-80 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[12.5px] leading-relaxed scrollbar-thin">{result.res.body || "(empty)"}</pre>
              <button
                type="button"
                onClick={() => copyText(result.res.body ?? "")}
                className="absolute right-2 top-2 rounded-md border bg-background px-2 py-1 text-xs font-medium text-muted-foreground shadow-xs hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                Copy
              </button>
            </TabsContent>
            <TabsContent value="headers">
              <dl className="grid gap-1 rounded-lg border bg-muted/40 p-3 font-mono text-[12.5px] sm:grid-cols-[minmax(0,auto)_minmax(0,1fr)] sm:gap-x-4">
                {Object.entries(result.res.headers ?? {}).map(([k, v]) => (
                  <div key={k} className="grid gap-0.5 sm:col-span-2 sm:grid-cols-subgrid">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="break-all">{v}</dd>
                  </div>
                ))}
                {!Object.keys(result.res.headers ?? {}).length && <p className="text-muted-foreground">No headers.</p>}
              </dl>
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
