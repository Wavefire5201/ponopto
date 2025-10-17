import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface VideoLink {
  module: number;
  index: number;
  url: string;
  id: string;
}

const cookies = await Bun.file("cookies.json").json();

// Parse links.txt file
function parseLinks(filePath: string): VideoLink[] {
  const content = readFileSync(filePath, "utf-8");
  const lines = content.split("\n");

  const links: VideoLink[] = [];
  let currentModule = 0;
  let indexInModule = 0;

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip empty lines
    if (trimmed === "") {
      continue;
    }

    // Check if line is a number (module number)
    if (/^\d+$/.test(trimmed)) {
      currentModule = parseInt(trimmed, 10);
      indexInModule = 0;
      continue;
    }

    // temp to not redownload
    if (currentModule <= 12) {
      continue;
    }

    // Check if line is a URL
    if (trimmed.startsWith("http")) {
      indexInModule++;
      const id = extractId(trimmed);

      links.push({
        module: currentModule,
        index: indexInModule,
        url: trimmed,
        id: id,
      });
    }
  }

  return links;
}

// Extract UUID from Panopto URL
function extractId(url: string): string {
  const match = url.match(/[?&]id=([a-f0-9-]+)/i);
  if (!match) {
    throw new Error(`Could not extract ID from URL: ${url}`);
  }
  return match[1]!;
}

// Fetch transcript from Panopto
async function fetchTranscript(
  id: string,
  refererUrl: string,
): Promise<string> {
  const transcriptUrl = `https://utexas.hosted.panopto.com/Panopto/Pages/Transcription/GenerateSRT.ashx?id=${id}&language=&clean=true`;

  const response = await
    fetch(transcriptUrl, cookies);

  if (!response.ok) {
    throw new Error(
      `Failed to fetch transcript for ID ${id}: ${response.status} ${response.statusText}`,
    );
  }

  const text = await response.text();

  if (text.length <= 0) {
    throw new Error(
      `Received length 0 response for ID ${id}`
    )
  }

  return text;
}

// Main function
async function main() {
  console.log("Parsing links.txt...");
  const links = parseLinks("links.txt");

  console.log(`Found ${links.length} videos`);

  // Create transcript directory structure
  const transcriptDir = "transcripts";

  // Process each link
  for (const link of links) {
    const moduleDir = join(transcriptDir, `module_${link.module}`);
    mkdirSync(moduleDir, { recursive: true });

    const filename = `${link.module}_${link.index}.txt`;
    const filepath = join(moduleDir, filename);

    console.log(
      `Fetching transcript for Module ${link.module}.${link.index} (ID: ${link.id})...`,
    );

    try {
      const transcript = await fetchTranscript(link.id, link.url);
      writeFileSync(filepath, transcript, "utf-8");
      console.log(`  ✓ Saved to ${filepath}`);

      // Add a small delay to be respectful to the server
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`  ✗ Error fetching transcript for ${link.id}:`, error);
    }
  }

  console.log("\nDone!");
}

main().catch(console.error);
