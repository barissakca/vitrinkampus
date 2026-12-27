import { cookies } from "next/headers";
import {
  auth,
  otpProof,
  limit,
  demo,
  handle,
  local,
  member,
  Problem,
  demoId,
} from "@/server/core";
import { acceptsMail } from "@/server/university";
import { edu } from "@/lib/common";
import { z } from "zod";
export async function POST(req: Request) {
  return handle(req, async () => {
    const data = await req.json();
    if (demo) {
      const jar = await cookies();
      if (data.action === "logout") {
        jar.delete("vk-demo");
        return {};
      }
      if (data.action === "demo") {
        const slot = z.number().int().min(1).max(5).parse(data.slot);
        jar.set("vk-demo", String(slot), {
          httpOnly: true,
          sameSite: "strict",
          path: "/",
        });
        return {};
      }
      if (data.action === "verify" && (await member()) === demoId(5)) {
        await (
          await local()
        ).query(
          "update profiles set status='verified',display_name='Demo Öğrenci' where id=$1",
          [demoId(5)],
        );
        return {};
      }
      throw new Problem("Yerel sunumda örnek hesap seçin.");
    }
    const client = await auth();
    const jar = await cookies();
    const opts = {
      path: "/",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax" as const,
    };
    if (data.action === "logout") {
      jar.delete("vk-otp");
      jar.delete("vk-challenge");
      await client.auth.signOut({ scope: "local" });
      return {};
    }
    const email = z.string().trim().toLowerCase().parse(data.email);
    if (!edu(email))
      throw new Problem("Üniversitenizin .edu.tr e-posta adresini kullanın.");
    const challenge = otpProof("challenge", email);
    if (data.action === "confirm") {
      limit("confirm:" + challenge, 5);
      const code = z
        .string()
        .regex(/^\d{6}$/)
        .parse(data.code);
      const invalid = "Kod geçersiz veya süresi doldu.";
      if (jar.get("vk-challenge")?.value !== challenge)
        throw new Problem(invalid);
      const { data: result, error } = await client.auth.verifyOtp({
        email,
        token: code,
        type: "email",
      });
      const user = result.user;
      if (
        error ||
        !result.session ||
        !user?.email_confirmed_at ||
        user.email?.toLowerCase() !== email
      )
        throw new Problem(invalid);
      const { data: verified } = await client.auth.getClaims(
        result.session.access_token,
      );
      const sid = verified?.claims.session_id;
      if (!sid || verified?.claims.sub !== user.id) throw new Problem(invalid);
      jar.set(
        "vk-otp",
        otpProof("session", sid + ":" + user.id + ":" + user.email),
        opts,
      );
      jar.delete("vk-challenge");
      return {};
    }
    if (data.action !== "signup" && data.action !== "login")
      throw new Problem("Geçersiz giriş.");
    const signup = data.action === "signup";
    if (signup && data.terms !== "on")
      throw new Problem("Kullanıcı sözleşmesini inceleyin.");
    limit("send:" + challenge, 1);
    if (!(await acceptsMail(email.split("@")[1])))
      throw new Problem("Üniversite e-posta sunucusu doğrulanamadı.");
    const { error } = await client.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: signup,
        ...(signup ? { data: { terms_version: "2026-12-13" } } : {}),
      },
    });
    // Keep unknown login addresses indistinguishable from registered addresses.
    if (
      error &&
      error.code !== "otp_disabled" &&
      error.code !== "user_not_found"
    )
      throw new Problem("Kod gönderilemedi. Biraz sonra tekrar deneyin.");
    jar.set("vk-challenge", challenge, { ...opts, maxAge: 600 });
    return { sent: true };
  });
}
