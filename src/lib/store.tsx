"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createClient, isSupabaseConfigured, resolveLoginEmail } from "./supabase/client";
import { createDemoDB, DEMO_PASSWORD, type DemoDB } from "./demo-seed";
import type {
  FormQrCode,
  FormSubmission,
  FormTemplate,
  Profile,
  Role,
  SessionUser,
  Site,
  UserSite,
} from "./types";

const DB_KEY = "kbs_demo_db_v1";
const SESSION_KEY = "kbs_demo_session_v1";
const activeSiteKey = "kbs_active_site";

interface StoreContextValue {
  ready: boolean;
  mode: "supabase" | "demo";
  session: SessionUser | null;
  activeSiteId: string;
  setActiveSiteId: (id: string) => void;
  db: DemoDB;
  sites: Site[];
  profiles: Profile[];
  userSites: UserSite[];
  templates: FormTemplate[];
  qrCodes: FormQrCode[];
  submissions: FormSubmission[];
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string; role?: Role }>;
  logout: () => Promise<void>;
  refresh: () => Promise<SessionUser | null>;
  saveSite: (site: Partial<Site> & { site_code: string; site_name: string }) => Promise<string>;
  setSiteActive: (id: string, is_active: boolean) => Promise<void>;
  saveUser: (input: {
    id?: string;
    email: string;
    full_name: string;
    role: Role;
    username?: string | null;
    password?: string;
    siteIds: string[];
  }) => Promise<{ ok: boolean; error?: string; id?: string }>;
  deleteUser: (id: string) => Promise<void>;
  setUserSites: (userId: string, siteIds: string[]) => Promise<void>;
  saveTemplate: (template: FormTemplate) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  saveQrCode: (qr: FormQrCode) => Promise<void>;
  deleteQrCode: (id: string) => Promise<void>;
  createSubmission: (submission: Omit<FormSubmission, "id" | "created_at" | "status" | "spv_id" | "spv_signature" | "spv_notes" | "spv_verified_at">) => Promise<FormSubmission>;
  verifySubmission: (
    id: string,
    status: "approved" | "rejected",
    spv_signature: string,
    spv_notes: string
  ) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadDemoDB(): DemoDB {
  if (typeof window === "undefined") return createDemoDB();
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDB;
      if (parsed && Array.isArray(parsed.sites) && Array.isArray(parsed.form_templates)) {
        return parsed;
      }
    }
  } catch {
    // abaikan, pakai seed
  }
  const fresh = createDemoDB();
  localStorage.setItem(DB_KEY, JSON.stringify(fresh));
  return fresh;
}

function persistDemoDB(db: DemoDB) {
  if (typeof window !== "undefined") localStorage.setItem(DB_KEY, JSON.stringify(db));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const mode = isSupabaseConfigured() ? "supabase" : "demo";
  const [ready, setReady] = useState(false);
  const [db, setDb] = useState<DemoDB>(() => createDemoDB());
  const [session, setSession] = useState<SessionUser | null>(null);
  const [activeSiteId, setActiveSiteId] = useState<string>("");

  const chooseSite = useCallback((id: string) => {
    setActiveSiteId(id);
    if (typeof window !== "undefined") localStorage.setItem(activeSiteKey, id);
  }, []);

  const refresh = useCallback(async (): Promise<SessionUser | null> => {
    if (mode === "demo") {
      const next = loadDemoDB();
      setDb(next);
      const sid = localStorage.getItem(SESSION_KEY);
      const profile = sid ? next.profiles.find((p) => p.id === sid) : null;
      const siteIds = profile
        ? next.user_sites.filter((u) => u.user_id === profile.id).map((u) => u.site_id)
        : [];
      const nextSession = profile ? { profile, siteIds } : null;
      setSession(nextSession);
      const saved = typeof window !== "undefined" ? localStorage.getItem(activeSiteKey) : null;
      setActiveSiteId(siteIds.includes(saved ?? "") ? saved! : (siteIds[0] ?? ""));
      setReady(true);
      return nextSession;
    }

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSession(null);
      setReady(true);
      return null;
    }

    let { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile && user.email) {
      const { data: byEmail } = await supabase
        .from("profiles")
        .select("*")
        .eq("email", user.email.toLowerCase())
        .maybeSingle();
      profile = byEmail ?? null;
    }

    if (!profile) {
      setSession(null);
      setReady(true);
      return null;
    }

    const [{ data: sites }, { data: userSites }, { data: profiles }, { data: templates }, { data: qrCodes }, { data: submissions }] =
      await Promise.all([
        supabase.from("sites").select("*").order("site_code"),
        supabase.from("user_sites").select("*"),
        supabase.from("profiles").select("*").order("full_name"),
        supabase.from("form_templates").select("*").order("form_name"),
        supabase.from("form_qr_codes").select("*").order("area_label"),
        supabase.from("form_submissions").select("*").order("created_at", { ascending: false }),
      ]);

    setDb({
      sites: (sites ?? []) as Site[],
      profiles: (profiles ?? []) as Profile[],
      user_sites: (userSites ?? []) as UserSite[],
      form_templates: (templates ?? []) as FormTemplate[],
      form_qr_codes: (qrCodes ?? []) as FormQrCode[],
      form_submissions: (submissions ?? []) as FormSubmission[],
    });
    const mySiteIds = ((userSites ?? []) as UserSite[])
      .filter((u) => u.user_id === profile!.id)
      .map((u) => u.site_id);
    const nextSession: SessionUser = {
      profile: profile as Profile,
      siteIds: mySiteIds,
    };
    setSession(nextSession);
    const saved = typeof window !== "undefined" ? localStorage.getItem(activeSiteKey) : null;
    setActiveSiteId(mySiteIds.includes(saved ?? "") ? saved! : (mySiteIds[0] ?? ""));
    setReady(true);
    return nextSession;
  }, [mode]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (identifier: string, password: string) => {
    const email = resolveLoginEmail(identifier);
    if (!identifier.trim() || !password) {
      return { ok: false, error: "Username/Email dan password wajib diisi." };
    }

    if (mode === "demo") {
      const current = loadDemoDB();
      const profile = current.profiles.find(
        (p) =>
          p.email.toLowerCase() === email.toLowerCase() ||
          (p.username && p.username.toLowerCase() === identifier.trim().toLowerCase())
      );
      if (!profile || password !== DEMO_PASSWORD) {
        return { ok: false, error: "Username/Email atau password salah." };
      }
      localStorage.setItem(SESSION_KEY, profile.id);
      const nextSession = await refresh();
      return { ok: true, role: nextSession?.profile.role ?? profile.role };
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const detail = error.message || "Invalid login credentials";
      return { ok: false, error: `Gagal masuk (Supabase): ${detail}` };
    }
    const nextSession = await refresh();
    return { ok: true, role: nextSession?.profile.role };
  }, [mode, refresh]);

  const logout = useCallback(async () => {
    if (mode === "demo") {
      localStorage.removeItem(SESSION_KEY);
      setSession(null);
      return;
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    setSession(null);
  }, [mode]);

  // ---- Mutasi ----
  const updateDemo = useCallback((fn: (draft: DemoDB) => void) => {
    setDb((prev) => {
      const draft = structuredClone(prev);
      fn(draft);
      persistDemoDB(draft);
      return draft;
    });
  }, []);

  const saveSite: StoreContextValue["saveSite"] = useCallback(async (input) => {
    if (mode === "demo") {
      const id = input.id ?? uid("site");
      updateDemo((d) => {
        const existing = d.sites.find((s) => s.id === id);
        if (existing) {
          Object.assign(existing, input);
        } else {
          d.sites.push({
            id,
            site_code: input.site_code.toUpperCase().trim(),
            site_name: input.site_name.trim(),
            is_active: input.is_active ?? true,
            created_at: new Date().toISOString(),
          });
        }
      });
      return id;
    }
    const supabase = createClient();
    if (input.id) {
      await supabase.from("sites").update(input).eq("id", input.id);
      return input.id;
    }
    const { data, error } = await supabase
      .from("sites")
      .insert({ site_code: input.site_code.toUpperCase().trim(), site_name: input.site_name.trim(), is_active: true })
      .select()
      .single();
    if (error) throw error;
    await refresh();
    return data.id;
  }, [mode, refresh, updateDemo]);

  const setSiteActive = useCallback(async (id: string, is_active: boolean) => {
    if (mode === "demo") {
      updateDemo((d) => {
        const s = d.sites.find((x) => x.id === id);
        if (s) s.is_active = is_active;
      });
      return;
    }
    await createClient().from("sites").update({ is_active }).eq("id", id);
    await refresh();
  }, [mode, refresh, updateDemo]);

  const saveUser: StoreContextValue["saveUser"] = useCallback(async (input) => {
    const email = input.email.trim().toLowerCase();
    if (mode === "demo") {
      if (db.profiles.some((p) => p.email.toLowerCase() === email && p.id !== input.id)) {
        return { ok: false, error: "Email sudah terdaftar." };
      }
      if (input.role === "user" && input.siteIds.length !== 1) {
        return { ok: false, error: "User wajib memilih tepat 1 site." };
      }
      if (input.role === "spv" && input.siteIds.length < 1) {
        return { ok: false, error: "SPV wajib memilih minimal 1 site." };
      }
      const id = input.id ?? uid("user");
      updateDemo((d) => {
        const existing = d.profiles.find((p) => p.id === id);
        if (existing) {
          existing.email = email;
          existing.full_name = input.full_name.trim();
          existing.role = input.role;
          existing.username = input.username?.trim() || null;
        } else {
          d.profiles.push({
            id,
            username: input.username?.trim() || null,
            email,
            full_name: input.full_name.trim(),
            role: input.role,
            created_at: new Date().toISOString(),
          });
        }
        d.user_sites = d.user_sites.filter((u) => u.user_id !== id);
        if (input.role !== "admin") {
          for (const siteId of input.siteIds) {
            d.user_sites.push({ id: uid("us"), user_id: id, site_id: siteId });
          }
        }
      });
      return { ok: true, id };
    }

    // Mode Supabase: buat auth user via API route (service role) lalu profil & mapping
    if (input.id) {
      const supabase = createClient();
      await supabase.from("profiles").update({
        full_name: input.full_name.trim(),
        role: input.role,
        username: input.username?.trim() || null,
      }).eq("id", input.id);
      await supabase.from("user_sites").delete().eq("user_id", input.id);
      if (input.role !== "admin" && input.siteIds.length) {
        await supabase.from("user_sites").insert(
          input.siteIds.map((site_id) => ({ user_id: input.id!, site_id }))
        );
      }
      await refresh();
      return { ok: true, id: input.id };
    }

    const res = await fetch("/api/auth/create-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, email, password: input.password || "12341234" }),
    });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: json.error || "Gagal membuat akun." };
    await refresh();
    return { ok: true, id: json.id };
  }, [db.profiles, mode, refresh, updateDemo]);

  const deleteUser = useCallback(async (id: string) => {
    if (mode === "demo") {
      updateDemo((d) => {
        d.profiles = d.profiles.filter((p) => p.id !== id);
        d.user_sites = d.user_sites.filter((u) => u.user_id !== id);
      });
      return;
    }
    await fetch("/api/auth/delete-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await refresh();
  }, [mode, refresh, updateDemo]);

  const setUserSites = useCallback(async (userId: string, siteIds: string[]) => {
    if (mode === "demo") {
      updateDemo((d) => {
        d.user_sites = d.user_sites.filter((u) => u.user_id !== userId);
        for (const site_id of siteIds) {
          d.user_sites.push({ id: uid("us"), user_id: userId, site_id });
        }
      });
      return;
    }
    const supabase = createClient();
    await supabase.from("user_sites").delete().eq("user_id", userId);
    if (siteIds.length) {
      await supabase.from("user_sites").insert(siteIds.map((site_id) => ({ user_id: userId, site_id })));
    }
    await refresh();
  }, [mode, refresh, updateDemo]);

  const saveTemplate = useCallback(async (template: FormTemplate) => {
    if (mode === "demo") {
      updateDemo((d) => {
        const idx = d.form_templates.findIndex((t) => t.id === template.id);
        if (idx >= 0) d.form_templates[idx] = template;
        else d.form_templates.push(template);
      });
      return;
    }
    await createClient().from("form_templates").upsert(template);
    await refresh();
  }, [mode, refresh, updateDemo]);

  const deleteTemplate = useCallback(async (id: string) => {
    if (mode === "demo") {
      updateDemo((d) => {
        d.form_templates = d.form_templates.filter((t) => t.id !== id);
      });
      return;
    }
    await createClient().from("form_templates").delete().eq("id", id);
    await refresh();
  }, [mode, refresh, updateDemo]);

  const saveQrCode = useCallback(async (qr: FormQrCode) => {
    if (mode === "demo") {
      updateDemo((d) => {
        const idx = d.form_qr_codes.findIndex((x) => x.id === qr.id);
        if (idx >= 0) d.form_qr_codes[idx] = qr;
        else d.form_qr_codes.push(qr);
      });
      return;
    }
    await createClient().from("form_qr_codes").upsert(qr);
    await refresh();
  }, [mode, refresh, updateDemo]);

  const deleteQrCode = useCallback(async (id: string) => {
    if (mode === "demo") {
      updateDemo((d) => {
        d.form_qr_codes = d.form_qr_codes.filter((x) => x.id !== id);
      });
      return;
    }
    await createClient().from("form_qr_codes").delete().eq("id", id);
    await refresh();
  }, [mode, refresh, updateDemo]);

  const createSubmission: StoreContextValue["createSubmission"] = useCallback(async (input) => {
    const record: FormSubmission = {
      ...input,
      id: uid("sub"),
      status: "submitted",
      spv_id: null,
      spv_signature: null,
      spv_notes: null,
      spv_verified_at: null,
      created_at: new Date().toISOString(),
    };
    if (mode === "demo") {
      updateDemo((d) => {
        d.form_submissions.unshift(record);
      });
      return record;
    }
    const { data, error } = await createClient().from("form_submissions").insert(record).select().single();
    if (error) throw error;
    await refresh();
    return data as FormSubmission;
  }, [mode, refresh, updateDemo]);

  const verifySubmission: StoreContextValue["verifySubmission"] = useCallback(async (id, status, spv_signature, spv_notes) => {
    if (mode === "demo") {
      updateDemo((d) => {
        const sub = d.form_submissions.find((s) => s.id === id);
        if (!sub) return;
        sub.status = status;
        sub.spv_id = "user-spv";
        sub.spv_signature = spv_signature;
        sub.spv_notes = spv_notes;
        sub.spv_verified_at = new Date().toISOString();
      });
      return;
    }
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("form_submissions").update({
      status,
      spv_id: user?.id ?? null,
      spv_signature,
      spv_notes,
      spv_verified_at: new Date().toISOString(),
    }).eq("id", id);
    await refresh();
  }, [mode, refresh, updateDemo]);

  const value = useMemo<StoreContextValue>(() => ({
    ready, mode, session, activeSiteId, setActiveSiteId: chooseSite, db,
    sites: db.sites,
    profiles: db.profiles,
    userSites: db.user_sites,
    templates: db.form_templates,
    qrCodes: db.form_qr_codes,
    submissions: db.form_submissions,
    login, logout, refresh,
    saveSite, setSiteActive, saveUser, deleteUser, setUserSites,
    saveTemplate, deleteTemplate, saveQrCode, deleteQrCode,
    createSubmission, verifySubmission,
  }), [
    ready, mode, session, activeSiteId, chooseSite, db, login, logout, refresh,
    saveSite, setSiteActive, saveUser, deleteUser, setUserSites,
    saveTemplate, deleteTemplate, saveQrCode, deleteQrCode,
    createSubmission, verifySubmission,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore harus dipakai di dalam StoreProvider");
  return ctx;
}

export function siteNameById(sites: Site[], id: string): string {
  return sites.find((s) => s.id === id)?.site_name ?? "-";
}
export function siteCodeById(sites: Site[], id: string): string {
  return sites.find((s) => s.id === id)?.site_code ?? "-";
}
export function profileById(profiles: Profile[], id: string | null): Profile | undefined {
  return id ? profiles.find((p) => p.id === id) : undefined;
}
