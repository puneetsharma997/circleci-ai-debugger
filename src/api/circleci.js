// circleci.js

import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

// This function fetches jobs using workflow ID
export async function getJobsFromWorkflow(workflowId) {
  const url = `https://circleci.com/api/v2/workflow/${workflowId}/job`;

  const response = await axios.get(url, {
    headers: {
      "Circle-Token": process.env.CIRCLECI_TOKEN,
    },
  });

  return response.data.items;
}

// This function fetches artifacts for a given job
export async function getArtifactsForJob(projectSlug, jobNumber) {
  const url = `https://circleci.com/api/v2/project/${projectSlug}/${jobNumber}/artifacts`;

  const response = await axios.get(url, {
    headers: {
      "Circle-Token": process.env.CIRCLECI_TOKEN,
    },
  });

  return response.data.items;
}