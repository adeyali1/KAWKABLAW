# Deployment Guide for Coolify

This guide details how to deploy the Kawkab Law application (Node.js/Express + React/Vite) using Coolify.

## Prerequisites

- A VPS with Coolify installed.
- This GitHub repository connected to your Coolify instance (or public access).
- Your Supabase project URL and keys.
- Your DeepSeek API key.

## Step-by-Step Deployment

### 1. Create New Service
1. Log in to your Coolify dashboard.
2. Go to your Project (or create one).
3. Click **+ New** -> **Public Repository** (or Private if you configured GitHub App).
4. Enter the repository URL: `https://github.com/adeyali1/KAWKABLAW`
5. Click **Check Repository**.
6. Select the `main` branch.

### 2. Configuration
Coolify should automatically detect the `Dockerfile`.

- **Build Pack**: `Dockerfile`
- **Port**: `3002` (The app listens on this port).
- **Base Directory**: `/` (Default).

### 3. Environment Variables
You need to configure the environment variables before the first deployment.

1. Go to the **Environment Variables** tab of your new service.
2. Add the following variables. 

**IMPORTANT**: For the `VITE_` variables, you must enable the **Build Variable** checkbox if available, or ensure they are present during the build process. The `Dockerfile` has been updated to accept these as build arguments.

| Key | Value Description | Build Variable? |
|-----|-------------------|-----------------|
| `VITE_SUPABASE_URL` | Your Supabase Project URL | **Yes** |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase Anon Key | **Yes** |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase Service Role Key | No (Runtime only) |
| `DEEPSEEK_API_KEY` | Your DeepSeek API Key | No (Runtime only) |
| `PORT` | `3002` (Optional, default is 3002) | No |

> **Note**: In Coolify v4+, simply adding them as Environment Variables usually works for Docker builds if the Dockerfile is set up to receive them (which it is).

### 4. Deploy
1. Click **Deploy**.
2. Watch the "Build Logs" to ensure the Docker image builds successfully.
   - You should see `RUN npm run build` executing.
   - If the build fails, check if the `VITE_` variables were correctly passed.

### 5. Post-Deployment
1. Once deployed, Coolify will assign a domain (or you can set a custom one in the **General** tab).
2. Open the URL.
3. Verify that the application loads and can connect to Supabase (try logging in or viewing a document).

## Troubleshooting

- **White Screen / Connection Errors**:
  - Check the browser console. If you see errors about missing Supabase URL, the `VITE_` variables were not present during the build.
  - **Fix**: Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in Coolify and try **Redeploying** (with "Force Rebuild" if necessary).

- **API Errors (500)**:
  - Check the **Container Logs** in Coolify.
  - Verify `SUPABASE_SERVICE_ROLE_KEY` and `DEEPSEEK_API_KEY` are correct.

- **CORS Issues**:
  - The backend (`api/app.ts`) has CORS configured for `http://localhost:5173`.
  - **Action Required**: You might need to update `api/app.ts` to allow your production domain or use a wildcard `*` for testing.
  - *Recommendation*: Add `CORS_ORIGIN` to your environment variables and update `api/app.ts` to use it.
