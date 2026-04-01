# Automated Movie Performance Insight Generator

## Problem Statement
Movie and dashboard exports often contain useful performance signals, but they still require manual analysis to understand what is working, what is failing, and where future investment should go. This project automates that process using n8n plus GenAI so raw exports can be converted into plain-English performance insights, risk signals, and action-oriented recommendations.

## What This Repository Contains
- [Main workflow JSON](workflows/movie-kpi-genai-insights.json)
- [Sample structured dashboard CSV](data/sample_dashboard_metrics.csv)
- [Sample XML input](data/sample_dashboard_metrics.xml)
- [Environment template](.env.example)
- [Workflow builder script](scripts/build_simplified_workflow.cjs)

## Workflow Goal
The workflow reads a local dashboard or movie-performance file, profiles the data, sends the interpreted metrics to a GenAI model, and delivers a polished summary by email.

Supported inputs:
- CSV
- XLSX
- XLS
- ODS
- XML
- Dashboard image files

## High-Level Workflow Steps
1. **Trigger**
   The workflow starts either manually or from a daily/weekly cron trigger.

2. **Analysis Settings**
   The workflow sets the business context, input file path, profit goal, audience, and reporting currency.

3. **Resolve Source File**
   The source path is validated against allowed local folders before the file is read.

4. **Read + Inspect File**
   The workflow loads the file and classifies it as structured data, XML, or image.

5. **Structured Parsing / Specialized Preparation**
   - Structured files are parsed into rows and columns.
   - XML files are prepared for text-based interpretation.
   - Images are prepared for vision-based interpretation.

6. **Metric Profiling**
   For structured files, the workflow infers important metrics, dimensions, and trend signals before sending them to GenAI.

7. **Generate AI Insights**
   Groq is used to create:
   - plain-English performance summaries
   - success patterns
   - failure patterns
   - future-focused recommendations

8. **Format Delivery Message**
   The AI output is converted into a delivery-ready report subject and summary body.

9. **Email Delivery**
   The user enters the recipient address in the `Email Recipient` node, and the workflow sends the report by SMTP.

## GenAI Usage
### Input
The GenAI step receives:
- profiled structured metrics from CSV/XLSX/XLS/ODS files, or
- XML-derived context, or
- image-derived dashboard context

It also receives business metadata such as:
- dashboard name
- business context
- profit goal
- audience
- reporting currency

### Prompt
The model is asked to:
- summarize performance
- identify success patterns worth scaling
- identify weak spots or failure patterns
- recommend future investment actions
- explain where conclusions are inferred from data

### Output
The result is a report with:
- a plain-English summary
- success patterns
- failure patterns
- actionable insights
- concrete next steps

## Public-Safe Setup Notes
This repository intentionally uses placeholder local paths in tracked files. After import, update the workflow's `Analysis Settings` node or your local runtime variables to point to your own machine paths.

Example placeholder path:
- `/absolute/path/to/project/data/sample_dashboard_metrics.csv`

## Environment Variables
See [.env.example](.env.example) for the full template.

Key variables include:
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `REPORT_STYLE`
- `SOURCE_FILE_PATH`
- `REPORT_FROM_EMAIL`
- `SMTP_HOST`
- `SMTP_USER`
- `SMTP_PASSWORD`
- `NODE_FUNCTION_ALLOW_EXTERNAL=nodemailer`

## Screenshots
### Workflow View
![Workflow View](docs/screenshots/n8n-workflow-ui.png)

### Workflow Overview
![Workflow Overview](docs/screenshots/workflow-overview.png)

### Sample Output
![Sample Output](docs/screenshots/sample-output.png)

## Submission Notes
This repository is prepared for project submission and public sharing.

Safety steps applied:
- secrets are kept out of tracked files
- `.env` remains ignored
- screenshots are sanitized
- workflow JSON uses placeholder paths instead of local personal paths
- README uses public-safe relative links
