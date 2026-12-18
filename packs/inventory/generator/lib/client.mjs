import process from "node:process";

const defaultContextId = "00000000-0000-4000-8000-000000000001";

export const scalar = (attribute_code, value, context_id = defaultContextId) => ({
  kind: "scalar",
  attribute_code,
  context_id,
  value,
});

export const relationship = (attribute_code, target_record_id, context_id = defaultContextId) => ({
  kind: "relationship",
  attribute_code,
  context_id,
  target_record_id,
});

export const assertLocalTarget = (server) => {
  const url = new URL(server);
  const localHosts = new Set(["127.0.0.1", "localhost", "::1"]);
  if (
    !localHosts.has(url.hostname) &&
    process.env.ALLOW_NON_LOCAL_GENERATOR_TARGET !== "1"
  ) {
    throw new Error(
      `Refusing non-local generator target ${url.origin}; set ALLOW_NON_LOCAL_GENERATOR_TARGET=1 to override deliberately.`,
    );
  }
  // Keeps the API base path, such as `/api`.
  return `${url.origin}${url.pathname}`.replace(/\/$/, "");
};

export class ApiError extends Error {
  constructor(method, path, status, body) {
    super(
      `${method} ${path} failed (${status}): ${body?.error?.message ?? "request failed"}`,
    );
    this.status = status;
    this.code = body?.error?.code;
    this.details = body?.error?.details;
  }
}

export const isNotFound = (error) => error instanceof ApiError && error.status === 404;

const sleep = (milliseconds) =>
  new Promise((done) => setTimeout(done, milliseconds));

const fileForm = (asset, contextId) => {
  const form = new FormData();
  if (contextId) form.append("context_id", contextId);
  form.append("file", new Blob([asset.bytes], { type: asset.type }), asset.name);
  return form;
};

export const createClient = (server, token, progress) => {
  const request = async (path, options = {}, attempt = 0) => {
    const method = options.method ?? "GET";
    const headers = { authorization: `Bearer ${token}`, ...options.headers };
    if (options.body && !(options.body instanceof FormData))
      headers["content-type"] ??= "application/json";
    const retry = async (extra) => {
      progress.retriedRequests += 1;
      progress.event("retry", { method, path, attempt: attempt + 1, ...extra });
      await sleep(200 * 2 ** attempt);
      return request(path, options, attempt + 1);
    };
    let response;
    try {
      response = await fetch(`${server}${path}`, { ...options, headers });
    } catch (error) {
      if (attempt < 5 && error instanceof TypeError)
        return retry({ reason: error.message });
      throw error;
    }
    const body = await response.json().catch(() => null);
    progress.tick({ requests: 1 });
    if (response.ok) return body;
    if ((response.status === 429 || response.status >= 500) && attempt < 5)
      return retry({ status: response.status });
    progress.failedRequests += 1;
    throw new ApiError(method, path, response.status, body);
  };
  const json = (method, path, body) =>
    request(path, {
      method,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return {
    request,
    get: (path) => request(path),
    post: (path, body) => json("POST", path, body),
    put: (path, body) => json("PUT", path, body),
    patch: (path, body) => json("PATCH", path, body),
    createRecord: (blueprint, values, metadata, tags, files = []) =>
      json("POST", "/v1/records", {
        blueprint: { code: blueprint },
        values,
        files,
        system_tags: tags,
        system_metadata: metadata,
      }),
    updateRecord: (id, body) => json("PUT", `/v1/records/${id}`, body),
    replaceRelationships: (id, relationships) =>
      json("POST", `/records/${id}/relationships/replace`, { relationships }),
    publishAll: (id) =>
      json("POST", `/v1/records/${id}/publications/publish-all`),
    configurePublicationChannel: (contextId, settings = {}) =>
      json("PUT", `/publication-channels/${contextId}`, {
        enabled: true,
        ...settings,
      }),
    /** Uploads one `{name, type, bytes}` asset to an existing record. */
    uploadFile: async (recordId, attributeCode, asset, contextId) => {
      const uploaded = await request(
        `/records/${recordId}/file-attributes/${attributeCode}/uploads`,
        { method: "POST", body: fileForm(asset, contextId) },
      );
      const file = uploaded.files?.[0];
      if (!file?.id)
        throw new Error(
          `File upload response for ${asset.name} did not contain a file ID`,
        );
      return file;
    },
    /** Stages an asset so `createRecord` can claim it through `files`. */
    stageFile: async (blueprintId, attributeCode, asset, contextId) => {
      const staged = await request(
        `/blueprints/${blueprintId}/file-attributes/${attributeCode}/staged-uploads`,
        { method: "POST", body: fileForm(asset, contextId) },
      );
      const file = staged.files?.[0];
      if (!file?.id)
        throw new Error(
          `Staged upload response for ${asset.name} did not contain a file ID`,
        );
      return file;
    },
    waitForFile: async (file, attempts = 60) => {
      let current = file;
      for (
        let attempt = 0;
        attempt < attempts && !["ready", "failed"].includes(current.status);
        attempt += 1
      ) {
        await sleep(1000);
        try {
          current = await request(`/files/${file.id}`);
        } catch (error) {
          if (error.status === 403)
            throw new Error(
              "File verification requires records.read for the uploaded record; recreate ATTRICAT_TOKEN with records.read and records.write, or rerun a clean dataset with --no-files.",
            );
          throw error;
        }
      }
      if (current.status !== "ready")
        throw new Error(`File ${file.id} did not finish processing`);
      return current;
    },
  };
};
