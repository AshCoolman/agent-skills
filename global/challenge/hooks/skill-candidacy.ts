#!/usr/bin/env bun
/**
 * skill-candidacy.ts — UserPromptSubmit hook.
 *
 * When your prompt uses a "/name" token that resolves to a real installed
 * skill, this injects a short note into the model's context naming those
 * skills as command candidates — a strong nudge to invoke them (or say why
 * not). It stays completely silent when no /token matches an installed skill,
 * so ordinary slashes (/tmp, /usr) produce no noise.
 *
 * Deterministic and offline: it lists installed skill names from disk and
 * intersects them with the /tokens in your prompt. No API call, no verb
 * analysis.
 *
 *   stdin : UserPromptSubmit JSON, e.g. {"prompt": "get fable to /challenge this"}
 *   stdout: UserPromptSubmit hook JSON with additionalContext (what the model
 *           sees) and systemMessage (the line you see). Empty when nothing matches.
 *
 * Runs on the bun runtime, or compiled to a standalone binary via build.sh
 * (so neither Node nor Python need be installed on the target). It uses only
 * cross-runtime APIs (node:fs, node:os, node:path, process) so `deno run`
 * and `node` work too if you prefer.
 *
 * Register as a UserPromptSubmit hook (edits settings.json — needs approval):
 *
 *   "hooks": {
 *     "UserPromptSubmit": [
 *       { "hooks": [ { "type": "command",
 *         "command": "$HOME/.claude/skills/challenge/hooks/skill-candidacy" } ] }
 *     ]
 *   }
 */

import { readdirSync, existsSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// A /token: a slash followed by a skill-name-shaped word. Allows the
// plugin-scoped form too, e.g. /ponytail:ponytail-help.
const TOKEN_RE = /\/([a-z0-9][a-z0-9:_-]*)/gi;

/**
 * Return every immediate subdirectory name of `dir` (empty if dir is absent).
 *
 * Skills are commonly installed as SYMLINKS (see install-skills.sh), and a
 * Dirent's isDirectory() is false for a symlink — so we stat with symlink
 * following (statSync follows links) and keep anything that resolves to a
 * directory. Broken links are skipped.
 */
function subdirs(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      out.push(e.name);
    } else if (e.isSymbolicLink()) {
      try {
        if (statSync(join(dir, e.name)).isDirectory()) out.push(e.name);
      } catch {
        /* broken symlink — skip */
      }
    }
  }
  return out;
}

/**
 * Every skill name Claude Code could invoke, lowercased.
 *
 * Two shapes are produced so both /challenge and /ponytail:ponytail-help
 * resolve:
 *   - bare          e.g. "challenge", "ponytail-help"
 *   - plugin:skill  e.g. "ponytail:ponytail-help"
 */
function installedSkillNames(home: string): Set<string> {
  const names = new Set<string>();

  // User / project skills: ~/.claude/skills/<name>/
  for (const name of subdirs(join(home, ".claude", "skills"))) {
    names.add(name.toLowerCase());
  }

  // Plugin skills: ~/.claude/plugins/cache/<marketplace>/<plugin>/<ver>/skills/<skill>/
  // The scoped token Claude Code uses is <plugin>:<skill> — the PLUGIN dir
  // (inner), not the marketplace dir (outer). They coincide only when a
  // marketplace ships a single like-named plugin (e.g. ponytail/ponytail).
  const cache = join(home, ".claude", "plugins", "cache");
  for (const marketplace of subdirs(cache)) {
    for (const plugin of subdirs(join(cache, marketplace))) {
      for (const ver of subdirs(join(cache, marketplace, plugin))) {
        for (const skill of subdirs(join(cache, marketplace, plugin, ver, "skills"))) {
          names.add(skill.toLowerCase());
          names.add(`${plugin}:${skill}`.toLowerCase());
        }
      }
    }
  }

  return names;
}

/** Pure core: which of the prompt's /tokens are real skills (sorted, deduped). */
function matchSkills(prompt: string, skills: Set<string>): string[] {
  const tokens = new Set(
    [...prompt.matchAll(TOKEN_RE)].map((m) => m[1].toLowerCase()),
  );
  return [...tokens].filter((t) => skills.has(t)).sort();
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

/** Runnable self-check (`skill-candidacy --self-check`). Asserts the pure core. */
function selfCheck(): void {
  const skills = new Set([
    "challenge",
    "godot-code-review",
    "godot-prompter:godot-code-review", // plugin-scoped: <plugin>:<skill>
    "ponytail:ponytail-help",
  ]);
  const eq = (got: string[], want: string[], label: string) => {
    const g = JSON.stringify(got);
    const w = JSON.stringify(want);
    if (g !== w) throw new Error(`self-check FAILED [${label}]: got ${g}, want ${w}`);
  };
  eq(matchSkills("get fable to /challenge this", skills), ["challenge"], "bare verb");
  eq(matchSkills("use /godot-prompter:godot-code-review", skills),
    ["godot-prompter:godot-code-review"], "plugin-scoped uses plugin dir, not marketplace");
  eq(matchSkills("look in /tmp and /usr/bin", skills), [], "non-skill slashes silent");
  eq(matchSkills("challenge this design", skills), [], "no slash, no match");
  eq(matchSkills("/challenge and /godot-code-review", skills),
    ["challenge", "godot-code-review"], "multi, sorted");
  console.log("self-check OK");
}

async function main(): Promise<void> {
  let prompt = "";
  try {
    prompt = (JSON.parse(await readStdin()).prompt as string) ?? "";
  } catch {
    return; // malformed input — stay silent
  }
  if (!prompt) return;

  const matched = matchSkills(prompt, installedSkillNames(homedir()));
  if (matched.length === 0) return; // no /token is a real skill — silent

  const listed = matched.join(", ");
  const slashed = matched.map((m) => "/" + m).join(", ");
  const note =
    `[skill-candidacy] The prompt used ${slashed}, which resolve(s) to ` +
    `installed skill(s): ${listed}. Strong signal the user wants the ` +
    `skill invoked via the Skill tool — invoke it, or state plainly why not.`;

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "UserPromptSubmit",
        additionalContext: note,
      },
      systemMessage: `⚡ skill candidacy: ${listed}`,
    }),
  );
}

if (process.argv.includes("--self-check")) {
  selfCheck();
} else {
  main();
}
