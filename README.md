# Kuber — Integrated Demo

This folder combines the Kuber Sage & Matcha dashboard with the AI Assist module. AI Assist is integrated into the existing `index.html` and uses the existing sidebar navigation.

## Run
Open this folder in VS Code and launch `index.html` with Live Server. Click **AI Assist** in the left sidebar.

## Files
- `index.html` — complete dashboard, including AI Assist view
- `style.css` — original dashboard styling
- `app.js` — original dashboard navigation and demo logic, extended to recognise AI Assist
- `ai-assist.css` — styles scoped to the AI Assist view
- `ai-assist.js` — interactive AI Assist demo behaviour
- `PRESENTATION_NOTES.md` — technical points for PPT and a demo video script

## Important demo scope
AI Assist uses deterministic JavaScript rules and predefined sample data. It is not a live AI model, and it does not send messages or reassign real cases. Its actions are simulated and AI activity is forwarded to Kuber's local audit trail.
