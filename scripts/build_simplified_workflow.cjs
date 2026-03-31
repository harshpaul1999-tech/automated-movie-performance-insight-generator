const fs = require('fs');
const path = require('path');

const renderRestrictedFormCode = String.raw`const headers = $json.headers || {};
const forwardedProto = String(headers['x-forwarded-proto'] || '').split(',')[0].trim();
const forwardedHost = String(headers['x-forwarded-host'] || '').split(',')[0].trim();
const host = forwardedHost || String(headers.host || 'localhost:5678').trim();
const protocol = forwardedProto || (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
const baseUrl = protocol + '://' + host;
const formPath = baseUrl + '/webhook/dashboard-insights-form';
const submitPathUrl = baseUrl + '/webhook/dashboard-insights-submit-path';
const submitUploadUrl = baseUrl + '/webhook/dashboard-insights-submit-upload';

const html = ${'`'}<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Dashboard Insights Runner</title>
    <style>
      :root {
        --bg: #f3efe4;
        --paper: #fffaf1;
        --ink: #182126;
        --muted: #5e6a70;
        --line: #d7cdb7;
        --accent: #0c6c67;
        --accent-2: #f2a900;
        --danger: #9f2f2f;
        --shadow: 0 24px 60px rgba(24, 33, 38, 0.12);
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Georgia, "Iowan Old Style", "Palatino Linotype", serif;
        color: var(--ink);
        background:
          radial-gradient(circle at top left, rgba(242,169,0,0.18), transparent 30%),
          radial-gradient(circle at top right, rgba(12,108,103,0.14), transparent 28%),
          linear-gradient(180deg, #f8f4ea 0%, #efe7d7 100%);
        min-height: 100vh;
      }
      .wrap {
        max-width: 900px;
        margin: 0 auto;
        padding: 40px 20px 72px;
      }
      .hero {
        display: grid;
        gap: 14px;
        margin-bottom: 26px;
      }
      .eyebrow {
        letter-spacing: 0.18em;
        text-transform: uppercase;
        font: 600 12px/1.2 "Helvetica Neue", Arial, sans-serif;
        color: var(--accent);
      }
      h1 {
        margin: 0;
        font-size: clamp(32px, 6vw, 56px);
        line-height: 0.95;
      }
      .subhead {
        max-width: 760px;
        font-size: 18px;
        line-height: 1.6;
        color: var(--muted);
      }
      .card {
        background: rgba(255, 250, 241, 0.94);
        border: 1px solid var(--line);
        box-shadow: var(--shadow);
        border-radius: 28px;
        overflow: hidden;
      }
      .grid {
        display: grid;
        grid-template-columns: 1.2fr 0.8fr;
      }
      .panel {
        padding: 28px;
      }
      .panel + .panel {
        border-left: 1px solid var(--line);
        background: linear-gradient(180deg, rgba(12,108,103,0.05), rgba(12,108,103,0.01));
      }
      .field {
        margin-bottom: 18px;
      }
      .field label {
        display: block;
        margin-bottom: 8px;
        font: 600 13px/1.3 "Helvetica Neue", Arial, sans-serif;
        letter-spacing: 0.03em;
        text-transform: uppercase;
      }
      .field input,
      .field textarea,
      .field select {
        width: 100%;
        border: 1px solid var(--line);
        border-radius: 14px;
        padding: 13px 14px;
        font: 500 15px/1.4 "Helvetica Neue", Arial, sans-serif;
        background: #fffdf8;
        color: var(--ink);
      }
      .field textarea {
        min-height: 110px;
        resize: vertical;
      }
      .hint,
      .list,
      .banner,
      .footnote {
        font: 14px/1.6 "Helvetica Neue", Arial, sans-serif;
        color: var(--muted);
      }
      .banner {
        border: 1px solid rgba(159,47,47,0.15);
        background: rgba(159,47,47,0.06);
        color: var(--danger);
        padding: 12px 14px;
        border-radius: 14px;
        margin-bottom: 18px;
      }
      .split {
        display: grid;
        gap: 14px;
        grid-template-columns: 1fr 1fr;
      }
      .choice {
        border: 1px solid var(--line);
        border-radius: 18px;
        padding: 16px;
        background: rgba(255,255,255,0.5);
      }
      .choice strong {
        display: block;
        margin-bottom: 6px;
        font: 700 16px/1.2 "Helvetica Neue", Arial, sans-serif;
      }
      details {
        margin-top: 18px;
        border-top: 1px solid var(--line);
        padding-top: 16px;
      }
      details summary {
        cursor: pointer;
        font: 700 14px/1.3 "Helvetica Neue", Arial, sans-serif;
      }
      .actions {
        display: flex;
        gap: 12px;
        align-items: center;
        margin-top: 24px;
        flex-wrap: wrap;
      }
      button {
        border: 0;
        border-radius: 999px;
        padding: 14px 20px;
        font: 700 15px/1 "Helvetica Neue", Arial, sans-serif;
        color: white;
        background: linear-gradient(135deg, var(--accent), #15534f);
        cursor: pointer;
      }
      button:hover { transform: translateY(-1px); }
      .ghost {
        color: var(--ink);
        background: transparent;
        border: 1px solid var(--line);
      }
      .mini {
        display: grid;
        gap: 10px;
      }
      .mini .item {
        border-left: 3px solid var(--accent-2);
        padding-left: 12px;
      }
      code {
        font-family: "SFMono-Regular", Menlo, monospace;
        font-size: 0.95em;
      }
      @media (max-width: 760px) {
        .grid,
        .split { grid-template-columns: 1fr; }
        .panel + .panel { border-left: 0; border-top: 1px solid var(--line); }
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="hero">
        <div class="eyebrow">Restricted Run Form</div>
        <h1>Run Dashboard Insights Without Opening n8n</h1>
        <div class="subhead">This page only lets people submit a recipient email, choose a server file path or upload a dashboard export, and run the existing GenAI workflow. The workflow canvas stays hidden.</div>
      </div>

      <div class="card">
        <div class="grid">
          <div class="panel">
            <form id="insightsForm" method="post" enctype="multipart/form-data">
              <div class="banner">Use one source only. If you upload a file, the upload will be used and the path field will be ignored.</div>

              <div class="field">
                <label for="recipient_email">Recipient Email</label>
                <input id="recipient_email" name="recipient_email" type="email" required placeholder="leader@example.com">
                <div class="hint">The final AI summary is delivered to this email address.</div>
              </div>

              <div class="split">
                <div class="choice">
                  <strong>Option 1: Use a Server File Path</strong>
                  <div class="field">
                    <label for="source_file_path">Source File Path</label>
                    <input id="source_file_path" name="source_file_path" type="text" placeholder="/absolute/path/to/project/data/sample_dashboard_metrics.csv">
                    <div class="hint">Works only for files already on the n8n machine inside <code>/absolute/path/to/.n8n-files</code> or <code>/absolute/path/to/project/data</code>.</div>
                  </div>
                </div>

                <div class="choice">
                  <strong>Option 2: Upload a File</strong>
                  <div class="field">
                    <label for="upload_file">Upload Dashboard File</label>
                    <input id="upload_file" name="upload_file" type="file" accept=".csv,.xlsx,.xls,.ods,.xml,.png,.jpg,.jpeg,.webp">
                    <div class="hint">Accepted: CSV, XLSX, XLS, ODS, XML, PNG, JPG, JPEG, WEBP.</div>
                  </div>
                </div>
              </div>

              <details>
                <summary>Optional Analysis Context</summary>
                <div class="field">
                  <label for="dashboard_name">Dashboard Name</label>
                  <input id="dashboard_name" name="dashboard_name" type="text" placeholder="Weekly Growth Dashboard">
                </div>
                <div class="field">
                  <label for="business_context">Business Context</label>
                  <textarea id="business_context" name="business_context" placeholder="What this dashboard measures and why it matters."></textarea>
                </div>
                <div class="field">
                  <label for="profit_goal">Profit Goal</label>
                  <textarea id="profit_goal" name="profit_goal" placeholder="What future investment or growth outcome the analysis should optimize for."></textarea>
                </div>
                <div class="split">
                  <div class="field">
                    <label for="audience">Audience</label>
                    <input id="audience" name="audience" type="text" placeholder="Founder, finance lead, growth manager">
                  </div>
                  <div class="field">
                    <label for="reporting_currency">Reporting Currency</label>
                    <select id="reporting_currency" name="reporting_currency">
                      <option value="">Use workflow default</option>
                      <option value="USD">USD</option>
                      <option value="INR">INR</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                </div>
              </details>

              <div class="actions">
                <button type="submit">Execute Workflow</button>
                <button type="reset" class="ghost">Clear Form</button>
              </div>
            </form>
          </div>

          <div class="panel">
            <div class="mini">
              <div class="item"><strong>Share this page</strong><div class="list">Send this form URL instead of the n8n editor URL:<br><code>${'${formPath}'}</code></div></div>
              <div class="item"><strong>What users can do</strong><div class="list">Update email, provide a source path or upload a file, and trigger the workflow.</div></div>
              <div class="item"><strong>What users cannot do</strong><div class="list">They cannot see nodes, edit prompts, or change credentials from this page.</div></div>
              <div class="item"><strong>After submit</strong><div class="list">The workflow runs in the background and emails the summary + actionable insights to the recipient entered in the form.</div></div>
            </div>
            <p class="footnote">If you share this over WhatsApp to other devices, the form URL must be publicly reachable through n8n.cloud, your own server, or a tunnel like ngrok/cloudflared. A <code>localhost</code> URL only works on this machine.</p>
          </div>
        </div>
      </div>
    </div>

    <script>
      const form = document.getElementById('insightsForm');
      form.addEventListener('submit', (event) => {
        const path = document.getElementById('source_file_path').value.trim();
        const fileInput = document.getElementById('upload_file');
        const hasFile = fileInput.files && fileInput.files.length > 0;

        if (!path && !hasFile) {
          event.preventDefault();
          window.alert('Choose a source file path or upload a dashboard file before submitting.');
          return;
        }

        form.action = hasFile ? '${'${submitUploadUrl}'}' : '${'${submitPathUrl}'}';
      });
    </script>
  </body>
</html>${'`'};

return {
  json: {
    form_html: html,
  },
};`;

const normalizeBrowserPathSubmissionCode = String.raw`const body = $json.body || {};
const recipientEmail = String(body.recipient_email || '').trim();
const sourceFilePath = String(body.source_file_path || '').trim();

if (!recipientEmail) {
  throw new Error('Recipient email is required.');
}

if (!sourceFilePath) {
  throw new Error('Enter a source file path or use the upload form.');
}

return {
  json: {
    recipient_email: recipientEmail,
    source_file_path: sourceFilePath,
    dashboard_name: String(body.dashboard_name || '').trim(),
    business_context: String(body.business_context || '').trim(),
    profit_goal: String(body.profit_goal || '').trim(),
    audience: String(body.audience || '').trim(),
    reporting_currency: String(body.reporting_currency || '').trim(),
    input_mode: 'browser_form_path',
  },
};`;

const normalizeBrowserUploadSubmissionCode = String.raw`const body = $json.body || {};
const recipientEmail = String(body.recipient_email || '').trim();

if (!recipientEmail) {
  throw new Error('Recipient email is required.');
}

const binaryEntries = Object.entries($binary || {});
if (binaryEntries.length === 0) {
  throw new Error('Upload a dashboard file before submitting.');
}

const [binaryFieldName, binaryData] = binaryEntries[0];
const originalName = String(binaryData.fileName || binaryFieldName || 'dashboard-upload').trim();
const sanitizedName = originalName.replace(/[^A-Za-z0-9._-]/g, '_') || 'dashboard-upload';
const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
const uploadTargetPath = '/absolute/path/to/.n8n-files/dashboard-upload-' + timestamp + '-' + sanitizedName;

return {
  json: {
    recipient_email: recipientEmail,
    source_file_path: uploadTargetPath,
    dashboard_name: String(body.dashboard_name || '').trim(),
    business_context: String(body.business_context || '').trim(),
    profit_goal: String(body.profit_goal || '').trim(),
    audience: String(body.audience || '').trim(),
    reporting_currency: String(body.reporting_currency || '').trim(),
    input_mode: 'browser_form_upload',
    uploaded_file_name: originalName,
    upload_target_path: uploadTargetPath,
  },
  binary: {
    data: {
      ...binaryData,
      fileName: originalName,
    },
  },
};`;

const inspectSourceFileCode = String.raw`const settings = { ...$json };
const binaryData = $input.item.binary?.data;

if (!binaryData) {
  throw new Error('No source file was read. Set source_file_path in Analysis Settings to a local CSV, XLSX, XML, or dashboard image file.');
}

const fileName = binaryData.fileName || String(settings.source_file_path || '').split('/').pop() || 'dashboard-source';
const explicitExtension = String(binaryData.fileExtension || '').trim().toLowerCase();
const pathExtension = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '';
const extension = explicitExtension || pathExtension;
const mimeType = String(binaryData.mimeType || '').toLowerCase();

const structuredExtensions = ['csv', 'xlsx', 'xls', 'ods'];
const imageExtensions = ['png', 'jpg', 'jpeg', 'webp'];

let sourceFileKind = 'unsupported';
if (structuredExtensions.includes(extension)) {
  sourceFileKind = 'structured';
} else if (extension === 'xml' || mimeType.includes('xml')) {
  sourceFileKind = 'xml';
} else if (imageExtensions.includes(extension) || mimeType.startsWith('image/')) {
  sourceFileKind = 'image';
}

if (sourceFileKind === 'unsupported') {
  throw new Error('Unsupported source file type. Use CSV, XLSX, XLS, ODS, XML, PNG, JPG, JPEG, or WEBP.');
}

return {
  json: {
    ...settings,
    input_mode: settings.input_mode || 'local_file',
    source_file_name: fileName,
    source_file_extension: extension || null,
    source_mime_type: mimeType || 'application/octet-stream',
    source_file_kind: sourceFileKind,
  },
  binary: {
    data: {
      ...binaryData,
      fileName,
      fileExtension: extension || undefined,
      mimeType: mimeType || binaryData.mimeType || 'application/octet-stream',
    },
  },
};`;

const resolveSourceFilePathCode = String.raw`const originalPath = String($json.source_file_path || '').trim();

if (!originalPath) {
  throw new Error('Set source_file_path in Analysis Settings before running the workflow.');
}

const allowedRoots = [
  '/absolute/path/to/.n8n-files',
  '/absolute/path/to/project/data',
];

const normalizedOriginalPath = originalPath.replace(/\/+$/, '');
const isAllowedPath = allowedRoots.some((root) => normalizedOriginalPath === root || normalizedOriginalPath.startsWith(root + '/'));

if (!isAllowedPath) {
  const baseName = originalPath.split('/').filter(Boolean).pop() || 'dashboard-source';
  const suggestedPath = '/absolute/path/to/project/data/' + baseName.replace(/[^A-Za-z0-9._-]/g, '_');
  throw new Error(
    'n8n can only read files from /absolute/path/to/.n8n-files or /absolute/path/to/project/data. Copy the file there first, then set source_file_path to ' + suggestedPath,
  );
}

return {
  json: {
    ...$json,
    source_file_path_original: originalPath,
    source_file_path_resolved: originalPath,
  },
};`;

const structuredFilesOnlyCode = String.raw`return items
  .filter((item) => (item.json?.source_file_kind || '') === 'structured')
  .map((item) => ({
    json: {
      ...(item.json || {}),
    },
    binary: item.binary?.data
      ? {
          data: {
            ...item.binary.data,
          },
        }
      : undefined,
  }));`;

const prepareXmlAnalysisCode = String.raw`return items
  .filter((item) => (item.json?.source_file_kind || '') === 'xml')
  .map((item) => {
    const json = item.json || {};
    const binaryData = item.binary?.data;
    if (!binaryData?.data) {
      throw new Error('XML source file is missing binary content.');
    }

    const xmlText = Buffer.from(binaryData.data, 'base64').toString('utf8');
    const tagMatches = Array.from(xmlText.matchAll(/<([A-Za-z0-9:_-]+)/g))
      .map((match) => match[1])
      .filter((tag) => tag && !tag.startsWith('?') && !tag.startsWith('!'));
    const uniqueTags = Array.from(new Set(tagMatches)).slice(0, 25);

    return {
      json: {
        analysis_mode: 'xml_direct',
        analysis_context: {
          dashboard_name: String(json.dashboard_name || 'Dashboard XML Review').trim(),
          business_context: String(json.business_context || 'Business dashboard XML export').trim(),
          profit_goal: String(json.profit_goal || 'Increase profit through better allocation decisions.').trim(),
          audience: String(json.audience || 'Business stakeholders').trim(),
          reporting_currency: String(json.reporting_currency || 'USD').trim(),
          source_file_path: String(json.source_file_path || '').trim(),
          input_mode: String(json.input_mode || 'local_file').trim(),
          source_file_name: String(json.source_file_name || '').trim(),
          source_file_extension: String(json.source_file_extension || 'xml').trim(),
          source_file_kind: 'xml',
        },
        dataset_profile: {
          row_count: null,
          column_count: null,
          numeric_columns: [],
          categorical_columns: [],
          date_column: null,
          profiled_columns: [],
        },
        inferred_metrics: {
          primary_metric: null,
          revenue_metric: null,
          profit_metric: null,
          cost_metrics: [],
          volume_metric: null,
          repeat_revenue_metric: null,
          dimension_columns: [],
        },
        summary: {
          total_revenue: null,
          total_cost: null,
          total_profit: null,
          profit_margin: null,
          primary_metric_total: null,
          repeat_revenue_total: null,
          row_count: null,
        },
        best_segments: [],
        weak_segments: [],
        trend_snapshot: null,
        inference_notes: [
          'Insights are based on XML labels, tags, and metric names detected in the file.',
        ],
        source_payload: {
          xml_excerpt: xmlText.slice(0, 45000),
          xml_char_count: xmlText.length,
          xml_tag_samples: uniqueTags,
        },
      },
    };
  });`;

const prepareImageAnalysisCode = String.raw`return items
  .filter((item) => (item.json?.source_file_kind || '') === 'image')
  .map((item) => {
    const json = item.json || {};
    const binaryData = item.binary?.data;
    if (!binaryData?.data) {
      throw new Error('Dashboard image is missing binary content.');
    }

    return {
      json: {
        analysis_mode: 'image_direct',
        analysis_context: {
          dashboard_name: String(json.dashboard_name || 'Dashboard Image Review').trim(),
          business_context: String(json.business_context || 'Dashboard screenshot for visual KPI review').trim(),
          profit_goal: String(json.profit_goal || 'Increase profit through better allocation decisions.').trim(),
          audience: String(json.audience || 'Business stakeholders').trim(),
          reporting_currency: String(json.reporting_currency || 'USD').trim(),
          source_file_path: String(json.source_file_path || '').trim(),
          input_mode: String(json.input_mode || 'local_file').trim(),
          source_file_name: String(json.source_file_name || '').trim(),
          source_file_extension: String(json.source_file_extension || '').trim(),
          source_file_kind: 'image',
        },
        dataset_profile: {
          row_count: null,
          column_count: null,
          numeric_columns: [],
          categorical_columns: [],
          date_column: null,
          profiled_columns: [],
        },
        inferred_metrics: {
          primary_metric: null,
          revenue_metric: null,
          profit_metric: null,
          cost_metrics: [],
          volume_metric: null,
          repeat_revenue_metric: null,
          dimension_columns: [],
        },
        summary: {
          total_revenue: null,
          total_cost: null,
          total_profit: null,
          profit_margin: null,
          primary_metric_total: null,
          repeat_revenue_total: null,
          row_count: null,
        },
        best_segments: [],
        weak_segments: [],
        trend_snapshot: null,
        inference_notes: [
          'Insights are based on visible KPI cards, chart labels, and patterns detected in the dashboard image.',
        ],
        source_payload: {
          image_base64: binaryData.data,
          image_mime_type: String(binaryData.mimeType || json.source_mime_type || 'image/png'),
        },
      },
    };
  });`;

const profileDashboardMetricsCode = String.raw`const getNodeItems = (name) => {
  try {
    return $items(name, 0, 0) || [];
  } catch (error) {
    return [];
  }
};

const inspectSettings = getNodeItems('Inspect Source File')[0]?.json || {};
const localSettings = getNodeItems('Analysis Settings')[0]?.json || {};
const localFile = getNodeItems('Read Dashboard File')[0] || {};
const settings = Object.keys(inspectSettings).length ? inspectSettings : localSettings;
const sourceFileName = inspectSettings.source_file_name
  || localFile.binary?.data?.fileName
  || String(localSettings.source_file_path || '').split('/').pop()
  || '';
const sourceFileExtension = inspectSettings.source_file_extension
  || localFile.binary?.data?.fileExtension
  || '';
const sourceFileKind = inspectSettings.source_file_kind || 'structured';
const rows = items.map((item) => item.json).filter((row) => Object.keys(row).length > 0);

if (rows.length === 0) {
  throw new Error('No dashboard rows were found in the provided file.');
}

const dashboardName = String(settings.dashboard_name || 'Dashboard Performance Review').trim();
const businessContext = String(settings.business_context || 'Business performance dashboard used to identify growth, efficiency, and investment patterns.').trim();
const profitGoal = String(settings.profit_goal || 'Increase profit through better allocation decisions.').trim();
const reportingCurrency = String(settings.reporting_currency || 'USD').trim();
const audience = String(settings.audience || 'Business stakeholders').trim();

const nonEmpty = (value) => !(value === undefined || value === null || String(value).trim() === '');
const round = (value, digits = 2) => (Number.isFinite(value) ? Number(value.toFixed(digits)) : null);

const toNumber = (value) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (!nonEmpty(value)) {
    return null;
  }

  let normalized = String(value).trim();
  let negative = false;

  if (/^\(.*\)$/.test(normalized)) {
    negative = true;
    normalized = normalized.slice(1, -1);
  }

  if (normalized.endsWith('%')) {
    normalized = normalized.slice(0, -1);
  }

  normalized = normalized.replace(/[,$₹€£]/g, '').replace(/\s+/g, '');
  if (!normalized) {
    return null;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return negative ? -parsed : parsed;
};

const toDate = (value) => {
  if (!nonEmpty(value)) {
    return null;
  }

  const normalized = String(value).trim();
  const looksDateLike = /^\d{4}[-/]\d{2}[-/]\d{2}/.test(normalized)
    || /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(normalized)
    || /^[A-Za-z]{3,9}\s+\d{4}/.test(normalized);

  if (!looksDateLike) {
    return null;
  }

  const parsed = Date.parse(normalized);
  if (Number.isNaN(parsed)) {
    return null;
  }

  return new Date(parsed);
};

const allColumns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));

const columnProfiles = allColumns.map((name) => {
  const values = rows.map((row) => row[name]).filter(nonEmpty);
  const numericValues = values.map(toNumber).filter((value) => value !== null);
  const dateValues = values.map(toDate).filter((value) => value !== null);
  const uniqueValues = Array.from(new Set(values.map((value) => String(value).trim())));
  const loweredName = name.toLowerCase();

  let type = 'categorical';
  if (values.length > 0) {
    const numericRatio = numericValues.length / values.length;
    const dateRatio = dateValues.length / values.length;
    const idLike = /(^|_)(id|sku|zip|postal|phone|code)(_|$)/.test(loweredName);

    if (!idLike && numericRatio >= 0.85) {
      type = 'numeric';
    } else if (dateRatio >= 0.85) {
      type = 'date';
    }
  }

  const sum = numericValues.reduce((acc, value) => acc + value, 0);
  const average = numericValues.length ? sum / numericValues.length : null;

  return {
    name,
    type,
    non_empty_count: values.length,
    unique_count: uniqueValues.length,
    sample_values: uniqueValues.slice(0, 3),
    sum: type === 'numeric' ? round(sum) : null,
    average: type === 'numeric' ? round(average) : null,
    min: type === 'numeric' && numericValues.length ? round(Math.min(...numericValues)) : null,
    max: type === 'numeric' && numericValues.length ? round(Math.max(...numericValues)) : null,
  };
});

const numericColumns = columnProfiles.filter((column) => column.type === 'numeric');
const dateColumns = columnProfiles.filter((column) => column.type === 'date');
const categoricalColumns = columnProfiles.filter((column) => column.type === 'categorical');

const findNumericColumn = (pattern, excludePattern) => {
  const match = numericColumns.find((column) => {
    const loweredName = column.name.toLowerCase();
    return pattern.test(loweredName) && (!excludePattern || !excludePattern.test(loweredName));
  });

  return match ? match.name : null;
};

const revenueColumn = findNumericColumn(/revenue|sales|gross|income|gmv|arr|mrr|bookings|turnover/);
const profitColumn = findNumericColumn(/(^|_)(profit|gross_profit|net_profit|contribution|ebitda)(_|$)/, /margin|rate|ratio/);
const volumeColumn = findNumericColumn(/orders|units|transactions|customers|users|sessions|leads|bookings/);
const repeatRevenueColumn = findNumericColumn(/repeat_revenue|repeat|retention|renewal/);
const costColumns = numericColumns
  .filter((column) => /(cost|spend|expense|cogs|refund|return|shipping|discount|fee|opex|marketing)/.test(column.name.toLowerCase()))
  .filter((column) => !/margin|rate|ratio/.test(column.name.toLowerCase()))
  .map((column) => column.name);

const primaryMetric = profitColumn || (revenueColumn && costColumns.length ? 'derived_profit' : revenueColumn || numericColumns[0]?.name || null);
const dateColumn = dateColumns[0]?.name || null;

const numericValue = (row, columnName) => {
  if (!columnName) {
    return 0;
  }

  const value = toNumber(row[columnName]);
  return value === null ? 0 : value;
};

const rowCost = (row) => costColumns.reduce((sum, columnName) => sum + numericValue(row, columnName), 0);
const rowRevenue = (row) => (revenueColumn ? numericValue(row, revenueColumn) : 0);
const rowProfit = (row) => {
  if (profitColumn) {
    return numericValue(row, profitColumn);
  }

  if (revenueColumn) {
    return rowRevenue(row) - rowCost(row);
  }

  return 0;
};

const rowPrimaryMetric = (row) => {
  if (!primaryMetric) {
    return 0;
  }

  if (primaryMetric === 'derived_profit') {
    return rowProfit(row);
  }

  return numericValue(row, primaryMetric);
};

const totalRevenue = revenueColumn ? round(rows.reduce((sum, row) => sum + rowRevenue(row), 0)) : null;
const totalCost = costColumns.length ? round(rows.reduce((sum, row) => sum + rowCost(row), 0)) : null;
const totalProfit = (profitColumn || revenueColumn) ? round(rows.reduce((sum, row) => sum + rowProfit(row), 0)) : null;
const primaryMetricTotal = primaryMetric ? round(rows.reduce((sum, row) => sum + rowPrimaryMetric(row), 0)) : null;
const profitMargin = totalRevenue && totalProfit !== null ? round(totalProfit / totalRevenue, 4) : null;
const repeatRevenueTotal = repeatRevenueColumn ? round(rows.reduce((sum, row) => sum + numericValue(row, repeatRevenueColumn), 0)) : null;

const preferredDimensionPattern = /channel|source|campaign|product|category|segment|region|team|market|plan|brand|genre/;
const dimensionCandidates = categoricalColumns
  .filter((column) => column.unique_count > 1)
  .filter((column) => column.unique_count <= Math.min(12, rows.length))
  .filter((column) => !/(^|_)(id|sku|email|phone|url|link|code)(_|$)/.test(column.name.toLowerCase()))
  .sort((left, right) => {
    const leftPreferred = preferredDimensionPattern.test(left.name.toLowerCase()) ? 1 : 0;
    const rightPreferred = preferredDimensionPattern.test(right.name.toLowerCase()) ? 1 : 0;
    if (leftPreferred !== rightPreferred) {
      return rightPreferred - leftPreferred;
    }
    return left.unique_count - right.unique_count;
  });

const selectedDimensions = dimensionCandidates.slice(0, 3).map((column) => column.name);

const aggregateRows = (groupRows) => {
  const revenue = revenueColumn ? groupRows.reduce((sum, row) => sum + rowRevenue(row), 0) : null;
  const cost = costColumns.length ? groupRows.reduce((sum, row) => sum + rowCost(row), 0) : null;
  const profit = (profitColumn || revenueColumn) ? groupRows.reduce((sum, row) => sum + rowProfit(row), 0) : null;
  const primary = primaryMetric ? groupRows.reduce((sum, row) => sum + rowPrimaryMetric(row), 0) : null;
  const volume = volumeColumn ? groupRows.reduce((sum, row) => sum + numericValue(row, volumeColumn), 0) : null;

  return {
    row_count: groupRows.length,
    total_revenue: round(revenue),
    total_cost: round(cost),
    total_profit: round(profit),
    primary_metric_value: round(primary),
    profit_margin: profit !== null && revenue ? round(profit / revenue, 4) : null,
    volume: round(volume),
  };
};

const dimensionInsights = selectedDimensions.map((dimensionName) => {
  const grouped = {};

  rows.forEach((row) => {
    const key = nonEmpty(row[dimensionName]) ? String(row[dimensionName]).trim() : 'Unknown';
    grouped[key] = grouped[key] || [];
    grouped[key].push(row);
  });

  const ranked = Object.entries(grouped)
    .map(([value, groupRows]) => ({
      dimension: dimensionName,
      value,
      ...aggregateRows(groupRows),
    }))
    .sort((left, right) => {
      const rightValue = right.total_profit ?? right.primary_metric_value ?? 0;
      const leftValue = left.total_profit ?? left.primary_metric_value ?? 0;
      return rightValue - leftValue;
    });

  return {
    dimension: dimensionName,
    top_performers: ranked.slice(0, 3),
    weak_spots: [...ranked]
      .sort((left, right) => {
        const leftValue = left.total_profit ?? left.primary_metric_value ?? 0;
        const rightValue = right.total_profit ?? right.primary_metric_value ?? 0;
        return leftValue - rightValue;
      })
      .slice(0, 3),
  };
});

const bestSegments = dimensionInsights[0]?.top_performers || [];
const weakSegments = dimensionInsights[0]?.weak_spots || [];

let trendSnapshot = null;
if (dateColumn) {
  const groupedByDate = {};

  rows.forEach((row) => {
    const parsedDate = toDate(row[dateColumn]);
    if (!parsedDate) {
      return;
    }

    const key = parsedDate.toISOString().slice(0, 10);
    groupedByDate[key] = groupedByDate[key] || [];
    groupedByDate[key].push(row);
  });

  const series = Object.keys(groupedByDate)
    .sort()
    .map((period) => ({
      period,
      ...aggregateRows(groupedByDate[period]),
    }));

  if (series.length > 0) {
    const latest = series[series.length - 1];
    const previous = series.length > 1 ? series[series.length - 2] : null;
    const previousPrimary = previous ? previous.primary_metric_value : null;
    const latestPrimary = latest.primary_metric_value;
    const primaryMetricChange = previousPrimary !== null ? latestPrimary - previousPrimary : null;

    trendSnapshot = {
      date_column: dateColumn,
      periods_analyzed: series.length,
      latest_period: latest.period,
      previous_period: previous?.period || null,
      primary_metric_latest: latestPrimary,
      primary_metric_previous: previousPrimary,
      primary_metric_change: round(primaryMetricChange),
      primary_metric_change_pct: previousPrimary ? round(primaryMetricChange / previousPrimary, 4) : null,
      revenue_change: previous && latest.total_revenue !== null && previous.total_revenue !== null
        ? round(latest.total_revenue - previous.total_revenue)
        : null,
      profit_change: previous && latest.total_profit !== null && previous.total_profit !== null
        ? round(latest.total_profit - previous.total_profit)
        : null,
      recent_series: series.slice(-6),
    };
  }
}

const numericHighlights = numericColumns
  .map((column) => ({
    metric: column.name,
    total: column.sum,
    average: column.average,
    min: column.min,
    max: column.max,
  }))
  .sort((left, right) => Math.abs(right.total || 0) - Math.abs(left.total || 0))
  .slice(0, 8);

const costBreakdown = costColumns
  .map((columnName) => ({
    metric: columnName,
    total: round(rows.reduce((sum, row) => sum + numericValue(row, columnName), 0)),
  }))
  .sort((left, right) => (right.total || 0) - (left.total || 0));

const inferenceNotes = [];
if (!profitColumn && revenueColumn && costColumns.length) {
  inferenceNotes.push('Profit was derived as ' + revenueColumn + ' minus ' + costColumns.join(', ') + '.');
}
if (!dateColumn) {
  inferenceNotes.push('No date column was detected, so period-over-period trend analysis is limited.');
}
if (!selectedDimensions.length) {
  inferenceNotes.push('No clear low-cardinality segment column was detected for breakout analysis.');
}
if (!revenueColumn) {
  inferenceNotes.push('No explicit revenue column was detected; analysis falls back to the strongest numeric metric available.');
}

return [{
  json: {
    analysis_mode: 'structured',
    analysis_context: {
      dashboard_name: dashboardName,
      business_context: businessContext,
      profit_goal: profitGoal,
      audience,
      reporting_currency: reportingCurrency,
      source_file_path: String(settings.source_file_path || '').trim(),
      input_mode: 'local_file',
      source_file_name: String(sourceFileName || '').trim(),
      source_file_extension: String(sourceFileExtension || '').trim(),
      source_file_kind: String(sourceFileKind || 'structured').trim(),
    },
    dataset_profile: {
      row_count: rows.length,
      column_count: allColumns.length,
      numeric_columns: numericColumns.map((column) => column.name),
      categorical_columns: categoricalColumns.map((column) => column.name),
      date_column: dateColumn,
      profiled_columns: columnProfiles,
    },
    inferred_metrics: {
      primary_metric: primaryMetric,
      revenue_metric: revenueColumn,
      profit_metric: profitColumn || (revenueColumn ? 'derived_profit' : null),
      cost_metrics: costColumns,
      volume_metric: volumeColumn,
      repeat_revenue_metric: repeatRevenueColumn,
      dimension_columns: selectedDimensions,
    },
    summary: {
      total_revenue: totalRevenue,
      total_cost: totalCost,
      total_profit: totalProfit,
      profit_margin: profitMargin,
      primary_metric_total: primaryMetricTotal,
      repeat_revenue_total: repeatRevenueTotal,
      row_count: rows.length,
    },
    cost_breakdown: costBreakdown,
    best_segments: bestSegments,
    weak_segments: weakSegments,
    dimension_insights: dimensionInsights,
    trend_snapshot: trendSnapshot,
    numeric_highlights: numericHighlights,
    inference_notes: inferenceNotes,
    sample_rows: rows.slice(0, 3),
  },
}];`;

const generateAiInsightsJsonBody = String.raw`={{ (() => {
  const style = (($env.REPORT_STYLE || 'exec_brief') + '').toLowerCase();
  const styleInstructions = {
    exec_brief: 'Output format: Executive Brief. Use up to 220 words. Sections: Headline, What Changed, Success Patterns, Failure Patterns, 3 Next Actions.',
    analyst_deep_dive: 'Output format: Analyst Deep Dive. Use up to 520 words. Sections: Overall Performance, Success Patterns, Failure Patterns, Investment Moves, 3 Prioritized Actions, Growth Watchouts.',
    anomaly_alert: 'Output format: Alert Style. Use up to 240 words. Sections: Alerts, Likely Causes, Immediate Moves.'
  };

  const instruction = styleInstructions[style] || styleInstructions.exec_brief;
  const analysisMode = ($json.analysis_mode || 'structured') + '';
  const context = $json.analysis_context || {};
  const contextText =
    '- Dashboard: ' + (context.dashboard_name || 'Dashboard') + '\n' +
    '- Context: ' + (context.business_context || 'Business performance data') + '\n' +
    '- Profit goal: ' + (context.profit_goal || 'Increase profit') + '\n' +
    '- Audience: ' + (context.audience || 'Business stakeholders') + '\n' +
    '- Currency: ' + (context.reporting_currency || 'USD') + '\n' +
    '- Source type: ' + (context.source_file_kind || 'structured') + '\n' +
    '- Source file: ' + (context.source_file_name || 'dashboard file');

  const commonRequirements =
    'Always include:\n' +
    '- A plain-English performance summary\n' +
    '- Success patterns that are worth continuing or increasing investment behind\n' +
    '- Failure patterns or weak spots that need fixing or budget reduction\n' +
    '- Actionable insights tied to future investments, growth, and profit improvement\n' +
    '- Concrete next steps that leadership can act on this week\n' +
    '- A short note when any conclusion is inferred rather than explicitly labeled in the source';

  const systemPrompt = 'You are a senior commercial strategy analyst. Convert dashboard sources into plain-English insights that help operators increase profit, margin quality, and sustainable growth. Be precise, prioritize investment decisions, and clearly label uncertainty.';

  if (analysisMode === 'image_direct') {
    return {
      model: $env.GROQ_VISION_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct',
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: systemPrompt + ' You can inspect dashboard screenshots and reason from KPI cards, chart labels, legends, and visible changes.'
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text:
                'Analyze this dashboard image for future profit growth.\n' +
                instruction + '\n\n' +
                'Business context:\n' + contextText + '\n\n' +
                commonRequirements + '\n\n' +
                'Pay extra attention to which channels, products, campaigns, or segments deserve more investment versus tighter control.'
            },
            {
              type: 'image_url',
              image_url: {
                url: 'data:' + ($json.source_payload?.image_mime_type || 'image/png') + ';base64,' + ($json.source_payload?.image_base64 || '')
              }
            }
          ]
        }
      ]
    };
  }

  if (analysisMode === 'xml_direct') {
    return {
      model: $env.GROQ_MODEL || 'openai/gpt-oss-120b',
      temperature: 0.2,
      messages: [
        {
          role: 'system',
          content: systemPrompt + ' When working from XML, infer the business meaning from tags, attributes, and embedded values without pretending certainty.'
        },
        {
          role: 'user',
          content:
            'Analyze this dashboard XML export for future profit growth.\n' +
            instruction + '\n\n' +
            'Business context:\n' + contextText + '\n\n' +
            commonRequirements + '\n\n' +
            'XML tag samples: ' + (($json.source_payload?.xml_tag_samples || []).join(', ') || 'n/a') + '\n\n' +
            'Dashboard XML excerpt:\n' + ($json.source_payload?.xml_excerpt || '')
        }
      ]
    };
  }

  return {
    model: $env.GROQ_MODEL || 'openai/gpt-oss-120b',
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content:
          'Analyze this dashboard snapshot for future profit growth.\n' +
          instruction + '\n\n' +
          'Business context:\n' + contextText + '\n\n' +
          commonRequirements + '\n\n' +
          'Profiled dashboard JSON:\n' + JSON.stringify($json, null, 2)
      }
    ]
  };
})() }}`;

const formatDeliveryMessageCode = String.raw`const getNodeItems = (name) => {
  try {
    return $items(name, 0, 0) || [];
  } catch (error) {
    return [];
  }
};

const content = $json.choices?.[0]?.message?.content || 'No AI summary generated.';
const structuredSnapshot = getNodeItems('Profile Dashboard Metrics')[0]?.json || {};
const xmlSnapshot = getNodeItems('Prepare XML Analysis')[0]?.json || {};
const imageSnapshot = getNodeItems('Prepare Image Analysis')[0]?.json || {};
const localSettings = getNodeItems('Analysis Settings')[0]?.json || {};
const localFile = getNodeItems('Read Dashboard File')[0] || {};

const snapshot = Object.keys(structuredSnapshot).length
  ? structuredSnapshot
  : Object.keys(xmlSnapshot).length
    ? xmlSnapshot
    : imageSnapshot;

const reportDate = new Date().toISOString().slice(0, 10);
const style = (($env.REPORT_STYLE || 'exec_brief') + '').toLowerCase();
const analysisContext = snapshot.analysis_context || {};
const dashboardName = analysisContext.dashboard_name || localSettings.dashboard_name || 'Dashboard Metrics';
const currency = analysisContext.reporting_currency || localSettings.reporting_currency || 'USD';
const sourceFileName = analysisContext.source_file_name || localFile.binary?.data?.fileName || String(localSettings.source_file_path || '').split('/').pop() || 'dashboard file';
const sourceFileKind = analysisContext.source_file_kind || 'structured';

const styleLabel = {
  exec_brief: 'Executive Brief',
  analyst_deep_dive: 'Analyst Deep Dive',
  anomaly_alert: 'Anomaly Alert',
}[style] || 'Executive Brief';

const formatMoney = (value) => {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'n/a';
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch (error) {
    return currency + ' ' + Number(value).toFixed(0);
  }
};

const formatPercent = (value) => {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 'n/a';
  }
  return (value * 100).toFixed(1) + '%';
};

const best = snapshot.best_segments?.[0] || null;
const weak = snapshot.weak_segments?.[0] || null;
const trend = snapshot.trend_snapshot || null;
const sourceLabelMap = {
  structured: 'Structured dashboard file',
  xml: 'XML dashboard export',
  image: 'Dashboard image',
};
const sourceLabel = sourceLabelMap[sourceFileKind] || 'Local file';

const emailSubject = dashboardName + ' Profit Insight Report - ' + reportDate;
const message = [
  dashboardName + ' (' + reportDate + ') - ' + styleLabel,
  '',
  content,
  '',
  'Detected Snapshot:',
  '- Input source: ' + sourceLabel + (sourceFileName ? ' (' + sourceFileName + ')' : ''),
  analysisContext.source_file_path ? '- Source path: ' + analysisContext.source_file_path : '',
  snapshot.dataset_profile?.row_count !== null && snapshot.dataset_profile?.row_count !== undefined
    ? '- Rows analyzed: ' + snapshot.dataset_profile.row_count
    : '',
  snapshot.summary?.total_revenue !== null && snapshot.summary?.total_revenue !== undefined
    ? '- Total revenue: ' + formatMoney(snapshot.summary.total_revenue)
    : '',
  snapshot.summary?.total_cost !== null && snapshot.summary?.total_cost !== undefined
    ? '- Total cost: ' + formatMoney(snapshot.summary.total_cost)
    : '',
  snapshot.summary?.total_profit !== null && snapshot.summary?.total_profit !== undefined
    ? '- Total profit: ' + formatMoney(snapshot.summary.total_profit)
    : '',
  snapshot.summary?.profit_margin !== null && snapshot.summary?.profit_margin !== undefined
    ? '- Profit margin: ' + formatPercent(snapshot.summary.profit_margin)
    : '',
  snapshot.inferred_metrics?.primary_metric
    ? '- Primary metric analyzed: ' + snapshot.inferred_metrics.primary_metric
    : '',
  best
    ? '- Strongest segment (' + best.dimension + '): ' + best.value + ' | Profit: ' + (best.total_profit !== null && best.total_profit !== undefined ? formatMoney(best.total_profit) : 'n/a') + ' | Revenue: ' + (best.total_revenue !== null && best.total_revenue !== undefined ? formatMoney(best.total_revenue) : 'n/a')
    : '',
  weak
    ? '- Weakest segment (' + weak.dimension + '): ' + weak.value + ' | Profit: ' + (weak.total_profit !== null && weak.total_profit !== undefined ? formatMoney(weak.total_profit) : 'n/a') + ' | Revenue: ' + (weak.total_revenue !== null && weak.total_revenue !== undefined ? formatMoney(weak.total_revenue) : 'n/a')
    : '',
  trend?.latest_period
    ? '- Latest period change: ' + trend.latest_period + (trend.primary_metric_change_pct !== null && trend.primary_metric_change_pct !== undefined ? ' | Primary metric vs prior period: ' + formatPercent(trend.primary_metric_change_pct) : '')
    : '',
  sourceFileKind === 'xml' && snapshot.source_payload?.xml_tag_samples?.length
    ? '- XML tags sampled: ' + snapshot.source_payload.xml_tag_samples.join(', ')
    : '',
  sourceFileKind === 'image'
    ? '- Visual analysis mode: Dashboard screenshot review'
    : '',
  snapshot.inference_notes?.length
    ? '- Inference note: ' + snapshot.inference_notes[0]
    : '',
].filter(Boolean).join('\n');

return {
  json: {
    report_date: reportDate,
    report_style: style,
    dashboard_name: dashboardName,
    insights: content,
    email_subject: emailSubject,
    summary_message: message,
    input_mode: analysisContext.input_mode || 'local_file',
    source_file_name: sourceFileName,
    source_via: sourceFileKind,
  },
};`;

const sendEmailCode = String.raw`const nodemailer = require('nodemailer');

const parseBoolean = (value, fallback) => {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return fallback;
  return ['1', 'true', 'yes', 'y', 'on'].includes(normalized);
};

const requiredEnv = ['REPORT_FROM_EMAIL', 'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASSWORD'];
const missing = requiredEnv.filter((name) => !String($env[name] || '').trim());
if (missing.length > 0) {
  throw new Error('Missing environment variables: ' + missing.join(', '));
}

const getNodeItems = (name) => {
  try {
    return $items(name, 0, 0) || [];
  } catch (error) {
    return [];
  }
};

const emailNode = getNodeItems('Email Recipient')[0]?.json || {};
const recipient = [
  $json.recipient_email,
  emailNode.recipient_email,
].map((value) => String(value || '').trim()).find(Boolean) || '';
if (!recipient) {
  throw new Error('Missing email recipient. Type the address in the Email Recipient node before running the workflow.');
}

const transportOptions = {
  host: $env.SMTP_HOST,
  port: Number($env.SMTP_PORT || 465),
  secure: parseBoolean($env.SMTP_SECURE, true),
  auth: {
    user: $env.SMTP_USER,
    pass: $env.SMTP_PASSWORD,
  },
};

if (transportOptions.secure === false && parseBoolean($env.SMTP_DISABLE_STARTTLS, false)) {
  transportOptions.ignoreTLS = true;
}

if ($env.SMTP_CLIENT_HOSTNAME) {
  transportOptions.name = $env.SMTP_CLIENT_HOSTNAME;
}

const transporter = nodemailer.createTransport(transportOptions);
const info = await transporter.sendMail({
  from: $env.REPORT_FROM_EMAIL,
  to: recipient,
  subject: $json.email_subject,
  text: $json.summary_message,
});

return {
  json: {
    ...$json,
    email_delivery: {
      accepted: info.accepted,
      rejected: info.rejected,
      response: info.response,
      messageId: info.messageId,
      to: recipient,
    },
  },
};`;

const browserSubmissionResponseHtml = String.raw`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Dashboard Insights Request Received</title>
    <style>
      body {
        margin: 0;
        font-family: "Helvetica Neue", Arial, sans-serif;
        background: linear-gradient(180deg, #f6f1e6 0%, #efe2c8 100%);
        color: #1c2328;
      }
      .wrap {
        max-width: 700px;
        margin: 0 auto;
        padding: 48px 20px;
      }
      .card {
        background: rgba(255,255,255,0.92);
        border: 1px solid rgba(28,35,40,0.12);
        border-radius: 26px;
        padding: 28px;
        box-shadow: 0 24px 60px rgba(28,35,40,0.12);
      }
      h1 {
        margin: 0 0 12px;
        font: 700 34px/1.05 Georgia, serif;
      }
      p {
        margin: 0 0 14px;
        line-height: 1.6;
      }
      a {
        color: #0c6c67;
      }
      .note {
        margin-top: 20px;
        padding: 14px 16px;
        border-radius: 14px;
        background: rgba(12,108,103,0.08);
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <div class="card">
        <h1>Request received</h1>
        <p>Your dashboard insight run has started. The workflow will generate the GenAI summary and send it to the email address entered in the form.</p>
        <p>If you uploaded a file, it has been handed off to the workflow. If you used a server path, make sure the file is inside <code>/absolute/path/to/.n8n-files</code> or <code>/absolute/path/to/project/data</code>.</p>
        <div class="note">You can close this page now. The workflow will keep running in the background.</div>
        <p style="margin-top:16px;"><a href="/webhook/dashboard-insights-form">Submit another run</a></p>
      </div>
    </div>
  </body>
</html>`;

const workflow = {
  id: 'C23F3350-AC4F-488E-B17B-70E86D680B73',
  name: 'Dashboard Metrics GenAI Profit Insights',
  nodes: [
    {
      parameters: {
        mode: 'manual',
        assignments: {
          assignments: [
            {
              id: 'analysis-dashboard-name',
              name: 'dashboard_name',
              type: 'string',
              value: "={{ $json.dashboard_name || 'Movie Performance Investment Review' }}",
            },
            {
              id: 'analysis-source-path',
              name: 'source_file_path',
              type: 'string',
              value: "={{ $json.source_file_path || $env.SOURCE_FILE_PATH || '/absolute/path/to/project/data/movies_cleaned.csv' }}",
            },
            {
              id: 'analysis-business-context',
              name: 'business_context',
              type: 'string',
              value: "={{ $json.business_context || 'Cleaned movie-performance dataset used to identify genre, rating, score, and budget-vs-gross patterns that can guide future film investment decisions.' }}",
            },
            {
              id: 'analysis-profit-goal',
              name: 'profit_goal',
              type: 'string',
              value: "={{ $json.profit_goal || 'Improve future movie investment returns by prioritizing genres and content profiles with stronger gross, profitability, and audience reception while reducing high-budget underperformers.' }}",
            },
            {
              id: 'analysis-audience',
              name: 'audience',
              type: 'string',
              value: "={{ $json.audience || 'Studio strategy, production, and investment stakeholders' }}",
            },
            {
              id: 'analysis-reporting-currency',
              name: 'reporting_currency',
              type: 'string',
              value: "={{ $json.reporting_currency || $json.currency || 'USD' }}",
            },
          ],
        },
        includeOtherFields: true,
        options: {},
      },
      id: 'analysis_settings',
      name: 'Analysis Settings',
      type: 'n8n-nodes-base.set',
      typeVersion: 3.4,
      position: [320, 300],
    },
    {
      parameters: {
        inputSource: 'passthrough',
      },
      id: 'execute_workflow_trigger',
      name: 'When Executed by Another Workflow',
      type: 'n8n-nodes-base.executeWorkflowTrigger',
      typeVersion: 1.1,
      position: [80, 140],
    },
    {
      parameters: {
        triggerTimes: {
          item: [
            {
              mode: 'everyDay',
              hour: 9,
              minute: 0,
            },
            {
              mode: 'everyWeek',
              hour: 9,
              minute: 0,
              weekday: '1',
            },
          ],
        },
      },
      id: 'cron_trigger',
      name: 'Daily/Weekly Trigger',
      type: 'n8n-nodes-base.cron',
      typeVersion: 1,
      position: [80, 300],
    },
    {
      parameters: {
        mode: 'runOnceForEachItem',
        jsCode: resolveSourceFilePathCode,
      },
      id: 'resolve_source_file',
      name: 'Resolve Source File',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [560, 300],
    },
    {
      parameters: {
        fileSelector: "={{$json.source_file_path_resolved || $json.source_file_path || $env.SOURCE_FILE_PATH || '/absolute/path/to/project/data/sample_dashboard_metrics.csv'}}",
        dataPropertyName: 'data',
      },
      id: 'read_dashboard_file',
      name: 'Read Dashboard File',
      type: 'n8n-nodes-base.readBinaryFiles',
      typeVersion: 1,
      position: [800, 300],
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: inspectSourceFileCode,
      },
      id: 'inspect_source_file',
      name: 'Inspect Source File',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1040, 300],
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: structuredFilesOnlyCode,
      },
      id: 'structured_files_only',
      name: 'Structured Files Only',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1040, 140],
    },
    {
      parameters: {
        operation: 'fromFile',
        binaryPropertyName: 'data',
        options: {
          headerRow: true,
        },
      },
      id: 'parse_dashboard_file',
      name: 'Parse Dashboard File',
      type: 'n8n-nodes-base.spreadsheetFile',
      typeVersion: 2,
      position: [1280, 140],
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: profileDashboardMetricsCode,
      },
      id: 'profile_dashboard_metrics',
      name: 'Profile Dashboard Metrics',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1520, 140],
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: prepareXmlAnalysisCode,
      },
      id: 'prepare_xml_analysis',
      name: 'Prepare XML Analysis',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1040, 300],
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: prepareImageAnalysisCode,
      },
      id: 'prepare_image_analysis',
      name: 'Prepare Image Analysis',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [1040, 460],
    },
    {
      parameters: {
        method: 'POST',
        url: 'https://api.groq.com/openai/v1/chat/completions',
        sendHeaders: true,
        headerParameters: {
          parameters: [
            {
              name: 'Authorization',
              value: '={{ "Bearer " + ($env.GROQ_API_KEY || $vars.GROQ_API_KEY || "") }}',
            },
            {
              name: 'Content-Type',
              value: 'application/json',
            },
          ],
        },
        sendBody: true,
        specifyBody: 'json',
        jsonBody: generateAiInsightsJsonBody,
        options: {
          response: {
            response: {
              responseFormat: 'json',
            },
          },
        },
      },
      id: 'genai_request',
      name: 'Generate AI Insights',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [1760, 300],
    },
    {
      parameters: {
        mode: 'runOnceForEachItem',
        jsCode: formatDeliveryMessageCode,
      },
      id: 'format_message',
      name: 'Format Delivery Message',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [2000, 300],
    },
    {
      parameters: {
        mode: 'manual',
        assignments: {
          assignments: [
            {
              id: 'gmail-recipient-email',
              name: 'recipient_email',
              type: 'string',
              value: '',
            },
          ],
        },
        includeOtherFields: true,
        options: {},
      },
      id: 'email_recipient_settings',
      name: 'Email Recipient',
      type: 'n8n-nodes-base.set',
      typeVersion: 3.4,
      position: [2240, 300],
    },
    {
      parameters: {
        mode: 'runOnceForEachItem',
        jsCode: sendEmailCode,
      },
      id: 'email_send',
      name: 'Send Email',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      disabled: false,
      position: [2480, 300],
      continueOnFail: false,
    },
  ],
  connections: {
    'When Executed by Another Workflow': {
      main: [
        [
          {
            node: 'Analysis Settings',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Daily/Weekly Trigger': {
      main: [
        [
          {
            node: 'Analysis Settings',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Analysis Settings': {
      main: [
        [
          {
            node: 'Resolve Source File',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Resolve Source File': {
      main: [
        [
          {
            node: 'Read Dashboard File',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Read Dashboard File': {
      main: [
        [
          {
            node: 'Inspect Source File',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Inspect Source File': {
      main: [
        [
          {
            node: 'Structured Files Only',
            type: 'main',
            index: 0,
          },
          {
            node: 'Prepare XML Analysis',
            type: 'main',
            index: 0,
          },
          {
            node: 'Prepare Image Analysis',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Structured Files Only': {
      main: [
        [
          {
            node: 'Parse Dashboard File',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Parse Dashboard File': {
      main: [
        [
          {
            node: 'Profile Dashboard Metrics',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Profile Dashboard Metrics': {
      main: [
        [
          {
            node: 'Generate AI Insights',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Prepare XML Analysis': {
      main: [
        [
          {
            node: 'Generate AI Insights',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Prepare Image Analysis': {
      main: [
        [
          {
            node: 'Generate AI Insights',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Generate AI Insights': {
      main: [
        [
          {
            node: 'Format Delivery Message',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Format Delivery Message': {
      main: [
        [
          {
            node: 'Email Recipient',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
    'Email Recipient': {
      main: [
        [
          {
            node: 'Send Email',
            type: 'main',
            index: 0,
          },
        ],
      ],
    },
  },
  active: true,
  settings: {
    executionOrder: 'v1',
    timezone: 'Asia/Kolkata',
  },
  pinData: {},
  versionId: '2',
};

const outputPath = path.join(__dirname, '..', 'workflows', 'movie-kpi-genai-insights.json');
fs.writeFileSync(outputPath, JSON.stringify(workflow, null, 2) + '\n');
console.log('Wrote', outputPath);
