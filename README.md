# ChairFill MVP Prototype

This prototype implements the narrow MVP described in `ChairFill — Next Steps Package.pdf`:

- Manual cancellation intake
- Ranked established-patient queue
- Staff approval before outreach
- Sequential outreach in batches of up to 2
- Simple response and slot tracking

## Run locally

From this folder's parent directory:

```bash
cd "/Users/markwilson/Documents/Obsidian Project Folder/chairfill-prototype"
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Put it on the web with GitHub Pages

This repo is now set up for the simplest deployment path: GitHub Pages via GitHub Actions.

### 1. Create a new GitHub repository

Use a public repo for easiest test-user access. A good name is:

- `chairfill-prototype`

### 2. Initialize git locally and connect it to GitHub

Run these commands from this folder:

```bash
cd "/Users/markwilson/Documents/Obsidian Project Folder/chairfill-prototype"
git init
git add .
git commit -m "Initial ChairFill prototype"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/chairfill-prototype.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username.

### 3. Enable GitHub Pages

In your GitHub repo:

1. Open `Settings`
2. Open `Pages`
3. Under `Build and deployment`, choose `GitHub Actions`

After that, pushing to `main` will automatically publish the site.

### 4. Your live URL

Your test-user link will be:

```text
https://YOUR-USERNAME.github.io/chairfill-prototype/
```

GitHub usually takes 1 to 3 minutes to build and publish the first version.

## Notes

- This is a front-end prototype only.
- There is no real PMS, SMS, email, or OpenAI integration yet.
- The workflow intentionally keeps staff in control and treats direct scheduling as out of scope for Phase 1.
