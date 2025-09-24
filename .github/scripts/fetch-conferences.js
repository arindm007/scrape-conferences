import fetch from "node-fetch";
import { load } from "cheerio";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// List of conference websites to scrape
const conferences = [
  {
    name: "NeurIPS",
    year: "2025",
    url: "https://neurips.cc/Conferences/2025/CallForPapers"
  },
  {
    name: "ICML",
    year: "2025",
    url: "https://icml.cc/Conferences/2025/CallForPapers"
  },
  {
    name: "ICLR",
    year: "2025",
    url: "https://iclr.cc/Conferences/2025/CallForPapers"
  },
  {
    name: "CVPR",
    year: "2025",
    url: "https://cvpr.thecvf.com/Conferences/2025"
  },
  {
    name: "KDD",
    year: "2025",
    url: "https://kdd.org/kdd2025/calls/view/call-for-research-papers"
  },
  {
    name: "WWW",
    year: "2025",
    url: "https://www2025.thewebconf.org/calls/papers/"
  },
  {
    name: "ACL",
    year: "2025",
    url: "https://2025.aclweb.org/calls/papers/"
  }
];

async function scrapeConference(conf) {
  try {
    console.log(`\n🔍 Fetching: ${conf.name} ${conf.year}`);
    const res = await fetch(conf.url);
    const html = await res.text();
    const $ = load(html);

    // Grab all text inside the "Important Dates" section
    let datesSection = $("h2, h3, h4")
      .filter((i, el) =>
        $(el).text().toLowerCase().includes("important dates")
      )
      .nextUntil("h2, h3, h4")
      .text();

    if (!datesSection) {
      // fallback: entire page text (rough match)
      datesSection = $("body").text();
    }

    // Extract lines that look like dates
    const lines = datesSection
      .split("\n")
      .map(l => l.trim())
      .filter(l => /\d{4}|January|February|March|April|May|June|July|August|September|October|November|December|\d{1,2}\/\d{1,2}/i.test(l));

    const dates = {};
    for (const line of lines) {
      if (/abstract/i.test(line)) dates.abstract_deadline = line;
      else if (/submission/i.test(line)) dates.submission_deadline = line;
      else if (/notification|accept/i.test(line)) dates.notification = line;
      else if (/conference/i.test(line) && /start/i.test(line)) dates.conference_start = line;
      else if (/conference/i.test(line) && /end/i.test(line)) dates.conference_end = line;
    }

    return {
      conference: conf.name,
      year: conf.year,
      website: conf.url,
      dates
    };
  } catch (err) {
    console.error(`❌ Error scraping ${conf.name}:`, err);
    return {
      conference: conf.name,
      year: conf.year,
      website: conf.url,
      dates: {}
    };
  }
}

async function main() {
  const results = [];
  for (const conf of conferences) {
    const data = await scrapeConference(conf);
    results.push(data);
    await new Promise(r => setTimeout(r, 1500)); // polite delay
  }

  const projectRoot = path.join(__dirname, "..", "..");
  const dataDir = path.join(projectRoot, "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(dataDir, "conferences.json"),
    JSON.stringify(results, null, 2)
  );

  console.log(`✅ Saved ${results.length} conferences to data/conferences.json`);
}

main();
