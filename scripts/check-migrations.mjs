#!/usr/bin/env node
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ALLOW_MARKER = "vault:allow-destructive";

const DROP_TARGET = String.raw`drop\s+(?!constraint\b|default\b|not\s+null\b|identity\b|expression\b)`;

const RULES = [
  { name: "DROP TABLE", statement: /^drop\s+table\b/, anywhere: /\bdrop\s+table\b/ },
  { name: "DROP SCHEMA", statement: /^drop\s+schema\b/, anywhere: /\bdrop\s+schema\b/ },
  { name: "TRUNCATE", statement: /^truncate\b/, anywhere: /\btruncate\b/ },
  { name: "DELETE", statement: /^(with\b.*\b)?delete\s+from\b/, anywhere: /\bdelete\s+from\b/ },
  {
    name: "DROP COLUMN",
    statement: new RegExp(String.raw`^alter\s+table\b.*\b${DROP_TARGET}`),
    anywhere: new RegExp(String.raw`\balter\s+table\b[^;]*\b${DROP_TARGET}`),
  },
];

function lineOf(sql, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (sql.charCodeAt(i) === 10) line++;
  return line;
}

export function splitStatements(sql) {
  const statements = [];
  let code = "";
  let comments = "";
  let bodies = [];
  let start = -1;
  let i = 0;
  const flush = () => {
    if (code.trim()) {
      statements.push({
        code: code.replace(/\s+/g, " ").trim().toLowerCase(),
        bodies,
        comments,
        line: lineOf(sql, start),
      });
    }
    code = "";
    bodies = [];
    comments = "";
    start = -1;
  };
  const mark = () => {
    if (start < 0) start = i;
  };
  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (ch === "-" && next === "-") {
      const end = sql.indexOf("\n", i);
      const stop = end < 0 ? sql.length : end;
      comments += sql.slice(i, stop) + "\n";
      i = stop;
      continue;
    }
    if (ch === "/" && next === "*") {
      let depth = 1;
      let j = i + 2;
      while (j < sql.length && depth > 0) {
        if (sql[j] === "/" && sql[j + 1] === "*") {
          depth++;
          j += 2;
        } else if (sql[j] === "*" && sql[j + 1] === "/") {
          depth--;
          j += 2;
        } else j++;
      }
      comments += sql.slice(i, j) + "\n";
      i = j;
      continue;
    }
    if (ch === "'" || ch === '"') {
      mark();
      const escapes = ch === "'" && /[eE]/.test(sql[i - 1] ?? "") && !/\w/.test(sql[i - 2] ?? "");
      let j = i + 1;
      while (j < sql.length) {
        if (escapes && sql[j] === "\\") j += 2;
        else if (sql[j] === ch && sql[j + 1] === ch) j += 2;
        else if (sql[j] === ch) break;
        else j++;
      }
      code += ch === "'" ? " '' " : " \"q\" ";
      i = j + 1;
      continue;
    }
    if (ch === "$") {
      const tag = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if (tag && !/\w/.test(sql[i - 1] ?? "")) {
        mark();
        const close = sql.indexOf(tag[0], i + tag[0].length);
        bodies.push(sql.slice(i + tag[0].length, close < 0 ? sql.length : close).replace(/\s+/g, " ").toLowerCase());
        code += " $body$ ";
        i = close < 0 ? sql.length : close + tag[0].length;
        continue;
      }
    }
    if (ch === ";") {
      flush();
      i++;
      continue;
    }
    if (!/\s/.test(ch)) mark();
    code += ch;
    i++;
  }
  flush();
  return statements;
}

export function checkMigrationSql(sql) {
  const findings = [];
  for (const statement of splitStatements(sql)) {
    const allowed = statement.comments.includes(ALLOW_MARKER);
    const executesBody = /^do\b/.test(statement.code);
    for (const rule of RULES) {
      const hit =
        rule.statement.test(statement.code) || (executesBody && statement.bodies.some((body) => rule.anywhere.test(body)));
      if (hit) findings.push({ rule: rule.name, line: statement.line, allowed });
    }
  }
  return findings;
}

export function checkMigrationsDir(dir) {
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const violations = [];
  let allowed = 0;
  for (const file of files) {
    for (const finding of checkMigrationSql(readFileSync(join(dir, file), "utf8"))) {
      if (finding.allowed) allowed++;
      else violations.push({ file, ...finding });
    }
  }
  return { files, violations, allowed };
}

function main() {
  const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const dir = resolve(process.argv[2] ?? join(root, "supabase", "migrations"));
  const { files, violations, allowed } = checkMigrationsDir(dir);
  for (const v of violations) {
    process.stderr.write(`${v.file}:${v.line}: destructive statement (${v.rule}) without a "-- ${ALLOW_MARKER}" marker\n`);
  }
  if (violations.length > 0) {
    process.stderr.write(`Migration safety check failed: ${violations.length} destructive statement(s).\n`);
    process.exit(1);
  }
  process.stdout.write(`Migration safety check passed: ${files.length} file(s), ${allowed} explicitly allowed destructive statement(s).\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
