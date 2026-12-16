"use client";

import { ApiPlayground, type ApiRequest, type ApiResponse } from "@/registry/ui/api-playground";

const users = [
  { id: "usr_8s1kd", name: "synccn", email: "synccn@example.com", role: "owner", created_at: "2026-03-04T09:12:00Z" },
  { id: "usr_2mf0a", name: "synccn", email: "synccn@example.com", role: "admin", created_at: "2026-05-21T14:40:00Z" },
  { id: "usr_7bq3z", name: "synccn", email: "synccn@example.com", role: "member", created_at: "2026-09-02T08:05:00Z" },
];

/** Stands in for the real API so the docs page never makes a network call. */
async function send({ method, url, query, body, signal }: ApiRequest): Promise<ApiResponse> {
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, 420 + Math.random() * 380);
    signal.addEventListener("abort", () => {
      clearTimeout(t);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

  const headers = { "content-type": "application/json", "x-request-id": "req_2f9c41", "x-ratelimit-remaining": "98" };
  if (method === "POST") {
    let input: { name?: string; email?: string } = {};
    try {
      input = body ? JSON.parse(body) : {};
    } catch {
      return { status: 400, statusText: "Bad Request", headers, body: JSON.stringify({ error: { code: "invalid_json", message: "Body is not valid JSON." } }, null, 2) };
    }
    if (!input.email) {
      return { status: 422, statusText: "Unprocessable Entity", headers, body: JSON.stringify({ error: { code: "missing_field", field: "email", message: "An email address is required." } }, null, 2) };
    }
    return {
      status: 201,
      statusText: "Created",
      headers,
      body: JSON.stringify({ id: "usr_new01", name: input.name ?? "Unnamed", email: input.email, role: "member", created_at: "2026-12-15T10:00:00Z" }, null, 2),
    };
  }

  const limit = Math.max(1, Math.min(Number(query.limit) || 2, users.length));
  const match = /\/users\/([^/?]+)$/.exec(url);
  if (match) {
    const user = users.find((u) => u.id === match[1]);
    if (!user) return { status: 404, statusText: "Not Found", headers, body: JSON.stringify({ error: { code: "not_found", message: `No user with id ${match[1]}.` } }, null, 2) };
    return { status: 200, statusText: "OK", headers, body: JSON.stringify({ data: user }, null, 2) };
  }
  return {
    status: 200,
    statusText: "OK",
    headers,
    body: JSON.stringify({ object: "list", has_more: limit < users.length, data: users.slice(0, limit) }, null, 2),
  };
}

export default function ApiPlaygroundDemo() {
  return (
    <div className="w-full max-w-2xl">
      <ApiPlayground
        method="GET"
        url="https://api.example.com/v1/users/{userId}"
        pathParams={{ userId: "usr_8s1kd" }}
        query={[{ key: "limit", value: "2" }]}
        headers={[
          { key: "Content-Type", value: "application/json" },
          { key: "Accept", value: "application/json" },
        ]}
        auth={{ kind: "bearer", token: "synccn_demo_token" }}
        body={`{\n  "name": "synccn",\n  "email": "synccn@example.com"\n}`}
        send={send}
      />
    </div>
  );
}
