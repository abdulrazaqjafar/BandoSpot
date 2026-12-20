export type HotspotLogin = {
  action: string;
  username: string;
  password: string;
  redirectUrl: string;
  chapId: string | null;
  chapChallenge: string | null;
};

const DEFAULT_LOGIN = "http://wifi.bandospot.net/login";

export function safeLinkLogin(value: string | null | undefined) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("$(")) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function hotspotLoginAction(linkLogin: string | null | undefined) {
  return safeLinkLogin(linkLogin) ?? DEFAULT_LOGIN;
}

export function buildHotspotLogin(input: {
  code: string;
  linkLogin: string | null;
  chapId?: string | null;
  chapChallenge?: string | null;
}): HotspotLogin {
  const action = hotspotLoginAction(input.linkLogin);
  const loginUrl = new URL(action);
  loginUrl.searchParams.set("username", input.code);
  loginUrl.searchParams.set("password", input.code);
  return {
    action,
    username: input.code,
    password: input.code,
    redirectUrl: loginUrl.toString(),
    chapId: null,
    chapChallenge: null,
  };
}
