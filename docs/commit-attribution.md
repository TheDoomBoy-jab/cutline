# Commit attribution

Before committing from a fresh checkout or automated coding session, check the effective Git author:

```sh
git var GIT_AUTHOR_IDENT
git config --show-origin --get user.email
```

Use an email connected to your GitHub account, or copy your private commit email from [GitHub email settings](https://github.com/settings/emails). Configure it before creating commits:

```sh
git config user.name "Your name"
git config user.email "YOUR_GITHUB_COMMIT_EMAIL"
```

Repository settings override global settings. Pushing while signed into GitHub does not change the author recorded in a commit.

For Cutline, eligible commits must reach the default `main` branch to count toward the contribution graph. Check the commit page for the linked author first; contribution-calendar updates can take up to 24 hours. Do not rewrite shared history solely to refresh the graph when the author is already correctly linked.

See [GitHub's missing-contributions guide](https://docs.github.com/en/account-and-profile/how-tos/contribution-settings/troubleshooting-missing-contributions) for the full eligibility rules.
