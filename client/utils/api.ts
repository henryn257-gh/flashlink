/** Calls one of our JSON endpoints, throwing the server's message on failure. */
export async function post<T>(url: string, data: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(body?.error ?? "The request failed. Please try again.");
  }
  return body as T;
}
