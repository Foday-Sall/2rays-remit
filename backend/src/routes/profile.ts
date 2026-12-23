import { Router } from "express";
import type { Deps } from "../deps.ts";
import { requireSignIn } from "../middleware/requireSignIn.ts";
import { parseBody } from "../validation/parseBody.ts";
import { profileInput } from "../validation/schemas.ts";

export const profileRoutes = ({ pool, getUser }: Deps) =>
  Router()
    // Asked right after sign-in, so a verified phone is not needed here.
    .use("/profile", requireSignIn({ getUser }))
    .get("/profile", async (_req, res) => {
      const { rows } = await pool.query("select first_name, last_name from user_profiles where user_id = $1", [res.locals.userId]);
      res.json({ name: rows[0] ? `${rows[0].first_name} ${rows[0].last_name}` : null });
    })
    .put("/profile", async (req, res) => {
      const b = parseBody(profileInput, req.body ?? {});
      // First answer wins: changing a legal identity needs support, not an API call.
      await pool.query(
        "insert into user_profiles (user_id, first_name, last_name, birth_date) values ($1, $2, $3, $4) on conflict (user_id) do nothing",
        [res.locals.userId, b.firstName, b.lastName, b.birthDate],
      );
      res.status(204).end();
    });
