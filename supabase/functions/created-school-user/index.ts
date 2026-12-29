import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const allowedStaffRoles = [
  "directeur_etudes", "comptable", "percepteur", "enseignant",
  "secretaire", "eleve", "charge_discipline", "parent", "promoteur",
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ error: "Configuration serveur incomplète." }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Session absente." }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Session invalide." }, 401);

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: requester, error: requesterError } = await admin
      .from("Profiles")
      .select("id, role, school_id")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (requesterError || !requester) return json({ error: "Profil introuvable." }, 403);

    const body = await req.json();
    const mode = body.mode;
    const fullName = String(body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const phone = String(body.phone || "").trim() || null;

    if (!fullName || !email || password.length < 8) {
      return json({ error: "Nom, e-mail et mot de passe (8 caractères minimum) sont obligatoires." }, 400);
    }

    let schoolId: string | null = null;
    let role = "";

    if (mode === "create_school") {
      if (requester.role !== "super_admin") return json({ error: "Réservé au super administrateur." }, 403);
      const schoolName = String(body.school_name || "").trim();
      if (!schoolName) return json({ error: "Le nom de l'établissement est obligatoire." }, 400);

      const { data: school, error: schoolError } = await admin
        .from("schools")
        .insert({ name: schoolName, email, phone })
        .select("school_uuid")
        .single();
      if (schoolError || !school) return json({ error: "Création de l'école impossible : " + (schoolError?.message || "erreur inconnue") }, 400);
      schoolId = school.school_uuid;
      role = "chef_etablissement";
    } else if (mode === "create_staff") {
      if (!["super_admin", "chef_etablissement"].includes(requester.role)) {
        return json({ error: "Vous n'êtes pas autorisé à créer des comptes." }, 403);
      }
      schoolId = requester.role === "super_admin"
        ? String(body.school_id || "")
        : String(requester.school_id || "");
      if (!schoolId) return json({ error: "Établissement non défini." }, 400);
      role = String(body.role || "");
      if (!allowedStaffRoles.includes(role)) return json({ error: "Rôle non autorisé." }, 403);
      if (role === "promoteur" && requester.role !== "super_admin") {
        return json({ error: "La création d’un compte promoteur est réservée au super administrateur Mr-pen." }, 403);
      }
      const { data: school, error: schoolError } = await admin
        .from("schools").select("school_uuid").eq("school_uuid", schoolId).maybeSingle();
      if (schoolError || !school) return json({ error: "Établissement introuvable." }, 404);

      if (role === "parent" || role === "eleve") {
        const studentId = Number(body.student_id);
        if (!Number.isSafeInteger(studentId) || studentId <= 0) {
          return json({ error: role === "eleve" ? "Veuillez sélectionner l’élève auquel ce compte sera rattaché." : "Veuillez sélectionner l’élève à rattacher à ce compte parent." }, 400);
        }
        const { data: student, error: studentError } = await admin
          .from("students")
          .select("id, school_uuid")
          .eq("id", studentId)
          .eq("school_uuid", schoolId)
          .maybeSingle();
        if (studentError || !student) {
          return json({ error: "Élève introuvable dans cet établissement." }, 404);
        }
        if (role === "eleve") {
          const { data: existingLink, error: linkCheckError } = await admin
            .from("student_accounts").select("id").eq("student_id", studentId).maybeSingle();
          if (linkCheckError) return json({ error: "Vérification du compte élève impossible : " + linkCheckError.message }, 400);
          if (existingLink) return json({ error: "Cet élève possède déjà un compte personnel." }, 409);
        }
      }
    } else {
      return json({ error: "Opération inconnue." }, 400);
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createError || !created.user) {
      if (mode === "create_school" && schoolId) await admin.from("schools").delete().eq("school_uuid", schoolId);
      return json({ error: "Création du compte impossible : " + (createError?.message || "erreur inconnue") }, 400);
    }

    const { error: profileError } = await admin.from("Profiles").insert({
      id: created.user.id, school_id: schoolId, full_name: fullName,
      email, role, phone,
    });
    if (profileError) {
      await admin.auth.admin.deleteUser(created.user.id);
      if (mode === "create_school" && schoolId) await admin.from("schools").delete().eq("school_uuid", schoolId);
      return json({ error: "Compte créé mais profil impossible : " + profileError.message }, 400);
    }

    if (mode === "create_staff" && role === "parent") {
      const studentId = Number(body.student_id);
      const relationship = String(body.relationship || "Parent / responsable").trim().slice(0, 80);
      const { error: guardianError } = await admin.from("student_guardians").insert({
        school_uuid: schoolId, student_id: studentId, profile_id: created.user.id,
        relationship: relationship || "Parent / responsable",
      });
      if (guardianError) {
        await admin.from("Profiles").delete().eq("id", created.user.id);
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: "Le compte parent n’a pas pu être rattaché à l’élève : " + guardianError.message }, 400);
      }
    }
    if (mode === "create_staff" && role === "eleve") {
      const studentId = Number(body.student_id);
      const { error: linkError } = await admin.from("student_accounts").insert({
        school_uuid: schoolId, student_id: studentId, profile_id: created.user.id,
      });
      if (linkError) {
        await admin.from("Profiles").delete().eq("id", created.user.id);
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: "Le compte élève n’a pas pu être rattaché à son dossier : " + linkError.message }, 400);
      }
    }

    return json({
      success: true,
      message: mode === "create_school" ? "Établissement et compte du chef créés." : "Compte utilisateur créé.",
      user_id: created.user.id,
      school_id: schoolId,
      role,
    }, 200);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Erreur serveur." }, 500);
  }
});

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
