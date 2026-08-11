const DEFAULT_RETRIES = 3;
const DEFAULT_TIMEOUT_MS = 15_000;
const BASE_DELAY_MS = 250;

type FetchCatastroOptions = RequestInit & {
  retries?: number;
  timeoutMs?: number;
};

function isRetryableError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = error.message.toLowerCase();
  return (
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("econnreset") ||
    message.includes("etimedout") ||
    message.includes("econnrefused") ||
    message.includes("socket") ||
    error.name === "TimeoutError" ||
    error.name === "AbortError"
  );
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Catastro endpoints are intermittently unreachable from serverless hosts.
 * Retry transient network failures and upstream 5xx responses.
 */
export async function fetchCatastro(
  url: string,
  options: FetchCatastroOptions = {},
): Promise<Response> {
  const {
    retries = DEFAULT_RETRIES,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers,
    signal,
    ...init
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...init,
        signal: signal ?? AbortSignal.timeout(timeoutMs),
        headers: {
          Accept: "application/gml+xml, application/xml, text/xml",
          "User-Agent": "LindeProperties/1.0",
          ...headers,
        },
      });

      if (response.status >= 500 && attempt < retries) {
        await delay(BASE_DELAY_MS * 2 ** attempt);
        continue;
      }

      return response;
    } catch (error) {
      lastError = error;
      if (attempt >= retries || !isRetryableError(error)) {
        throw error;
      }
      await delay(BASE_DELAY_MS * 2 ** attempt);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("No se pudo consultar el servicio de Catastro.");
}
