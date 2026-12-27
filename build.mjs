// Turns checklist.json into README.md, docs/index.html and docs/sitemap.xml.
import { readFileSync, writeFileSync } from 'node:fs';

const { checked, sources, sections } = JSON.parse(readFileSync('checklist.json', 'utf8'));
const { githubUser, repo } = JSON.parse(readFileSync('config.json', 'utf8'));
const site = `https://${githubUser.toLowerCase()}.github.io/${repo}/`;
const code = `https://github.com/${githubUser}/${repo}`;
const TARGET = 'https://kansascityseopros.com/learn/google-business-profile/suspension-appeal/';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const markdown = sections.map((s, i) => `## ${i + 1}. ${s.title}\n\n${s.intro}\n\n${s.tasks.map((t) =>
  `- [ ] **${t.task}**${t.when ? ` *(${t.when})*` : ''}<br>Done when: ${t.done}${t.source ? ` [${sources[t.source][0]}](${sources[t.source][1]})` : ''}`).join('\n')}`).join('\n\n');

writeFileSync('README.md', `# Google Business Profile suspension appeal checklist

What to check, fix and gather before you appeal a suspended Google Business Profile. You can submit the appeal only once, so the preparation matters.

**[Open the interactive version](${site})** to save your progress, compare your documents with your profile and write the appeal note.

To track it on GitHub, copy a section into an issue. The boxes become clickable.

${markdown}

## Background

For what each suspension notice means, see the [appeal steps](${TARGET}) explained by Kansas City SEO Pros.

## Suggest a change

Open an issue or a pull request. Edit \`checklist.json\`, then run \`npm run build\` and \`npm test\`. Please link a Google page for any claim about Google's rules. They were last checked on ${checked}.

## License

[MIT](LICENSE). The Public Sans font has [its own license](docs/font-license.txt). Made by Kansas City SEO Pros, which sells SEO services. Not affiliated with Google.
`);

const field = (id, label, hint = '', area = false) => `
        <div class="field">
          <label for="${id}">${label}</label>${hint ? `
          <p class="hint" id="${id}-hint">${hint}</p>` : ''}
          ${area ? `<textarea id="${id}" rows="2"${hint ? ` aria-describedby="${id}-hint"` : ''}></textarea>` : `<input id="${id}" type="text" autocomplete="off"${hint ? ` aria-describedby="${id}-hint"` : ''}>`}
        </div>`;

const tools = {
  match: `
    <div class="tool">
      <h3>Document checker</h3>
      <p>Type what your profile says, then what each document says. It points out any words that differ.</p>
      <div class="two">${field('p-name', 'Name on your profile')}${field('p-address', 'Address on your profile', 'If it is hidden, use the one you gave Google.')}
      </div>
      <form id="add" autocomplete="off">
        <div class="field">
          <label for="d-type">Document</label>
          <select id="d-type"><option>Business registration</option><option>Business license</option><option>Tax certificate</option><option>Electricity bill</option><option>Water bill</option><option>Phone bill</option><option>Cable or internet bill</option><option>Other document</option></select>
        </div>
        <div class="two">${field('d-name', 'Name printed on it')}${field('d-address', 'Address printed on it')}
        </div>
        <p id="d-error" class="error" role="alert"></p>
        <button type="submit">Check document</button> <span id="d-added" role="status"></span>
      </form>
      <ul id="docs"></ul>
    </div>`,
  note: `
    <div class="tool">
      <h3>Appeal note builder</h3>
      <p>Write only what is true. Your business details and documents come from the checker above.</p>${field('n-about', 'What the business does and since when', 'Example: We have repaired furnaces in Olathe since 2014.', true)}${field('n-wrong', 'What was wrong', 'Example: Our name included “24 Hour Repair”, which is not on our sign.', true)}${field('n-changed', 'What you changed', 'Example: On June 3 we changed the name to match our sign.', true)}
      <div class="field"><label for="note">Your note</label><textarea id="note" rows="11" readonly></textarea></div>
      <button id="copy" type="button">Copy note</button> <span id="copied" role="status"></span>
    </div>`,
};

const title = 'Google Business Profile Suspension Appeal Checklist';
const description = 'Get a suspended Google Business Profile ready to appeal. Check what broke the rules, compare your documents with your profile and write a clear appeal note.';
writeFileSync('docs/index.html', `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${site}">
<meta property="og:url" content="${site}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:type" content="website">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header>
  <h1>Appeal a suspended Google Business Profile</h1>
  <p>Google lets you submit the appeal only once. Use this list to fix the cause and get your evidence ready first.</p>
</header>
<div class="layout">
<nav aria-label="Steps">
  <ol>${sections.map((s) => `
    <li><a href="#${s.id}">${esc(s.title)} <span data-count="${s.id}"></span></a></li>`).join('')}
  </ol>
  <div class="actions"><button id="print" type="button" class="link">Print</button> <button id="clear" type="button" class="link">Clear everything</button></div>
  <p class="hint">Saved only in this browser.</p>
  <p id="said" role="status"></p>
</nav>
<main>
  <form id="kind">
    <fieldset>
      <legend>Where do you serve customers?</legend>
      <label><input type="radio" name="kind" value="storefront"> At our address</label>
      <label><input type="radio" name="kind" value="travel"> At their address</label>
      <label><input type="radio" name="kind" value="both" checked> Both</label>
    </fieldset>
  </form>
${sections.map((s, i) => `
  <section id="${s.id}" data-stage>
    <h2>${i + 1}. ${esc(s.title)}</h2>
    <p>${esc(s.intro)}</p>
    <ul class="tasks">${s.tasks.map((t) => `
      <li${t.for ? ` data-for="${t.for.join(' ')}"` : ''}>
        <input type="checkbox" id="${s.id}-${t.id}">
        <div><label for="${s.id}-${t.id}">${esc(t.task)}</label>
        <p>${esc(t.done)}${t.source ? ` <a href="${sources[t.source][1]}">${esc(sources[t.source][0])}</a>` : ''}</p></div>
      </li>`).join('')}
    </ul>${s.tool ? tools[s.tool] : ''}
  </section>`).join('\n')}

  <section class="notes">
    <h2>Good to know</h2>
    <p>Nobody can promise that a profile will come back, and no checklist can. This one follows Google's help pages as they read on ${checked}. If Google's page says something different today, follow Google.</p>
    <p>For what each notice means, see the <a href="${TARGET}">appeal steps</a> explained by Kansas City SEO Pros. You can also <a href="${code}">copy this checklist on GitHub</a>. It is free to reuse under the MIT license.</p>
  </section>
  <footer><p>Made by Kansas City SEO Pros, which sells SEO services. Not affiliated with Google.</p></footer>
</main>
</div>
<script type="module" src="app.js"></script>
</body>
</html>
`);
writeFileSync('docs/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site}</loc></url>\n</urlset>\n`);
writeFileSync('docs/404.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found</title><link rel="stylesheet" href="/${repo}/styles.css"></head>
<body><header><h1>Page not found</h1><p><a href="/${repo}/">Go to the checklist</a></p></header></body></html>
`);
console.log(`${sections.reduce((n, s) => n + s.tasks.length, 0)} tasks built for ${site}`);
