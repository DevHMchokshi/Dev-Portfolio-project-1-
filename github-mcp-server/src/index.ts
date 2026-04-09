import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { Octokit } from "octokit";
import * as dotenv from "dotenv";

dotenv.config();

const GITHUB_TOKEN = process.env.GITHUB_PERSONAL_ACCESS_TOKEN;

if (!GITHUB_TOKEN) {
  console.warn("Warning: GITHUB_PERSONAL_ACCESS_TOKEN is not set in environment variables.");
}

const octokit = new Octokit({
  auth: GITHUB_TOKEN,
});

// Create an MCP server
const server = new McpServer({
  name: "github-tools",
  version: "1.0.0",
});

// Tool: Search Repositories
server.tool(
  "search_repositories",
  {
    query: z.string().describe("Search query (e.g., 'user:DevHMchokshi portfolio')"),
  },
  async ({ query }) => {
    try {
      const response = await octokit.rest.search.repos({
        q: query,
        per_page: 10,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data.items.map(item => ({
              full_name: item.full_name,
              description: item.description,
              html_url: item.html_url,
              stargazers_count: item.stargazers_count,
            })), null, 2),
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [{ type: "text", text: `Error searching repositories: ${error.message}` }],
        isError: true,
      };
    }
  }
);

// Tool: Get File Contents
server.tool(
  "get_file_contents",
  {
    owner: z.string().describe("Repository owner"),
    repo: z.string().describe("Repository name"),
    path: z.string().describe("Path to the file"),
    ref: z.string().optional().describe("Branch/commit/tag (defaults to main)"),
  },
  async ({ owner, repo, path, ref }) => {
    try {
      const response = await octokit.rest.repos.getContent({
        owner,
        repo,
        path,
        ref,
      });

      if (Array.isArray(response.data)) {
        return {
          content: [{ type: "text", text: "Target path is a directory, use list_directory instead." }],
          isError: true,
        };
      }

      if ('content' in response.data) {
        const content = Buffer.from(response.data.content, 'base64').toString('utf-8');
        return {
          content: [{ type: "text", text: content }],
        };
      }

      return {
        content: [{ type: "text", text: "Unsupported file type or empty content." }],
        isError: true,
      };
    } catch (error: any) {
      return {
        content: [{ type: "text", text: `Error fetching file contents: ${error.message}` }],
        isError: true,
      };
    }
  }
);

// Tool: Create Issue
server.tool(
  "create_issue",
  {
    owner: z.string().describe("Repository owner"),
    repo: z.string().describe("Repository name"),
    title: z.string().describe("Issue title"),
    body: z.string().optional().describe("Issue body (markdown)"),
  },
  async ({ owner, repo, title, body }) => {
    try {
      const response = await octokit.rest.issues.create({
        owner,
        repo,
        title,
        body,
      });

      return {
        content: [
          {
            type: "text",
            text: `Successfully created issue #${response.data.number}: ${response.data.html_url}`,
          },
        ],
      };
    } catch (error: any) {
      return {
        content: [{ type: "text", text: `Error creating issue: ${error.message}` }],
        isError: true,
      };
    }
  }
);

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("GitHub MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error running server:", error);
  process.exit(1);
});
