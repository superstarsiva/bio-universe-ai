# BioUniverse

## Free local AI on this laptop

Local mode uses Ollama and `gemma3:4b` for both chat and image analysis. It makes no OpenAI requests, uses no API credits, and never falls back to a paid provider. It still uses your computer's electricity and requires several GB of downloads and storage. Model accuracy is limited; microscope interpretations are educational, not diagnoses or validated organism identification.

The portable runtime and model live under ignored `work/local-ai/`. Set `AI_PROVIDER=ollama` and `OLLAMA_MODEL=gemma3:4b` in `.env.local`. Existing OpenAI credentials are ignored in this mode. After setup, start with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
```

This command starts Ollama bound to loopback and the local Next.js app. Keep the computer on while using it. The first response can take a few minutes; use Stop to cancel chat. To free model memory, run `work/local-ai/runtime/ollama.exe stop gemma3:4b`. To stop the web app, press Ctrl+C in its terminal.

You can also double-click `Start BioUniverse.cmd` in the project folder. Runtime: Ollama 0.33.3; model: Gemma 3 4B Q4_K_M. Both downloads were verified against their official SHA-256 checksums. The live chat request completed locally on the RTX 3050 laptop, including first-load initialization in about two minutes. Automated validation covers 21 tests. Live microscope analysis also returned a validated result; the local workflow describes visible features first, then structures those observations to reduce unsupported classifications. Live image-test sample: [Onion epidermis](https://commons.wikimedia.org/wiki/File:Onion_epidermis.jpg) by SaraKasa, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), stored only in the ignored `work/` folder; the app resizes the upload for analysis.

Local AI works at `http://localhost:3000`; the hosted Sites URL cannot reach this laptop's loopback service. No local service is exposed to the Internet. `lib/local-ai.ts` implements bounded streaming and validates microscope JSON against the same schema as the cloud provider. Run `npm test` for local stream completion and error tests. The OpenAI instructions below apply only if you explicitly select the paid provider later.

A purple, dark-theme biology exploration platform with an interactive 3D microorganism universe and AI-assisted microscope image analysis. Plant Analysis and X-Ray Analysis are deliberately marked **Coming Soon**.

## BioAI-first exploration (updated scope)

The homepage now starts with **Try BioAI**, opening `/bioai`: a chat-style biology workspace with a collapsible category sidebar. **Microscope Analysis** opens the existing upload/results flow inside the workspace; Plant Analysis and X-Ray Analysis remain Coming Soon. `/bioai?tool=microscope` opens directly in the lab. The standalone `/microscope` route is also preserved.

BioAI is now a working chat integration, replacing the initial specification's Coming Soon status at the user's request. It uses the same server-only `OPENAI_API_KEY` and `OPENAI_MODEL`. New files:

- `app/bioai/page.tsx`: workspace entry and optional microscope entry link.
- `components/bio-workspace.tsx`: sidebar, question composer, discovery prompts, streaming replies, stop/retry/new-chat actions, and microscope view.
- `components/site-chrome.tsx`: hides the landing navigation/footer inside the full-screen workspace.
- `app/api/bioai/route.ts`: bounded chat request validation and server-only streaming Responses API call.
- `lib/bioai.ts`: biology system instructions, allowed message roles, stream event validation, and safe streaming adapter.
- `tests/bioai.test.ts`: chat validation, stream completion/error behavior, and missing-configuration checks.

The subtle gamified treatment uses explorer styling and discovery prompts, with a count of actual completed answers in this visit. There are no fabricated scores, rankings, or rewards. Selecting a discovery prompt fills the composer; the user presses Send to submit it.

Chat accepts text only. Image analysis is in the microscope lab. Switching sidebar categories preserves the current chat and image during this page visit; refresh or leaving the workspace clears them. There is no saved chat history or account system. The server sends the last six completed exchanges plus the new question to the AI service. Failed/stopped answers are marked incomplete, can be retried, and are excluded from the next question's context.

Chat sends messages when the user presses Send. Replies arrive as a stream of validated text events. Missing credentials and provider errors are shown clearly, with no hardcoded answers. Live reply quality still needs testing with the user's configured account and model. See [OpenAI streaming responses](https://developers.openai.com/api/docs/guides/streaming-responses).

Before demonstrating, test Try BioAI, the three discovery prompts, Send, Stop, Retry, New chat, sidebar category switching, and the mobile sidebar. Verify that opening the microscope lab and returning to chat preserves the ongoing exploration.

## Start here

Install Node.js 22.13 or newer. Open a terminal in this project folder:

```powershell
npm install
Copy-Item .env.example .env.local
```

Open `.env.local` in your editor and fill in both lines:

```dotenv
OPENAI_API_KEY=your_OpenAI_API_key
OPENAI_MODEL=your_vision_and_structured_outputs_capable_model_id
```

**Both values belong in `.env.local`, in the project root beside `package.json`.** Choose a model available to your OpenAI account that supports image input, Responses API, and Structured Outputs. There is deliberately no hardcoded model fallback. Never add `NEXT_PUBLIC_` to either variable. Never commit your key or paste it into the website. `.env.local` is ignored by Git; `.env.example` contains blank fields only.

Run the Next.js website:

```powershell
npm run dev:next
```

Open the localhost URL printed in the terminal. Restart the server after changing environment variables. Without the key and model, the interface still works, but an analysis request returns a friendly setup message. No sample or fake AI results are supplied.

The integrated Sites preview uses `npm run dev`. This runs the same App Router source through Vinext, a Next.js-compatible Vite runtime for Cloudflare Workers. The conventional Next.js commands above and `vercel.json` support Vercel separately, without a second application or backend.

## What is implemented

- Three.js, React Three Fiber, and Drei procedural cell, bacteria-inspired, and spiral forms. No downloaded models or large textures.
- Violet, pink, blue, and lavender lighting, gentle drifting, pointer parallax, scroll depth, and a pause button.
- Smaller geometry/particle workload on mobile, reduced-motion support, offscreen animation suspension, lazy-loaded 3D, and a static biological fallback when WebGL is unavailable.
- Home, BioAI workspace, Microscope Analysis, and About routes.
- JPG/JPEG, PNG, and WEBP selection or drag-and-drop, preview, replace, and remove.
- Optional microscopy type, staining, magnification, and sample notes.
- Loading, timeout, retry, unsupported-image, poor-image, and reset states.
- Server-only OpenAI SDK calls, structured output validation, multiple findings, letter IDs, and expandable observations/interpretations.
- No authentication, database, custom model training, fabricated boxes, numerical diagnostic confidence, or future-module mock features.

## How the image and results travel

1. The browser checks the file format and 15 MB input limit, then decodes the image to reject unreadable files.
2. The browser prepares a JPEG at 94% quality, preserving aspect ratio and limiting the longest side to 2,048 pixels. This bounds upload cost and payload size. Transparency is flattened to white. Review the preview before choosing **Analyze Image**.
3. On that button press, a multipart request sends the prepared image and optional context to `/api/microscope-analysis` on your server. Selecting a file alone does not call OpenAI.
4. The route caps request bytes, verifies image type from its contents, checks dimensions, and validates context. The server keeps the API key private.
5. The official OpenAI SDK sends an image data URL and educational microscopy instructions through the Responses API. `store: false` is requested; this is not a promise about provider retention policies.
6. `zodTextFormat` provides the Structured Outputs schema. The returned object is validated with Zod again. Missing/refused/malformed responses become friendly errors.
7. Similar findings are grouped and receive A/B/C labels. Poor-quality results are reduced to low visual confidence; unsupported images have no findings.
8. React displays a short summary, image quality, and expandable findings. Each finding separates **Direct observations** from **Possible interpretation**. React treats text as data and never inserts AI-generated HTML.

Official reference: [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs).

## Folder map and important files

```text
app/
  layout.tsx                     Shared navigation, footer, metadata, disclaimer
  globals.css                    Responsive dark/violet theme and UI styles
  page.tsx                       Homepage content, modules, and analysis entry
  microscope/page.tsx            Microscope page heading and workspace
  about/page.tsx                 Project scope, privacy, and limitations
  api/microscope-analysis/
    route.ts                     Bounded upload, validation, OpenAI call, errors
components/
  universe-hero.tsx               Lazy-load, fallback, motion preferences, pause
  universe-scene.tsx              Procedural 3D organisms, particles, lighting
  cell-visual.tsx                 Lightweight SVG fallback
  microscope-analyzer.tsx         Upload, preview, optional context, result UI
  ui/                            Installed shadcn/Base UI primitives
lib/
  microscope-schema.ts           Zod result/context contracts and normalization
  microscope-prompt.ts           Scientific observation and uncertainty rules
  openai.ts                      Server-only key and model configuration
  image-utils.ts                 Browser decode, resize, and image preparation
  image-validation.ts            Server signature, dimension, and size checks
  utils.ts                       Shared component class helper
public/favicon.svg               BioUniverse orbit mark
 tests/microscope.test.ts         Validation and API failure-path tests
.env.example                     Empty environment variable template
next.config.ts                   Conventional Next.js configuration
postcss.config.mjs               Tailwind processing for Next.js
vercel.json                      Vercel build configuration
vite.config.ts                   Sites/Vinext preview and Worker build
.openai/hosting.json              Sites project identity and hosting configuration
package.json                     Dependencies and commands
```

## Checks

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run build:next
```

Lint checks app-owned code; unchanged generated shadcn components are excluded from lint because the starter has pre-existing rule violations. TypeScript still checks the project. Tests cover multiple IDs, empty interpretations, low confidence for poor images, unsupported images, malformed output, context bounds, file signatures, missing files, foreign origins, and missing configuration. Test fixtures are not used by the production interface.

## Deploy to Vercel

1. Put this project in your own Git repository and import it into Vercel as a Next.js project.
2. Keep the included `vercel.json`: install `npm ci`, build `npm run build:next`, output `.next`.
3. In the project's **Settings → Environment Variables**, set `OPENAI_API_KEY` and `OPENAI_MODEL` for the intended environments. They are server variables.
4. Deploy. After changing variables, redeploy so the server uses the new values.
5. Open the deployment and test one known microscopy image before the demonstration. The API route allows up to 100 seconds, subject to your hosting plan's limits.

The browser prepares uploads below 4 MB to fit bounded server requests. Images that remain too large receive a helpful message. No separate backend deployment is needed.

For Sites hosting, the regular `npm run build` produces a Cloudflare-compatible Worker. Configure the same two names as hosted server secrets/variables; local `.env.local` values are not automatically deployed.

## Important limitations and decisions

- **Live AI behavior requires your API key, account access, and selected model.** It cannot be verified without them. No numerical accuracy or clinical validation is claimed.
- The scene is artistic and biology-inspired, not an exact reconstruction or an image-analysis result.
- No bounding boxes are shown because this prototype does not establish reliable region localization.
- Visual confidence is qualitative support from visible features, not diagnostic confidence.
- The server checks signatures and dimensions; it does not implement a complete independent image decoder. Browser decoding/re-encoding validates ordinary uploads, and the AI service can still reject problematic data.
- Resizing/compression may remove subtle detail. Use well-focused representative images and seek laboratory confirmation where relevant.
- A private prototype is not an abuse-resistant public service. Add deployment-level rate limits, spending limits, and appropriate access controls before inviting a large public audience.
- No permanent-storage/deletion promise is made. Your image is sent to OpenAI on analysis.
- One shared source supports the integrated Sites/Vinext runtime and conventional Next.js/Vercel. This is the main implementation addition to the preferred stack.
- Lightweight CSS and Drei motion are used instead of adding Framer Motion just for entrances.

## Before your hackathon demonstration

- Configure the key/model and verify a real result on a known sample.
- Test JPG, PNG, WEBP, a corrupted file, and an oversized file.
- Try with all context left unknown and then with known microscopy details.
- Try a non-microscopy image and a poorly focused image; inspect the cautious response.
- Expand multiple findings and verify observations are separate from interpretations.
- Replace/remove an image, retry a failed analysis, and analyze another image.
- Check phone and desktop layouts, keyboard navigation, scene pause, and reduced-motion settings.
- Confirm Plant Analysis and X-Ray Analysis remain clearly unavailable.

Future roadmap: validate microscopy usefulness with expert review first, then evaluate Plant Analysis and X-Ray Analysis independently. None is implemented in this MVP.


