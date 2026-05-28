# Instagram Unfollowers Checker

This is a simple frontend-only project that helps you find the Instagram accounts you follow that are **not following you back**.

## Deploying to Netlify

This project is ready to deploy as a static site.

1. Push the repository to GitHub, GitLab, or Bitbucket.
2. In Netlify, choose **Add new site** and connect the repo.
3. Leave the build command empty.
4. Set the publish directory to the project root if Netlify asks for one.

## How to use

1. Download your Instagram account data and locate your followers and following JSON files.
2. Open `index.html` in your browser.
3. Upload the followers JSON file.
4. Upload the following JSON file.
5. Click **Analyze**.
6. Click any username in the results to open that Instagram profile.

## Notes

- Everything runs locally in your browser. Your files are not uploaded anywhere.
- The page tries to support common Instagram export JSON structures.
- There is also a **Copy usernames** button so you can paste the list somewhere if needed.
