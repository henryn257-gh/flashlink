/*
 * Per-device daily AI allowance, without a database.
 * The count lives in a signed cookie (so it survives restarts) and in memory
 * (so parallel requests can't reuse an old cookie). Clearing cookies resets it;
 * the per-IP and site-wide limits in app.ts still apply.
 */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";

import type { Quota } from "../shared/quota.js";

export interface QuotaOptions {
  secret: string;
  freePerDay: number;
  promoCodes: string[];
}

const PER_CODE = 10;
const COOKIE = "fl_quota";

export interface Device {
  id: string;
  day: string;
  used: number;
  codes: string[];
}

export function createQuota({ secret, freePerDay, promoCodes }: QuotaOptions) {
  const devices = new Map<string, Device>();
  /*
   * Each entry is "CODE" or "CODE:YYYY-MM-DD" (last day it works, UTC).
   * A badly written date disables the code.
   */
  const codes = new Map<string, number>();
  for (const entry of promoCodes) {
    const [name = "", date, extra] = entry.split(":").map((part) => part.trim());
    let expires = Infinity;
    if (date !== undefined) {
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && extra === undefined;
      expires = valid ? Date.parse(`${date}T23:59:59.999Z`) : NaN;
    }
    if (name && !Number.isNaN(expires)) codes.set(name.toUpperCase(), expires);
  }
  let memoryDay = "";

  const mac = (body: string) =>
    createHmac("sha256", secret).update(body).digest("base64url");

  const sign = (value: unknown) => {
    const body = Buffer.from(JSON.stringify(value)).toString("base64url");
    return `${body}.${mac(body)}`;
  };

  const verify = <T>(token: unknown): T | null => {
    if (typeof token !== "string") return null;
    const [body, signature] = token.split(".");
    if (!body || !signature) return null;
    const a = Buffer.from(signature);
    const b = Buffer.from(mac(body));
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return JSON.parse(Buffer.from(body, "base64url").toString()) as T;
  };

  /** Today's record for this browser, creating one if needed. */
  function device(req: Request): Device {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== memoryDay) {
      memoryDay = today;
      devices.clear();
    }
    const raw = req.headers.cookie
      ?.split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${COOKIE}=`))
      ?.slice(COOKIE.length + 1);
    const cookie = verify<Device>(raw);
    const id = cookie?.id ?? randomUUID();
    const fresh = cookie?.day === today ? cookie : { id, day: today, used: 0, codes: [] };
    const known = devices.get(id);
    if (!known) return fresh;
    known.used = Math.max(known.used, fresh.used);
    known.codes = [...new Set([...known.codes, ...fresh.codes])];
    return known;
  }

  function status(d: Device): Quota {
    const total = freePerDay + d.codes.length * PER_CODE;
    return { left: Math.max(0, total - d.used) };
  }

  /** Writes the record to memory and the browser. */
  function save(req: Request, res: Response, d: Device) {
    devices.set(d.id, d);
    res.cookie(COOKIE, sign(d), {
      httpOnly: true,
      sameSite: "lax",
      secure: req.secure,
      maxAge: 2 * 24 * 60 * 60 * 1000,
    });
  }

  return {
    device,
    status,
    save,

    redeem(d: Device, code: unknown): string | null {
      const clean = typeof code === "string" ? code.trim().toUpperCase() : "";
      const expires = codes.get(clean);
      if (expires === undefined) return "That code isn't valid.";
      if (Date.now() > expires) return "That code has expired.";
      if (d.codes.includes(clean)) return "You already used that code today.";
      d.codes.push(clean);
      return null;
    },

  };
}
