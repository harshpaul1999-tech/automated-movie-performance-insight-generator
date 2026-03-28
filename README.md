# n8n + GenAI Automation: Dashboard Metrics to Plain-English Insights

## Repository Visibility
This repository should be created as a **private GitHub repository** because it contains automation logic, local file-path assumptions, and environment-driven integrations for Groq and email delivery.

## Automation Problem Statement
Business teams often export dashboard data but still need someone to manually read the numbers, identify what is working, spot what is failing, and recommend what to do next. That process is slow, inconsistent, and difficult to scale across daily or weekly reporting cycles.

This project solves that problem by using **n8n + GenAI** to:
- read dashboard files from a controlled local path
- analyze the data automatically
- convert raw metrics into plain-English insights
- highlight success and failure patterns
- recommend actions for future growth and profit improvement
- deliver the summary by email

## What This Automation Does
The workflow accepts a dashboard source file, classifies it by type, processes it, sends the structured or extracted context to a GenAI model, and emails a decision-ready report.

Supported input types:
- `CSV`
- `XLSX`
- `XLS`
- `ODS`
- `XML`
- dashboard image files: `PNG`, `JPG`, `JPEG`, `WEBP`

## n8n Workflow Files
Workflow export included in this repository:
- [movie-kpi-genai-insights.json](/Users/harshpaul/Documents/Movies1/workflows/movie-kpi-genai-insights.json)

Sample source files included:
- [sample_dashboard_metrics.csv](/Users/harshpaul/Documents/Movies1/data/sample_dashboard_metrics.csv)
- [sample_dashboard_metrics.xml](/Users/harshpaul/Documents/Movies1/data/sample_dashboard_metrics.xml)

## n8n Workflow Steps
Current workflow nodes:

1. `When Executed by Another Workflow`  
   Allows the workflow to be called from another n8n workflow if needed.

2. `Daily/Weekly Trigger`  
   Runs the workflow automatically on a schedule.

3. `Analysis Settings`  
   Lets the user set:
   - `dashboard_name`
   - `source_file_path`
   - `business_context`
   - `profit_goal`
   - `audience`
   - `reporting_currency`

4. `Resolve Source File`  
   Validates the input path and ensures the file is being read from an allowed folder.

5. `Read Dashboard File`  
   Loads the dashboard file into the workflow.

6. `Inspect Source File`  
   Detects whether the file is structured data, XML, or an image.

7. `Structured Files Only`  
   Routes only spreadsheet-like files into structured parsing.

8. `Parse Dashboard File`  
   Reads tabular dashboard data into rows and columns.

9. `Profile Dashboard Metrics`  
   Infers column meaning, summarizes metrics, detects strong and weak segments, and prepares structured business context.

10. `Prepare XML Analysis`  
    Extracts an XML-oriented payload for GenAI analysis.

11. `Prepare Image Analysis`  
    Extracts an image payload for vision-based GenAI analysis.

12. `Generate AI Insights`  
    Sends the prepared payload to Groq GenAI and requests a plain-English summary with future-focused actions.

13. `Format Delivery Message`  
    Converts the model response into a final email-ready report.

14. `Email Recipient`  
    Lets the user type the target email address before execution.

15. `Send Email`  
    Sends the AI-generated summary to the selected recipient.

## GenAI Usage
### Input
The GenAI node receives one of the following:
- profiled structured dashboard JSON from CSV/XLSX/XLS/ODS
- XML excerpts and tag samples
- dashboard image payloads for vision analysis

It also receives business context from `Analysis Settings`, such as:
- dashboard name
- business context
- profit goal
- audience
- reporting currency

### Prompt
The prompt asks the model to:
- summarize overall performance
- identify success patterns worth scaling
- identify failure patterns or weak spots
- provide actionable business recommendations
- focus on future investments, growth, and profit improvement
- clearly note where an insight is inferred rather than explicitly labeled

### Output
The model produces:
- a plain-English performance summary
- success patterns
- failure patterns
- future-focused actionable insights
- concrete next steps for leadership or business teams

## Manual Run Instructions
1. Import the workflow JSON into n8n.
2. Make sure your n8n runtime has:
   - `GROQ_API_KEY`
   - SMTP configuration for email delivery
3. Open `Analysis Settings` and set the source file path and business context.
4. Open `Email Recipient` and type the target email address.
5. Click `Execute workflow`.

Important path rule:
- `source_file_path` must point to a file inside:
  - `/Users/harshpaul/Documents/Movies1/data`
  - or `/Users/harshpaul/.n8n-files`

## Scheduled Run Instructions
1. Open `Daily/Weekly Trigger`.
2. Set the required schedule.
3. Save the workflow.
4. Turn the workflow `Active`.
5. Leave n8n running so the scheduler can execute it.

## Screenshots
### n8n Workflow UI
![n8n Workflow UI](/Users/harshpaul/Documents/Movies1/docs/screenshots/n8n-workflow-ui.png)

### Sample Email Output
![Sample Email Output](/Users/harshpaul/Documents/Movies1/docs/screenshots/sample-email-output.png)

Additional repository visuals:
- [n8n-workflow-ui.png](/Users/harshpaul/Documents/Movies1/docs/screenshots/n8n-workflow-ui.png)
- [sample-email-output.png](/Users/harshpaul/Documents/Movies1/docs/screenshots/sample-email-output.png)
- [workflow-overview.png](/Users/harshpaul/Documents/Movies1/docs/screenshots/workflow-overview.png)
- [sample-output.png](/Users/harshpaul/Documents/Movies1/docs/screenshots/sample-output.png)

## Environment Variables
Required:
- `GROQ_API_KEY`
- `REPORT_FROM_EMAIL`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_SECURE`
- `SMTP_USER`
- `SMTP_PASSWORD`
- `NODE_FUNCTION_ALLOW_EXTERNAL=nodemailer`

Recommended:
- `SOURCE_FILE_PATH`
- `REPORT_TO_EMAIL`
- `GROQ_MODEL`
- `GROQ_VISION_MODEL`
- `REPORT_STYLE`

## Repository Structure
```text
Movies1/
├── workflows/
│   └── movie-kpi-genai-insights.json
├── data/
│   ├── sample_dashboard_metrics.csv
│   └── sample_dashboard_metrics.xml
├── docs/
│   └── screenshots/
│       ├── n8n-workflow-ui.png
│       ├── sample-email-output.png
│       ├── workflow-overview.png
│       └── sample-output.png
├── scripts/
│   ├── build_simplified_workflow.cjs
│   └── generate_repo_assets.py
├── .env.example
├── .gitignore
└── README.md
```

## Notes
- The workflow is currently simplified to an email-delivery path only.
- Trigger-based execution works when the workflow is active and n8n remains running.
- The repository should be pushed to GitHub as **private**.
