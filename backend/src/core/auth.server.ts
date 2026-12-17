import crypto from "node:crypto";

const HEX_SHA256_REGEX = /^[a-f0-9]{64}$/i;

export function signPrivateChannel(
  appSecret: string,
  socketId: string,
  channel: string,
): string {
  return crypto
    .createHmac("sha256", appSecret)
    .update(`${socketId}:${channel}`)
    .digest("hex");
}

export function verifyChannelAuthentication (
    appSecret: string,
    socketId: string,
    channel: string,
    providedAuth: unknown
): boolean {
    // check the params before execute the function
    if(typeof providedAuth !== "string" || !HEX_SHA256_REGEX.test(providedAuth)) return false;
    if(!appSecret || !socketId || !channel) return false;

    const expectHex = signPrivateChannel(appSecret, socketId, channel);
    const expectBuff = Buffer.from(expectHex, "hex");
    const ProvidedBuff = Buffer.from(providedAuth, "hex");

    if(expectBuff.length !== ProvidedBuff.length) return false;

    return crypto.timingSafeEqual(expectBuff, ProvidedBuff);
}