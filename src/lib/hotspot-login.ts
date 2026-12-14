import { createHash } from "node:crypto";

export type HotspotLogin = {
  action: string;
  username: string;
  password: string;
  chapId: string | null;
  chapChallenge: string | null;
};

export function safeLinkLogin(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function chapResponse(chapId: string, password: string, challenge: string) {
  const id = Number(chapId);
  if (!Number.isInteger(id) || id < 0 || id > 255) return null;
  if (!/^[0-9a-fA-F]+$/.test(challenge) || challenge.length % 2 !== 0 || challenge.length > 128) {
    return null;
  }
  return createHash("md5")
    .update(Buffer.concat([Buffer.from([id]), Buffer.from(password, "utf8"), Buffer.from(challenge, "hex")]))
    .digest("hex");
}

export function buildHotspotLogin(input: {
  code: string;
  linkLogin: string | null;
  chapId: string | null;
  chapChallenge: string | null;
}): HotspotLogin | null {
  const action = safeLinkLogin(input.linkLogin);
  if (!action) return null;
  const hashed =
    input.chapId && input.chapChallenge
      ? chapResponse(input.chapId, input.code, input.chapChallenge)
      : null;
  return {
    action,
    username: input.code,
    password: hashed ?? input.code,
    chapId: hashed ? input.chapId : null,
    chapChallenge: hashed ? input.chapChallenge : null,
  };
}
