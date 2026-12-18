import process from "node:process";

const pad = (value, width = 6) => String(value).padStart(width, "0");

export class Progress {
  constructor(options, plan, startedAt = Date.now()) {
    this.options = options;
    this.plan = plan;
    this.startedAt = startedAt;
    this.completedRecords = 0;
    this.completedRequests = 0;
    this.failedRequests = 0;
    this.retriedRequests = 0;
    this.phase = "preflight";
    this.lastRender = 0;
    this.lastSample = { at: Date.now(), records: 0 };
    this.rate = 0;
  }

  event(event, extra = {}) {
    const elapsedSeconds = Math.max((Date.now() - this.startedAt) / 1000, 0.001);
    const remaining = Math.max(this.plan.records - this.completedRecords, 0);
    const etaSeconds = this.rate > 0 ? Math.ceil(remaining / this.rate) : null;
    const payload = {
      event,
      phase: this.phase,
      records: {
        completed: this.completedRecords,
        total: this.plan.records,
      },
      requests: {
        completed: this.completedRequests,
        failed: this.failedRequests,
        retried: this.retriedRequests,
      },
      elapsed_seconds: Number(elapsedSeconds.toFixed(1)),
      records_per_second: Number(this.rate.toFixed(2)),
      eta_seconds: etaSeconds,
      ...extra,
    };
    if (this.options.progress === "json")
      process.stdout.write(`${JSON.stringify(payload)}\n`);
    else if (event === "progress" || event === "complete") {
      const percent = (
        (this.completedRecords / this.plan.records) *
        100
      ).toFixed(1);
      const eta =
        etaSeconds === null ? "calculating" : `${Math.ceil(etaSeconds / 60)}m`;
      process.stdout.write(
        `\r[${this.phase}] ${pad(this.completedRecords, 7)}/${this.plan.records} records (${percent}%) · ${this.rate.toFixed(1)}/s · ETA ${eta} · retries ${this.retriedRequests}`,
      );
      if (event === "complete") process.stdout.write("\n");
    } else process.stdout.write(`[${this.phase}] ${event}\n`);
  }

  tick({ records = 0, requests = 0, retries = 0 } = {}) {
    this.completedRecords += records;
    this.completedRequests += requests;
    this.retriedRequests += retries;
    const sampleNow = Date.now();
    const deltaSeconds = (sampleNow - this.lastSample.at) / 1000;
    if (deltaSeconds >= 2) {
      const sampleRate =
        (this.completedRecords - this.lastSample.records) / deltaSeconds;
      this.rate =
        this.rate === 0 ? sampleRate : this.rate * 0.7 + sampleRate * 0.3;
      this.lastSample = { at: sampleNow, records: this.completedRecords };
    }
    if (sampleNow - this.lastRender >= 1000) {
      this.lastRender = sampleNow;
      this.event("progress");
    }
  }
}
