import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const workflowPath = resolve(__dirname, '../workflows/daily-instagram-post.json');

const raw = readFileSync(workflowPath, 'utf8');
const workflow = JSON.parse(raw);

const errors = [];

if (!workflow.name || typeof workflow.name !== 'string') {
  errors.push('Missing workflow name.');
}

if (!Array.isArray(workflow.nodes) || workflow.nodes.length === 0) {
  errors.push('Workflow must contain nodes.');
}

if (workflow.active !== false) {
  errors.push('Workflow must be exported with "active": false for safe import.');
}

if (workflow.settings?.timezone !== 'Asia/Kolkata') {
  errors.push(`Expected timezone "Asia/Kolkata", got "${workflow.settings?.timezone}".`);
}

const scheduleNode = workflow.nodes.find(
  (node) => node.type === 'n8n-nodes-base.scheduleTrigger'
);
if (!scheduleNode) {
  errors.push('Missing Schedule Trigger node.');
} else {
  const interval = scheduleNode.parameters?.rule?.interval?.[0];
  if (interval?.triggerAtHour !== 10 || interval?.triggerAtMinute !== 0) {
    errors.push('Schedule Trigger must be configured for 10:00.');
  }
}

const nodeNames = new Set(workflow.nodes.map((node) => node.name));
for (const [sourceName, outputs] of Object.entries(workflow.connections ?? {})) {
  if (!nodeNames.has(sourceName)) {
    errors.push(`Connection references unknown source node: "${sourceName}".`);
  }
  for (const branchList of outputs.main ?? []) {
    for (const target of branchList) {
      if (!nodeNames.has(target.node)) {
        errors.push(
          `Connection from "${sourceName}" references unknown target node: "${target.node}".`
        );
      }
    }
  }
}

if (!raw.includes("AQUAPURE_IG_DRY_RUN !== 'false'")) {
  errors.push('Missing safe default dry-run guard (AQUAPURE_IG_DRY_RUN !== \'false\').');
}

const secretPatterns = [
  /AIza[0-9A-Za-z\-_]{20,}/,
  /sk-[0-9A-Za-z]{20,}/,
  /EAA[0-9A-Za-z]{20,}/,
  /BEGIN PRIVATE KEY/,
];
for (const pattern of secretPatterns) {
  if (pattern.test(raw)) {
    errors.push(`Detected potential hardcoded secret matching ${pattern}.`);
  }
}

if (errors.length > 0) {
  console.error('Workflow validation failed:');
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(
  `OK: Validated ${workflow.nodes.length} nodes and ${Object.keys(workflow.connections).length} connection groups in daily-instagram-post.json (timezone: ${workflow.settings.timezone}, active: ${workflow.active}).`
);
