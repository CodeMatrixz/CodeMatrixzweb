/* Serve client navigation and data from this Site's packaged frontend. */
(() => {
  "use strict";

  const networkFetch = window.fetch.bind(window);
  function requestUrl(input) {
    return new URL(input instanceof Request ? input.url : input, location.href);
  }

  function localResponse(body, originalUrl, status, headers) {
    const response = new Response(body, { status, headers });
    Object.defineProperty(response, "url", { value: originalUrl.href });
    return response;
  }

  async function loadFlight(url, signal) {
    const route = url.pathname.split("/").filter(Boolean).join("--") || "home";
    const response = await networkFetch(
      "/_preview/flight/" + encodeURIComponent(route) + ".txt",
      { mode: "same-origin", signal },
    );
    const headers = new Headers(response.headers);
    if (response.ok) {
      headers.set("Content-Type", "text/x-component; charset=utf-8");
      headers.set("x-nextjs-stale-time", "300");
    }
    return localResponse(response.body, url, response.status, headers);
  }

  window.fetch = (input, options) => {
    const url = requestUrl(input);
    if (url.protocol === "data:") return networkFetch(input, options);
    if (url.origin !== location.origin) {
      return Promise.reject(new TypeError("External data requests are disabled."));
    }

    const request = input instanceof Request ? input : undefined;
    const headers = new Headers(options?.headers ?? request?.headers);
    if (headers.has("RSC") && url.searchParams.has("_rsc")) {
      return loadFlight(url, options?.signal ?? request?.signal);
    }
    return networkFetch(input, { ...options, mode: "same-origin" });
  };
})();
