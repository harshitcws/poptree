const configuredBase = process.env.EXPO_PUBLIC_ACCOUNT_API_URL || "";

export async function accountRequest(path, { token, receipt, body, signal } = {}) {
  if (!/^https:\/\/[^/]+/i.test(configuredBase)) {
    throw new Error("Account deletion is not configured yet. Please contact PopTree support; no deletion request has been submitted.");
  }
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  const timer = setTimeout(abort, 20000);
  try {
    const response = await fetch(`${configuredBase.replace(/\/$/, "")}${path}`, {
      method: body ? "POST" : "GET", signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(receipt ? { "X-Deletion-Receipt": receipt } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "The deletion service is unavailable. Please try again.");
    return result;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The request timed out. Retry to check whether your deletion request was received.");
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
