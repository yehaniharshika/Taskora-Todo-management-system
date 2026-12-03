// JWT sign/verify helpers and auth cookie options
import {SignJWT, jwtVerify} from "jose";
export const AUTH_COOKIE = "token"

export const authCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
};

export interface TokenPayload {
    sub: string //user id
    email: string
}

function getSecret(){
    const secretKey = process.env.JWT_SECRET;
    if(!secretKey) throw new Error("JWT_SECRET is not set");
    return new TextEncoder().encode(secretKey);
}

export async function signToken(user: { id: string; email: string }) {
    return new SignJWT({email: user.email })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(user.id)
        .setIssuedAt()
        .setExpirationTime(process.env.JWT_EXPIRES_IN ?? "7d")
        .sign(getSecret());
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
    try {
        const { payload } = await jwtVerify(token, getSecret());
        
        if(!payload.sub) return null;
        return { sub: payload.sub, email: String(payload.email ?? "") };
    } catch (error) {
        return null;
    }
}
