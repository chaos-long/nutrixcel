import { NextResponse } from "next/server";

export class ApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly code?: string) {
    super(message);
  }
}

export function apiResponse(data: unknown, status = 200, headers?: Record<string, string>) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export function apiFailure(error: unknown) {
  if (error instanceof ApiError) {
    return apiResponse(
      { error: error.message, ...(error.code ? { code: error.code } : {}) },
      error.status,
      error.status === 429 ? { "Retry-After": "60" } : undefined
    );
  }
  // Upstream errors and parser details can include submitted data or credentials.
  return apiResponse({ error: "Không thể xử lý yêu cầu lúc này. Vui lòng thử lại." }, 502);
}

export function assertRequestHeaders(request: Request) {
  if ([...request.headers.keys()].some((key) => key.startsWith("x-custom-ai-"))) {
    throw new ApiError(400, "Chỉ sử dụng cấu hình AI trên máy chủ.");
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ApiError(415, "Yêu cầu phải có định dạng JSON.");
  }
  // Browsers cannot set Sec-Fetch-Site or Origin arbitrarily. This helps prevent
  // unrelated sites from using a local server's AI quota.
  const site = request.headers.get("sec-fetch-site");
  const origin = request.headers.get("origin");
  // NextURL canonicalizes loopback IPs to localhost. Keep the browser's actual
  // Host for that case, while requiring the same port and an explicit loopback host.
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const port = url.port ? `:${url.port}` : "";
  const alias = url.hostname === "localhost" &&
    ["127.0.0.1", "[::1]"].some(name => host === name + port);
  const expected = `${url.protocol}//${host}`;
  if (site === "cross-site" || (!alias && host !== url.host) || (origin !== null && origin !== expected)) {
    throw new ApiError(403, "Yêu cầu phải đến từ trang NutriXcel.");
  }
}

export function assertExpectedProvider(request: Request, provider: string) {
  if (request.headers.get("X-NutriXcel-Provider") !== provider) {
    throw new ApiError(409, "Nhà cung cấp AI chưa được xác nhận hoặc đã thay đổi. Hãy tải lại trang và xác nhận gửi lại.", "AI_PROVIDER_CHANGED");
  }
}

export async function boundedJson(message: Request | Response, maxBytes: number): Promise<unknown> {
  const contentLength = message.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new ApiError(413, "Dữ liệu vượt quá kích thước cho phép.");
  }
  const reader = message.body?.getReader();
  if (!reader) throw new ApiError(400, "Không có dữ liệu.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  let timedOut = false;
  const deadline = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => undefined);
  }, 10000);
  try {
    for (;;) {
      const chunk = await reader.read();
      if (timedOut) throw new ApiError(408, "Yêu cầu hết thời gian xử lý.");
      if (chunk.done) break;
      length += chunk.value.byteLength;
      if (length > maxBytes) {
        void reader.cancel().catch(() => undefined);
        throw new ApiError(413, "Dữ liệu vượt quá kích thước cho phép.");
      }
      chunks.push(chunk.value);
    }

    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    try {
      return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      throw new ApiError(400, "Dữ liệu JSON không hợp lệ.");
    }
  } finally {
    clearTimeout(deadline);
    reader.releaseLock();
  }
}

// A process-wide budget is intentionally independent of spoofable IP headers.
export function createRateLimiter(limit: number, windowMs: number, concurrentLimit: number) {
  let hits: number[] = [];
  let active = 0;
  return {
    acquire() {
      const now = Date.now();
      hits = hits.filter((hit) => now - hit < windowMs);
      if (hits.length >= limit || active >= concurrentLimit) {
        throw new ApiError(429, "Quá nhiều yêu cầu. Vui lòng thử lại sau.", "RATE_LIMITED");
      }
      hits.push(now);
      active++;
      return () => { active--; };
    },
  };
}

export async function upstreamJson(response: Response): Promise<unknown> {
  if (!response.ok) void response.body?.cancel().catch(() => undefined);
  if (response.status === 429) {
    throw new ApiError(429, "Dịch vụ bên ngoài đang giới hạn yêu cầu.", "RATE_LIMITED");
  }
  if (!response.ok) throw new ApiError(502, "Dịch vụ bên ngoài hiện không khả dụng.");
  try {
    return await boundedJson(response, 512 * 1024);
  } catch {
    throw new ApiError(502, "Phản hồi từ dịch vụ bên ngoài không hợp lệ.");
  }
}
