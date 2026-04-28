// index.js
import axios from "axios";
import fs from "fs";
import { getJobsFromWorkflow, getArtifactsForJob } from "./api/circleci.js";
import { extractUsefulLogs, formatForSlack, selectImportantErrors, } from "./parser/index.js";
import { analyzeLogs } from "./api/ai.js";

// function to send message to Slack
async function sendToSlack(message, total, shown, meta) {
  const formatted = formatForSlack(message);
  const blocks = buildSlackBlocks(formatted, total, shown, meta);

  try {
    await axios.post(process.env.SLACK_WEBHOOK_URL, {
      text: "*Job Failed 🔴*",
      blocks
    });
    console.log("Slack message sent ✅");
  }
  catch (err) {
    console.error("Slack error ❌:", err.message);
  }
}

// Main execution function
export async function runAnalysis(payload) {

  // =========================
  // LOCAL MODE
  // =========================
  if (process.argv[2] === "local") {
    try {
      const rawLogs = fs.readFileSync("./logs.txt", "utf-8");

      // STEP 1: Extract useful logs (same as production)
      const logs = await extractUsefulLogs([{ url: null, path: "local" }], rawLogs);

      // STEP 2: Select important errors
      const { importantLogs, totalErrors, shownErrors } = selectImportantErrors(logs);

      // console.log("\n=== LOCAL IMPORTANT LOGS ===\n");
      // console.log(importantLogs);

      // STEP 3: Analyze logs using AI
      const result = await analyzeLogs(importantLogs);
      console.log("\n========= AI EXPLANATION =========\n");
      console.log(result);

      // Extra info
      if (totalErrors > shownErrors) {
        console.log(`Showing ${shownErrors} out of ${totalErrors} errors.`);
      }
      return;
    }
    catch (err) {
      console.error("Local Mode Error:", err.message);
      return;
    }
  }

  // =========================
  // PRODUCTION MODE
  // =========================
  const workflowId = payload?.workflowId;
  if (!workflowId) {
    console.error("No workflow ID provided.");
    return;
  }

  try {

    // META DATA EXTRACTION
    const github = payload?.pipeline?.trigger_parameters?.github_app || {};
    const branch = github.branch || "Unknown";
    const commitMsg = github.commit_message || "N/A";
    const commitId = github.checkout_sha || "";
    const repoUrl = github.repo_url || "";
    const commitLink = repoUrl && commitId ? `${repoUrl}/commit/${commitId}` : "";
    const author = github.commit_author_name || "Unknown";
    const projectName = payload?.project?.name || "Unknown Project";
    const workflowUrl = payload?.workflowUrl || "";

    // STEP 1: Get jobs from workflow
    const jobs = await getJobsFromWorkflow(workflowId);

    // STEP 2: Pick failed job
    const failedJob = jobs.find(j => j.status === "failed");
    if (!failedJob) {
      console.log("No failed job found.");
      return;
    }

    const jobNumber = failedJob.job_number;
    const projectSlug = failedJob.project_slug;
    const jobName = failedJob.name || "Unknown Job";

    // STEP 3: Fetch artifacts
    const artifacts = await getArtifactsForJob(projectSlug, jobNumber);

    // STEP 4: Extract logs from artifacts
    const logs = await extractUsefulLogs(artifacts);

    // STEP 5: Select important errors
    const { importantLogs, totalErrors, shownErrors } = selectImportantErrors(logs);

    // console.log('PARSED LOGS ========================');
    // console.log(importantLogs);
    // return;

    // STEP 6: Analyze logs using AI
    const result = await analyzeLogs(importantLogs);

    // send to slack
    await sendToSlack(result, totalErrors, shownErrors, {
      jobName,
      projectName,
      branch,
      author,
      commitMsg,
      commitId,
      commitLink,
      workflowUrl
    });

  }
  catch (err) {
    console.error("Error:", err.message);
  }
}

// Helper to build Slack message blocks
function buildSlackBlocks(formatted, total, shown, meta) {
  return [
    // Header
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "*Job Failed 🔴*"
      }
    },
    // Row 1 → Job + Branch
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*Job:*\n${meta.jobName}`
        },
        {
          type: "mrkdwn",
          text: `*Branch:*\n${meta.branch}`
        }
      ]
    },

    // Row 2 → Project + Author
    {
      type: "section",
      fields: [
        {
          type: "mrkdwn",
          text: `*Project:*\n${meta.projectName}`
        },
        {
          type: "mrkdwn",
          text: `*Author:*\n${meta.author}`
        }
      ]
    },

    // Row 3 → Commit message
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `*Commit:*\n<${meta.commitLink}|${meta.commitId}>\n${meta.commitMsg}`
      }
    },

    // Row 4 → Mention
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: "<!channel>"
      }
    },

    // Row 5 → Clickable (View Job)
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `<${meta.workflowUrl}|View Logs>`
      }
    },

    // Divider
    {
      type: "divider"
    },

    // AI Output
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: formatted
      }
    },

    // Extra errors note
    ...(total > shown
      ? [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*Showing ${shown} out of ${total} errors.\nThere are additional errors in the pipeline.\nCheck full CircleCI logs for complete details.*`
          }
        }
      ]
      : [])
  ];
}

// CLI support
if (process.argv[2]) {
  runAnalysis();
}