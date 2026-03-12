import { NextResponse, type NextRequest } from "next/server";
import { appConfig } from "@/lib/config";

function getSupabaseConnectOrigin() {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) {
    return "";
  }
  try {
    const url = new URL(raw);
    return url.origin;
  } catch {
    return "";
  }
}

function buildCsp(request: NextRequest) {
  const self = "'self'";
  const appOrigin = request.nextUrl.origin;
  const supabaseOrigin = getSupabaseConnectOrigin();
  const wsOrigin = supabaseOrigin ? supabaseOrigin.replace("https://", "wss://") : "";
  const frameAncestors = "frame-ancestors 'none'";

  return [
    "default-src 'self'",
    "base-uri 'self'",
    `${frameAncestors}`,
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://www.googletagmanager.com https://cdn.jsdelivr.net https://connect.facebook.net https://www.facebook.com",
    "frame-src 'self' https://checkout.razorpay.com https://api.razorpay.com https://www.facebook.com https://web.facebook.com",
    "child-src 'self' https://checkout.razorpay.com https://api.razorpay.com https://www.facebook.com https://web.facebook.com",
    [
      "connect-src",
      self,
      appOrigin,
      supabaseOrigin,
      wsOrigin,
      "https://www.google-analytics.com",
      "https://analytics.google.com",
      "https://region1.google-analytics.com",
      "https://api.openai.com",
      "https://generativelanguage.googleapis.com",
      "https://api.groq.com",
      "https://api.anthropic.com",
      "https://graph.facebook.com",
      "https://www.facebook.com",
      "https://api.razorpay.com",
    ]
      .filter(Boolean)
      .join(" "),
  ].join("; ");
}

function withSecurityHeaders(request: NextRequest, response: NextResponse) {
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");
  response.headers.set("Cross-Origin-Embedder-Policy", "unsafe-none");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set("Content-Security-Policy", buildCsp(request));

  if (appConfig.enforceHttps) {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }

  return response;
}

function maybeRedirectToHttps(request: NextRequest) {
  if (!appConfig.enforceHttps) {
    return null;
  }

  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttps = request.nextUrl.protocol === "https:" || forwardedProto === "https";
  if (isHttps) {
    return null;
  }

  const httpsUrl = request.nextUrl.clone();
  httpsUrl.protocol = "https:";
  return NextResponse.redirect(httpsUrl, 308);
}

function maybeRedirectToCanonicalHost(request: NextRequest) {
  if (!appConfig.enforceCanonicalHost || !appConfig.canonicalHost) {
    return null;
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  if (!host || host === appConfig.canonicalHost) {
    return null;
  }

  const destination = request.nextUrl.clone();
  destination.host = appConfig.canonicalHost;
  destination.protocol = "https:";
  return NextResponse.redirect(destination, 308);
}

export function proxy(request: NextRequest) {
  const httpsRedirect = maybeRedirectToHttps(request);
  if (httpsRedirect) {
    return withSecurityHeaders(request, httpsRedirect);
  }

  const canonicalRedirect = maybeRedirectToCanonicalHost(request);
  if (canonicalRedirect) {
    return withSecurityHeaders(request, canonicalRedirect);
  }

  const response = NextResponse.next();

  if (!request.cookies.get("ws_csrf")) {
    response.cookies.set("ws_csrf", crypto.randomUUID(), {
      path: "/",
      httpOnly: false,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return withSecurityHeaders(request, response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
