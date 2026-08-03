const worker = {
    async fetch(request, env) {
        const requestUrl = new URL(request.url);

        if (requestUrl.pathname.startsWith("/detective-room")) {
            return Response.redirect("https://noahovereem.nl/detective-room", 302);
        }

        let response = await env.ASSETS.fetch(request);

        if (response.status === 404 && !requestUrl.pathname.includes(".")) {
            const fallbackUrl = new URL(request.url);
            fallbackUrl.pathname = `${requestUrl.pathname.replace(/\/$/, "")}/index.html`;
            response = await env.ASSETS.fetch(new Request(fallbackUrl, request));
        }

        const contentType = response.headers.get("content-type") ?? "";
        if (response.ok && contentType.includes("text/html")) {
            const html = await response.text();
            const origin = requestUrl.origin;
            return new Response(html.replaceAll("https://portfolio.invalid", origin), {
                status: response.status,
                headers: response.headers,
            });
        }

        return response;
    },
};

export default worker;
