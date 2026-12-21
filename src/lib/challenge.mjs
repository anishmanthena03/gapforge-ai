import { literature } from "./literature.mjs";

const stop = new Set(
  "using use used to for the a an and in across by with from via on of how does do can is are improve improving research idea study better make more something about new my i want test that this it".split(
    " ",
  ),
);
function terms(text = "") {
  return [...new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])].filter(
    (t) => t.length > 1 && !stop.has(t),
  );
}
export function valid(x) {
  return (
    typeof x?.idea === "string" &&
    x.idea.trim().length >= 3 &&
    terms(x.idea).length > 0 &&
    Object.keys(x).every(
      (k) =>
        ["idea", "field", "hypothesis", "methodology", "contribution"].includes(
          k,
        ) &&
        typeof x[k] === "string" &&
        x[k].length <= 1000,
    )
  );
}
export function queries(x) {
  const core = terms(x.idea).slice(0, 10);
  const focus = core.slice(0, 3);
  const combine = (a, b) =>
    [...new Set([...a, ...terms(b).slice(0, 5)])].join(" ").slice(0, 295);
  return [
    ...new Set([
      combine(core, x.field),
      combine(focus, x.methodology || "methods evaluation"),
      combine(focus, x.hypothesis || "empirical experiment"),
      combine(focus, "negative results"),
      combine(focus, "limitations"),
      combine(focus, "alternative explanations confounding"),
      core.slice(0, 5).join(" ").slice(0, 295),
      ...(x.contribution ? [combine(focus, x.contribution)] : []),
    ]),
  ].filter((q) => q.length >= 3);
}

const cache = new Map();
async function lookup(query) {
  const hit = cache.get(query);
  if (hit?.until > Date.now()) return hit.value;
  const value = await literature({
    query,
    count: 10,
    apiKey: process.env.OPENALEX_API_KEY,
  });
  if (cache.size >= 128) cache.delete(cache.keys().next().value);
  cache.set(query, { value, until: Date.now() + 300000 });
  return value;
}
export async function challenge(x, search = lookup) {
  const vague = terms(x.idea).length < 2;
  const plan = vague ? [] : queries(x);
  const papers = [],
    warnings = new Set();
  let completed = 0;
  for (let i = 0; i < plan.length; i += 4) {
    const batch = await Promise.allSettled(
      plan.slice(i, i + 4).map((q) => search(q)),
    );
    let stop = false;
    for (const result of batch) {
      if (result.status === "fulfilled") {
        completed++;
        if (result.value.provider === "Crossref")
          warnings.add("Includes Crossref backup results.");
        papers.push(...result.value.papers);
      } else {
        const msg = String(result.reason?.message);
        if (msg.includes("rate limit")) {
          warnings.add("Literature service rate limit reached. Retry later.");
          stop = true;
        } else if (msg.includes("rejected")) {
          warnings.add("Check server OpenAlex credentials.");
          stop = true;
        } else warnings.add("Some literature searches failed. Retry later.");
      }
    }
    if (stop) break;
  }
  return review(
    x,
    papers,
    completed,
    plan.length,
    vague
      ? ["Specify a method, target and outcome to start the search."]
      : [...warnings],
  );
}

/**
 * @param {{idea:string, field?:string, methodology?:string, hypothesis?:string, contribution?:string}} x
 * @param {import('./openalex.mjs').Paper[]} papers
 * @param {number} completed
 * @param {number} total
 * @param {string[]} warnings
 */
export function review(x, papers, completed, total, warnings) {
  const core = terms(x.idea).slice(0, 20);
  const extra = terms(
    [x.field, x.hypothesis, x.methodology, x.contribution].join(" "),
  )
    .filter((t) => !core.includes(t))
    .slice(0, 15);
  const seen = new Set();
  const ranked = papers
    .filter(
      (p) =>
        (/^https:\/\/openalex\.org\/W\d+$/i.test(p.id) ||
          (p.source === "Crossref" &&
            p.id === p.doi &&
            /^https:\/\/doi\.org\/10\.\d{4,9}\/[\w.%/-]+$/i.test(p.id))) &&
        p.title.trim(),
    )
    .map((p) => {
      const words = new Set(terms(p.title + " " + (p.abstract || "")));
      const matches = core.filter((t) => words.has(t));
      const context = extra.filter((t) => words.has(t));
      const score = Math.round((100 * matches.length) / core.length);
      const missing = [...extra, ...core]
        .filter((t) => !words.has(t))
        .slice(0, 4);
      const lines = p.abstract?.split(/(?<=[.!?])\s+/) || [];
      const quote = (re) =>
        lines.find((s) => re.test(s)) || "Unclear from the available record.";
      const method = quote(
        /\b(methods?|approach|experiment\w*|using|used|train\w*|evaluat\w*|dataset\w*|trial|survey|measured|analysed|analyzed)\b/i,
      );
      const finding = quote(
        /\b(results?|show\w*|found|find|demonstrat\w*|observed|outperform\w*|conclude\w*|reveal\w*|achieve\w*)\b/i,
      );
      const limitation = quote(
        /\b(limitations?|however|future work|unclear|fails?|failed|remains?|no significant)\b/i,
      );
      const gap = missing.length
        ? "Does the study also address " +
          missing.join(", ") +
          "? These terms are absent from this record."
        : "Does the result replicate in a different population or evaluation setting?";
      const challenge = !p.abstract
        ? "Title match only. Read the paper before claiming overlap."
        : score >= 70
          ? "The study covers much of the proposed topic. Establish how the contribution differs on " +
            matches.join(", ") +
            "."
          : "Check whether prior work on " +
            matches.join(", ") +
            " already explains the proposed effect.";
      return {
        id: p.id,
        title: p.title,
        authors: p.authors.join(", ") || "Authors unavailable",
        year: p.year ?? "Year unavailable",
        abstract: p.abstract,
        score,
        method,
        finding,
        limitation,
        gap,
        challenge,
        relevance: [...matches, ...context].join(", "),
        rank: score + Math.min(15, context.length * 3) + (p.abstract ? 10 : 0),
        doi: p.doi,
        eligible: matches.length >= 2 && score >= 25,
      };
    })
    .filter((p) => p.eligible)
    .sort((a, b) => b.rank - a.rank)
    .filter((p) => {
      const keys = [
        p.id,
        p.doi?.toLowerCase(),
        p.title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""),
      ].filter(Boolean);
      const duplicate = keys.some((k) => seen.has(k));
      keys.forEach((k) => seen.add(k));
      return !duplicate;
    })
    .slice(0, 8);
  const evidence = ranked.filter((p) => p.abstract?.length >= 100);
  const close = evidence.filter((p) => p.score >= 75);
  const verdict =
    evidence.length < 2 || completed < 2
      ? "Insufficient evidence"
      : close.length >= 2
        ? "Substantial existing overlap"
        : evidence.some((p) => p.score >= 50)
          ? "Partially overlapping"
          : completed === total && evidence.length >= 4
            ? "Potentially novel"
            : "Insufficient evidence";
  const topic = x.idea.trim().replace(/[.?!]+$/, "");
  const method = x.methodology || "the proposed approach";
  const outcome = x.contribution || "the primary outcome";
  const math = /math|reasoning/i.test(topic),
    hall = /hallucinat/i.test(topic),
    persona = /sycophan|persona vector/i.test(topic);
  const vision = /image classification/i.test(topic);
  const dataset = vision
    ? "CIFAR-10 with a separate corruption robustness split"
    : math
      ? "GSM8K and MATH with a contamination audit"
      : hall
        ? "TruthfulQA plus independently annotated model responses"
        : persona
          ? "Paired multi-turn dialogues with consistent and reversed user opinions"
          : "An independently sampled " +
            (x.field || "target-domain") +
            " cohort with held-out sites or time periods";
  const metric = vision
    ? "Top-1 accuracy and accuracy loss under corruption"
    : math
      ? "Exact answer accuracy and cost per correct answer"
      : hall || persona
        ? "AUROC, precision at fixed recall and calibration error"
        : "Change in the preregistered primary outcome with 95% confidence intervals";
  const baseline = vision
    ? "A matched ResNet and a linear classifier"
    : persona
      ? "Single-turn probes and response-only classifiers"
      : hall
        ? "Output confidence and a text-only classifier"
        : math
          ? "Same model before training and supervised fine-tuning at matched compute"
          : "Standard practice and a matched untreated comparison";
  const distinction =
    ranked[0] &&
    extra
      .concat(core)
      .filter((t) => !ranked[0].relevance.split(", ").includes(t))
      .slice(0, 3)
      .join(", ");
  const question =
    "For “" +
    topic +
    "”, does " +
    method +
    " improve " +
    outcome +
    " against a matched baseline on " +
    dataset +
    "? " +
    (distinction
      ? "Isolate the effect of " + distinction + " beyond the closest record."
      : "Test transfer to an independent setting with the same evaluation budget.");
  const roadmap = {
    "Testable hypotheses":
      (x.hypothesis ||
        method + " improves " + outcome + " relative to baseline.") +
      " Test against zero difference on held-out samples.",
    "Recommended datasets": dataset,
    Baselines: baseline,
    "Control variables":
      math || persona || hall
        ? "Model size, prompts, decoding settings and token budget"
        : "Sampling frame, measurement window and initial outcome",
    "Evaluation metrics": metric,
    "Potential confounding variables": persona
      ? "Turn count, sentiment and agreement with factual claims"
      : math || hall
        ? "Benchmark leakage, prompt sensitivity and task difficulty"
        : "Selection bias, prior exposure and site effects",
    "Suggested ablation studies": persona
      ? "Remove conversation history, then vary the probed layer."
      : hall
        ? "Remove activation features, then omit each layer in turn."
        : math
          ? "Remove reward shaping and vary training budget separately."
          : "Drop each component of " +
            method +
            " separately and repeat the comparison.",
    "Expected limitations":
      "Results may depend on sampling and measurement choices. Replicate on an independent population.",
  };
  return {
    idea: x.idea,
    verdict,
    completed,
    total,
    warnings,
    ranked,
    question,
    roadmap,
    summary:
      completed +
      " of " +
      total +
      " searches completed · " +
      evidence.length +
      " usable abstracts · " +
      close.length +
      " high matches. Overlap measures idea terms in titles and abstracts. No full texts were reviewed. A limited search cannot establish originality.",
  };
}
