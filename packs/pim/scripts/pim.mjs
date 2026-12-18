#!/usr/bin/env node
import { parseArgs } from "node:util";
import { readFile } from "node:fs/promises";
import {
  credentials,
  httpClient,
  evaluate,
  writeExport,
  PimError,
} from "../src/pim/companion.mjs";
try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    strict: true,
    options: {
      mapping: { type: "string" },
      context: { type: "string" },
      product: { type: "string", multiple: true },
      out: { type: "string" },
      "page-size": { type: "string" },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log(
      "node scripts/pim.mjs <readiness|export> --mapping runtime.json --context CODE --product UUID [--product UUID ...] [--out NEW_FILE]\nRequires ATTRICAT_SERVER and ATTRICAT_TOKEN or ATTRICAT_SESSION_FILE. Read-only APIs; exit 0 ready, 2 blocked, 1 configuration/IO failure. Existing output is never overwritten.",
    );
  } else {
    const [command] = positionals;
    if (
      positionals.length !== 1 ||
      !["readiness", "export"].includes(command) ||
      !values.mapping ||
      !values.context ||
      !values.product ||
      (command === "export" && !values.out) ||
      (command === "readiness" && values.out)
    )
      throw new PimError(
        "arguments_invalid",
        "Use --help for required arguments",
      );
    const config = JSON.parse(await readFile(values.mapping, "utf8"));
    const client = httpClient(process.env.ATTRICAT_SERVER, await credentials());
    const { report, document } = await evaluate({
      client,
      config,
      contextCode: values.context,
      productIds: values.product,
      ...(values["page-size"] ? { pageSize: Number(values["page-size"]) } : {}),
    });
    if (!report.ready) {
      console.log(JSON.stringify(report, null, 2));
      process.exitCode = 2;
    } else {
      const artifact =
        command === "export"
          ? await writeExport(values.out, document)
          : undefined;
      console.log(
        JSON.stringify(
          { ...report, ...(artifact ? { artifact } : {}) },
          null,
          2,
        ),
      );
    }
  }
} catch (error) {
  const code =
    error instanceof PimError
      ? error.code
      : error.code === "EEXIST"
        ? "output_exists"
        : "runtime_error";
  const message =
    error instanceof PimError
      ? error.message
      : error.code === "EEXIST"
        ? "Output already exists; choose a new destination"
        : "Operation failed; no new export was published";
  console.error(JSON.stringify({ error: { code, message } }));
  process.exitCode = 1;
}
