const followersFileInput = document.getElementById("followersFile");
const followingFileInput = document.getElementById("followingFile");
const analyzeButton = document.getElementById("analyzeButton");
const resetButton = document.getElementById("resetButton");
const copyButton = document.getElementById("copyButton");
const statusMessage = document.getElementById("statusMessage");
const resultsSection = document.getElementById("resultsSection");
const resultsList = document.getElementById("resultsList");
const followingCount = document.getElementById("followingCount");
const followersCount = document.getElementById("followersCount");
const notFollowingBackCount = document.getElementById("notFollowingBackCount");

let lastResults = [];

analyzeButton.addEventListener("click", handleAnalyze);
resetButton.addEventListener("click", resetAll);
copyButton.addEventListener("click", copyResults);

async function handleAnalyze() {
  const followersFile = followersFileInput.files[0];
  const followingFile = followingFileInput.files[0];

  if (!followersFile || !followingFile) {
    setStatus("Please upload both the followers and following JSON files.");
    return;
  }

  toggleBusyState(true);
  setStatus("Reading your files and comparing usernames...");

  try {
    const [followersJson, followingJson] = await Promise.all([
      readJsonFile(followersFile),
      readJsonFile(followingFile),
    ]);

    const followers = extractInstagramUsers(followersJson);
    const following = extractInstagramUsers(followingJson);

    if (followers.length === 0 || following.length === 0) {
      throw new Error(
        "I could not find usernames in one of the files. Please use the Instagram export JSON for followers and following."
      );
    }

    const followersSet = new Set(followers.map((user) => user.username.toLowerCase()));
    const notFollowingBack = following
      .filter((user) => !followersSet.has(user.username.toLowerCase()))
      .sort((a, b) => a.username.localeCompare(b.username));

    lastResults = notFollowingBack;
    renderResults({
      followingTotal: uniqueUsers(following).length,
      followersTotal: uniqueUsers(followers).length,
      notFollowingBack,
    });

    setStatus(`Found ${notFollowingBack.length} account(s) that are not following you back.`);
  } catch (error) {
    resultsSection.classList.add("hidden");
    lastResults = [];
    setStatus(error.message || "Something went wrong while reading your files.");
  } finally {
    toggleBusyState(false);
  }
}

function renderResults({ followingTotal, followersTotal, notFollowingBack }) {
  followingCount.textContent = String(followingTotal);
  followersCount.textContent = String(followersTotal);
  notFollowingBackCount.textContent = String(notFollowingBack.length);
  resultsList.innerHTML = "";
  copyButton.disabled = notFollowingBack.length === 0;

  if (notFollowingBack.length === 0) {
    const emptyState = document.createElement("li");
    emptyState.className = "empty-state";
    emptyState.textContent = "Everyone you follow is following you back.";
    resultsList.appendChild(emptyState);
  } else {
    notFollowingBack.forEach((user, index) => {
      const item = document.createElement("li");
      item.style.animationDelay = `${Math.min(index * 25, 350)}ms`;

      const link = document.createElement("a");
      link.className = "profile-link";
      link.href = user.href || `https://www.instagram.com/${encodeURIComponent(user.username)}/`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      const name = document.createElement("strong");
      name.textContent = `@${user.username}`;

      const action = document.createElement("span");
      action.textContent = "Open profile";

      link.append(name, action);
      item.appendChild(link);
      resultsList.appendChild(item);
    });
  }

  resultsSection.classList.remove("hidden");
}

function resetAll() {
  followersFileInput.value = "";
  followingFileInput.value = "";
  lastResults = [];
  resultsList.innerHTML = "";
  resultsSection.classList.add("hidden");
  followingCount.textContent = "0";
  followersCount.textContent = "0";
  notFollowingBackCount.textContent = "0";
  copyButton.disabled = true;
  setStatus("Upload both files to compare your followers and following lists.");
}

async function copyResults() {
  if (lastResults.length === 0) {
    setStatus("There are no usernames to copy yet.");
    return;
  }

  const usernames = lastResults.map((user) => user.username).join("\n");

  try {
    await navigator.clipboard.writeText(usernames);
    setStatus("Usernames copied to your clipboard.");
  } catch {
    setStatus("Clipboard copy failed. Your browser may require a secure context for clipboard access.");
  }
}

function toggleBusyState(isBusy) {
  analyzeButton.disabled = isBusy;
  resetButton.disabled = isBusy;
  copyButton.disabled = isBusy || lastResults.length === 0;
}

function setStatus(message) {
  statusMessage.textContent = message;
}

function readJsonFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      try {
        resolve(JSON.parse(reader.result));
      } catch {
        reject(new Error(`"${file.name}" is not valid JSON.`));
      }
    };

    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsText(file);
  });
}

function extractInstagramUsers(data) {
  const bucket = [];
  walkInstagramData(data, bucket);
  return uniqueUsers(bucket);
}

function walkInstagramData(value, bucket) {
  if (!value) {
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((entry) => walkInstagramData(entry, bucket));
    return;
  }

  if (typeof value !== "object") {
    return;
  }

  const titleUsername =
    typeof value.title === "string" ? value.title.trim().replace(/^@/, "") : "";

  if (Array.isArray(value.string_list_data)) {
    value.string_list_data.forEach((entry) => {
      if (!entry || typeof entry !== "object") {
        return;
      }

      const username = typeof entry.value === "string"
        ? entry.value.trim().replace(/^@/, "")
        : titleUsername;
      const href = typeof entry.href === "string" ? entry.href.trim() : "";

      if (username) {
        bucket.push({ username, href });
      }
    });
  }

  Object.values(value).forEach((nestedValue) => walkInstagramData(nestedValue, bucket));
}

function uniqueUsers(users) {
  const seen = new Map();

  users.forEach((user) => {
    const normalized = user.username.toLowerCase();
    if (!seen.has(normalized)) {
      seen.set(normalized, {
        username: user.username,
        href: user.href,
      });
    }
  });

  return Array.from(seen.values());
}
